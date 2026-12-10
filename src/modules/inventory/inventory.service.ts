import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@database/prisma/prisma.service';
import { AdjustStockDto } from './dto/adjust-stock.dto';
import { QueryInventoryDto } from './dto/query-inventory.dto';
import { applyStockChange } from './stock.util';

export type StockStatus = 'safe' | 'low' | 'out';

export function stockStatus(stock: number, threshold: number): StockStatus {
  if (stock <= 0) return 'out';
  if (stock < threshold) return 'low';
  return 'safe';
}

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(tenantId: number, query?: QueryInventoryDto) {
    const products = await this.prisma.master_product.findMany({
      where: {
        tenant_id: tenantId,
        ...(query?.search
          ? {
              OR: [
                { name: { contains: query.search } },
                { sku: { contains: query.search } },
              ],
            }
          : {}),
      },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        sku: true,
        stock: true,
        low_stock_threshold: true,
        is_active: true,
        image_url: true,
        category_id: true,
        master_category: { select: { id: true, name: true } },
      },
    });

    const withStatus = products.map((p) => ({
      ...p,
      stock_status: stockStatus(p.stock, p.low_stock_threshold),
    }));

    // Hitungan per kategori dari seluruh produk (sebelum filter kategori/menipis)
    const categoryCounts = new Map<
      number,
      { id: number; name: string; count: number }
    >();
    for (const p of withStatus) {
      if (!p.master_category) continue;
      const c = categoryCounts.get(p.master_category.id) ?? {
        id: p.master_category.id,
        name: p.master_category.name,
        count: 0,
      };
      c.count += 1;
      categoryCounts.set(c.id, c);
    }

    const items = withStatus.filter(
      (p) =>
        (!query?.category_id || p.category_id === query.category_id) &&
        (!query?.low_only || p.stock_status !== 'safe'),
    );

    return {
      items,
      summary: {
        total: withStatus.length,
        low_count: withStatus.filter((p) => p.stock_status === 'low').length,
        out_count: withStatus.filter((p) => p.stock_status === 'out').length,
        categories: Array.from(categoryCounts.values()),
      },
    };
  }

  async adjust(
    tenantId: number,
    userId: number,
    productId: number,
    dto: AdjustStockDto,
  ) {
    const product = await this.findProduct(tenantId, productId);

    const qtyChange = dto.mode === 'set' ? dto.qty - product.stock : dto.qty;
    if (dto.mode === 'set' && dto.qty < 0) {
      throw new BadRequestException('Stok tidak boleh negatif');
    }
    if (qtyChange === 0) {
      throw new BadRequestException('Tidak ada perubahan stok');
    }
    if (product.stock + qtyChange < 0) {
      throw new BadRequestException('Stok tidak boleh kurang dari 0');
    }

    return this.prisma.$transaction(async (tx) => {
      const stockAfter = await applyStockChange(tx, {
        product_id: productId,
        qty_change: qtyChange,
        type: dto.mode === 'add' && qtyChange > 0 ? 'restock' : 'adjust',
        note: dto.note,
        user_id: userId,
      });
      return {
        id: productId,
        stock: stockAfter,
        stock_status: stockStatus(stockAfter, product.low_stock_threshold),
      };
    });
  }

  async setThreshold(tenantId: number, productId: number, threshold: number) {
    await this.findProduct(tenantId, productId);
    return this.prisma.master_product.update({
      where: { id: productId },
      data: { low_stock_threshold: threshold, updated_at: new Date() },
      select: { id: true, low_stock_threshold: true },
    });
  }

  async movements(tenantId: number, productId: number, limit = 20) {
    await this.findProduct(tenantId, productId);
    return this.prisma.stock_movement.findMany({
      where: { product_id: productId },
      orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
      take: Math.min(Math.max(limit, 1), 100),
      include: {
        master_user: { select: { id: true, name: true } },
        customer_order: { select: { id: true, invoice: true } },
      },
    });
  }

  private async findProduct(tenantId: number, productId: number) {
    const product = await this.prisma.master_product.findFirst({
      where: { id: productId, tenant_id: tenantId },
      select: { id: true, stock: true, low_stock_threshold: true },
    });
    if (!product) {
      throw new NotFoundException(
        `Produk dengan ID ${productId} tidak ditemukan`,
      );
    }
    return product;
  }
}
