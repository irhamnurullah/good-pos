import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@database/prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoryService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(tenantId: number) {
    const categories = await this.prisma.master_category.findMany({
      where: { tenant_id: tenantId },
      orderBy: [{ sort_order: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { master_product: true } } },
    });

    return categories.map(({ _count, ...c }) => ({
      ...c,
      product_count: _count.master_product,
    }));
  }

  async create(tenantId: number, dto: CreateCategoryDto) {
    await this.ensureUniqueName(tenantId, dto.name);
    return this.prisma.master_category.create({
      data: {
        tenant_id: tenantId,
        name: dto.name,
        sort_order: dto.sort_order ?? 0,
      },
    });
  }

  async update(tenantId: number, id: number, dto: UpdateCategoryDto) {
    await this.findOwned(tenantId, id);
    if (dto.name) await this.ensureUniqueName(tenantId, dto.name, id);

    return this.prisma.master_category.update({
      where: { id },
      data: { ...dto, updated_at: new Date() },
    });
  }

  async remove(tenantId: number, id: number) {
    await this.findOwned(tenantId, id);

    const used = await this.prisma.master_product.count({
      where: { category_id: id },
    });
    if (used > 0) {
      throw new BadRequestException(
        `Kategori masih dipakai oleh ${used} produk. Pindahkan produk terlebih dahulu.`,
      );
    }

    return this.prisma.master_category.delete({ where: { id } });
  }

  async findOwned(tenantId: number, id: number) {
    const category = await this.prisma.master_category.findFirst({
      where: { id, tenant_id: tenantId },
    });
    if (!category) {
      throw new NotFoundException(`Kategori dengan ID ${id} tidak ditemukan`);
    }
    return category;
  }

  private async ensureUniqueName(
    tenantId: number,
    name: string,
    exceptId?: number,
  ) {
    const existing = await this.prisma.master_category.findFirst({
      where: {
        tenant_id: tenantId,
        name,
        ...(exceptId ? { NOT: { id: exceptId } } : {}),
      },
    });
    if (existing) {
      throw new ConflictException(`Kategori "${name}" sudah ada`);
    }
  }
}
