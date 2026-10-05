import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@database/prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { CreatePriceDto } from './dto/create-price.dto';
import { SearchProductDto } from './dto/search-product.dto';

@Injectable()
export class ProductService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateProductDto) {
    return this.prisma.master_product.create({
      data: {
        name: dto.name,
        sku: dto.sku,
        description: dto.description,
        category: dto.category,
        stock: dto.stock ?? 0,
        is_active: dto.is_active ?? true,
        image_url: dto.image_url,
        master_price: {
          create: {
            price: dto.price,
          },
        },
      },
      include: {
        master_price: {
          orderBy: { created_at: 'desc' },
          take: 1,
        },
      },
    });
  }

  async findAll(filter?: SearchProductDto) {
    const where: any = {};

    if (filter?.search) {
      where.name = {
        contains: filter.search,
      };
    }

    if (filter?.category) {
      where.category = {
        equals: filter.category,
      };
    }

    return this.prisma.master_product.findMany({
      where,
      include: {
        master_price: {
          orderBy: { created_at: 'desc' },
          take: 1,
        },
      },
    });
  }

  async findOne(id: number) {
    const product = await this.prisma.master_product.findUnique({
      where: { id },
      include: {
        master_price: {
          orderBy: { created_at: 'desc' },
        },
      },
    });

    if (!product) {
      throw new NotFoundException(`Product dengan ID ${id} tidak ditemukan`);
    }

    return product;
  }

  async update(id: number, dto: UpdateProductDto) {
    await this.findOne(id);

    return this.prisma.master_product.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    return this.prisma.master_product.delete({
      where: { id },
    });
  }

  async setPrice(productId: number, dto: CreatePriceDto) {
    await this.findOne(productId);

    return this.prisma.master_price.create({
      data: {
        product_id: productId,
        price: dto.price,
      },
    });
  }
}
