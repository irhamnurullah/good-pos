import { BadRequestException, Injectable } from '@nestjs/common';
import { subDays } from 'date-fns';
import { PrismaService } from '@database/prisma/prisma.service';
import { endDate, formatDate, startDate } from '@common/utils/date-format';
import { QueryReportDto } from './dto/query-report.dto';

const MAX_RANGE_DAYS = 366;

interface SalesOrder {
  paid_at: Date | null;
  type_order: string;
  method_payment: string | null;
  subtotal: number;
  service_charge: number;
  tax_amount: number;
  rounding: number;
  payment_amount: number;
  transaction_order: {
    product_name: string | null;
    variant_name: string | null;
    qty: number;
    total_price: number;
    master_product: { name: string };
  }[];
}

interface Bucket {
  transactions: number;
  subtotal: number;
  service_charge: number;
  tax: number;
  rounding: number;
  total: number;
}

const emptyBucket = (): Bucket => ({
  transactions: 0,
  subtotal: 0,
  service_charge: 0,
  tax: 0,
  rounding: 0,
  total: 0,
});

function addToBucket(bucket: Bucket, order: SalesOrder) {
  bucket.transactions += 1;
  bucket.subtotal += order.subtotal;
  bucket.service_charge += order.service_charge;
  bucket.tax += order.tax_amount;
  bucket.rounding += order.rounding;
  bucket.total += order.payment_amount;
}

@Injectable()
export class ReportService {
  constructor(private readonly prisma: PrismaService) {}

  async report(tenantId: number, query: QueryReportDto) {
    const from = query.from ?? formatDate(new Date());
    const to = query.to ?? from;
    if (from > to) {
      throw new BadRequestException('Tanggal awal harus sebelum tanggal akhir');
    }
    const days = this.daysBetween(from, to);
    if (days.length > MAX_RANGE_DAYS) {
      throw new BadRequestException('Rentang laporan maksimal 1 tahun');
    }

    const orders = await this.salesOrders(tenantId, from, to);

    const summary = emptyBucket();
    let itemsSold = 0;
    const daily = new Map(days.map((d) => [d, emptyBucket()]));
    const methods = new Map<string, { count: number; total: number }>();
    const types = new Map<string, { count: number; total: number }>();
    const products = new Map<
      string,
      { name: string; qty: number; total: number }
    >();

    for (const order of orders) {
      addToBucket(summary, order);
      const day = order.paid_at ? formatDate(order.paid_at) : '';
      const dayBucket = daily.get(day);
      if (dayBucket) addToBucket(dayBucket, order);

      const method = order.method_payment ?? 'unknown';
      const m = methods.get(method) ?? { count: 0, total: 0 };
      m.count += 1;
      m.total += order.payment_amount;
      methods.set(method, m);

      const t = types.get(order.type_order) ?? { count: 0, total: 0 };
      t.count += 1;
      t.total += order.payment_amount;
      types.set(order.type_order, t);

      for (const line of order.transaction_order) {
        itemsSold += line.qty;
        const name = line.product_name ?? line.master_product.name;
        const p = products.get(name) ?? { name, qty: 0, total: 0 };
        p.qty += line.qty;
        p.total += line.total_price;
        products.set(name, p);
      }
    }

    return {
      range: { from, to },
      summary: {
        ...summary,
        items_sold: itemsSold,
        average: summary.transactions
          ? Math.round(summary.total / summary.transactions)
          : 0,
      },
      daily: Array.from(daily.entries()).map(([date, b]) => ({ date, ...b })),
      payment_methods: Array.from(methods.entries())
        .map(([method, v]) => ({ method, ...v }))
        .sort((a, b) => b.total - a.total),
      order_types: Array.from(types.entries())
        .map(([type, v]) => ({ type, ...v }))
        .sort((a, b) => b.total - a.total),
      products: Array.from(products.values()).sort((a, b) => b.qty - a.qty),
    };
  }

  async dashboard(tenantId: number) {
    const today = formatDate(new Date());
    const weekAgo = formatDate(subDays(new Date(), 6));

    const [todayReport, weekReport, recent] = await Promise.all([
      this.report(tenantId, { from: today, to: today }),
      this.report(tenantId, { from: weekAgo, to: today }),
      this.prisma.customer_order.findMany({
        where: { tenant_id: tenantId },
        orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
        take: 6,
        select: {
          id: true,
          invoice: true,
          customer_name: true,
          type_order: true,
          method_payment: true,
          status: true,
          payment_status: true,
          payment_amount: true,
          created_at: true,
        },
      }),
    ]);

    return {
      date: today,
      today: todayReport.summary,
      top_products: weekReport.products.slice(0, 5),
      recent_orders: recent,
    };
  }

  private salesOrders(
    tenantId: number,
    from: string,
    to: string,
  ): Promise<SalesOrder[]> {
    return this.prisma.customer_order.findMany({
      where: {
        tenant_id: tenantId,
        // Pendapatan diakui saat lunas (bayar di awal maupun di akhir)
        payment_status: 'paid',
        status: { not: 'cancelled' },
        paid_at: { gte: startDate(from), lte: endDate(to) },
      },
      select: {
        paid_at: true,
        type_order: true,
        method_payment: true,
        subtotal: true,
        service_charge: true,
        tax_amount: true,
        rounding: true,
        payment_amount: true,
        transaction_order: {
          select: {
            product_name: true,
            variant_name: true,
            qty: true,
            total_price: true,
            master_product: { select: { name: true } },
          },
        },
      },
    });
  }

  private daysBetween(from: string, to: string): string[] {
    const result: string[] = [];
    let cursor = startDate(from);
    const end = startDate(to);
    while (cursor <= end && result.length <= MAX_RANGE_DAYS) {
      result.push(formatDate(cursor));
      cursor = new Date(
        cursor.getFullYear(),
        cursor.getMonth(),
        cursor.getDate() + 1,
      );
    }
    return result;
  }
}
