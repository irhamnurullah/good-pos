import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { CategoryService } from './category.service';
import { PrismaService } from '@database/prisma/prisma.service';

describe('CategoryService', () => {
  let service: CategoryService;
  const mockPrisma = {
    master_category: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    master_product: { count: jest.fn() },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoryService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get(CategoryService);
  });

  afterEach(() => jest.clearAllMocks());

  it('findAll mengembalikan product_count', async () => {
    mockPrisma.master_category.findMany.mockResolvedValue([
      { id: 1, name: 'Kopi', _count: { master_product: 3 } },
    ]);
    const result = await service.findAll(1);
    expect(result).toEqual([{ id: 1, name: 'Kopi', product_count: 3 }]);
    expect(mockPrisma.master_category.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { tenant_id: 1 } }),
    );
  });

  it('create menolak nama duplikat', async () => {
    mockPrisma.master_category.findFirst.mockResolvedValue({ id: 2 });
    await expect(service.create(1, { name: 'Kopi' })).rejects.toThrow(
      ConflictException,
    );
  });

  it('create menyimpan kategori baru', async () => {
    mockPrisma.master_category.findFirst.mockResolvedValue(null);
    mockPrisma.master_category.create.mockResolvedValue({
      id: 3,
      name: 'Snack',
    });
    await expect(service.create(1, { name: 'Snack' })).resolves.toEqual({
      id: 3,
      name: 'Snack',
    });
  });

  it('update melempar NotFound untuk kategori tenant lain', async () => {
    mockPrisma.master_category.findFirst.mockResolvedValue(null);
    await expect(service.update(1, 9, { name: 'X' })).rejects.toThrow(
      NotFoundException,
    );
  });

  it('remove ditolak bila masih dipakai produk', async () => {
    mockPrisma.master_category.findFirst.mockResolvedValue({ id: 1 });
    mockPrisma.master_product.count.mockResolvedValue(2);
    await expect(service.remove(1, 1)).rejects.toThrow(BadRequestException);
  });

  it('remove menghapus kategori kosong', async () => {
    mockPrisma.master_category.findFirst.mockResolvedValue({ id: 1 });
    mockPrisma.master_product.count.mockResolvedValue(0);
    mockPrisma.master_category.delete.mockResolvedValue({ id: 1 });
    await expect(service.remove(1, 1)).resolves.toEqual({ id: 1 });
  });
});
