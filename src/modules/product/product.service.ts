import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@database/prisma/prisma.service';
import { Prisma } from '../../../generated/prisma/client';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { CreatePriceDto } from './dto/create-price.dto';
import { SearchProductDto } from './dto/search-product.dto';
import { ProductVariantDto } from './dto/product-variant.dto';

export const PRODUCT_INCLUDE = {
  master_price: {
    orderBy: { created_at: 'desc' },
    take: 1,
  },
  master_category: { select: { id: true, name: true } },
  variants: { orderBy: [{ sort_order: 'asc' }, { id: 'asc' }] },
} satisfies Prisma.master_productInclude;

@Injectable()
export class ProductService {
  constructor(private readonly prisma: PrismaService) {}

  async create(tenantId: number, dto: CreateProductDto) {
    await this.ensureCategory(tenantId, dto.category_id);
    const { price, variants, ...data } = dto;

    return this.prisma.master_product.create({
      data: {
        ...data,
        tenant_id: tenantId,
        stock: dto.stock ?? 0,
        is_active: dto.is_active ?? true,
        master_price: { create: { price } },
        variants: variants?.length
          ? {
              create: variants.map((v, index) => ({
                name: v.name,
                price_delta: v.price_delta ?? 0,
                is_active: v.is_active ?? true,
                sort_order: index,
              })),
            }
          : undefined,
      },
      include: PRODUCT_INCLUDE,
    });
  }

  async findAll(tenantId: number, filter?: SearchProductDto) {
    const where: Prisma.master_productWhereInput = { tenant_id: tenantId };

    if (filter?.search) {
      where.OR = [
        { name: { contains: filter.search } },
        { sku: { contains: filter.search } },
      ];
    }
    if (filter?.category_id) where.category_id = filter.category_id;
    if (filter?.active_only) where.is_active = true;

    return this.prisma.master_product.findMany({
      where,
      orderBy: { name: 'asc' },
      include: PRODUCT_INCLUDE,
    });
  }

  async findOne(tenantId: number, id: number) {
    const product = await this.prisma.master_product.findFirst({
      where: { id, tenant_id: tenantId },
      include: {
        ...PRODUCT_INCLUDE,
        master_price: { orderBy: { created_at: 'desc' } },
      },
    });

    if (!product) {
      throw new NotFoundException(`Product dengan ID ${id} tidak ditemukan`);
    }

    return product;
  }

  async update(tenantId: number, id: number, dto: UpdateProductDto) {
    await this.findOne(tenantId, id);
    if (dto.category_id) await this.ensureCategory(tenantId, dto.category_id);

    const { variants, ...data } = dto;

    return this.prisma.$transaction(async (tx) => {
      if (variants) await this.syncVariants(tx, id, variants);

      return tx.master_product.update({
        where: { id },
        data: { ...data, updated_at: new Date() },
        include: PRODUCT_INCLUDE,
      });
    });
  }

  async remove(tenantId: number, id: number) {
    await this.findOne(tenantId, id);

    return this.prisma.master_product.delete({
      where: { id },
    });
  }

  async setPrice(tenantId: number, productId: number, dto: CreatePriceDto) {
    await this.findOne(tenantId, productId);

    return this.prisma.master_price.create({
      data: {
        product_id: productId,
        price: dto.price,
      },
    });
  }

  private async ensureCategory(tenantId: number, categoryId: number) {
    const category = await this.prisma.master_category.findFirst({
      where: { id: categoryId, tenant_id: tenantId },
    });
    if (!category) {
      throw new BadRequestException('Kategori tidak ditemukan');
    }
  }

  /** Samakan varian di DB dengan daftar dari client: ubah, tambah, hapus yang tidak dikirim. */
  private async syncVariants(
    tx: Prisma.TransactionClient,
    productId: number,
    variants: ProductVariantDto[],
  ) {
    const existing = await tx.master_product_variant.findMany({
      where: { product_id: productId },
      select: { id: true },
    });
    const existingIds = new Set(existing.map((v) => v.id));

    for (const v of variants) {
      if (v.id !== undefined && !existingIds.has(v.id)) {
        throw new BadRequestException(`Varian "${v.name}" tidak ditemukan`);
      }
    }

    const keepIds = variants
      .filter((v) => v.id !== undefined)
      .map((v) => v.id!);
    await tx.master_product_variant.deleteMany({
      where: { product_id: productId, id: { notIn: keepIds } },
    });

    for (const [index, v] of variants.entries()) {
      const data = {
        name: v.name,
        price_delta: v.price_delta ?? 0,
        is_active: v.is_active ?? true,
        sort_order: index,
      };
      if (v.id !== undefined) {
        await tx.master_product_variant.update({
          where: { id: v.id },
          data: { ...data, updated_at: new Date() },
        });
      } else {
        await tx.master_product_variant.create({
          data: { ...data, product_id: productId },
        });
      }
    }
  }
}
