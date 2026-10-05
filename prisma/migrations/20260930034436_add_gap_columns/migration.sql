-- AlterTable
ALTER TABLE `customer_order` ADD COLUMN `amount_paid` INTEGER NULL,
    ADD COLUMN `bank_name` VARCHAR(255) NULL,
    ADD COLUMN `change_amount` INTEGER NULL,
    ADD COLUMN `table_number` VARCHAR(50) NULL;

-- AlterTable
ALTER TABLE `master_product` ADD COLUMN `is_active` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `sku` VARCHAR(100) NULL,
    ADD COLUMN `stock` INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `transaction_order` ADD COLUMN `discount_percent` INTEGER NULL DEFAULT 0;
