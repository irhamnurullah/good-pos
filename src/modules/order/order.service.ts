import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@database/prisma/prisma.service';
import { Prisma } from '../../../generated/prisma/client';
import { CreateOrderDto, OrderItemDto } from './dto/create-order.dto';
import { QueryOrderDto } from './dto/query-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { UpdateOrderPaymentDto } from './dto/update-order-payment.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { ReplaceOrderItemsDto } from './dto/replace-order-items.dto';
import { formatDate, startDate, endDate } from '@common/utils/date-format';
import { calcLine, calcOrderTotals } from '@common/utils/order-calc.util';
import { TenantService } from '@modules/tenant/tenant.service';
import { applyStockChange } from '@modules/inventory/stock.util';
import { STOCK_CONSUMED_STATUSES } from './order.constants';

export const ORDER_INCLUDE = {
  transaction_order: {
    include: {
      master_product: {
        select: { id: true, name: true, sku: true, image_url: true },
      },
      variant: { select: { id: true, name: true, price_delta: true } },
    },
    orderBy: { id: 'asc' },
  },
  master_user: {
    select: { id: true, name: true, email: true },
  },
} satisfies Prisma.customer_orderInclude;

export interface OrderActor {
  id: number;
  tenant_id?: number;
}

interface BuiltLine {
  product_id: number;
  variant_id: number | null;
  product_name: string;
  variant_name: string | null;
  unit_price: number;
  qty: number;
  discount_percent: number;
  total_price: number;
  notes?: string;
}

@Injectable()
export class OrderService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantService: TenantService,
  ) {}

  async create(user: OrderActor, dto: CreateOrderDto) {
    const tenantId = user.tenant_id;
    const lines = await this.buildLines(tenantId, dto.items);
    const pricing = await this.tenantService.getPricing(tenantId);
    const totals = calcOrderTotals(lines, dto.type_order, pricing);

    // Bayar di awal → lunas & langsung diproses.
    // Tanpa pembayaran → pending (ditahan) atau processing (diproses, bayar di akhir).
    const isPaid = Boolean(dto.method_payment);
    const status = isPaid ? 'processing' : dto.status || 'pending';
    const payment = this.resolvePayment(
      dto.method_payment,
      dto.amount_paid,
      totals.payment_amount,
    );

    const invoice = await this.generateInvoiceNumber();

    return this.prisma.$transaction(async (tx) => {
      const order = await tx.customer_order.create({
        data: {
          tenant_id: tenantId ?? null,
          customer_name: dto.customer_name,
          customer_phone: dto.customer_phone,
          type_order: dto.type_order,
          table_number: dto.table_number,
          pax: dto.pax,
          delivery_platform: dto.delivery_platform,
          notes: dto.notes,
          status,
          payment_status: isPaid ? 'paid' : 'unpaid',
          paid_at: isPaid ? new Date() : null,
          method_payment: dto.method_payment,
          ...totals,
          amount_paid: payment.amount_paid,
          change_amount: payment.change_amount,
          bank_name: dto.bank_name,
          invoice,
          user_id: user.id,
          transaction_order: { create: lines },
        },
        include: ORDER_INCLUDE,
      });

      if (STOCK_CONSUMED_STATUSES.includes(status)) {
        await this.moveStock(tx, order.id, lines, 'sale', user.id);
      }

      return order;
    });
  }

  async findAll(tenantId: number | undefined, query?: QueryOrderDto) {
    const where: Prisma.customer_orderWhereInput = {};
    if (tenantId) where.tenant_id = tenantId;

    if (query?.status) where.status = query.status;
    if (query?.payment_status) where.payment_status = query.payment_status;
    if (query?.method_payment) where.method_payment = query.method_payment;
    if (query?.type_order) where.type_order = query.type_order;

    if (query?.from || query?.to) {
      where.created_at = {
        ...(query.from ? { gte: startDate(query.from) } : {}),
        ...(query.to ? { lte: endDate(query.to) } : {}),
      };
    } else if (query?.date) {
      where.created_at = {
        gte: startDate(query.date),
        lte: endDate(query.date),
      };
    }

    if (query?.search) {
      where.OR = [
        { invoice: { contains: query.search } },
        { customer_name: { contains: query.search } },
        { table_number: { contains: query.search } },
      ];
    }

    return this.prisma.customer_order.findMany({
      where,
      orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
      take: query?.limit ?? 500,
      include: ORDER_INCLUDE,
    });
  }

  async findOne(tenantId: number | undefined, id: number) {
    const order = await this.prisma.customer_order.findFirst({
      where: { id, ...(tenantId ? { tenant_id: tenantId } : {}) },
      include: ORDER_INCLUDE,
    });

    if (!order) {
      throw new NotFoundException(`Order dengan ID ${id} tidak ditemukan`);
    }

    return order;
  }

  async updateStatus(user: OrderActor, id: number, dto: UpdateOrderStatusDto) {
    const order = await this.findOne(user.tenant_id, id);
    const next = dto.status;

    if (order.status === next) return order;

    if (order.status === 'cancelled') {
      throw new BadRequestException(
        'Pesanan yang dibatalkan tidak dapat diubah',
      );
    }
    if (order.status === 'completed' && next !== 'cancelled') {
      throw new BadRequestException(
        'Pesanan yang sudah selesai tidak dapat diubah',
      );
    }
    if (next === 'completed' && order.payment_status !== 'paid') {
      throw new BadRequestException(
        'Pesanan belum dibayar. Selesaikan pembayaran sebelum menandai pesanan selesai.',
      );
    }
    if (next === 'pending' && order.status !== 'pending') {
      throw new BadRequestException(
        'Pesanan yang sudah diproses tidak dapat ditahan kembali',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      await this.applyStockTransition(tx, order, next, user.id);
      return tx.customer_order.update({
        where: { id },
        data: { status: next, updated_at: new Date() },
        include: ORDER_INCLUDE,
      });
    });
  }

  /**
   * Simpan pembayaran (bisa di awal maupun di akhir).
   * - Belum lunas: tandai lunas; pesanan `pending` otomatis mulai `processing` (stok dipotong).
   * - Sudah lunas: hanya memperbarui rincian pembayaran.
   */
  async updatePayment(
    user: OrderActor,
    id: number,
    dto: UpdateOrderPaymentDto,
  ) {
    const order = await this.findOne(user.tenant_id, id);

    if (order.status === 'cancelled') {
      throw new BadRequestException(
        'Pesanan yang dibatalkan tidak dapat dibayar',
      );
    }

    const payment = this.resolvePayment(
      dto.method_payment,
      dto.amount_paid,
      order.payment_amount,
    );
    const nextStatus =
      order.status === 'pending' || !order.status ? 'processing' : order.status;
    const alreadyPaid = order.payment_status === 'paid';

    return this.prisma.$transaction(async (tx) => {
      await this.applyStockTransition(tx, order, nextStatus, user.id);
      return tx.customer_order.update({
        where: { id },
        data: {
          status: nextStatus,
          payment_status: 'paid',
          paid_at: alreadyPaid ? undefined : new Date(),
          method_payment: dto.method_payment,
          amount_paid: payment.amount_paid,
          change_amount: payment.change_amount,
          bank_name: dto.bank_name,
          updated_at: new Date(),
        },
        include: ORDER_INCLUDE,
      });
    });
  }

  /** Ubah data header (pelanggan, meja, pax, tipe order). */
  async updateDetails(user: OrderActor, id: number, dto: UpdateOrderDto) {
    const order = await this.findOne(user.tenant_id, id);

    if (order.status === 'cancelled') {
      throw new BadRequestException(
        'Pesanan yang dibatalkan tidak dapat diubah',
      );
    }

    const typeChanged = dto.type_order && dto.type_order !== order.type_order;
    if (typeChanged && order.payment_status === 'paid') {
      throw new BadRequestException(
        'Tipe order hanya dapat diubah selama pesanan belum dibayar',
      );
    }

    let totals = {};
    if (typeChanged) {
      const pricing = await this.tenantService.getPricing(order.tenant_id);
      totals = calcOrderTotals(
        order.transaction_order,
        dto.type_order!,
        pricing,
      );
    }

    return this.prisma.customer_order.update({
      where: { id },
      data: { ...dto, ...totals, updated_at: new Date() },
      include: ORDER_INCLUDE,
    });
  }

  /**
   * Ganti seluruh item pesanan yang belum dibayar (ditahan maupun sedang diproses).
   * Bila pesanan sudah diproses, stok item lama dikembalikan lalu stok item baru dipotong.
   */
  async replaceItems(user: OrderActor, id: number, dto: ReplaceOrderItemsDto) {
    const order = await this.findOne(user.tenant_id, id);

    if (
      order.payment_status === 'paid' ||
      !['pending', 'processing'].includes(order.status ?? '')
    ) {
      throw new BadRequestException(
        'Item hanya dapat diubah pada pesanan yang belum dibayar',
      );
    }

    const lines = await this.buildLines(user.tenant_id, dto.items);
    const pricing = await this.tenantService.getPricing(order.tenant_id);
    const totals = calcOrderTotals(lines, order.type_order, pricing);
    const stockConsumed = STOCK_CONSUMED_STATUSES.includes(order.status ?? '');

    return this.prisma.$transaction(async (tx) => {
      if (stockConsumed) {
        await this.moveStock(
          tx,
          id,
          order.transaction_order,
          'cancel',
          user.id,
          'Ubah item pesanan',
        );
        await this.moveStock(
          tx,
          id,
          lines,
          'sale',
          user.id,
          'Ubah item pesanan',
        );
      }
      await tx.transaction_order.deleteMany({
        where: { customer_order_id: id },
      });
      return tx.customer_order.update({
        where: { id },
        data: {
          ...totals,
          updated_at: new Date(),
          transaction_order: { create: lines },
        },
        include: ORDER_INCLUDE,
      });
    });
  }

  // ---------------------------------------------------------------------------

  private async buildLines(
    tenantId: number | undefined,
    items: OrderItemDto[],
  ): Promise<BuiltLine[]> {
    const productIds = Array.from(new Set(items.map((i) => i.product_id)));

    const products = await this.prisma.master_product.findMany({
      where: {
        id: { in: productIds },
        ...(tenantId ? { tenant_id: tenantId } : {}),
      },
      include: {
        master_price: { orderBy: { created_at: 'desc' }, take: 1 },
        variants: true,
      },
    });
    const productMap = new Map(products.map((p) => [p.id, p]));

    return items.map((item) => {
      const product = productMap.get(item.product_id);
      if (!product) {
        throw new NotFoundException(
          `Produk dengan ID ${item.product_id} tidak ditemukan`,
        );
      }
      const basePrice = product.master_price[0]?.price;
      if (basePrice === undefined || basePrice === null) {
        throw new BadRequestException(
          `Produk ${product.name} belum memiliki harga aktif`,
        );
      }

      let variant: (typeof product.variants)[number] | undefined;
      if (item.variant_id !== undefined && item.variant_id !== null) {
        variant = product.variants.find((v) => v.id === item.variant_id);
        if (!variant || !variant.is_active) {
          throw new BadRequestException(
            `Varian untuk produk ${product.name} tidak tersedia`,
          );
        }
      }

      const unitPrice = basePrice + (variant?.price_delta ?? 0);
      const discountPercent = item.discount_percent ?? 0;
      const { total_price } = calcLine({
        unit_price: unitPrice,
        qty: item.qty,
        discount_percent: discountPercent,
      });

      return {
        product_id: product.id,
        variant_id: variant?.id ?? null,
        product_name: product.name,
        variant_name: variant?.name ?? null,
        unit_price: unitPrice,
        qty: item.qty,
        discount_percent: discountPercent,
        total_price,
        notes: item.notes,
      };
    });
  }

  private resolvePayment(
    method: string | undefined | null,
    amountPaid: number | undefined,
    total: number,
  ) {
    if (!method) return { amount_paid: amountPaid, change_amount: undefined };

    if (method === 'cash') {
      const paid = amountPaid ?? total;
      if (paid < total) {
        throw new BadRequestException('Nominal kurang dari total tagihan');
      }
      return { amount_paid: paid, change_amount: paid - total };
    }

    // Non-tunai: dibayar pas
    return { amount_paid: amountPaid ?? total, change_amount: 0 };
  }

  private async applyStockTransition(
    tx: Prisma.TransactionClient,
    order: {
      id: number;
      status: string | null;
      transaction_order: { product_id: number; qty: number }[];
    },
    nextStatus: string,
    userId: number,
  ) {
    const wasConsumed = STOCK_CONSUMED_STATUSES.includes(order.status ?? '');
    const willConsume = STOCK_CONSUMED_STATUSES.includes(nextStatus);

    if (!wasConsumed && willConsume) {
      await this.moveStock(
        tx,
        order.id,
        order.transaction_order,
        'sale',
        userId,
      );
    } else if (wasConsumed && !willConsume) {
      await this.moveStock(
        tx,
        order.id,
        order.transaction_order,
        'cancel',
        userId,
      );
    }
  }

  private async moveStock(
    tx: Prisma.TransactionClient,
    orderId: number,
    lines: { product_id: number; qty: number }[],
    type: 'sale' | 'cancel',
    userId: number,
    note?: string,
  ) {
    const qtyByProduct = new Map<number, number>();
    for (const line of lines) {
      qtyByProduct.set(
        line.product_id,
        (qtyByProduct.get(line.product_id) ?? 0) + line.qty,
      );
    }

    for (const [productId, qty] of qtyByProduct) {
      await applyStockChange(tx, {
        product_id: productId,
        qty_change: type === 'sale' ? -qty : qty,
        type,
        user_id: userId,
        customer_order_id: orderId,
        note: note ?? (type === 'sale' ? 'Penjualan' : 'Pembatalan pesanan'),
      });
    }
  }

  private async generateInvoiceNumber(): Promise<string> {
    const datePart = formatDate(new Date()).replace(/-/g, '');
    const prefix = `INV-${datePart}`;

    const countToday = await this.prisma.customer_order.count({
      where: { invoice: { startsWith: prefix } },
    });

    const sequence = String(countToday + 1).padStart(4, '0');
    return `${prefix}-${sequence}`;
  }
}
