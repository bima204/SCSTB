# Analisis Kebutuhan & Roadmap Tugas (task.md)
**Proyek SIMAK ERP: POS, Manajemen Gudang, Akuntansi Double-Entry & Penggajian**

---

## 1. Status Ringkasan Proyek
- **Progress Keseluruhan**: ~82% Selesai
- **Fondasi Sistem**: Database MySQL `SIMAK` aktif, REST API server Node.js/Express di port 3001, Frontend React 19 + TypeScript + Tailwind CSS.
- **Tampilan Antarmuka**: Sidebar Royal Blue tunggal responsif, mode Light/Dark toggle, dan dashboard per-role selalu di posisi paling atas.

---

## 2. Checklist Kebutuhan Sistem (Sudah vs Belum)

### A. Autentikasi & Antarmuka Utama (UI/UX)
- [x] Desain halaman Login exact match sesuai mockup referensi (kartu biru kiri, tombol merah Sign In, ilustrasi laptop kanan).
- [x] Pembatasan mode Light Only di halaman login dan Dual Mode (Light/Dark) setelah login.
- [x] Arsitektur Sidebar Terpusat dalam 1 file (`AppSidebar.tsx`) dengan palet Royal Blue Gradient.
- [x] Menu Dashboard selalu di urutan paling atas di sidebar untuk setiap peran pengguna.
- [x] Perbaikan tinggi sidebar (`h-screen sticky`) sehingga footer user & tombol Logout tidak terpotong pada halaman panjang.
- [x] Auto-redirect ke Dashboard spesifik saat login atau saat berpindah akun di navbar atas.
- [x] Dukungan responsif mobile drawer (`<768px`) lengkap dengan tombol hamburger, backdrop animasi, dan tombol close.
- [x] Fitur Pengaturan Keamanan Akun & Ubah PIN 6-digit mandiri (diakses via tombol Setting navbar dan icon gear footer sidebar).

---

### B. Modul Kasir & Point of Sale (POS)
- [x] Pencarian produk real-time via Nama Barang, SKU, atau Scan Barcode.
- [x] Filter kategori produk (Sembako, Minuman, Makanan Ringan, dll).
- [x] Validasi ketersediaan stok fisik di kasir (mencegah penjualan saat stok habis).
- [x] Perhitungan subtotal, diskon, uang diterima, dan uang kembalian.
- [x] Metode pembayaran Tunai (Kas Laci) dan Non-Tunai (QRIS / Bank).
- [x] Pengurangan stok otomatis saat transaksi checkout berhasil.
- [x] Pencatatan mutasi keluar `OUT_SALE` ke kartu stok.
- [x] Posting otomatis ke General Ledger: Kas/Bank (Dr), Penjualan (Cr), HPP (Dr), Persediaan (Cr).
- [x] Pop-up cetak struk kasir (*Print Receipt Modal*) setelah transaksi sukses.
- [ ] Fitur *Hold/Park Transaction* (menunda transaksi pelanggan yang belum selesai belanja).
- [ ] Integrasi cetak langsung ke printer thermal POS (Bluetooth/ESC-POS 58mm & 80mm).
- [ ] Dukungan diskon bertingkat (grosir/member toko) dan barcode scanner hardware USB tanpa delay.

---

### C. Modul Gudang & Penerimaan Barang (Admin)
- [x] Form input penerimaan faktur pembelian barang dari supplier.
- [x] Pilihan metode pembayaran pembelian: Tunai, Transfer Bank, atau Kredit/Tempo.
- [x] Anti-Fraud Kamera: Pengambilan foto nota faktur & foto fisik barang live via kamera (WebP).
- [x] Penambahan stok fisik seketika di gudang.
- [x] Rekalkulasi Harga Pokok Penjualan (HPP) otomatis dengan metode **Moving Average**.
- [x] Pencatatan transaksi sebagai `PENDING` menunggu audit Akuntan (*Split Approval*).
- [x] Fitur penyesuaian stok manual / barang rusak (*Stock Adjustment / Damaged Out*).
- [ ] Fitur Return Barang ke Supplier (Retur Pembelian jika barang cacat/salah kirim).
- [ ] Fitur Stock Opname periodik dengan tabel perbandingan stok sistem vs hitungan fisik.
- [ ] Master data manajemen supplier (alamat, kontak sales, termin pembayaran).

---

### D. Modul Pengeluaran Kas Kecil (Kasir & Admin)
- [x] Pencatatan pengeluaran kas darurat (plastik/kemasan, bensin, token listrik, ATK).
- [x] Pengambilan foto struk belanja live via kamera sebagai bukti sah.
- [x] Estimasi pemotongan uang fisik laci kasir secara langsung di dashboard kasir.
- [x] Penerusan transaksi ke antrean verifikasi akuntan.
- [ ] Batasan limit maksimal kas kecil kasir per shift (misal max Rp 100.000/transaksi).

---

### E. Modul Verifikasi & Audit (Akuntan)
- [x] Tabel antrean verifikasi nota pembelian & kas keluar status `PENDING`.
- [x] Pemeriksaan dokumen fisik foto nota dan foto barang dengan timestamp watermark.
- [x] Tombol **Approve**: Mengesahkan transaksi dan otomatis menerbitkan baris jurnal General Ledger.
- [x] Tombol **Reject**: Membatalkan transaksi draf dengan input alasan penolakan.
- [x] Kaidah Akuntansi: Rollback stok fisik tanpa membebankan jurnal selisih `5-104` jika draf pembelian ditolak akuntan.
- [ ] Filter antrean verifikasi berdasarkan rentang tanggal dan nama staf penginput.
- [ ] Log riwayat approval/rejection terdahulu yang sudah selesai diverifikasi.

---

### F. Modul Buku Besar & Laporan Keuangan (Akuntansi)
- [x] Standar Double-Entry Bookkeeping seimbang (Total Debit = Total Kredit).
- [x] 14 Core Chart of Accounts (COA) resmi toko retail (termasuk 3-103 Prive Pemilik dan 2-102 Beban Gaji Terutang).
- [x] Laporan Laba Rugi (Profit & Loss) real-time: Pendapatan Bruto, HPP, Laba Kotor, Beban, Laba Bersih.
- [x] Buku Besar Umum (General Ledger) per akun COA.
- [x] Laporan Arus Kas Masuk & Keluar (Cash Flow) pergerakan kas laci & bank.
- [x] Kartu Mutasi Stok Barang Dagang (in-flow & out-flow per SKU).
- [x] Filter status laporan: Hanya APPROVED vs Termasuk PENDING.
- [ ] Ekspor Laporan Keuangan ke format Excel (XLSX) dan PDF.
- [ ] Laporan Neraca Saldo (Balance Sheet: Aset = Kewajiban + Ekuitas).
- [ ] Pelunasan faktur hutang supplier tempo (`2-101`) dengan pilihan rekening bank bayar.

---

### G. Modul Absensi & Penggajian (Payroll)
- [x] Kiosk Absensi Live dengan pemilihan shift (Shift Pagi / Shift Siang).
- [x] Validasi PIN 6-digit keamanan per karyawan.
- [x] Kamera live capture bukti foto wajah saat Clock In & Clock Out.
- [x] Deteksi otomatis status kehadiran: Tepat Waktu (PRESENT) atau Terlambat (LATE) dengan grace period 15 menit.
- [x] Perhitungan menit keterlambatan otomatis.
- [x] Rumus kalkulasi slip gaji selaras: (Hari Hadir × Upah Harian) - (Hari Telat × Denda Telat Harian).
- [x] Pencairan gaji karyawan dengan auto-posting jurnal pengeluaran kas bank (`5-102` Dr vs `1-102` Cr).
- [ ] Rekapitulasi absensi bulanan per karyawan dalam bentuk tabel kalender kehadiran.
- [ ] Cetak / Download Slip Gaji PDF untuk diserahkan ke masing-masing karyawan.
- [ ] Komponen tunjangan tambahan (bonus lembur / insentif penjualan kasir).

---

### H. Modul Dashboard Eksekutif (Owner)
- [x] KPI Eksekutif: Gross Revenue, Net Profit, Liquid Cash/Bank, dan Total Valuasi Persediaan.
- [x] Toggle kalkulasi laba bersih (Approved Only vs Include Pending).
- [x] Visualisasi ringkasan efisiensi operasional dan rating staf.
- [x] Pemantauan live kehadiran staf kerja hari ini.
- [x] Enforce Hak Akses Owner: Mode Read-Only Monitoring pada modul operasional (POS, Penerimaan Stok, Kas Keluar) untuk menjaga *Segregation of Duties*.
- [ ] Grafik tren omset harian/bulanan (Line Chart / Bar Chart interaktif).
- [ ] Analisis produk terlaris (*Top 5 Best-Selling Products*) dan produk lambat (*Dead Stock*).

---

### I. Database & Konektivitas Backend
- [x] Skema database MySQL `SIMAK` dengan 11 tabel relasional dan foreign keys.
- [x] Backend Express API (port 3001) terhubung ke MySQL connection pool.
- [x] Pembersihan data dummy: Memulai transaksi dari 0 data dengan master COA, user, dan shift bersih.
- [x] Master data 6 produk awal dengan stok awal 0 unit siap transaksi.
- [x] Sinkronisasi dua arah frontend-backend saat aplikasi dimuat (`syncWithDatabase`).
- [ ] Migrasi penuh endpoint POS Checkout & Pembelian untuk menulis langsung ke database MySQL selain LocalStorage fallback.
- [ ] Fitur backup otomatis database MySQL harian ke file `.sql` arsip.

---

## 3. Rekomendasi Prioritas Pengembangan Selanjutnya (Sprint Plan)

1. **Prioritas 1 (Operasional Kasir & Penjualan)**:
   - Integrasi cetak langsung printer thermal Bluetooth/USB ESC-POS.
   - Master data produk: Form tambah, edit harga jual/beli, dan barcode baru langsung dari admin.
2. **Prioritas 2 (Finansial & Utang Supplier)**:
   - Form pelunasan invoice hutang tempo supplier (Accounts Payable Settlement) di modul Akuntan.
   - Ekspor laporan Laba Rugi dan Neraca ke file Excel / PDF.
3. **Prioritas 3 (SDM & Slip Gaji)**:
   - Fitur cetak slip gaji karyawan perorangan (PDF).
   - Pengaturan jam shift dinamis langsung dari antarmuka tanpa edit database manual.
