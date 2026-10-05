-- CreateTable
CREATE TABLE `master_tenant` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(255) NOT NULL,
    `initials` VARCHAR(50) NOT NULL,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Insert initial tenant for existing rows
INSERT INTO `master_tenant` (`id`, `name`, `initials`) VALUES (1, 'Kopi Rembulan', 'KO')
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);

-- AlterTable
ALTER TABLE `master_user` ADD COLUMN `pin_hash` VARCHAR(255) NULL,
    ADD COLUMN `role` VARCHAR(50) NULL,
    ADD COLUMN `tenant_id` INTEGER NULL;

-- Populate existing rows with default tenant and role
UPDATE `master_user` SET `tenant_id` = 1 WHERE `tenant_id` IS NULL;
UPDATE `master_user` SET `role` = 'Kasir' WHERE `role` IS NULL;

-- Make columns NOT NULL
ALTER TABLE `master_user` MODIFY COLUMN `role` VARCHAR(50) NOT NULL,
    MODIFY COLUMN `tenant_id` INTEGER NOT NULL;

-- CreateIndex
CREATE INDEX `master_user_tenant_id_idx` ON `master_user`(`tenant_id`);

-- AddForeignKey
ALTER TABLE `master_user` ADD CONSTRAINT `master_user_tenant_id_fkey` FOREIGN KEY (`tenant_id`) REFERENCES `master_tenant`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
