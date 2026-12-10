-- AlterTable
ALTER TABLE `master_user` ADD COLUMN `is_active` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `last_active_at` DATETIME(0) NULL;

-- CreateTable
CREATE TABLE `stock_movement` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `product_id` INTEGER NOT NULL,
    `type` VARCHAR(20) NOT NULL,
    `qty_change` INTEGER NOT NULL,
    `stock_after` INTEGER NOT NULL,
    `note` VARCHAR(255) NULL,
    `user_id` INTEGER NULL,
    `customer_order_id` INTEGER NULL,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `stock_movement_product_id_created_at_idx`(`product_id`, `created_at`),
    INDEX `stock_movement_customer_order_id_idx`(`customer_order_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `stock_movement` ADD CONSTRAINT `stock_movement_product_id_fkey` FOREIGN KEY (`product_id`) REFERENCES `master_product`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_movement` ADD CONSTRAINT `stock_movement_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `master_user`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_movement` ADD CONSTRAINT `stock_movement_customer_order_id_fkey` FOREIGN KEY (`customer_order_id`) REFERENCES `customer_order`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

