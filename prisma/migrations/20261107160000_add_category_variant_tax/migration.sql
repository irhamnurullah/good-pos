-- =========================================================
-- Migration A: kategori, varian produk, setting pajak tenant,
-- breakdown pajak order, snapshot item order.
-- =========================================================

-- CreateTable
CREATE TABLE `master_category` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `tenant_id` INTEGER NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `sort_order` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `master_category_tenant_id_name_key`(`tenant_id`, `name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `master_product_variant` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `product_id` INTEGER NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `price_delta` INTEGER NOT NULL DEFAULT 0,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `sort_order` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `master_product_variant_product_id_idx`(`product_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AlterTable
ALTER TABLE `master_tenant` ADD COLUMN `address` VARCHAR(500) NULL,
    ADD COLUMN `logo_url` VARCHAR(500) NULL,
    ADD COLUMN `phone_number` VARCHAR(50) NULL,
    ADD COLUMN `receipt_footer` VARCHAR(255) NULL,
    ADD COLUMN `rounding_unit` INTEGER NOT NULL DEFAULT 100,
    ADD COLUMN `service_charge_percent` INTEGER NOT NULL DEFAULT 5,
    ADD COLUMN `service_dine_in_only` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `tax_percent` INTEGER NOT NULL DEFAULT 11;

-- AlterTable (kolom `category` lama di-drop setelah data dipindahkan)
ALTER TABLE `master_product` ADD COLUMN `category_id` INTEGER NULL,
    ADD COLUMN `low_stock_threshold` INTEGER NOT NULL DEFAULT 5,
    ADD COLUMN `tenant_id` INTEGER NULL;

-- AlterTable
ALTER TABLE `customer_order` ADD COLUMN `customer_phone` VARCHAR(50) NULL,
    ADD COLUMN `delivery_platform` VARCHAR(100) NULL,
    ADD COLUMN `discount_total` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `pax` INTEGER NULL,
    ADD COLUMN `rounding` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `service_charge` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `subtotal` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `tax_amount` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `tenant_id` INTEGER NULL;

-- AlterTable
ALTER TABLE `transaction_order` ADD COLUMN `product_name` VARCHAR(255) NULL,
    ADD COLUMN `unit_price` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `variant_id` INTEGER NULL,
    ADD COLUMN `variant_name` VARCHAR(100) NULL;

-- ---------------------------------------------------------
-- Data migration (data lama milik tenant pertama)
-- ---------------------------------------------------------
INSERT INTO `master_category` (`tenant_id`, `name`)
SELECT DISTINCT t.`id`, TRIM(p.`category`)
FROM `master_product` p
JOIN (SELECT MIN(`id`) AS `id` FROM `master_tenant`) t ON t.`id` IS NOT NULL
WHERE p.`category` IS NOT NULL AND TRIM(p.`category`) <> '';

UPDATE `master_product` p
JOIN (SELECT MIN(`id`) AS `id` FROM `master_tenant`) t ON t.`id` IS NOT NULL
SET p.`tenant_id` = t.`id`;

UPDATE `master_product` p
JOIN `master_category` c ON c.`tenant_id` = p.`tenant_id` AND c.`name` = TRIM(p.`category`)
SET p.`category_id` = c.`id`;

UPDATE `customer_order` o
JOIN (SELECT MIN(`id`) AS `id` FROM `master_tenant`) t ON t.`id` IS NOT NULL
SET o.`tenant_id` = t.`id`;

UPDATE `customer_order` SET `subtotal` = `payment_amount`;

UPDATE `transaction_order` i
JOIN `master_product` p ON p.`id` = i.`product_id`
SET i.`product_name` = p.`name`,
    i.`unit_price` = CASE
      WHEN i.`qty` > 0 AND COALESCE(i.`discount_percent`, 0) < 100
        THEN ROUND(i.`total_price` * 100 / (100 - COALESCE(i.`discount_percent`, 0)) / i.`qty`)
      ELSE 0
    END;

ALTER TABLE `master_product` DROP COLUMN `category`;

-- CreateIndex
CREATE INDEX `customer_order_tenant_id_idx` ON `customer_order`(`tenant_id`);
CREATE INDEX `customer_order_created_at_idx` ON `customer_order`(`created_at`);
CREATE INDEX `master_product_category_id_idx` ON `master_product`(`category_id`);
CREATE INDEX `master_product_tenant_id_idx` ON `master_product`(`tenant_id`);
CREATE INDEX `transaction_order_variant_id_idx` ON `transaction_order`(`variant_id`);

-- AddForeignKey
ALTER TABLE `customer_order` ADD CONSTRAINT `customer_order_tenant_id_fkey` FOREIGN KEY (`tenant_id`) REFERENCES `master_tenant`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `master_product` ADD CONSTRAINT `master_product_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `master_category`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `master_product` ADD CONSTRAINT `master_product_tenant_id_fkey` FOREIGN KEY (`tenant_id`) REFERENCES `master_tenant`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `master_category` ADD CONSTRAINT `master_category_tenant_id_fkey` FOREIGN KEY (`tenant_id`) REFERENCES `master_tenant`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `master_product_variant` ADD CONSTRAINT `master_product_variant_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `master_product`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `transaction_order` ADD CONSTRAINT `transaction_order_variant_id_fkey` FOREIGN KEY (`variant_id`) REFERENCES `master_product_variant`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
