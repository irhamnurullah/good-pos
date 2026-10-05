import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@database/prisma/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { QueryOrderDto } from './dto/query-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { UpdateOrderPaymentDto } from './dto/update-order-payment.dto';
import { formatDate, startDate, endDate } from '@common/utils/date-format';

@Injectable()
export class OrderService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateOrderDto) {
    // 1. Ambil semua product unik dari items untuk query harga
    const productIds = Array.from(new Set(dto.items.map((i) => i.product_id)));

    const products = await this.prisma.master_product.findMany({
      where: {
        id: { in: productIds },
      },
      include: {
        master_price: {
          orderBy: { created_at: 'desc' },
          take: 1,
        },
      },
    });

    const productMap = new Map<number, { name: string; price: number }>();
    for (const p of products) {
      const latestPrice = p.master_price[0]?.price;
      if (latestPrice === undefined || latestPrice === null) {
        throw new BadRequestException(
          `Produk ${p.name} belum memiliki harga aktif`,
        );
      }
      productMap.set(p.id, { name: p.name, price: latestPrice });
    }

    // Validasi semua items terdaftar di database
    for (const item of dto.items) {
      if (!productMap.has(item.product_id)) {
        throw new NotFoundException(
          `Produk dengan ID ${item.product_id} tidak ditemukan`,
        );
      }
    }

    // 2. Hitung total_price per item dan payment_amount keseluruhan
    const itemsData = dto.items.map((item) => {
      const { price } = productMap.get(item.product_id)!;
      const discountPercent = item.discount_percent ?? 0;
      const originalTotal = item.qty * price;
      const discountAmount = Math.round(
        (originalTotal * discountPercent) / 100,
      );
      const total_price = Math.max(0, originalTotal - discountAmount);

      return {
        product_id: item.product_id,
        qty: item.qty,
        total_price,
        discount_percent: discountPercent,
        notes: item.notes,
      };
    });

    const payment_amount = itemsData.reduce(
      (sum, item) => sum + item.total_price,
      0,
    );

    // Tentukan status order: default 'pending' (draft), atau 'paid' jika ditentukan/disertai pembayaran
    const status = dto.status || (dto.method_payment ? 'paid' : 'pending');

    // 3. Generate invoice number (format: INV-YYYYMMDD-XXXX)
    const invoice = await this.generateInvoiceNumber();

    // 4. Prisma $transaction untuk membuat order + items secara atomik
    return this.prisma.$transaction(async (tx) => {
      return tx.customer_order.create({
        data: {
          customer_name: dto.customer_name,
          type_order: dto.type_order,
          table_number: dto.table_number,
          notes: dto.notes,
          status,
          method_payment: dto.method_payment,
          payment_amount,
          amount_paid: dto.amount_paid,
          change_amount: dto.change_amount,
          bank_name: dto.bank_name,
          invoice,
          user_id: userId,
          transaction_order: {
            create: itemsData,
          },
        },
        include: {
          transaction_order: {
            include: {
              master_product: true,
            },
          },
          master_user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });
    });
  }

  async findAll(query?: QueryOrderDto) {
    const where: any = {};

    if (query?.status) {
      where.status = query.status;
    }

    if (query?.date) {
      where.created_at = {
        gte: startDate(query.date),
        lte: endDate(query.date),
      };
    }

    return this.prisma.customer_order.findMany({
      where,
      orderBy: { created_at: 'desc' },
      include: {
        transaction_order: {
          include: {
            master_product: true,
          },
        },
      },
    });
  }

  async findOne(id: number) {
    const order = await this.prisma.customer_order.findUnique({
      where: { id },
      include: {
        transaction_order: {
          include: {
            master_product: {
              include: {
                master_price: {
                  orderBy: { created_at: 'desc' },
                  take: 1,
                },
              },
            },
          },
        },
        master_user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!order) {
      throw new NotFoundException(`Order dengan ID ${id} tidak ditemukan`);
    }

    return order;
  }

  async updateStatus(id: number, dto: UpdateOrderStatusDto) {
    await this.findOne(id);

    return this.prisma.customer_order.update({
      where: { id },
      data: { status: dto.status },
    });
  }

  async updatePayment(id: number, dto: UpdateOrderPaymentDto) {
    const order = await this.findOne(id);

    if (order.status !== 'paid') {
      throw new BadRequestException(
        'Metode pembayaran hanya dapat diupdate jika status pesanan adalah "paid"',
      );
    }

    return this.prisma.customer_order.update({
      where: { id },
      data: {
        method_payment: dto.method_payment,
        amount_paid: dto.amount_paid,
        change_amount: dto.change_amount,
        bank_name: dto.bank_name,
      },
    });
  }

  private async generateInvoiceNumber(): Promise<string> {
    const datePart = formatDate(new Date()).replace(/-/g, '');
    const prefix = `INV-${datePart}`;

    const countToday = await this.prisma.customer_order.count({
      where: {
        invoice: {
          startsWith: prefix,
        },
      },
    });

    const sequence = String(countToday + 1).padStart(4, '0');
    return `${prefix}-${sequence}`;
  }
}
