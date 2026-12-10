import { Prisma } from '../../../generated/prisma/client';

export type StockMovementType = 'sale' | 'cancel' | 'adjust' | 'restock';

export interface StockChangeInput {
  product_id: number;
  qty_change: number;
  type: StockMovementType;
  note?: string | null;
  user_id?: number | null;
  customer_order_id?: number | null;
}

/**
 * Ubah stok produk secara atomik (increment/decrement) dan catat riwayatnya.
 * Wajib dipanggil di dalam `$transaction`.
 */
export async function applyStockChange(
  tx: Prisma.TransactionClient,
  input: StockChangeInput,
) {
  const product = await tx.master_product.update({
    where: { id: input.product_id },
    data: { stock: { increment: input.qty_change }, updated_at: new Date() },
    select: { id: true, stock: true },
  });

  await tx.stock_movement.create({
    data: {
      product_id: input.product_id,
      type: input.type,
      qty_change: input.qty_change,
      stock_after: product.stock,
      note: input.note ?? null,
      user_id: input.user_id ?? null,
      customer_order_id: input.customer_order_id ?? null,
    },
  });

  return product.stock;
}
