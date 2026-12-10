/* eslint-disable @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ProductService } from './product.service';
import { PrismaService } from '@database/prisma/prisma.service';

describe('ProductService', () => {
  let service: ProductService;

  const tx = {
    master_product_variant: {
      findMany: jest.fn(),
      deleteMany: jest.fn(),
      update: jest.fn(),
      create: jest.fn(),
    },
    master_product: { update: jest.fn() },
  };

  const mockPrisma = {
    master_product: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      delete: jest.fn(),
    },
    master_category: { findFirst: jest.fn() },
    master_price: { create: jest.fn() },
    $transaction: jest.fn((cb: (t: typeof tx) => unknown) => cb(tx)),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get(ProductService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('create', () => {
    it('membuat produk dengan tenant, harga awal dan varian', async () => {
      mockPrisma.master_category.findFirst.mockResolvedValue({ id: 3 });
      mockPrisma.master_product.create.mockResolvedValue({ id: 1 });

      await service.create(1, {
        name: 'Kopi Susu',
        category_id: 3,
        price: 22000,
        variants: [{ name: 'Regular' }, { name: 'Large', price_delta: 5000 }],
      });

      const { data } = mockPrisma.master_product.create.mock.calls[0][0];
      expect(data.tenant_id).toBe(1);
      expect(data.category_id).toBe(3);
      expect(data.master_price).toEqual({ create: { price: 22000 } });
      expect(data.variants.create).toEqual([
        { name: 'Regular', price_delta: 0, is_active: true, sort_order: 0 },
        { name: 'Large', price_delta: 5000, is_active: true, sort_order: 1 },
      ]);
    });

    it('menolak kategori milik tenant lain', async () => {
      mockPrisma.master_category.findFirst.mockResolvedValue(null);
      await expect(
        service.create(1, { name: 'X', category_id: 99, price: 1000 }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('findAll', () => {
    it('filter tenant, pencarian nama/SKU, kategori dan aktif', async () => {
      mockPrisma.master_product.findMany.mockResolvedValue([]);
      await service.findAll(1, {
        search: 'kopi',
        category_id: 3,
        active_only: true,
      });
      const { where } = mockPrisma.master_product.findMany.mock.calls[0][0];
      expect(where).toEqual({
        tenant_id: 1,
        OR: [{ name: { contains: 'kopi' } }, { sku: { contains: 'kopi' } }],
        category_id: 3,
        is_active: true,
      });
    });
  });

  describe('findOne', () => {
    it('NotFound bila produk bukan milik tenant', async () => {
      mockPrisma.master_product.findFirst.mockResolvedValue(null);
      await expect(service.findOne(1, 9)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('sinkron varian: ubah yang ada, tambah baru, hapus yang tidak dikirim', async () => {
      mockPrisma.master_product.findFirst.mockResolvedValue({ id: 1 });
      tx.master_product_variant.findMany.mockResolvedValue([
        { id: 5 },
        { id: 6 },
      ]);
      tx.master_product.update.mockResolvedValue({ id: 1 });

      await service.update(1, 1, {
        name: 'Kopi Baru',
        variants: [
          { id: 5, name: 'Regular' },
          { name: 'Jumbo', price_delta: 8000 },
        ],
      });

      expect(tx.master_product_variant.deleteMany).toHaveBeenCalledWith({
        where: { product_id: 1, id: { notIn: [5] } },
      });
      expect(tx.master_product_variant.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 5 } }),
      );
      expect(tx.master_product_variant.create).toHaveBeenCalledWith({
        data: {
          name: 'Jumbo',
          price_delta: 8000,
          is_active: true,
          sort_order: 1,
          product_id: 1,
        },
      });
      expect(tx.master_product.update.mock.calls[0][0].data.name).toBe(
        'Kopi Baru',
      );
    });

    it('menolak id varian milik produk lain', async () => {
      mockPrisma.master_product.findFirst.mockResolvedValue({ id: 1 });
      tx.master_product_variant.findMany.mockResolvedValue([{ id: 5 }]);
      await expect(
        service.update(1, 1, { variants: [{ id: 77, name: 'X' }] }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('remove & setPrice', () => {
    it('remove menghapus produk tenant', async () => {
      mockPrisma.master_product.findFirst.mockResolvedValue({ id: 1 });
      mockPrisma.master_product.delete.mockResolvedValue({ id: 1 });
      await expect(service.remove(1, 1)).resolves.toEqual({ id: 1 });
    });

    it('setPrice menambah riwayat harga', async () => {
      mockPrisma.master_product.findFirst.mockResolvedValue({ id: 1 });
      mockPrisma.master_price.create.mockResolvedValue({ id: 8, price: 30000 });
      await service.setPrice(1, 1, { price: 30000 });
      expect(mockPrisma.master_price.create).toHaveBeenCalledWith({
        data: { product_id: 1, price: 30000 },
      });
    });
  });
});
