import { Test, TestingModule } from '@nestjs/testing';
import { OrderService } from './order.service';
import { PrismaService } from '@database/prisma/prisma.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';

describe('OrderService', () => {
  let service: OrderService;
  let prisma: PrismaService;

  const mockPrisma = {
    master_product: {
      findMany: jest.fn(),
    },
    customer_order: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrderService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<OrderService>(OrderService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createDto = {
      customer_name: 'Budi Santoso',
      type_order: 'dine-in',
      notes: 'Dekat jendela',
      items: [
        { product_id: 1, qty: 2, notes: 'Less sugar' },
        { product_id: 2, qty: 1 },
      ],
    };

    it('should create order and items inside a transaction successfully', async () => {
      mockPrisma.master_product.findMany.mockResolvedValue([
        { id: 1, name: 'Kopi Susu', master_price: [{ price: 15000 }] },
        { id: 2, name: 'Roti Bakar', master_price: [{ price: 10000 }] },
      ]);
      mockPrisma.customer_order.count.mockResolvedValue(0);

      const expectedResult = {
        id: 1,
        customer_name: 'Budi Santoso',
        invoice: 'INV-20260909-0001',
        payment_amount: 40000,
      };

      mockPrisma.$transaction.mockImplementation(async (callback) => {
        const mockTx = {
          customer_order: {
            create: jest.fn().mockImplementation((args) => {
              expect(args.data.status).toBe('pending');
              expect(
                args.data.transaction_order.create[0].discount_percent,
              ).toBe(0);
              return Promise.resolve(expectedResult);
            }),
          },
        };
        return callback(mockTx);
      });

      const result = await service.create(1, createDto);

      expect(mockPrisma.master_product.findMany).toHaveBeenCalled();
      expect(mockPrisma.$transaction).toHaveBeenCalled();
      expect(result).toEqual(expectedResult);
    });

    it('should calculate discount and set status to paid when payment details provided', async () => {
      mockPrisma.master_product.findMany.mockResolvedValue([
        { id: 1, name: 'Kopi Susu', master_price: [{ price: 20000 }] },
      ]);
      mockPrisma.customer_order.count.mockResolvedValue(0);

      const paidDto = {
        customer_name: 'Budi Santoso',
        type_order: 'dine-in',
        table_number: '04',
        method_payment: 'cash',
        amount_paid: 50000,
        change_amount: 14000,
        items: [{ product_id: 1, qty: 2, discount_percent: 10 }],
      };

      let createdData: any = null;
      mockPrisma.$transaction.mockImplementation(async (callback) => {
        const mockTx = {
          customer_order: {
            create: jest.fn().mockImplementation((args) => {
              createdData = args.data;
              return Promise.resolve({ id: 2, ...args.data });
            }),
          },
        };
        return callback(mockTx);
      });

      await service.create(1, paidDto);

      expect(createdData).toBeDefined();
      expect(createdData.status).toBe('paid');
      expect(createdData.method_payment).toBe('cash');
      expect(createdData.table_number).toBe('04');
      // 2 * 20000 = 40000. Diskon 10% = 4000. Total = 36000.
      expect(createdData.payment_amount).toBe(36000);
      expect(createdData.amount_paid).toBe(50000);
      expect(createdData.change_amount).toBe(14000);
      expect(createdData.transaction_order.create[0].discount_percent).toBe(10);
      expect(createdData.transaction_order.create[0].total_price).toBe(36000);
    });

    it('should throw NotFoundException if a product is not found in database', async () => {
      mockPrisma.master_product.findMany.mockResolvedValue([
        { id: 1, name: 'Kopi Susu', master_price: [{ price: 15000 }] },
      ]);

      await expect(service.create(1, createDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException if a product has no active price', async () => {
      mockPrisma.master_product.findMany.mockResolvedValue([
        { id: 1, name: 'Kopi Susu', master_price: [] },
        { id: 2, name: 'Roti Bakar', master_price: [{ price: 10000 }] },
      ]);

      await expect(service.create(1, createDto)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('findAll', () => {
    it('should return all orders without filter', async () => {
      const orders = [{ id: 1, customer_name: 'Budi', status: 'pending' }];
      mockPrisma.customer_order.findMany.mockResolvedValue(orders);

      const result = await service.findAll();

      expect(mockPrisma.customer_order.findMany).toHaveBeenCalledWith({
        where: {},
        orderBy: { created_at: 'desc' },
        include: {
          transaction_order: {
            include: {
              master_product: true,
            },
          },
        },
      });
      expect(result).toEqual(orders);
    });

    it('should apply status and date filter', async () => {
      mockPrisma.customer_order.findMany.mockResolvedValue([]);

      await service.findAll({ status: 'completed', date: '2026-09-09' });

      expect(mockPrisma.customer_order.findMany).toHaveBeenCalledWith({
        where: {
          status: 'completed',
          created_at: {
            gte: expect.any(Date),
            lte: expect.any(Date),
          },
        },
        orderBy: { created_at: 'desc' },
        include: {
          transaction_order: {
            include: {
              master_product: true,
            },
          },
        },
      });
    });
  });

  describe('findOne', () => {
    it('should return order if found', async () => {
      const order = { id: 1, customer_name: 'Budi' };
      mockPrisma.customer_order.findUnique.mockResolvedValue(order);

      const result = await service.findOne(1);

      expect(mockPrisma.customer_order.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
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
      expect(result).toEqual(order);
    });

    it('should throw NotFoundException if order not found', async () => {
      mockPrisma.customer_order.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateStatus', () => {
    it('should update status if order exists', async () => {
      mockPrisma.customer_order.findUnique.mockResolvedValue({ id: 1 });
      const updated = { id: 1, status: 'paid' };
      mockPrisma.customer_order.update.mockResolvedValue(updated);

      const result = await service.updateStatus(1, { status: 'paid' });

      expect(mockPrisma.customer_order.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { status: 'paid' },
      });
      expect(result).toEqual(updated);
    });
  });

  describe('updatePayment', () => {
    it('should update payment method and extra fields if status is paid', async () => {
      mockPrisma.customer_order.findUnique.mockResolvedValue({
        id: 1,
        status: 'paid',
      });
      const updated = {
        id: 1,
        method_payment: 'qris',
        amount_paid: 50000,
        change_amount: 0,
        bank_name: undefined,
      };
      mockPrisma.customer_order.update.mockResolvedValue(updated);

      const result = await service.updatePayment(1, {
        method_payment: 'qris',
        amount_paid: 50000,
        change_amount: 0,
      });

      expect(mockPrisma.customer_order.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: {
          method_payment: 'qris',
          amount_paid: 50000,
          change_amount: 0,
          bank_name: undefined,
        },
      });
      expect(result).toEqual(updated);
    });

    it('should throw BadRequestException if status is not paid', async () => {
      mockPrisma.customer_order.findUnique.mockResolvedValue({
        id: 1,
        status: 'pending',
      });

      await expect(
        service.updatePayment(1, { method_payment: 'qris' }),
      ).rejects.toThrow(BadRequestException);
      expect(mockPrisma.customer_order.update).not.toHaveBeenCalled();
    });
  });
});
