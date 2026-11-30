-- =====================================================================
-- DATABASE SCHEMA: REAL-TIME INTEGRATED STORE POS, ACCOUNTING & PAYROLL
-- Target DBMS: MySQL 8.0+ / MariaDB 10.5+
-- Charset: utf8mb4 / Collation: utf8mb4_unicode_ci
-- =====================================================================

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `general_ledger`;
DROP TABLE IF EXISTS `attendances`;
DROP TABLE IF EXISTS `sale_items`;
DROP TABLE IF EXISTS `sales`;
DROP TABLE IF EXISTS `purchase_items`;
DROP TABLE IF EXISTS `purchases_and_expenses`;
DROP TABLE IF EXISTS `stock_movements`;
DROP TABLE IF EXISTS `products`;
DROP TABLE IF EXISTS `chart_of_accounts`;
DROP TABLE IF EXISTS `users`;
DROP TABLE IF EXISTS `shifts`;

SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------
-- 1. Table: shifts
-- ---------------------------------------------------------------------
CREATE TABLE `shifts` (
  `id` VARCHAR(36) NOT NULL PRIMARY KEY,
  `shift_name` VARCHAR(50) NOT NULL,
  `start_time` TIME NOT NULL,
  `end_time` TIME NOT NULL,
  `grace_period_minutes` INT NOT NULL DEFAULT 15,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 2. Table: users
-- ---------------------------------------------------------------------
CREATE TABLE `users` (
  `id` VARCHAR(36) NOT NULL PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(100) NOT NULL UNIQUE,
  `role` ENUM('admin', 'cashier', 'accountant', 'owner') NOT NULL,
  `pin_code` VARCHAR(32) NOT NULL,
  `shift_id` VARCHAR(36) NULL,
  `daily_wage` DECIMAL(15, 2) NOT NULL DEFAULT 100000.00,
  `late_penalty_hourly` DECIMAL(15, 2) NOT NULL DEFAULT 20000.00,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_users_shift` FOREIGN KEY (`shift_id`) REFERENCES `shifts` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 3. Table: chart_of_accounts (12 Core COA)
-- ---------------------------------------------------------------------
CREATE TABLE `chart_of_accounts` (
  `code` VARCHAR(10) NOT NULL PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `category` ENUM('ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE') NOT NULL,
  `normal_balance` ENUM('DEBIT', 'CREDIT') NOT NULL,
  `description` VARCHAR(255) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 4. Table: products
-- ---------------------------------------------------------------------
CREATE TABLE `products` (
  `id` VARCHAR(36) NOT NULL PRIMARY KEY,
  `sku` VARCHAR(50) NOT NULL UNIQUE,
  `barcode` VARCHAR(50) NOT NULL UNIQUE,
  `name` VARCHAR(150) NOT NULL,
  `category` VARCHAR(50) NOT NULL,
  `unit` VARCHAR(20) NOT NULL DEFAULT 'pcs',
  `cost_price` DECIMAL(15, 2) NOT NULL DEFAULT 0.00, -- Weighted Moving Average (HPP)
  `selling_price` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `current_stock` INT NOT NULL DEFAULT 0,
  `min_stock_alert` INT NOT NULL DEFAULT 5,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 5. Table: stock_movements
-- ---------------------------------------------------------------------
CREATE TABLE `stock_movements` (
  `id` VARCHAR(36) NOT NULL PRIMARY KEY,
  `product_id` VARCHAR(36) NOT NULL,
  `movement_type` ENUM('IN_PURCHASE', 'OUT_SALE', 'OUT_DAMAGED', 'ADJUSTMENT') NOT NULL,
  `quantity` INT NOT NULL,
  `cost_at_time` DECIMAL(15, 2) NOT NULL,
  `reference_id` VARCHAR(64) NOT NULL,
  `reason` VARCHAR(255) NULL,
  `performed_by` VARCHAR(36) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_sm_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_sm_user` FOREIGN KEY (`performed_by`) REFERENCES `users` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 6. Table: purchases_and_expenses
-- ---------------------------------------------------------------------
CREATE TABLE `purchases_and_expenses` (
  `id` VARCHAR(36) NOT NULL PRIMARY KEY,
  `transaction_type` ENUM('PURCHASE', 'EXPENSE') NOT NULL,
  `invoice_number` VARCHAR(60) NOT NULL UNIQUE,
  `supplier_name` VARCHAR(100) NULL,
  `payment_method` ENUM('CASH', 'BANK', 'CREDIT') NOT NULL,
  `due_date` DATE NULL,
  `total_amount` DECIMAL(15, 2) NOT NULL,
  `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
  `receipt_image_url` LONGTEXT NOT NULL,
  `goods_image_url` LONGTEXT NULL,
  `expense_category` VARCHAR(50) NULL,
  `notes` VARCHAR(255) NULL,
  `rejected_reason` VARCHAR(255) NULL,
  `created_by` VARCHAR(36) NOT NULL,
  `approved_by` VARCHAR(36) NULL,
  `approved_at` TIMESTAMP NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_pe_creator` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_pe_approver` FOREIGN KEY (`approved_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 7. Table: purchase_items
-- ---------------------------------------------------------------------
CREATE TABLE `purchase_items` (
  `id` VARCHAR(36) NOT NULL PRIMARY KEY,
  `purchase_id` VARCHAR(36) NOT NULL,
  `product_id` VARCHAR(36) NOT NULL,
  `quantity` INT NOT NULL,
  `unit_cost` DECIMAL(15, 2) NOT NULL,
  `subtotal` DECIMAL(15, 2) NOT NULL,
  CONSTRAINT `fk_pi_purchase` FOREIGN KEY (`purchase_id`) REFERENCES `purchases_and_expenses` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_pi_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 8. Table: sales
-- ---------------------------------------------------------------------
CREATE TABLE `sales` (
  `id` VARCHAR(36) NOT NULL PRIMARY KEY,
  `receipt_number` VARCHAR(60) NOT NULL UNIQUE,
  `payment_method` ENUM('CASH', 'QRIS') NOT NULL,
  `subtotal_amount` DECIMAL(15, 2) NOT NULL,
  `discount_amount` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `grand_total` DECIMAL(15, 2) NOT NULL,
  `paid_amount` DECIMAL(15, 2) NOT NULL,
  `change_amount` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `total_cogs` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `cashier_id` VARCHAR(36) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_sales_cashier` FOREIGN KEY (`cashier_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 9. Table: sale_items
-- ---------------------------------------------------------------------
CREATE TABLE `sale_items` (
  `id` VARCHAR(36) NOT NULL PRIMARY KEY,
  `sale_id` VARCHAR(36) NOT NULL,
  `product_id` VARCHAR(36) NOT NULL,
  `quantity` INT NOT NULL,
  `unit_price` DECIMAL(15, 2) NOT NULL,
  `unit_cogs` DECIMAL(15, 2) NOT NULL,
  `subtotal` DECIMAL(15, 2) NOT NULL,
  CONSTRAINT `fk_si_sale` FOREIGN KEY (`sale_id`) REFERENCES `sales` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_si_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 10. Table: attendances
-- ---------------------------------------------------------------------
CREATE TABLE `attendances` (
  `id` VARCHAR(36) NOT NULL PRIMARY KEY,
  `user_id` VARCHAR(36) NOT NULL,
  `shift_id` VARCHAR(36) NOT NULL,
  `date` DATE NOT NULL,
  `clock_in_time` TIME NOT NULL,
  `clock_out_time` TIME NULL,
  `status` ENUM('PRESENT', 'LATE', 'ABSENT') NOT NULL,
  `late_minutes` INT NOT NULL DEFAULT 0,
  `calculated_wage` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `photo_in_url` LONGTEXT NOT NULL,
  `photo_out_url` LONGTEXT NULL,
  `is_paid` TINYINT(1) NOT NULL DEFAULT 0,
  `payroll_reference_id` VARCHAR(64) NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_att_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_att_shift` FOREIGN KEY (`shift_id`) REFERENCES `shifts` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 11. Table: general_ledger (Double-Entry Journal & Ledger)
-- ---------------------------------------------------------------------
CREATE TABLE `general_ledger` (
  `id` VARCHAR(36) NOT NULL PRIMARY KEY,
  `transaction_number` VARCHAR(60) NOT NULL,
  `transaction_date` DATETIME NOT NULL,
  `source_document_type` ENUM('SALE', 'PURCHASE', 'EXPENSE', 'PAYROLL', 'ADJUSTMENT') NOT NULL,
  `source_document_id` VARCHAR(64) NOT NULL,
  `account_code` VARCHAR(10) NOT NULL,
  `debit` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `credit` DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  `description` VARCHAR(255) NOT NULL,
  `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'APPROVED',
  `created_by` VARCHAR(36) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_gl_account` FOREIGN KEY (`account_code`) REFERENCES `chart_of_accounts` (`code`) ON DELETE RESTRICT,
  CONSTRAINT `fk_gl_creator` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- MASTER DATA: Shifts (Shift Kerja Pokok)
-- ---------------------------------------------------------------------
INSERT INTO `shifts` (`id`, `shift_name`, `start_time`, `end_time`, `grace_period_minutes`) VALUES
('shift-pagi', 'Shift Pagi (08:00 - 16:00)', '08:00:00', '16:00:00', 15),
('shift-siang', 'Shift Siang (13:00 - 21:00)', '13:00:00', '21:00:00', 15);

-- ---------------------------------------------------------------------
-- MASTER DATA: Users (Akun Resmi Sistem)
-- ---------------------------------------------------------------------
INSERT INTO `users` (`id`, `name`, `email`, `role`, `pin_code`, `shift_id`, `daily_wage`, `late_penalty_hourly`) VALUES
('usr-admin-1', 'Diki (Admin Gudang)', 'diki@simak.local', 'admin', '202511001AG', 'shift-pagi', 130000.00, 25000.00),
('usr-admin-2', 'Sodik (Distribusi)', 'sodik@simak.local', 'admin', '202511002AP', 'shift-pagi', 130000.00, 25000.00),
('usr-accountant-1', 'Karina', 'accountant@simak.local', 'accountant', '202511003AK', 'shift-pagi', 150000.00, 30000.00),
('usr-owner-1', 'Denny Yulloh', 'owner@simak.local', 'owner', '999888', NULL, 0.00, 0.00);

-- ---------------------------------------------------------------------
-- MASTER DATA: Chart of Accounts (14 Core COA Standar Akuntansi)
-- ---------------------------------------------------------------------
INSERT INTO `chart_of_accounts` (`code`, `name`, `category`, `normal_balance`, `description`) VALUES
('1-101', 'Kas Laci Kasir', 'ASSET', 'DEBIT', 'Uang tunai fisik pada kasir operasional harian'),
('1-102', 'Kas di Bank (BCA/Mandiri)', 'ASSET', 'DEBIT', 'Saldo rekening bank operasional toko dan penerimaan QRIS'),
('1-103', 'Piutang Usaha', 'ASSET', 'DEBIT', 'Tagihan piutang pelanggan atau pihak ketiga'),
('1-104', 'Persediaan Barang Dagang', 'ASSET', 'DEBIT', 'Nilai kapital persediaan barang dagangan di gudang & toko'),
('2-101', 'Utang Usaha / Supplier', 'LIABILITY', 'CREDIT', 'Kewajiban pembayaran pembelian kredit ke pemasok'),
('2-102', 'Beban Gaji Terutang', 'LIABILITY', 'CREDIT', 'Kewajiban upah dan gaji karyawan yang belum dibayarkan'),
('3-101', 'Modal Pemilik', 'EQUITY', 'CREDIT', 'Setoran modal awal pemilik usaha'),
('3-102', 'Laba Ditahan', 'EQUITY', 'CREDIT', 'Akumulasi laba bersih dari periode-periode sebelumnya'),
('3-103', 'Prive (Penarikan Pemilik)', 'EQUITY', 'DEBIT', 'Penarikan dana kas/bank oleh pemilik untuk keperluan pribadi'),
('4-101', 'Pendapatan Penjualan', 'REVENUE', 'CREDIT', 'Total pendapatan bruto penjualan produk kasir POS'),
('5-101', 'Beban Pokok Penjualan (HPP)', 'EXPENSE', 'DEBIT', 'Harga Pokok Penjualan barang berdasarkan Moving Average'),
('5-102', 'Beban Gaji & Upah Karyawan', 'EXPENSE', 'DEBIT', 'Biaya upah harian dan gaji operasional karyawan'),
('5-103', 'Beban Operasional Toko', 'EXPENSE', 'DEBIT', 'Beban kas kecil (kemasan/plastik, bensin, listrik, air, konsumsi)'),
('5-104', 'Beban Selisih Stok & Kerusakan', 'EXPENSE', 'DEBIT', 'Beban barang rusak, kedaluwarsa, atau selisih fisik opname');

-- ---------------------------------------------------------------------
-- MASTER DATA: Products (Katalog Master Produk Bersih - Stok Awal 0)
-- ---------------------------------------------------------------------
INSERT INTO `products` (`id`, `sku`, `barcode`, `name`, `category`, `unit`, `cost_price`, `selling_price`, `current_stock`, `min_stock_alert`) VALUES
('prd-1', 'SKU-MYS-01', '8999999010011', 'Minyak Goreng Sania 2L', 'Sembako', 'pouch', 32000.00, 37500.00, 0, 10),
('prd-2', 'SKU-BRS-05', '8999999010028', 'Beras Ramos Super 5Kg', 'Sembako', 'karung', 64000.00, 74000.00, 0, 8),
('prd-3', 'SKU-GUL-01', '8999999010035', 'Gulaku Premium 1Kg', 'Sembako', 'kg', 14500.00, 17500.00, 0, 15),
('prd-4', 'SKU-TLL-01', '8999999010042', 'Telur Ayam Ras Fresh 1Kg', 'Sembako', 'kg', 24000.00, 28000.00, 0, 10),
('prd-5', 'SKU-KOP-01', '8999999010059', 'Kopi Kapal Api Special Mix 20x24g', 'Minuman', 'pack', 12500.00, 15500.00, 0, 10),
('prd-6', 'SKU-MIE-01', '8999999010066', 'Indomie Goreng Spesial 85g', 'Makanan Ringan', 'pcs', 2800.00, 3500.00, 0, 24);

-- CATATAN: Seluruh tabel transaksi (sales, purchases_and_expenses, purchase_items,
-- sale_items, stock_movements, attendances, general_ledger) dimulai BERSIH (KOSONG)
-- sehingga siap untuk input transaksi operasional nyata Anda.

-- ---------------------------------------------------------------------
-- 12. Tabel Lanjutan: delivery_orders, delivery_complaints, kitchen_orders, payroll_slips
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `delivery_orders` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `do_number` VARCHAR(64) NOT NULL UNIQUE,
  `sale_id` VARCHAR(64) NULL,
  `sale_receipt_number` VARCHAR(64) NULL,
  `customer_name` VARCHAR(150) NOT NULL,
  `customer_phone` VARCHAR(50) NULL,
  `shipping_address` TEXT NOT NULL,
  `driver_name` VARCHAR(100) NULL,
  `vehicle_number` VARCHAR(40) NULL,
  `delivery_date` VARCHAR(20) NOT NULL,
  `status` ENUM('PENDING','SHIPPED','DELIVERED') NOT NULL DEFAULT 'SHIPPED',
  `is_standalone` TINYINT(1) NOT NULL DEFAULT 0,
  `revision_count` INT NOT NULL DEFAULT 0,
  `revised_at` VARCHAR(40) NULL,
  `delivery_photo_url` LONGTEXT NULL,
  `delivered_at` VARCHAR(40) NULL,
  `delivered_by` VARCHAR(100) NULL,
  `items_json` LONGTEXT NOT NULL,
  `notes` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `delivery_complaints` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `do_number` VARCHAR(64) NOT NULL,
  `issue_type` ENUM('KURANG','RUSAK','SALAH_KIRIM','MINTA_GANTI','LAINNYA') NOT NULL,
  `item_name` VARCHAR(150) NOT NULL,
  `qty_affected` INT NOT NULL DEFAULT 1,
  `description` TEXT NOT NULL,
  `photo_url` LONGTEXT NULL,
  `reported_by` VARCHAR(100) NOT NULL,
  `reported_at` VARCHAR(40) NOT NULL,
  `status` ENUM('OPEN','RESOLVED') NOT NULL DEFAULT 'OPEN',
  `loss_amount` DECIMAL(15,2) NULL DEFAULT 0,
  `resolution_note` TEXT NULL,
  `resolved_by` VARCHAR(100) NULL,
  `resolved_at` VARCHAR(40) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `kitchen_orders` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `order_number` VARCHAR(64) NOT NULL UNIQUE,
  `kitchen_name` VARCHAR(150) NOT NULL,
  `kitchen_phone` VARCHAR(50) NULL,
  `kitchen_address` TEXT NOT NULL,
  `week_label` VARCHAR(100) NOT NULL,
  `delivery_target_date` VARCHAR(20) NOT NULL,
  `items_json` LONGTEXT NOT NULL,
  `total_estimated_cost` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `total_selling_amount` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `status` ENUM('REQUESTED','SHOPPING','SHIPPED','INVOICED') NOT NULL DEFAULT 'REQUESTED',
  `linked_do_number` VARCHAR(64) NULL,
  `linked_invoice_number` VARCHAR(64) NULL,
  `notes` TEXT NULL,
  `created_by` VARCHAR(100) NOT NULL,
  `created_at` VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `payroll_slips` (
  `id` VARCHAR(64) NOT NULL PRIMARY KEY,
  `period` VARCHAR(60) NOT NULL,
  `user_id` VARCHAR(64) NOT NULL,
  `user_name` VARCHAR(100) NOT NULL,
  `role` VARCHAR(30) NOT NULL,
  `total_days_worked` INT NOT NULL DEFAULT 0,
  `total_late_days` INT NOT NULL DEFAULT 0,
  `total_late_minutes` INT NOT NULL DEFAULT 0,
  `base_wages` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `deductions` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `net_payout` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `payment_date` VARCHAR(40) NOT NULL,
  `attendance_ids_json` TEXT NOT NULL,
  `approval_status` ENUM('PENDING_OWNER','APPROVED_OWNER','RETURNED_TO_ACCOUNTANT') NOT NULL DEFAULT 'PENDING_OWNER',
  `owner_note` TEXT NULL,
  `approved_by` VARCHAR(100) NULL,
  `approved_at` VARCHAR(40) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
