-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Waktu pembuatan: 29 Nov 2026 pada 13.20
-- Versi server: 10.4.32-MariaDB
-- Versi PHP: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `simak`
--

-- --------------------------------------------------------

--
-- Struktur dari tabel `attendances`
--

CREATE TABLE `attendances` (
  `id` varchar(36) NOT NULL,
  `user_id` varchar(36) NOT NULL,
  `shift_id` varchar(36) NOT NULL,
  `date` date NOT NULL,
  `clock_in_time` time NOT NULL,
  `clock_out_time` time DEFAULT NULL,
  `status` enum('PRESENT','LATE','ABSENT') NOT NULL,
  `late_minutes` int(11) NOT NULL DEFAULT 0,
  `calculated_wage` decimal(15,2) NOT NULL DEFAULT 0.00,
  `photo_in_url` longtext NOT NULL,
  `photo_out_url` longtext DEFAULT NULL,
  `is_paid` tinyint(1) NOT NULL DEFAULT 0,
  `payroll_reference_id` varchar(64) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Struktur dari tabel `chart_of_accounts`
--

CREATE TABLE `chart_of_accounts` (
  `code` varchar(10) NOT NULL,
  `name` varchar(100) NOT NULL,
  `category` enum('ASSET','LIABILITY','EQUITY','REVENUE','EXPENSE') NOT NULL,
  `normal_balance` enum('DEBIT','CREDIT') NOT NULL,
  `description` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data untuk tabel `chart_of_accounts`
--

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

-- --------------------------------------------------------

--
-- Struktur dari tabel `general_ledger`
--

CREATE TABLE `general_ledger` (
  `id` varchar(36) NOT NULL,
  `transaction_number` varchar(60) NOT NULL,
  `transaction_date` datetime NOT NULL,
  `source_document_type` enum('SALE','PURCHASE','EXPENSE','PAYROLL','ADJUSTMENT') NOT NULL,
  `source_document_id` varchar(64) NOT NULL,
  `account_code` varchar(10) NOT NULL,
  `debit` decimal(15,2) NOT NULL DEFAULT 0.00,
  `credit` decimal(15,2) NOT NULL DEFAULT 0.00,
  `description` varchar(255) NOT NULL,
  `status` enum('PENDING','APPROVED','REJECTED') NOT NULL DEFAULT 'APPROVED',
  `created_by` varchar(36) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Struktur dari tabel `products`
--

CREATE TABLE `products` (
  `id` varchar(36) NOT NULL,
  `sku` varchar(50) NOT NULL,
  `barcode` varchar(50) NOT NULL,
  `name` varchar(150) NOT NULL,
  `category` varchar(50) NOT NULL,
  `unit` varchar(20) NOT NULL DEFAULT 'pcs',
  `cost_price` decimal(15,2) NOT NULL DEFAULT 0.00,
  `selling_price` decimal(15,2) NOT NULL DEFAULT 0.00,
  `current_stock` int(11) NOT NULL DEFAULT 0,
  `min_stock_alert` int(11) NOT NULL DEFAULT 5,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data untuk tabel `products`
--

INSERT INTO `products` (`id`, `sku`, `barcode`, `name`, `category`, `unit`, `cost_price`, `selling_price`, `current_stock`, `min_stock_alert`, `created_at`, `updated_at`) VALUES
('prd-1', 'SKU-MYS-01', '8999999010011', 'Minyak Goreng Sania 2L', 'Sembako', 'pouch', 32000.00, 37500.00, 0, 10, '2026-11-24 05:25:35', '2026-11-24 05:25:35'),
('prd-2', 'SKU-BRS-05', '8999999010028', 'Beras Ramos Super 5Kg', 'Sembako', 'karung', 64000.00, 74000.00, 0, 8, '2026-11-24 05:25:35', '2026-11-24 05:25:35'),
('prd-3', 'SKU-GUL-01', '8999999010035', 'Gulaku Premium 1Kg', 'Sembako', 'kg', 14500.00, 17500.00, 0, 15, '2026-11-24 05:25:35', '2026-11-24 05:25:35'),
('prd-4', 'SKU-TLL-01', '8999999010042', 'Telur Ayam Ras Fresh 1Kg', 'Sembako', 'kg', 24000.00, 28000.00, 0, 10, '2026-11-24 05:25:35', '2026-11-24 05:25:35'),
('prd-5', 'SKU-KOP-01', '8999999010059', 'Kopi Kapal Api Special Mix 20x24g', 'Minuman', 'pack', 12500.00, 15500.00, 0, 10, '2026-11-24 05:25:35', '2026-11-24 05:25:35'),
('prd-6', 'SKU-MIE-01', '8999999010066', 'Indomie Goreng Spesial 85g', 'Makanan Ringan', 'pcs', 2800.00, 3500.00, 0, 24, '2026-11-24 05:25:35', '2026-11-24 05:25:35');

-- --------------------------------------------------------

--
-- Struktur dari tabel `purchases_and_expenses`
--

CREATE TABLE `purchases_and_expenses` (
  `id` varchar(36) NOT NULL,
  `transaction_type` enum('PURCHASE','EXPENSE') NOT NULL,
  `invoice_number` varchar(60) NOT NULL,
  `supplier_name` varchar(100) DEFAULT NULL,
  `payment_method` enum('CASH','BANK','CREDIT') NOT NULL,
  `due_date` date DEFAULT NULL,
  `total_amount` decimal(15,2) NOT NULL,
  `status` enum('PENDING','APPROVED','REJECTED') NOT NULL DEFAULT 'PENDING',
  `receipt_image_url` longtext NOT NULL,
  `goods_image_url` longtext DEFAULT NULL,
  `expense_category` varchar(50) DEFAULT NULL,
  `notes` varchar(255) DEFAULT NULL,
  `rejected_reason` varchar(255) DEFAULT NULL,
  `created_by` varchar(36) NOT NULL,
  `approved_by` varchar(36) DEFAULT NULL,
  `approved_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Struktur dari tabel `purchase_items`
--

CREATE TABLE `purchase_items` (
  `id` varchar(36) NOT NULL,
  `purchase_id` varchar(36) NOT NULL,
  `product_id` varchar(36) NOT NULL,
  `quantity` int(11) NOT NULL,
  `unit_cost` decimal(15,2) NOT NULL,
  `subtotal` decimal(15,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Struktur dari tabel `sales`
--

CREATE TABLE `sales` (
  `id` varchar(36) NOT NULL,
  `receipt_number` varchar(60) NOT NULL,
  `payment_method` enum('CASH','QRIS') NOT NULL,
  `subtotal_amount` decimal(15,2) NOT NULL,
  `discount_amount` decimal(15,2) NOT NULL DEFAULT 0.00,
  `grand_total` decimal(15,2) NOT NULL,
  `paid_amount` decimal(15,2) NOT NULL,
  `change_amount` decimal(15,2) NOT NULL DEFAULT 0.00,
  `total_cogs` decimal(15,2) NOT NULL DEFAULT 0.00,
  `cashier_id` varchar(36) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Struktur dari tabel `sale_items`
--

CREATE TABLE `sale_items` (
  `id` varchar(36) NOT NULL,
  `sale_id` varchar(36) NOT NULL,
  `product_id` varchar(36) NOT NULL,
  `quantity` int(11) NOT NULL,
  `unit_price` decimal(15,2) NOT NULL,
  `unit_cogs` decimal(15,2) NOT NULL,
  `subtotal` decimal(15,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Struktur dari tabel `shifts`
--

CREATE TABLE `shifts` (
  `id` varchar(36) NOT NULL,
  `shift_name` varchar(50) NOT NULL,
  `start_time` time NOT NULL,
  `end_time` time NOT NULL,
  `grace_period_minutes` int(11) NOT NULL DEFAULT 15,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data untuk tabel `shifts`
--

INSERT INTO `shifts` (`id`, `shift_name`, `start_time`, `end_time`, `grace_period_minutes`, `created_at`) VALUES
('shift-pagi', 'Shift Pagi (08:00 - 16:00)', '08:00:00', '16:00:00', 15, '2026-11-24 05:25:35'),
('shift-siang', 'Shift Siang (13:00 - 21:00)', '13:00:00', '21:00:00', 15, '2026-11-24 05:25:35');

-- --------------------------------------------------------

--
-- Struktur dari tabel `stock_movements`
--

CREATE TABLE `stock_movements` (
  `id` varchar(36) NOT NULL,
  `product_id` varchar(36) NOT NULL,
  `movement_type` enum('IN_PURCHASE','OUT_SALE','OUT_DAMAGED','ADJUSTMENT') NOT NULL,
  `quantity` int(11) NOT NULL,
  `cost_at_time` decimal(15,2) NOT NULL,
  `reference_id` varchar(64) NOT NULL,
  `reason` varchar(255) DEFAULT NULL,
  `performed_by` varchar(36) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Struktur dari tabel `users`
--

CREATE TABLE `users` (
  `id` varchar(36) NOT NULL,
  `name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `role` enum('admin','distribusi','cashier','accountant','owner') NOT NULL,
  `pin_code` varchar(32) NOT NULL,
  `shift_id` varchar(36) DEFAULT NULL,
  `daily_wage` decimal(15,2) NOT NULL DEFAULT 100000.00,
  `late_penalty_hourly` decimal(15,2) NOT NULL DEFAULT 20000.00,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data untuk tabel `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `role`, `pin_code`, `shift_id`, `daily_wage`, `late_penalty_hourly`, `is_active`, `created_at`) VALUES
('usr-accountant-1', 'Karina', 'accountant@simak.local', 'accountant', '202511003AK', 'shift-pagi', 150000.00, 30000.00, 1, '2026-11-24 05:25:35'),
('usr-admin-1', 'Diki (Admin Gudang)', 'diki@simak.local', 'admin', '202511001AG', 'shift-pagi', 130000.00, 25000.00, 1, '2026-11-24 05:25:35'),
('usr-admin-2', 'Sodik (Distribusi)', 'sodik@simak.local', 'distribusi', '202511002AP', 'shift-pagi', 130000.00, 25000.00, 1, '2026-11-24 05:25:35'),
('usr-owner-1', 'Denny Yulloh', 'owner@simak.local', 'owner', '12345', NULL, 0.00, 0.00, 1, '2026-11-24 05:25:35');

--
-- Indexes for dumped tables
--

--
-- Indeks untuk tabel `attendances`
--
ALTER TABLE `attendances`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_att_user` (`user_id`),
  ADD KEY `fk_att_shift` (`shift_id`);

--
-- Indeks untuk tabel `chart_of_accounts`
--
ALTER TABLE `chart_of_accounts`
  ADD PRIMARY KEY (`code`);

--
-- Indeks untuk tabel `general_ledger`
--
ALTER TABLE `general_ledger`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_gl_account` (`account_code`),
  ADD KEY `fk_gl_creator` (`created_by`);

--
-- Indeks untuk tabel `products`
--
ALTER TABLE `products`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `sku` (`sku`),
  ADD UNIQUE KEY `barcode` (`barcode`);

--
-- Indeks untuk tabel `purchases_and_expenses`
--
ALTER TABLE `purchases_and_expenses`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `invoice_number` (`invoice_number`),
  ADD KEY `fk_pe_creator` (`created_by`),
  ADD KEY `fk_pe_approver` (`approved_by`);

--
-- Indeks untuk tabel `purchase_items`
--
ALTER TABLE `purchase_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_pi_purchase` (`purchase_id`),
  ADD KEY `fk_pi_product` (`product_id`);

--
-- Indeks untuk tabel `sales`
--
ALTER TABLE `sales`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `receipt_number` (`receipt_number`),
  ADD KEY `fk_sales_cashier` (`cashier_id`);

--
-- Indeks untuk tabel `sale_items`
--
ALTER TABLE `sale_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_si_sale` (`sale_id`),
  ADD KEY `fk_si_product` (`product_id`);

--
-- Indeks untuk tabel `shifts`
--
ALTER TABLE `shifts`
  ADD PRIMARY KEY (`id`);

--
-- Indeks untuk tabel `stock_movements`
--
ALTER TABLE `stock_movements`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_sm_product` (`product_id`),
  ADD KEY `fk_sm_user` (`performed_by`);

--
-- Indeks untuk tabel `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `fk_users_shift` (`shift_id`);

--
-- Ketidakleluasaan untuk tabel pelimpahan (Dumped Tables)
--

--
-- Ketidakleluasaan untuk tabel `attendances`
--
ALTER TABLE `attendances`
  ADD CONSTRAINT `fk_att_shift` FOREIGN KEY (`shift_id`) REFERENCES `shifts` (`id`),
  ADD CONSTRAINT `fk_att_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);

--
-- Ketidakleluasaan untuk tabel `general_ledger`
--
ALTER TABLE `general_ledger`
  ADD CONSTRAINT `fk_gl_account` FOREIGN KEY (`account_code`) REFERENCES `chart_of_accounts` (`code`),
  ADD CONSTRAINT `fk_gl_creator` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`);

--
-- Ketidakleluasaan untuk tabel `purchases_and_expenses`
--
ALTER TABLE `purchases_and_expenses`
  ADD CONSTRAINT `fk_pe_approver` FOREIGN KEY (`approved_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_pe_creator` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`);

--
-- Ketidakleluasaan untuk tabel `purchase_items`
--
ALTER TABLE `purchase_items`
  ADD CONSTRAINT `fk_pi_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`),
  ADD CONSTRAINT `fk_pi_purchase` FOREIGN KEY (`purchase_id`) REFERENCES `purchases_and_expenses` (`id`) ON DELETE CASCADE;

--
-- Ketidakleluasaan untuk tabel `sales`
--
ALTER TABLE `sales`
  ADD CONSTRAINT `fk_sales_cashier` FOREIGN KEY (`cashier_id`) REFERENCES `users` (`id`);

--
-- Ketidakleluasaan untuk tabel `sale_items`
--
ALTER TABLE `sale_items`
  ADD CONSTRAINT `fk_si_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`),
  ADD CONSTRAINT `fk_si_sale` FOREIGN KEY (`sale_id`) REFERENCES `sales` (`id`) ON DELETE CASCADE;

--
-- Ketidakleluasaan untuk tabel `stock_movements`
--
ALTER TABLE `stock_movements`
  ADD CONSTRAINT `fk_sm_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`),
  ADD CONSTRAINT `fk_sm_user` FOREIGN KEY (`performed_by`) REFERENCES `users` (`id`);

--
-- Ketidakleluasaan untuk tabel `users`
--
ALTER TABLE `users`
  ADD CONSTRAINT `fk_users_shift` FOREIGN KEY (`shift_id`) REFERENCES `shifts` (`id`) ON DELETE SET NULL;

-- --------------------------------------------------------

--
-- Struktur dari tabel `delivery_orders`
--

CREATE TABLE IF NOT EXISTS `delivery_orders` (
  `id` varchar(64) NOT NULL PRIMARY KEY,
  `do_number` varchar(64) NOT NULL UNIQUE,
  `sale_id` varchar(64) DEFAULT NULL,
  `sale_receipt_number` varchar(64) DEFAULT NULL,
  `customer_name` varchar(150) NOT NULL,
  `customer_phone` varchar(50) DEFAULT NULL,
  `shipping_address` text NOT NULL,
  `driver_name` varchar(100) DEFAULT NULL,
  `vehicle_number` varchar(40) DEFAULT NULL,
  `delivery_date` varchar(20) NOT NULL,
  `status` enum('PENDING','SHIPPED','DELIVERED') NOT NULL DEFAULT 'SHIPPED',
  `is_standalone` tinyint(1) NOT NULL DEFAULT 0,
  `revision_count` int(11) NOT NULL DEFAULT 0,
  `revised_at` varchar(40) DEFAULT NULL,
  `delivery_photo_url` longtext DEFAULT NULL,
  `delivered_at` varchar(40) DEFAULT NULL,
  `delivered_by` varchar(100) DEFAULT NULL,
  `items_json` longtext NOT NULL,
  `notes` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Struktur dari tabel `delivery_complaints`
--

CREATE TABLE IF NOT EXISTS `delivery_complaints` (
  `id` varchar(64) NOT NULL PRIMARY KEY,
  `do_number` varchar(64) NOT NULL,
  `issue_type` enum('KURANG','RUSAK','SALAH_KIRIM','MINTA_GANTI','LAINNYA') NOT NULL,
  `item_name` varchar(150) NOT NULL,
  `qty_affected` int(11) NOT NULL DEFAULT 1,
  `description` text NOT NULL,
  `photo_url` longtext DEFAULT NULL,
  `reported_by` varchar(100) NOT NULL,
  `reported_at` varchar(40) NOT NULL,
  `status` enum('OPEN','RESOLVED') NOT NULL DEFAULT 'OPEN',
  `loss_amount` decimal(15,2) DEFAULT 0.00,
  `resolution_note` text DEFAULT NULL,
  `resolved_by` varchar(100) DEFAULT NULL,
  `resolved_at` varchar(40) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Struktur dari tabel `kitchen_orders`
--

CREATE TABLE IF NOT EXISTS `kitchen_orders` (
  `id` varchar(64) NOT NULL PRIMARY KEY,
  `order_number` varchar(64) NOT NULL UNIQUE,
  `kitchen_name` varchar(150) NOT NULL,
  `kitchen_phone` varchar(50) DEFAULT NULL,
  `kitchen_address` text NOT NULL,
  `week_label` varchar(100) NOT NULL,
  `delivery_target_date` varchar(20) NOT NULL,
  `items_json` longtext NOT NULL,
  `total_estimated_cost` decimal(15,2) NOT NULL DEFAULT 0.00,
  `total_selling_amount` decimal(15,2) NOT NULL DEFAULT 0.00,
  `status` enum('REQUESTED','SHOPPING','SHIPPED','INVOICED') NOT NULL DEFAULT 'REQUESTED',
  `linked_do_number` varchar(64) DEFAULT NULL,
  `linked_invoice_number` varchar(64) DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `created_by` varchar(100) NOT NULL,
  `created_at` varchar(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Struktur dari tabel `payroll_slips`
--

CREATE TABLE IF NOT EXISTS `payroll_slips` (
  `id` varchar(64) NOT NULL PRIMARY KEY,
  `period` varchar(60) NOT NULL,
  `user_id` varchar(64) NOT NULL,
  `user_name` varchar(100) NOT NULL,
  `role` varchar(30) NOT NULL,
  `total_days_worked` int(11) NOT NULL DEFAULT 0,
  `total_late_days` int(11) NOT NULL DEFAULT 0,
  `total_late_minutes` int(11) NOT NULL DEFAULT 0,
  `base_wages` decimal(15,2) NOT NULL DEFAULT 0.00,
  `deductions` decimal(15,2) NOT NULL DEFAULT 0.00,
  `net_payout` decimal(15,2) NOT NULL DEFAULT 0.00,
  `payment_date` varchar(40) NOT NULL,
  `attendance_ids_json` text NOT NULL,
  `approval_status` enum('PENDING_OWNER','APPROVED_OWNER','RETURNED_TO_ACCOUNTANT') NOT NULL DEFAULT 'PENDING_OWNER',
  `owner_note` text DEFAULT NULL,
  `approved_by` varchar(100) DEFAULT NULL,
  `approved_at` varchar(40) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
