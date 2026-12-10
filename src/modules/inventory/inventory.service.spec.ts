/* eslint-disable @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { InventoryService, stockStatus } from './inventory.service';
import { PrismaService } from '@database/prisma/prisma.service';

describe('InventoryService', () => {
  let service: InventoryService;
  const tx = {
    master_product: { update: jest.fn() },
    stock_movement: { create: jest.fn() },
  };
  const mockPrisma = {
    master_product: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    stock_movement: { findMany: jest.fn() },
    $transaction: jest.fn((cb: (t: typeof tx) => unknown) => cb(tx)),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InventoryService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get(InventoryService);
  });

  afterEach(() => jest.clearAllMocks());

  it('stockStatus: habis, menipis, aman', () => {
    expect(stockStatus(0, 5)).toBe('out');
    expect(stockStatus(4, 5)).toBe('low');
    expect(stockStatus(5, 5)).toBe('safe');
  });

  it('findAll memberi ringkasan & filter stok menipis', async () => {
    const kopi = { id: 1, name: 'Kopi' };
    mockPrisma.master_product.findMany.mockResolvedValue([
      {
        id: 1,
        stock: 64,
        low_stock_threshold: 5,
        category_id: 1,
        master_category: kopi,
      },
      {
        id: 2,
        stock: 3,
        low_stock_threshold: 5,
        category_id: 1,
        master_category: kopi,
      },
      {
        id: 3,
        stock: 0,
        low_stock_threshold: 5,
        category_id: 2,
        master_category: { id: 2, name: 'Snack' },
      },
    ]);
    const result = await service.findAll(1, { low_only: true });
    expect(result.items.map((i) => i.id)).toEqual([2, 3]);
    expect(result.summary).toEqual({
      total: 3,
      low_count: 1,
      out_count: 1,
      categories: [
        { id: 1, name: 'Kopi', count: 2 },
        { id: 2, name: 'Snack', count: 1 },
      ],
    });
  });

  it('adjust mode set mencatat selisih sebagai adjust', async () => {
    mockPrisma.master_product.findFirst.mockResolvedValue({
      id: 1,
      stock: 10,
      low_stock_threshold: 5,
    });
    tx.master_product.update.mockResolvedValue({ id: 1, stock: 4 });
    const result = await service.adjust(1, 7, 1, {
      mode: 'set',
      qty: 4,
      note: 'Opname',
    });
    expect(tx.stock_movement.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        type: 'adjust',
        qty_change: -6,
        stock_after: 4,
        user_id: 7,
      }),
    });
    expect(result).toEqual({ id: 1, stock: 4, stock_status: 'low' });
  });

  it('adjust mode add positif dicatat sebagai restock', async () => {
    mockPrisma.master_product.findFirst.mockResolvedValue({
      id: 1,
      stock: 2,
      low_stock_threshold: 5,
    });
    tx.master_product.update.mockResolvedValue({ id: 1, stock: 22 });
    await service.adjust(1, 7, 1, { mode: 'add', qty: 20 });
    expect(tx.stock_movement.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ type: 'restock', qty_change: 20 }),
    });
  });

  it('adjust menolak stok negatif & tanpa perubahan', async () => {
    mockPrisma.master_product.findFirst.mockResolvedValue({
      id: 1,
      stock: 2,
      low_stock_threshold: 5,
    });
    await expect(
      service.adjust(1, 7, 1, { mode: 'add', qty: -5 }),
    ).rejects.toThrow(BadRequestException);
    await expect(
      service.adjust(1, 7, 1, { mode: 'set', qty: 2 }),
    ).rejects.toThrow(BadRequestException);
  });

  it('NotFound untuk produk tenant lain', async () => {
    mockPrisma.master_product.findFirst.mockResolvedValue(null);
    await expect(service.movements(1, 99)).rejects.toThrow(NotFoundException);
  });
});
