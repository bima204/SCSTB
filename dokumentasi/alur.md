# Dokumentasi Alur Sistem SIMAK ERP
**Sistem Terintegrasi Gudang & Distribusi, Faktur & Surat Jalan, Akuntansi (General Ledger), Presensi Privat, dan Penggajian (Payroll)**

---

## 1. Ikhtisar Arsitektur & Peran Pengguna (RBAC)
Sistem **SIMAK ERP** (SCS Banjarnegara) membagi tanggung jawab operasional menjadi **3 peran utama** (peran Kasir telah dilebur ke dalam Admin Gudang & Distribusi), dengan kontrol penuh di tangan **Owner**:

```mermaid
flowchart TD
    subgraph RBAC["Peran Pengguna & Ruang Lingkup"]
        A["1. Admin Gudang & Distribusi (Gabungan Kas & Gudang)"]
        B["2. Akuntan (Audit, Verifikasi & Payroll)"]
        C["3. Owner (Full CRUD, Switch Akun & Approval Gaji)"]
    end

    A -->|"Penerimaan Stok, Faktur/SJ & Kas Keluar"| V["Antrean Verifikasi (Split)"]
    A -->|"Presensi Masuk / Pulang (Privat)"| P["Kalkulasi Upah & Potongan Absen"]
    B -->|"Presensi Masuk / Pulang (Privat)"| P

    V -->|"Approve / Tolak"| B
    B -->|"Posting Otomatis"| GL["General Ledger & Jurnal Umum"]
    B -->|"Ajukan Slip Gaji"| C

    C -->|"Edit / Approve / Kembalikan ke Akuntan"| B
    GL -->|"Laporan Finansial Real-time"| C
    P -->|"Rekap Foto & Kalkulasi Potongan"| C
```

> [!IMPORTANT]
> **Wewenang Penuh Owner (Full CRUD & Kontrol Akun)**:
> - **Owner** memiliki akses **Full CRUD** di seluruh modul operasional maupun pengaturan akun (`Tambah`, `Ubah Nama/Email/Role/PIN/Upah`, dan `Hapus` akun).
> - **Owner** dapat melakukan **Ganti Akun Instan (Owner Switch)** ke akun mana saja dari menu Pengaturan tanpa memasukkan ulang kata sandi.
> - **Owner** dapat meninjau foto selfie kehadiran seluruh karyawan, melihat kalkulasi gaji dan potongan absensi, serta mengedit, menyetujui (`Approve`), atau mengembalikan slip gaji ke Akuntan.

---

## 2. Alur Kerja Inti Antar Modul

### A. Alur Penerimaan Barang Dagang & Penyesuaian Stok (Admin Gudang)
Ketika barang pesanan dari pemasok/supplier tiba di gudang:
1. **Penerimaan Fisik & Input**:
   - Admin membuka menu `Penerimaan & Stok` → `Penerimaan Pembelian PO`.
   - Memilih nama supplier, metode pembayaran (Tunai, Bank, atau Tempo/Kredit), dan memasukkan daftar produk beserta jumlah & harga beli satuan.
   - **Wajib Bukti Fisik**: Mengambil foto nota faktur supplier dan foto fisik barang via kamera live.
2. **Efek Langsung ke Stok & HPP**:
   - Jumlah stok produk bertambah seketika (*real-time inventory update*).
   - Sistem menghitung ulang Harga Pokok Penjualan (HPP) menggunakan metode **Moving Average**:
     $$\text{HPP Baru} = \frac{(\text{Stok Lama} \times \text{HPP Lama}) + (\text{Qty Masuk} \times \text{Harga Beli Baru})}{\text{Stok Lama} + \text{Qty Masuk}}$$
3. **Pemisahan Finansial (Split Verification)**:
   - Status transaksi masuk sebagai `PENDING` (kas/bank belum berkurang dan utang dagang belum dibukukan sampai diverifikasi oleh Akuntan).

---

### B. Alur Katalog Produk, Faktur Penjualan & Surat Jalan (PDF Resmi A4)
1. **Katalog & Master Data Barang**:
   - Admin mengelola SKU, harga beli/jual, stok minimum, dan stok fisik pada `Master Data Barang` serta memantau ketersediaan produk pada `Katalog Produk`.
2. **Faktur Penjualan (Invoice) & Surat Jalan (Delivery Order)**:
   - Mendukung penerbitan **Surat Jalan Lebih Awal** (standalone), **Revisi Surat Jalan** otomatis berdasarkan nomor SJ, serta status Faktur (`LUNAS` / `BELUM LUNAS (TEMPO)`).
   - **Cetak / Simpan PDF A4 Monokrom**: Format cetak resmi A4 hitam-putih bersih tanpa warna-warni melalui portal cetak khusus (`#print-sheet-portal`).

---

### C. Alur Kas Keluar Cepat (Petty Cash Operasional)
Digunakan untuk mencatat pengeluaran harian operasional (Plastik/Kemasan, Bensin/Logistik, Listrik/Air/Token, Konsumsi, ATK):
1. Admin membuka menu `Kas Keluar Cepat`.
2. Memilih kategori, nominal pengeluaran, sumber dana, dan mengambil foto struk/nota asli via kamera live.
3. Transaksi masuk ke antrean verifikasi Akuntan dengan status `PENDING`.

---

### D. Alur Verifikasi & Audit Akuntan (Verification Queue)
1. **Pemeriksaan Dokumen**: Akuntan membuka `Antrean Verifikasi` dan memeriksa bukti foto nota pembelian atau struk kas keluar.
2. **Keputusan Approval**:
   - **Disetujui (Approve)**: Sistem menerbitkan baris **General Ledger (GL)** otomatis sesuai akun COA (`1-101`, `1-102`, `1-104`, `2-101`, `5-103`).
   - **Ditolak (Reject)**: Akuntan menyertakan alasan penolakan; sistem melakukan **Rollback Stok Fisik** tanpa membentuk jurnal beban `5-104`.

---

### E. Alur Presensi Kehadiran Privat & Penggajian (Payroll + Approval Owner)
1. **Presensi Kehadiran Privat (Clock-In & Clock-Out)**:
   - Karyawan dapat absen dari halaman masuk (`Absensi Karyawan` dengan verifikasi PIN alfanumerik + kamera selfie) **atau** dari menu `Presensi Kehadiran` di dalam akun masing-masing.
   - **Privasi Ketat**: Di dalam akun staf non-Owner (`Admin` & `Akuntan`), halaman presensi bersifat **privat** — hanya menampilkan akun pribadi yang sedang login, otomatis mendeteksi status **Absen Masuk (Clock-In)** atau **Absen Pulang (Clock-Out)** hari ini, dan tidak dapat mengakses data/gaji/foto karyawan lain.
   - Keterlambatan melewati masa tenggang (15 menit) dihitung otomatis berdasarkan tarif denda per jam.
2. **Pengajuan Payroll oleh Akuntan**:
   - Akuntan membuka `Hutang & Penggajian` untuk merekap absensi belum dibayar (`is_paid = false`) dan menerbitkan slip gaji dengan status awal `Menunggu Owner`.
   - Formula perhitungan upah bersih:
     $$\text{Total Diterima} = (\text{Total Hari Hadir} \times \text{Upah Harian}) - \text{Potongan Keterlambatan}$$
3. **Tinjau, Edit, Approve, atau Kembalikan oleh Owner**:
   - Di **Modul Owner** (`Executive Dashboard`), Owner dapat melihat:
     - Rekap foto selfie dan waktu masuk/pulang seluruh karyawan.
     - Tabel kalkulasi **Upah/Hari**, **Hari Hadir**, **Menit Terlambat**, **Gaji Kotor**, **Potongan Absen**, dan **Estimasi Gaji Bersih**.
   - Owner dapat meng-**Edit Gaji / Potongan** beserta catatan, lalu memilih **Approve** (`Disetujui Owner`) atau **Kembalikan ke Akuntan** (`Dikembalikan ke Akuntan`).
   - Status dan catatan Owner langsung muncul di halaman Penggajian Akuntan.

---

## 3. Bagan Alur Data Transaksi (State Transition)

```mermaid
stateDiagram-v2
    [*] --> InputTransaksi: Admin Input Nota / Kas Keluar
    InputTransaksi --> StokUpdate: Stok Fisik Bertambah Sementara
    StokUpdate --> AntreanPending: Status PENDING (Belum Masuk GL)

    AntreanPending --> Approved: Akuntan Menyetujui (Approve)
    AntreanPending --> Rejected: Akuntan Menolak (Reject)

    Approved --> PostingJurnal: Posting General Ledger (GL)
    Rejected --> RollbackStokFisik: Koreksi Stok Fisik Tanpa Jurnal Beban

    PostingJurnal --> [*]
    RollbackStokFisik --> [*]
```

---

## 4. Sinkronisasi Database MySQL, Akses Remote (ngrok) & Tema Tampilan
1. **Sumber Data Tunggal MySQL (`SIMAK`)**:
   - Seluruh data master (`users`, `products`, `shifts`, `chart_of_accounts`) dan transaksi (`sales`, `purchases_and_expenses`, `stock_movements`, `attendances`, `general_ledger`) disimpan dan disinkronkan langsung dengan database MySQL melalui server Express (`npm run server` pada port `3001`).
   - Vite mem-proxy seluruh request `/api/*` ke `http://127.0.0.1:3001`, sehingga aplikasi berjalan identik baik melalui `localhost:5173` maupun tunnel **ngrok**.
2. **Tema Tampilan Default Light & Toggle Dark Mode**:
   - Semua perangkat selalu menggunakan tema **Light** secara default (tidak mengikuti tema OS).
   - Pengguna dapat beralih antara **Light Mode** dan **Dark Mode** kapan saja melalui tombol toggle di kanan atas header dashboard.

---

## 5. Ringkasan Navigasi Per-Role pada Sidebar
Setiap akun yang login langsung diarahkan ke dashboard utamanya di urutan paling atas sidebar:

1. **Admin Gudang & Distribusi (`admin`)**:
   - `Dashboard Gudang & Kas`
   - `Katalog Produk`
   - `Master Data Barang`
   - `Penerimaan & Stok` (`Penerimaan Pembelian PO`, `Penyesuaian Stok Rusak`)
   - `Faktur & Surat Jalan` (`Faktur Penjualan`, `Surat Jalan Pengiriman`)
   - `Kas Keluar Cepat`
   - `Presensi Kehadiran` *(Privat: Absen Masuk/Pulang & Rekap Pribadi)*

2. **Akuntan (`accountant`)**:
   - `Dashboard Akuntan`
   - `Faktur & Surat Jalan`
   - `Antrean Verifikasi`
   - `Laporan Keuangan & GL` (`Laba Rugi`, `Buku Besar`, `Arus Kas`, `Kartu Stok`)
   - `Hutang & Penggajian` (`Penggajian Karyawan`, `Pelunasan Utang Pemasok`)
   - `Presensi Kehadiran` *(Privat: Absen Masuk/Pulang & Rekap Pribadi)*

3. **Owner (`owner`)**:
   - `Executive Dashboard` *(KPI Keuangan, Arus Kas, Rekap Foto Presensi, & Kalkulasi/Edit/Approve Gaji)*
   - `Faktur & Surat Jalan`
   - `Laporan Keuangan & GL`
   - `Antrean Verifikasi`
   - `Hutang & Penggajian`
   - `Master Data Barang`
   - `POS Kasir`
   - `Penerimaan Stok`
   - `Kas Keluar`
   - `Presensi Kehadiran Karyawan` *(Rekap Seluruh Karyawan)*
