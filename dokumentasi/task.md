# Analisis Kebutuhan & Roadmap Tugas (task.md)
**Proyek SIMAK ERP — SCS Banjarnegara (Aggregator & Distribusi Kebutuhan Dapur MBG)**

---

## 1. Status Ringkasan Proyek
- **Progress Keseluruhan**: ~90% Selesai (Core ERP, Akuntansi GL, Presensi Privat, Payroll Approval Owner, PDF A4 Monokrom, & Sinkronisasi MySQL/ngrok)
- **Fondasi Sistem**: Database MySQL `SIMAK`, REST API Express di port `3001` (dengan Vite `/api` proxy untuk `localhost` & `ngrok`), Frontend React 19 + TypeScript + Tailwind CSS v4.
- **Tampilan Antarmuka**: Desain bersih modern, default **Light Mode** di semua perangkat dengan tombol toggle **Light / Dark Mode** di header dashboard (halaman Login independen selalu Light), serta floating bottom navigation bar di mobile.

---

## 2. Perkembangan yang Sudah Selesai (Done)

### A. Autentikasi, Tema & Kontrol Akun (Owner Full CRUD)
- [x] Halaman Login bersih terpusat dengan tombol **Absensi Karyawan** (tanpa PKL/Magang, tanpa daftar akun demo, selalu Light independen).
- [x] Default tema **Light** di semua perangkat (tidak terpengaruh tema gelap OS), disertai tombol toggle **Light / Dark** di header dashboard.
- [x] Peleburan peran **Kasir** ke **Admin Gudang & Distribusi** (3 peran utama: `admin`, `accountant`, `owner`).
- [x] **Owner Full CRUD** di semua modul operasional (tanpa batasan read-only).
- [x] **Pusat Kontrol Akun (Owner)**: Switch Account instan ke akun mana saja, ubah nama user, tambah akun, ubah PIN/role/upah, dan hapus akun.
- [x] Dukungan PIN alfanumerik (4–32 karakter) untuk login & absensi (`202511001AG` Admin Gudang, `202511002AP` Distribusi, `202511003AK` Akuntan).

### B. Gudang, Katalog & Pengadaan Supplier
- [x] Master Data Barang (`cost_price` & `selling_price` untuk mark-up, SKU, barcode, stok minimum) dengan Full CRUD.
- [x] Katalog Produk bersih (panel Keranjang Kasir telah dihapus sesuai alur B2B).
- [x] Penerimaan Pembelian Supplier (Tunai, Bank, Tempo/Kredit) wajib foto nota & foto fisik barang live + Moving Average HPP.
- [x] Penyesuaian stok rusak/hilang (`Stock Adjustment`).

### C. Faktur Penjualan & Surat Jalan (PDF Resmi A4)
- [x] Penerbitan Surat Jalan lebih awal (*standalone DO*) dan **Revisi Surat Jalan** otomatis berdasarkan nomor SJ.
- [x] Template **PDF Resmi A4 Monokrom (Hitam-Putih)** tanpa warna-warni untuk **Surat Jalan (DO)** dan **Invoice (Faktur Penjualan)** via `#print-sheet-portal`.

### D. Verifikasi Akuntan, Laporan Keuangan & Payroll Approval Owner
- [x] Antrean Verifikasi Split oleh Akuntan (`Approve` → posting GL otomatis, `Reject` → rollback stok tanpa jurnal beban `5-104`).
- [x] 14 Core Chart of Accounts (COA) dengan Laporan Laba Rugi, Buku Besar (GL), Arus Kas, dan Kartu Stok.
- [x] **Presensi Kehadiran Privat**: Setiap akun memiliki menu `Presensi Kehadiran` pribadi (otomatis mendeteksi Clock-In / Clock-Out, tidak bisa mengakses data/foto/gaji karyawan lain).
- [x] **Rekap Foto & Waktu Presensi** untuk Owner (melihat foto selfie & jam masuk/pulang seluruh karyawan).
- [x] **Kalkulasi Gaji, Potongan Absen & Approval Owner** di Modul Owner (lihat upah kotor, potongan keterlambatan, edit nominal, **Approve**, atau **Kembalikan ke Akuntan** dengan catatan).
- [x] **Laporan & Rekap Keputusan Owner** di Dashboard Akuntan (status Disetujui, Ditolak/Revisi, Menunggu, beserta catatan & waktu keputusan Owner).

### E. Database MySQL & Sinkronisasi
- [x] Sumber data tunggal MySQL (`SIMAK`) dengan `syncWithDatabase()` yang menimpa state lokal agar `localhost` dan `ngrok` menampilkan data identik.
- [x] Endpoint CRUD User (`/api/users`), Produk, Pembelian/Pengeluaran, Penjualan, Presensi, Mutasi Stok, dan Jurnal GL.

---

## 3. Backlog Pengembangan Berikutnya: Siklus Khusus SCS Banjarnegara – Dapur MBG *(Belum Dikerjakan)*

Sesuai model bisnis **SCS Banjarnegara sebagai aggregator/tangan ke-3 untuk Dapur MBG** (Dapur mengirim kebutuhan mingguan → SCS mencarikan ke supplier → mark-up harga → kirim dengan Surat Jalan → tagih Invoice):

### A. Untuk Pak Sodik (Distributor / Pengiriman Lapangan)
- [x] **Update Status Pengiriman & Upload Foto Barang Sampai**: Pak Sodik dapat menandai Surat Jalan sebagai terkirim/sampai sekaligus mengambil foto bukti serah terima barang di lokasi Dapur MBG.
- [x] **Form Keluhan / Selisih Pengiriman Lapangan**: Form di halaman Surat Jalan bagi Pak Sodik untuk mencatat keluhan dapur (barang kurang, rusak, atau minta ganti) langsung dari HP di lapangan.

### B. Untuk Diki (Admin Gudang & Penjualan)
- [x] **Modul Pesanan Mingguan Dapur MBG (Request Order)**: Mencatat daftar kebutuhan mingguan dari tiap Dapur MBG sebagai panduan belanja supplier, lalu dikonversi menjadi Surat Jalan & Invoice.
- [x] **Rekap Kebutuhan Dana Belanja Supplier**: Ringkasan nominal dana yang dibutuhkan saat supplier datang mengantar barang untuk diajukan ke Akuntan.
- [x] **Form Buat Invoice Penjualan B2B (Mark-Up Dapur MBG)**: Form pembuatan faktur tagihan langsung ke Dapur MBG (pilih Dapur, barang, harga jual setelah mark-up, metode Lunas/Tempo, dan tautan ke Surat Jalan).

### C. Untuk Karina (Akuntan)
- [x] **Pelunasan Piutang Dapur MBG (`1-103`)**: Menu mencatat pembayaran faktur Tempo dari Dapur MBG (`UNPAID` → `PAID`) dengan jurnal otomatis `Kas/Bank (Dr)` vs `Piutang Usaha (Cr)`.
- [x] **Tindak Lanjut Form Keluhan Pengiriman**: Menindaklanjuti laporan keluhan dari Pak Sodik (penyesuaian/potong tagihan invoice dapur atau pencatatan ke beban selisih/rusak `5-104`).
- [x] **Rekap Margin Mark-Up per Dapur / per Pengiriman**: Laporan perbandingan modal beli supplier vs harga jual mark-up ke Dapur MBG.

### D. Infrastruktur Database MySQL Lanjutan
- [x] Penambahan tabel & endpoint MySQL untuk `delivery_orders` (Surat Jalan + foto sampai), `delivery_complaints` (Form Keluhan), `kitchen_orders` (Pesanan Dapur MBG), dan `payroll_slips` (termasuk status approval Owner).
- [x] Ekspor Laporan Keuangan & Slip Gaji ke Excel (XLSX/CSV) / PDF.
