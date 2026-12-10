/* eslint-disable @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { ReportService } from './report.service';
import { PrismaService } from '@database/prisma/prisma.service';

describe('ReportService', () => {
  let service: ReportService;
  const mockPrisma = { customer_order: { findMany: jest.fn() } };

  const order = (
    day: string,
    method: string,
    type: string,
    total: number,
    lines: [string, number, number][],
  ) => ({
    paid_at: new Date(`${day}T10:00:00`),
    type_order: type,
    method_payment: method,
    subtotal: total - 100,
    service_charge: 0,
    tax_amount: 100,
    rounding: 0,
    payment_amount: total,
    transaction_order: lines.map(([name, qty, price]) => ({
      product_name: name,
      variant_name: null,
      qty,
      total_price: price,
      master_product: { name },
    })),
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReportService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get(ReportService);
  });

  afterEach(() => jest.clearAllMocks());

  it('mengagregasi ringkasan, harian, metode, mode, dan produk', async () => {
    mockPrisma.customer_order.findMany.mockResolvedValue([
      order('2026-11-01', 'cash', 'dine-in', 30000, [['Kopi', 2, 29900]]),
      order('2026-11-02', 'qris', 'takeaway', 10000, [['Kopi', 1, 9900]]),
      order('2026-11-02', 'cash', 'dine-in', 20000, [['Roti', 1, 19900]]),
    ]);

    const r = await service.report(1, { from: '2026-11-01', to: '2026-11-03' });

    const where = mockPrisma.customer_order.findMany.mock.calls[0][0].where;
    expect(where.payment_status).toBe('paid');
    expect(where.status).toEqual({ not: 'cancelled' });
    expect(where.paid_at.gte).toBeInstanceOf(Date);
    expect(r.summary).toMatchObject({
      transactions: 3,
      total: 60000,
      items_sold: 4,
      average: 20000,
      tax: 300,
    });
    expect(r.daily.map((d) => [d.date, d.transactions])).toEqual([
      ['2026-11-01', 1],
      ['2026-11-02', 2],
      ['2026-11-03', 0],
    ]);
    expect(r.payment_methods[0]).toEqual({
      method: 'cash',
      count: 2,
      total: 50000,
    });
    expect(r.order_types).toContainEqual({
      type: 'takeaway',
      count: 1,
      total: 10000,
    });
    expect(r.products[0]).toEqual({ name: 'Kopi', qty: 3, total: 39800 });
  });

  it('menolak rentang terbalik', async () => {
    await expect(
      service.report(1, { from: '2026-11-05', to: '2026-11-01' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('dashboard menggabungkan hari ini, top produk 7 hari, & transaksi terakhir', async () => {
    mockPrisma.customer_order.findMany.mockResolvedValue([]);
    const d = await service.dashboard(1);
    expect(d.today.transactions).toBe(0);
    expect(d.top_products).toEqual([]);
    expect(d.recent_orders).toEqual([]);
  });
});
