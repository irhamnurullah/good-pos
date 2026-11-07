/**
 * Status pesanan (alur dapur/layanan), terpisah dari status pembayaran.
 * - pending    : ditahan, belum diproses
 * - processing : sedang diproses (boleh belum dibayar = "open bill")
 * - completed  : selesai (wajib sudah lunas)
 * - cancelled  : dibatalkan
 */
export const ORDER_STATUSES = [
  'pending',
  'processing',
  'completed',
  'cancelled',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Status yang boleh dipilih saat membuat pesanan tanpa pembayaran. */
export const CREATE_ORDER_STATUSES = ['pending', 'processing'] as const;

export const PAYMENT_STATUSES = ['unpaid', 'paid'] as const;

export const ORDER_TYPES = ['dine-in', 'takeaway', 'delivery'] as const;
export const PAYMENT_METHODS = [
  'cash',
  'qris',
  'transfer',
  'debit',
  'credit',
] as const;

/** Status yang dianggap sudah mengurangi stok (pesanan sudah dibuat dapur). */
export const STOCK_CONSUMED_STATUSES = ['processing', 'completed'];
