# Daftar Revisi Sistem SIMAK ERP (`revisi.md`)
**Catatan Revisi Alur Role, Dokumen, Ekspor Data, & Perbaikan Teknis (2–3 Desember 2026)**

---

## 1. Perubahan Pembagian Tugas & Hak Akses Modul

| Fitur / Modul | Sebelumnya | Revisi Terbaru |
| :--- | :--- | :--- |
| **Harga Jual Produk** | Dapat diatur di Admin | **Dipindah ke Akuntan** — hapus pengaturan/tampilan harga jual di modul Admin |
| **Foto Barang & Foto Nota** | Diinput Admin | Diteruskan & masuk ke **Akuntan** |
| **Faktur & Invoice** | Di Admin | **Dipindah ke Akuntan** |
| **Surat Jalan (SJ)** | Gabung dengan Faktur | **Dipegang oleh Admin** |
| **Kas Keluar Cepat** | Di Admin | **Dipindah ke Akuntan** |
| **Pengantaran / Returan** | Ada upload foto barang sampai & form keluhan terpisah | **Tidak perlu foto** (cukup Surat Jalan). Jika ada **returan**, langsung **ditulis/dicatat di Surat Jalan (SJ)** |

---

## 2. Daftar Tugas Revisi (Checklist)

### A. Penyesuaian Role & Modul
- [x] **Harga Jual ke Akuntan**:
  - Hapus input/tampilan harga jual pada halaman Admin (`Master Data Barang` / `Katalog Produk`).
  - Berikan akses pengaturan harga jual (mark-up) kepada **Akuntan**.
- [x] **Foto Barang & Nota ke Akuntan**:
  - Pastikan seluruh bukti foto barang dan foto nota masuk/tersedia di modul **Akuntan**.
- [x] **Pemisahan Faktur/Invoice & Surat Jalan**:
  - **Faktur Penjualan (Invoice)** hanya dikelola di modul **Akuntan**.
  - **Surat Jalan (SJ)** dikelola di modul **Admin** (tanpa akses Faktur/Invoice).
- [x] **Kas Keluar Cepat ke Akuntan**:
  - Pindahkan akses menu **Kas Keluar Cepat** ke sidebar & modul **Akuntan** (hapus dari Admin).
- [x] **Penyederhanaan Pengantaran & Returan di SJ**:
  - Hapus kewajiban/tombol **upload foto barang sampai** pada pengantaran karena sudah menggunakan Surat Jalan.
  - Sediakan kolom/catatan **Returan** langsung di **Surat Jalan (SJ)** (baik di form SJ maupun di cetakan PDF Surat Jalan).

### B. Fitur Ekspor Data Stok
- [x] **Download / Ekspor Data Stok (Excel & PDF)**:
  - Tambahkan tombol **Ekspor Excel** dan **Ekspor / Cetak PDF** pada data stok barang (`Master Data Barang` / `Kartu Stok`) untuk keperluan *cross-check* fisik gudang.

### C. Perbaikan Bug, Mobile UI & CRUD
- [x] **Perbaikan Bug Tombol**:
  - Audit seluruh tombol di semua halaman (pastikan tidak ada tombol mati, salah arah navigasi, atau tidak merespons klik).
- [x] **Kesesuaian Tampilan Mobile**:
  - Periksa dan rapikan layout responsif di layar HP (tabel, modal, form input, header, dan bottom navigation bar agar tidak terpotong atau bertumpuk).
- [x] **Perbaikan CRUD & Sinkronisasi Database**:
  - Pastikan seluruh operasi **Create, Read, Update, Delete (CRUD)** pada Produk, User/PIN, Penerimaan, Surat Jalan, Faktur, Kas Keluar, dan Payroll berjalan mulus dan tersimpan penuh ke database MySQL.

---

### D. Autentikasi, Manajemen Akun, & Keamanan Role (3 Desember 2026)
- [x] **Login Bersih & Aman**:
  - Menggunakan `sessionStorage` agar membuka link baru selalu diarahkan ke halaman login terlebih dahulu.
  - Mengosongkan form email & PIN/sandi dari nilai awal maupun autofill browser, serta menambahkan tombol ikon mata (lihat/sembunyikan sandi).
- [x] **User 100% Dari Database MySQL**:
  - Menghapus data user hardcoded di kode (`INITIAL_USERS = []`), menyinkronkan login langsung ke tabel `users` MySQL, dan membuat dokumentasi daftar akun di `dokumentasi/sandi.md`.
  - Mengubah PIN/sandi default Owner (`Denny Yulloh`) menjadi `12345`.
- [x] **Role `distribusi` & Pembatasan Fitur Owner**:
  - Memisahkan role `distribusi` untuk Sodik (bukan `admin`) hingga ke tipe sistem dan `ENUM` tabel `users` MySQL.
  - Membatasi fitur **Kelola Akun & PIN (CRUD)** dan **Ganti Akun (Owner Switch)** hanya untuk **Owner**; user lain hanya dapat mengakses ganti PIN pribadi.
  - Menampilkan daftar user pada menu Pengaturan Owner dalam format tabel rapi (Nama, Role, Email, PIN/Sandi, Upah Harian, Aksi) serta memperbaiki bug nama user yang kembali ke default.

### E. Alur Bisnis, Laporan Akuntansi, & Pengalaman Pengguna (3 Desember 2026)
- [x] **Penerimaan Barang & Stok (Admin)**:
  - Dropdown master barang berfungsi sebagai template opsional (Admin dapat langsung mengetik nama barang baru dan satuannya).
  - Menambahkan validasi ketat agar form yang belum lengkap gagal disimpan meskipun foto sudah diambil, sementara **Catatan Penerimaan** dibuat opsional.
- [x] **Alur Pesanan Dapur MBG → Invoice Belum Lunas → Surat Jalan Otomatis**:
  - Pesanan Dapur MBG yang diinput Admin langsung menerbitkan Invoice berstatus **`BELUM LUNAS`** di sistem maupun cetakan PDF (baru berubah `LUNAS` setelah diklik Akuntan).
  - Akuntan berperan sebagai verifikator: dapat **`Tandai Lunas`** atau **`Tolak`** beserta alasan penolakan (mengembalikan ke Admin).
  - Saat pesanan ditolak Akuntan, status Invoice ikut ditandai **`DITOLAK (MENUNGGU ADMIN)`** hingga Admin memperbaiki & mengajukan ulang melalui tombol **`Perbaiki & Ajukan Ulang`**.
  - Setelah Invoice disetujui/diterbitkan Akuntan, **Surat Jalan otomatis terbit** dan siap dicetak di modul Admin (Akuntan tidak mengelola Surat Jalan dan tidak bisa mengedit pesanan, namun tetap memiliki tombol darurat `+ Pesanan Dapur MBG`).
- [x] **Revisi Surat Jalan (SJ)**:
  - Admin dapat menambah barang lain, mengganti produk, mengubah kuantitas, dan menghapus baris barang pada modal Revisi SJ.
- [x] **Penentuan Harga Jual Khusus Akuntan**:
  - Menghapus tombol `+ Tambah Produk Baru` dan aksi hapus produk dari Akuntan; Akuntan hanya dapat mengatur **Harga Jual** (`Atur Harga Jual`), dan barang tanpa harga jual ditandai badge **`Perlu Harga Jual`**.
- [x] **Laporan Keuangan, Antrean Verifikasi, & Penggajian**:
  - Mengurutkan menu Laporan Keuangan sesuai siklus akuntansi: **1. Jurnal Umum → 2. Buku Besar → 3. Laba Rugi → 4. Arus Kas → 5. Kartu Stok**.
  - Mengubah label Kartu Stok ke bahasa Indonesia (`Masuk (Pembelian)`, `Keluar (Penjualan)`, `Keluar (Rusak)`, `Penyesuaian`).
  - Memperbaiki tipe angka `decimalNumbers: true` dan `dateStrings: ['DATE']` di backend MySQL serta kode akun COA (`1-101`, `1-102`, `2-101`) di Dashboard Akuntan agar tidak tampil `Rp NaN` atau `Rp 0`.
  - Menyederhanakan pesan notifikasi transaksi ke bahasa sehari-hari (`Bank BRI`, `Kas Tunai`, tanpa kode angka akun), memformat waktu dokumen menjadi **`WIB`**, dan memperhalus UI antrean verifikasi dengan tombol geser kiri/kanan + modal **Lihat Semua**.
  - Membuat pelunasan utang pemasok idempoten (sekali klik langsung berubah menjadi badge **`LUNAS`** tanpa posting jurnal ganda).
  - Mengelompokkan rekap gaji **per bulan per karyawan** dengan tombol **`Detail`** harian, dukungan **Generate & Bayar Semua** maupun **Generate** manual per 1 orang, serta fitur penentuan **Tanggal Cair Gaji** oleh **Owner**.
- [x] **Template Dokumen PDF, Pop-Up Global, Logo, & Seed Data**:
  - Menyesuaikan template PDF **Invoice** dan **Formulir Pengiriman Barang (Surat Jalan)** sesuai PDF acuan PT. Surya Cerah Semesta lengkap dengan `logo scs.png`, `cap.png`, dan penandatangan **Bagian Keuangan** otomatis atas nama Akuntan.
  - Membuat komponen portal pop-up global (`PopupAlertModal`) agar seluruh notifikasi form tampil utuh di tengah layar laptop (tidak terpotong) dan modal form otomatis tertutup saat sukses.
  - Membuat ikon logo vektor khusus tampilan sistem (`public/app-logo.svg`) pada Sidebar, Login, dan Favicon.
  - Menyediakan script seed simulasi 1 bulan penuh (`scripts/seedMonth.ts`) dengan data lengkap, laba bersih positif, dan jurnal *double-entry* seimbang.
