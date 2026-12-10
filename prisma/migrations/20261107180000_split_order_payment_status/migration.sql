-- =========================================================
-- Pisahkan status pembayaran dari status pesanan.
-- status         : pending (ditahan) | processing (diproses) | completed | cancelled
-- payment_status : unpaid | paid
-- Pesanan bisa diproses sebelum dibayar (bayar di akhir) atau dibayar di awal.
-- =========================================================

-- AlterTable
ALTER TABLE `customer_order` ADD COLUMN `paid_at` DATETIME(0) NULL,
    ADD COLUMN `payment_status` VARCHAR(20) NOT NULL DEFAULT 'unpaid';

-- Backfill: pesanan yang sudah dibayar (paid/completed, atau dibatalkan setelah dibayar)
UPDATE `customer_order`
SET `payment_status` = 'paid',
    `paid_at` = `updated_at`
WHERE `status` IN ('paid', 'completed')
   OR (`status` = 'cancelled' AND `method_payment` IS NOT NULL);

-- Status lama 'paid' (sudah dibayar, sedang diproses) → 'processing'
UPDATE `customer_order` SET `status` = 'processing' WHERE `status` = 'paid';

-- Status kosong dianggap ditahan
UPDATE `customer_order` SET `status` = 'pending' WHERE `status` IS NULL OR `status` = '';

-- CreateIndex
CREATE INDEX `customer_order_paid_at_idx` ON `customer_order`(`paid_at`);
