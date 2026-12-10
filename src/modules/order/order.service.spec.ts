/* eslint-disable @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { OrderService } from './order.service';
import { PrismaService } from '@database/prisma/prisma.service';
import { TenantService } from '@modules/tenant/tenant.service';
import { DEFAULT_PRICING } from '@common/utils/order-calc.util';

describe('OrderService', () => {
  let service: OrderService;

  const tx = {
    customer_order: { create: jest.fn(), update: jest.fn() },
    transaction_order: { deleteMany: jest.fn() },
    master_product: { update: jest.fn() },
    stock_movement: { create: jest.fn() },
  };

  const mockPrisma = {
    master_product: { findMany: jest.fn() },
    customer_order: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    $transaction: jest.fn((cb: (t: typeof tx) => unknown) => cb(tx)),
  };

  const mockTenant = {
    getPricing: jest.fn().mockResolvedValue(DEFAULT_PRICING),
  };
  const user = { id: 10, tenant_id: 1 };

  const products = [
    {
      id: 1,
      name: 'Kopi Susu',
      master_price: [{ price: 20000 }],
      variants: [
        { id: 5, name: 'Large', price_delta: 5000, is_active: true },
        { id: 6, name: 'Jumbo', price_delta: 8000, is_active: false },
      ],
    },
    {
      id: 2,
      name: 'Roti Bakar',
      master_price: [{ price: 10000 }],
      variants: [],
    },
  ];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrderService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: TenantService, useValue: mockTenant },
      ],
    }).compile();

    service = module.get(OrderService);
    mockPrisma.master_product.findMany.mockResolvedValue(products);
    mockPrisma.customer_order.count.mockResolvedValue(0);
    tx.master_product.update.mockResolvedValue({ id: 1, stock: 9 });
    tx.customer_order.create.mockImplementation(({ data }) =>
      Promise.resolve({ id: 99, ...data }),
    );
    tx.customer_order.update.mockImplementation(({ data }) =>
      Promise.resolve({ id: 99, ...data }),
    );
  });

  afterEach(() => jest.clearAllMocks());

  describe('create', () => {
    it('membuat draft pending: hitung varian, service, PPN, pembulatan; stok tidak dipotong', async () => {
      const result: any = await service.create(user, {
        customer_name: 'Budi',
        type_order: 'dine-in',
        items: [
          { product_id: 1, variant_id: 5, qty: 2 }, // 2 × 25.000
          { product_id: 2, qty: 1, discount_percent: 10 }, // 10.000 - 1.000
        ],
      });

      // subtotal 59.000, service 5% 2.950, PPN 11% dari 61.950 = 6.815 → 68.765 → 68.800
      expect(result.status).toBe('pending');
      expect(result.payment_status).toBe('unpaid');
      expect(result.subtotal).toBe(59000);
      expect(result.discount_total).toBe(1000);
      expect(result.service_charge).toBe(2950);
      expect(result.tax_amount).toBe(6815);
      expect(result.payment_amount).toBe(68800);
      expect(result.rounding).toBe(35);
      expect(result.invoice).toMatch(/^INV-\d{8}-0001$/);
      expect(result.tenant_id).toBe(1);

      const lines = result.transaction_order.create;
      expect(lines[0]).toMatchObject({
        product_name: 'Kopi Susu',
        variant_name: 'Large',
        unit_price: 25000,
        total_price: 50000,
      });
      expect(tx.stock_movement.create).not.toHaveBeenCalled();
    });

    it('bayar di awal (tunai): lunas, langsung diproses, kembalian dihitung server, stok dipotong', async () => {
      const result: any = await service.create(user, {
        customer_name: 'Sari',
        type_order: 'takeaway',
        method_payment: 'cash',
        amount_paid: 50000,
        items: [{ product_id: 2, qty: 3 }],
      });

      // takeaway: tanpa service; 30.000 + PPN 3.300 = 33.300
      expect(result.status).toBe('processing');
      expect(result.payment_status).toBe('paid');
      expect(result.paid_at).toBeInstanceOf(Date);
      expect(result.payment_amount).toBe(33300);
      expect(result.change_amount).toBe(16700);
      expect(tx.master_product.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 2 },
          data: expect.objectContaining({ stock: { increment: -3 } }),
        }),
      );
      expect(tx.stock_movement.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          type: 'sale',
          qty_change: -3,
          customer_order_id: 99,
        }),
      });
    });

    it('diproses tanpa bayar (bayar di akhir): processing + unpaid, stok dipotong', async () => {
      const result: any = await service.create(user, {
        customer_name: 'Meja 4',
        type_order: 'dine-in',
        status: 'processing',
        items: [{ product_id: 2, qty: 1 }],
      });
      expect(result.status).toBe('processing');
      expect(result.payment_status).toBe('unpaid');
      expect(result.paid_at).toBeNull();
      expect(tx.stock_movement.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ type: 'sale', qty_change: -1 }),
      });
    });

    it('menolak bayar tunai kurang dari total', async () => {
      await expect(
        service.create(user, {
          customer_name: 'Sari',
          type_order: 'takeaway',
          method_payment: 'cash',
          amount_paid: 1000,
          items: [{ product_id: 2, qty: 1 }],
        }),
      ).rejects.toThrow('Nominal kurang dari total tagihan');
    });

    it('menolak produk yang tidak ada', async () => {
      await expect(
        service.create(user, {
          customer_name: 'X',
          type_order: 'takeaway',
          items: [{ product_id: 404, qty: 1 }],
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('menolak varian nonaktif', async () => {
      await expect(
        service.create(user, {
          customer_name: 'X',
          type_order: 'takeaway',
          items: [{ product_id: 1, variant_id: 6, qty: 1 }],
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('menolak produk tanpa harga', async () => {
      mockPrisma.master_product.findMany.mockResolvedValue([
        { id: 3, name: 'Tanpa Harga', master_price: [], variants: [] },
      ]);
      await expect(
        service.create(user, {
          customer_name: 'X',
          type_order: 'takeaway',
          items: [{ product_id: 3, qty: 1 }],
        }),
      ).rejects.toThrow('belum memiliki harga aktif');
    });
  });

  describe('findAll', () => {
    it('menerapkan filter tenant, status, rentang tanggal & pencarian', async () => {
      mockPrisma.customer_order.findMany.mockResolvedValue([]);
      await service.findAll(1, {
        status: 'paid',
        from: '2026-11-01',
        to: '2026-11-07',
        search: 'INV',
        method_payment: 'qris',
      });
      const args = mockPrisma.customer_order.findMany.mock.calls[0][0];
      expect(args.where.tenant_id).toBe(1);
      expect(args.where.status).toBe('paid');
      expect(args.where.method_payment).toBe('qris');
      expect(args.where.created_at.gte).toBeInstanceOf(Date);
      expect(args.where.created_at.lte).toBeInstanceOf(Date);
      expect(args.where.OR).toHaveLength(3);
      expect(args.take).toBe(500);
    });
  });

  describe('findOne', () => {
    it('melempar NotFound bila order tidak ada di tenant', async () => {
      mockPrisma.customer_order.findFirst.mockResolvedValue(null);
      await expect(service.findOne(1, 5)).rejects.toThrow(NotFoundException);
    });
  });

  describe('status & pembayaran', () => {
    const pendingOrder = {
      id: 99,
      tenant_id: 1,
      status: 'pending',
      payment_status: 'unpaid',
      type_order: 'takeaway',
      payment_amount: 33300,
      transaction_order: [
        { product_id: 2, qty: 3, unit_price: 10000, discount_percent: 0 },
      ],
    };
    const openBill = { ...pendingOrder, status: 'processing' };
    const paidProcessing = { ...openBill, payment_status: 'paid' };

    it('pending → processing (diproses sebelum bayar) memotong stok', async () => {
      mockPrisma.customer_order.findFirst.mockResolvedValue(pendingOrder);
      await service.updateStatus(user, 99, { status: 'processing' });
      expect(tx.stock_movement.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ type: 'sale', qty_change: -3 }),
      });
    });

    it('menolak completed bila belum lunas', async () => {
      mockPrisma.customer_order.findFirst.mockResolvedValue(openBill);
      await expect(
        service.updateStatus(user, 99, { status: 'completed' }),
      ).rejects.toThrow('Pesanan belum dibayar');
    });

    it('processing + lunas → completed tidak mengubah stok', async () => {
      mockPrisma.customer_order.findFirst.mockResolvedValue(paidProcessing);
      await service.updateStatus(user, 99, { status: 'completed' });
      expect(tx.stock_movement.create).not.toHaveBeenCalled();
    });

    it('processing → cancelled mengembalikan stok', async () => {
      mockPrisma.customer_order.findFirst.mockResolvedValue(openBill);
      await service.updateStatus(user, 99, { status: 'cancelled' });
      expect(tx.stock_movement.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ type: 'cancel', qty_change: 3 }),
      });
    });

    it('pending → cancelled tanpa pergerakan stok', async () => {
      mockPrisma.customer_order.findFirst.mockResolvedValue(pendingOrder);
      await service.updateStatus(user, 99, { status: 'cancelled' });
      expect(tx.stock_movement.create).not.toHaveBeenCalled();
    });

    it('pesanan diproses tidak bisa ditahan kembali', async () => {
      mockPrisma.customer_order.findFirst.mockResolvedValue(openBill);
      await expect(
        service.updateStatus(user, 99, { status: 'pending' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('pesanan cancelled tidak dapat diaktifkan lagi', async () => {
      mockPrisma.customer_order.findFirst.mockResolvedValue({
        ...pendingOrder,
        status: 'cancelled',
      });
      await expect(
        service.updateStatus(user, 99, { status: 'processing' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('bayar di awal pesanan ditahan: lunas + mulai diproses + stok dipotong', async () => {
      mockPrisma.customer_order.findFirst.mockResolvedValue(pendingOrder);
      const result: any = await service.updatePayment(user, 99, {
        method_payment: 'cash',
        amount_paid: 40000,
      });
      expect(result.status).toBe('processing');
      expect(result.payment_status).toBe('paid');
      expect(result.paid_at).toBeInstanceOf(Date);
      expect(result.change_amount).toBe(6700);
      expect(tx.stock_movement.create).toHaveBeenCalled();
    });

    it('bayar di akhir (open bill): lunas, status tetap processing, stok tidak dipotong lagi', async () => {
      mockPrisma.customer_order.findFirst.mockResolvedValue(openBill);
      const result: any = await service.updatePayment(user, 99, {
        method_payment: 'qris',
      });
      expect(result.status).toBe('processing');
      expect(result.payment_status).toBe('paid');
      expect(result.amount_paid).toBe(33300);
      expect(result.change_amount).toBe(0);
      expect(tx.stock_movement.create).not.toHaveBeenCalled();
    });

    it('ubah rincian pembayaran pesanan lunas tidak mengubah paid_at', async () => {
      mockPrisma.customer_order.findFirst.mockResolvedValue(paidProcessing);
      const result: any = await service.updatePayment(user, 99, {
        method_payment: 'transfer',
      });
      expect(result.paid_at).toBeUndefined();
    });

    it('updatePayment ditolak untuk pesanan cancelled', async () => {
      mockPrisma.customer_order.findFirst.mockResolvedValue({
        ...pendingOrder,
        status: 'cancelled',
      });
      await expect(
        service.updatePayment(user, 99, { method_payment: 'cash' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('updateDetails & replaceItems', () => {
    const order = {
      id: 99,
      tenant_id: 1,
      status: 'pending',
      payment_status: 'unpaid',
      type_order: 'takeaway',
      payment_amount: 11100,
      transaction_order: [
        { product_id: 2, qty: 1, unit_price: 10000, discount_percent: 0 },
      ],
    };

    it('ubah tipe ke dine-in menghitung ulang service', async () => {
      mockPrisma.customer_order.findFirst.mockResolvedValue(order);
      mockPrisma.customer_order.update.mockImplementation(({ data }) =>
        Promise.resolve(data),
      );
      const result: any = await service.updateDetails(user, 99, {
        type_order: 'dine-in',
        table_number: '4',
        pax: 2,
      });
      expect(result.service_charge).toBe(500);
      expect(result.table_number).toBe('4');
    });

    it('tipe order tidak bisa diubah setelah dibayar', async () => {
      mockPrisma.customer_order.findFirst.mockResolvedValue({
        ...order,
        status: 'processing',
        payment_status: 'paid',
      });
      await expect(
        service.updateDetails(user, 99, { type_order: 'dine-in' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('replaceItems mengganti item dan total pesanan pending', async () => {
      mockPrisma.customer_order.findFirst.mockResolvedValue(order);
      const result: any = await service.replaceItems(user, 99, {
        items: [{ product_id: 2, qty: 2 }],
      });
      expect(tx.transaction_order.deleteMany).toHaveBeenCalledWith({
        where: { customer_order_id: 99 },
      });
      expect(result.subtotal).toBe(20000);
    });

    it('replaceItems pada open bill (diproses, belum bayar) menyesuaikan stok', async () => {
      mockPrisma.customer_order.findFirst.mockResolvedValue({
        ...order,
        status: 'processing',
      });
      await service.replaceItems(user, 99, {
        items: [{ product_id: 2, qty: 3 }],
      });
      const movements = tx.stock_movement.create.mock.calls.map(
        (c) => c[0].data,
      );
      expect(movements).toEqual([
        expect.objectContaining({ type: 'cancel', qty_change: 1 }),
        expect.objectContaining({ type: 'sale', qty_change: -3 }),
      ]);
    });

    it('replaceItems ditolak untuk pesanan yang sudah dibayar', async () => {
      mockPrisma.customer_order.findFirst.mockResolvedValue({
        ...order,
        status: 'processing',
        payment_status: 'paid',
      });
      await expect(
        service.replaceItems(user, 99, { items: [{ product_id: 2, qty: 1 }] }),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
