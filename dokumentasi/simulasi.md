# Panduan Simulasi End-to-End SIMAK ERP (Terintegrasi Database MySQL)

Dokumen ini berisi urutan simulasi lengkap dari database kosong (`0` transaksi) hingga seluruh siklus akuntansi dan operasional selesai, lengkap dengan **tabel MySQL yang harus dicek** di setiap tahap.

> **Prasyarat Sebelum Mulai:**
> - Backend API berjalan (`npm run server` di `http://localhost:3001`) dan terhubung ke MySQL database `SIMAK`.
> - Frontend berjalan (`npm run dev` atau preview) dan browser sudah di-**refresh (`F5`)** agar cache sinkron dengan database bersih.

---

## Akun Login Simulasi (Lihat [sandi.md](file:///f:/SIMAK/dokumentasi/sandi.md))

| Role | Nama | Email | PIN / Sandi |
| :--- | :--- | :--- | :--- |
| **Owner** | Denny Yulloh | `owner@simak.local` | `12345` |
| **Akuntan** | Karina | `accountant@simak.local` | `202511003AK` |
| **Admin Gudang** | Diki | `diki@simak.local` | `202511001AG` |
| **Distribusi** | Sodik | `sodik@simak.local` | `202511002AP` |

---

## Tahap 0: Cek Kondisi Awal Database
Pastikan seluruh tabel transaksi bernilai `0` dan hanya data referensi (`users`, `chart_of_accounts`, `shifts`, `app_settings`) yang terisi.
- **Cek MySQL:**
  ```sql
  SELECT COUNT(*) AS total_users FROM users;          -- Harus 4
  SELECT COUNT(*) AS total_products FROM products;    -- Harus 0
  SELECT COUNT(*) AS total_att FROM attendances;      -- Harus 0
  SELECT COUNT(*) AS total_gl FROM general_ledger;    -- Harus 0
  ```

---

## Tahap 1: Penetapan Gaji & Kebijakan Upah (Owner)
**Tujuan:** Memastikan modul khusus Owner menyimpan tarif gaji & tanggal cair langsung ke MySQL sebelum absensi dimulai.

1. Login sebagai **Owner** (`owner@simak.local`).
2. Di sidebar bagian **Fitur Khusus Owner**, buka menu **Penetapan Gaji**.
3. Coba ubah tanggal cair gaji (misal tetap `25` atau ubah ke `28`) lalu klik **Tetapkan**.
4. Coba ubah upah harian atau denda telat salah satu karyawan (misal **Diki** atau **Karina**), lalu klik **Simpan**.
5. **Cek Database MySQL:**
   ```sql
   SELECT * FROM app_settings;
   SELECT id, name, role, daily_wage, late_penalty_hourly, shift_id FROM users;
   ```
   - **Kriteria Lulus:** Nilai `payroll_disbursement_day` di `app_settings` dan `daily_wage` / `late_penalty_hourly` di `users` berubah sesuai input, dan tetap bertahan setelah `F5` (refresh).

---

## Tahap 2: Absensi Kehadiran Karyawan (Clock-In & Clock-Out)
**Tujuan:** Memastikan absensi live webcam + perhitungan upah & keterlambatan tersimpan ke `attendances`.

1. Login sebagai **Admin Gudang** (`diki@simak.local`) → buka menu **Presensi Kehadiran**.
2. Ambil foto selfie lalu klik **Clock In (Masuk)**.
3. *(Opsional)* Lakukan juga Clock-In untuk akun **Akuntan** (`karina`) dan **Distribusi** (`sodik`) agar data penggajian nanti beragam.
4. Klik **Clock Out (Pulang)** pada salah satu akun setelah mengambil foto pulang.
5. **Cek Database MySQL:**
   ```sql
   SELECT id, user_id, date, clock_in_time, clock_out_time, status, late_minutes, calculated_wage, is_paid
   FROM attendances ORDER BY date DESC;
   ```
   - **Kriteria Lulus:** Baris absensi tercatat dengan `clock_in_time`, `clock_out_time`, `calculated_wage`, dan `is_paid = 0`. Refresh browser (`F5`) dan pastikan riwayat absensi tetap muncul.

---

## Tahap 3: Master Data Barang & Penerimaan Pembelian PO (Admin Gudang)
**Tujuan:** Mengisi stok awal gudang melalui PO Supplier resmi (bukan data dummy).

1. Login sebagai **Admin Gudang** (`diki@simak.local`).
2. Buka menu **Master Data Barang** → klik **Tambah Barang** (buat minimal 2 barang, misal:
   - `Beras Premium Ramos 5Kg` | Satuan: `karung` | Stok awal: `0` | HPP: `65000` | Harga Jual: `74000`
   - `Telur Ayam Ras Fresh 1Kg` | Satuan: `kg` | Stok awal: `0` | HPP: `24000` | Harga Jual: `28000`
3. Buka menu **Penerimaan & Stok → Penerimaan Pembelian PO**:
   - Isi **Supplier** (misal `PT Pangan Nusantara Jaya`), pilih metode **TEMPO (CREDIT)** atau **TRANSFER**.
   - Tambahkan barang di atas dengan qty masuk (misal `50 karung` beras @ Rp `65.000`, `40 kg` telur @ Rp `24.000`).
   - Ambil/upload **2 foto verifikasi** (Foto Nota/SJ & Foto Fisik Barang).
   - Klik **Simpan Penerimaan PO**.
4. **Cek Database MySQL:**
   ```sql
   SELECT id, sku, name, current_stock, cost_price, selling_price FROM products;
   SELECT id, invoice_number, supplier_name, total_amount, payment_method, status, is_paid FROM purchases_and_expenses;
   SELECT * FROM purchase_items;
   SELECT id, product_id, movement_type, quantity, cost_at_time, reference_id FROM stock_movements;
   SELECT id, transaction_number, account_code, debit, credit, status FROM general_ledger;
   ```
   - **Kriteria Lulus:** Stok di `products` bertambah (`50` dan `40`), `purchases_and_expenses` tercatat dengan `status = 'PENDING'`, dan jurnal `general_ledger` berstatus `PENDING`.

---

## Tahap 4: Verifikasi Nota Supplier & Kas Keluar Cepat (Akuntan)
**Tujuan:** Akuntan memverifikasi foto nota dari Admin dan mencatat pengeluaran operasional.

1. Login sebagai **Akuntan** (`accountant@simak.local`).
2. Buka menu **Antrean Verifikasi & Foto**:
   - Periksa bukti foto penerimaan PO dari Tahap 3, lalu klik **Setujui (Approve)**.
3. Buka menu **Kas Keluar Cepat**:
   - Catat 1 beban operasional (misal `Bensin & Tol Pengiriman`, Rp `150.000`, metode `CASH`).
   - Kembali ke **Antrean Verifikasi & Foto** → **Setujui (Approve)** transaksi kas keluar tersebut.
4. **Cek Database MySQL:**
   ```sql
   SELECT id, invoice_number, transaction_type, total_amount, status FROM purchases_and_expenses;
   SELECT id, transaction_number, account_code, debit, credit, status FROM general_ledger;
   ```
   - **Kriteria Lulus:** Kedua transaksi di `purchases_and_expenses` dan baris jurnal terkait di `general_ledger` berubah menjadi `status = 'APPROVED'`.

---

## Tahap 5: Pesanan Dapur MBG → Invoice & Surat Jalan (Admin & Akuntan)
**Tujuan:** Menguji alur penjualan lengkap dari pesanan dapur hingga terbitnya Invoice dan Surat Jalan.

1. Login sebagai **Admin Gudang** (`diki@simak.local`):
   - Buka **Katalog Produk** atau **Pesanan Dapur MBG** (di menu **Faktur & Invoice / Buat Pesanan Dapur MBG** sesuai alur Dapur) → buat 1 **Pesanan Dapur MBG** (misal `Dapur MBG Banjarnegara 01`, pesan `20 karung` Beras & `15 kg` Telur).
2. Login sebagai **Akuntan** (`accountant@simak.local`):
   - Buka **Faktur & Invoice → tab Pesanan Dapur MBG** → proses/terbitkan **Invoice (Faktur Penjualan)** secara **TEMPO (BELUM LUNAS)** dan pastikan muncul popup konfirmasi (tanpa langsung loncat ke halaman cetak).
3. **Cek Database MySQL:**
   ```sql
   SELECT id, order_number, kitchen_name, status, linked_invoice_number, linked_do_number FROM kitchen_orders;
   SELECT id, receipt_number, customer_name, grand_total, payment_method, payment_status, is_invoice_locked FROM sales;
   SELECT * FROM sale_items;
   SELECT id, do_number, sale_receipt_number, status, revision_count, return_notes FROM delivery_orders;
   ```
   - **Kriteria Lulus:** `sales` tercatat (`payment_status = 'UNPAID'`), `products.current_stock` berkurang sesuai penjualan, dan `delivery_orders` terbentuk bila invoice diterbitkan/lunas.

---

## Tahap 6: Pengiriman Lapangan, Revisi & Returan (Distribusi / Admin → Akuntan)
**Tujuan:** Memastikan returan dari revisi Admin maupun keluhan Distribusi masuk ke MySQL dan tampil di modul Akuntan.

1. Login sebagai **Admin Gudang** (`diki@simak.local`) → buka **Surat Jalan (SJ)**:
   - Klik **Revisi / Edit SJ** pada Surat Jalan yang ada.
   - Isi kolom **Catatan Returan / Tidak Sesuai** (misal: `kurang telur 2 kg`) → **Simpan Revisi**.
2. Login sebagai **Distribusi** (`sodik@simak.local`) → buka **Surat Jalan Pengiriman (SJ)**:
   - Ambil foto bukti sampai & klik **Konfirmasi Sampai (Delivered)** (atau tambahkan laporan keluhan jika ingin menguji input dari driver).
3. Login sebagai **Akuntan** (`accountant@simak.local`) → buka **Hutang & Penggajian → Pelunasan Utang Pemasok**:
   - Scroll ke bagian **Tindak Lanjut Keluhan & Returan Pengiriman (5-104)**.
   - Pastikan catatan returan Admin (`[Revisi/Returan Admin] kurang telur 2 kg`) muncul di daftar dengan status `OPEN`.
   - Klik **Tindak Lanjuti Keluhan**, isi nominal kerugian (misal `48000`) dan catatan, lalu klik **Selesaikan & Catat Jurnal**.
4. **Cek Database MySQL:**
   ```sql
   SELECT do_number, status, revision_count, return_notes, delivered_by FROM delivery_orders;
   SELECT id, do_number, issue_type, description, status, loss_amount, resolved_by FROM delivery_complaints;
   SELECT id, transaction_number, account_code, debit, credit, description FROM general_ledger WHERE account_code = '5-104';
   ```
   - **Kriteria Lulus:** `delivery_orders.return_notes` terisi, `delivery_complaints` berubah menjadi `RESOLVED`, dan jurnal beban `5-104` tercatat di `general_ledger`.

---

## Tahap 7: Pelunasan Piutang Dapur & Utang Pemasok (Akuntan — Cek Anti-Dobel)
**Tujuan:** Memastikan pelunasan dari halaman *Faktur Penjualan* maupun *Pelunasan Piutang* sinkron dan tidak pernah membuat jurnal ganda.

1. Login sebagai **Akuntan** (`accountant@simak.local`):
   - **Uji Piutang:** Buka **Faktur & Invoice**, klik **Tandai Lunas** pada Invoice Dapur MBG dari Tahap 5.
   - Lalu buka **Hutang & Penggajian → Pelunasan Utang Pemasok** (tabel *Pelunasan Piutang Dapur MBG*). Pastikan invoice tersebut otomatis berstatus **LUNAS / Sudah Lunas** dan tidak bisa dilunasi dua kali.
   - **Uji Utang Supplier:** Pada tabel *Utang Usaha ke Pemasok*, klik **Bayar / Lunasi Utang** untuk PO Tempo dari Tahap 3.
2. **Cek Database MySQL:**
   ```sql
   SELECT id, receipt_number, payment_status, paid_amount FROM sales;
   SELECT id, invoice_number, is_paid, paid_at FROM purchases_and_expenses;
   SELECT id, transaction_number, account_code, debit, credit, description
   FROM general_ledger WHERE id LIKE 'gl-rcv-%' OR id LIKE 'gl-pay-%';
   ```
   - **Kriteria Lulus:** `sales.payment_status = 'PAID'`, `purchases_and_expenses.is_paid = 1`, dan hanya ada **1 pasang** jurnal `gl-rcv-<saleId>-dr/cr` serta **1 pasang** `gl-pay-<purchaseId>-dr/cr` (tidak ada duplikat).

---

## Tahap 8: Penyesuaian Stok Rusak / Selisih (Admin Gudang)
**Tujuan:** Menguji pencatatan stok rusak agar sinkron ke `products`, `stock_movements`, dan jurnal `5-104`.

1. Login sebagai **Admin Gudang** (`diki@simak.local`) → buka **Penerimaan & Stok → Penyesuaian Stok Rusak**.
2. Pilih barang (misal `Telur Ayam Ras Fresh 1Kg`), isi qty rusak `1`, alasan `Pecah saat bongkar muat`, lalu **Simpan**.
3. **Cek Database MySQL:**
   ```sql
   SELECT id, name, current_stock FROM products;
   SELECT * FROM stock_movements WHERE movement_type = 'OUT_DAMAGED';
   SELECT * FROM general_ledger WHERE source_document_type = 'ADJUSTMENT';
   ```
   - **Kriteria Lulus:** Stok berkurang `1`, tercatat di `stock_movements`, dan jurnal `5-104` / `1-104` tersimpan di `general_ledger`.

---

## Tahap 9: Alur Gaji 2 Tahap (Ajukan Akuntan → Approve Owner → Generate & Bayar)
**Tujuan:** Memastikan Akuntan **tidak bisa** generate/bayar gaji sebelum Owner menyetujui, dan tombol Owner berubah menjadi **`Approved`** (terkunci).

1. Login sebagai **Akuntan** (`accountant@simak.local`) → buka **Hutang & Penggajian → Penggajian Karyawan**.
   - Pastikan tombol **Generate & Bayar (0 Approved)** dalam kondisi **non-aktif/terkunci**.
   - Klik **Ajukan ke Owner** (per karyawan atau **Ajukan ke Owner** di kanan atas).
   - Pastikan status berubah menjadi **Menunggu Approve Owner** dan `attendances.is_paid` di database masih `0`.
2. Login sebagai **Owner** (`owner@simak.local`) → buka **Executive Dashboard**:
   - Pada bagian **Pengajuan Slip Gaji dari Akuntan**, klik **Approve** (atau uji **Edit Gaji / Potongan → Simpan & Approve**).
   - Pastikan tombol langsung berubah menjadi **`Approved`** (hijau, non-aktif) dan tombol `Kembalikan ke Akuntan` hilang.
3. Login kembali sebagai **Akuntan** (`accountant@simak.local`) → buka **Hutang & Penggajian → Penggajian Karyawan**:
   - Pastikan status karyawan berubah menjadi **Approved Owner** dan tombol **Generate & Bayar** kini aktif.
   - Klik **Generate & Bayar**.
4. **Cek Database MySQL:**
   ```sql
   SELECT id, period, user_name, net_payout, approval_status, approved_by FROM payroll_slips;
   SELECT id, user_id, is_paid, payroll_reference_id FROM attendances;
   SELECT * FROM general_ledger WHERE source_document_type = 'PAYROLL';
   ```
   - **Kriteria Lulus:** `payroll_slips.approval_status = 'APPROVED_OWNER'`, `attendances.is_paid = 1`, dan jurnal `5-102` / `1-102` masuk ke `general_ledger`.

---

## Tahap 10: Audit Akhir Laporan Keuangan & Neraca (Akuntan / Owner)
**Tujuan:** Memastikan seluruh modul menghasilkan laporan akuntansi yang seimbang (*balanced*) dan konsisten.

1. Login sebagai **Owner** (`owner@simak.local`) atau **Akuntan** (`accountant@simak.local`).
2. Buka menu **Laporan Keuangan & GL** dan cek seluruh 6 tab secara berurutan:
   - **1. Jurnal Umum**
   - **2. Buku Besar**
   - **3. Laba Rugi**
   - **4. Neraca** → Pastikan status menunjukkan **`SEIMBANG (BALANCED)`** (`Selisih: Rp 0`).
   - **5. Arus Kas**
   - **6. Kartu Stok**
3. Refresh halaman (`F5`) dan pastikan seluruh angka tetap identik karena seluruh data diambil dari MySQL `SIMAK`.
