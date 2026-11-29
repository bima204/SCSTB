# Dokumentasi Alur Sistem SIMAK ERP
**Sistem Terintegrasi Kasir (POS), Gudang & Pembelian, Akuntansi (General Ledger), dan Penggajian (Payroll)**

---

## 1. Ikhtisar Arsitektur & Peran Pengguna (RBAC)
Sistem **SIMAK ERP** dirancang dengan prinsip pemisahan tugas (*Segregation of Duties*) untuk mencegah manipulasi data fisik maupun finansial. Terdapat 4 peran (Role) utama yang memiliki hak akses dan batas wewenang kerja masing-masing:

```mermaid
flowchart TD
    subgraph RBAC["Peran Pengguna & Ruang Lingkup"]
        A["1. Admin (Gudang & Stok)"]
        B["2. Kasir (Front-End POS)"]
        C["3. Akuntan (Audit & Verifikasi)"]
        D["4. Owner (Eksekutif / Read-Only Monitoring)"]
    end

    A -->|"Faktur Masuk & Bukti Fisik"| V["Antrean Verifikasi (Split)"]
    B -->|"Kas Keluar Operasional & Struk"| V
    B -->|"Presensi Shift Masuk/Keluar"| P["Perhitungan Penggajian (Payroll)"]
    
    V -->|"Approve / Tolak"| C
    C -->|"Posting Otomatis"| GL["General Ledger & Jurnal Umum"]
    C -->|"Proses Pembayaran Gaji"| GL
    
    GL -->|"Laporan Finansial Real-time"| D
    P -->|"Laporan Beban Upah"| D
```

> [!IMPORTANT]
> **Pemisahan Wewenang (Segregation of Duties)**:
> Staf operasional (Admin & Kasir) hanya berwenang menginput transaksi fisik/lapangan. Jurnal akuntansi dan pengakuan hutang/kas resmi hanya dapat dibukukan melalui persetujuan Akuntan. Akun Owner dirancang dengan hak akses *Read-Only* pada modul operasional untuk menjaga keabsahan audit internal.

---

## 2. Alur Kerja Inti Antar Modul

### A. Alur Penerimaan Barang Dagang (Gudang & Admin)
Ketika barang pesanan dari pemasok/supplier tiba di gudang atau toko:
1. **Penerimaan Fisik & Input**:
   - Admin membuka menu `Penerimaan Stok & Supplier`.
   - Admin memilih nama supplier, metode pembayaran (Tunai, Bank, atau Tempo/Kredit), dan memasukkan daftar produk beserta jumlah & harga beli satuan.
   - **Wajib Bukti Fisik**: Admin mengunggah/mengambil foto nota faktur supplier dan foto fisik barang yang tiba (tercantum timestamp watermark live).
2. **Efek Langsung ke Stok & HPP**:
   - Jumlah stok produk bertambah seketika (*real-time inventory update*).
   - Sistem secara otomatis menghitung ulang Harga Pokok Penjualan (HPP) menggunakan metode **Moving Average**:
     $$\text{HPP Baru} = \frac{(\text{Stok Lama} \times \text{HPP Lama}) + (\text{Qty Masuk} \times \text{Harga Beli Baru})}{\text{Stok Lama} + \text{Qty Masuk}}$$
3. **Pemisahan Finansial (Split Verification)**:
   - Status transaksi masuk sebagai `PENDING`.
   - **Catatan Penting**: Kas/Bank belum berkurang dan hutang dagang belum resmi dibukukan sampai diverifikasi oleh Akuntan untuk mencegah pengeluaran dana fiktif.

---

### B. Alur Penjualan Kasir (POS Terminal)
Melayani transaksi pembelian pelanggan di meja kasir:
1. **Pencarian Produk & Keranjang**:
   - Kasir mengetik SKU / nama barang atau scan barcode.
   - Sistem memvalidasi ketersediaan stok fisik secara langsung (mencegah minus stock).
2. **Pembayaran & Cetak Struk**:
   - Mendukung pembayaran Tunai (Cash) dan QRIS/Transfer Bank.
   - Sistem menghitung uang diterima, diskon (jika ada), dan uang kembalian.
3. **Otomatisasi Jurnal Finansial & HPP**:
   - Begitu tombol bayar ditekan, sistem otomatis:
     - Mengurangi stok fisik produk terkait.
     - Mencatat mutasi keluar tipe `OUT_SALE`.
     - **Membukukan Jurnal Umum Otomatis (GL)**:
       - **Debit**: Kas Laci Kasir (`1-101`) atau Kas Bank/QRIS (`1-102`)
       - **Kredit**: Pendapatan Penjualan (`4-101`)
       - **Debit**: Beban Pokok Penjualan - HPP (`5-101`)
       - **Kredit**: Persediaan Barang Dagang (`1-104`)

---

### C. Alur Kas Keluar Cepat (Petty Cash Operasional)
Digunakan kasir atau admin untuk belanja kebutuhan harian toko:
1. **Pengeluaran Kas Kecil**:
   - Kasir membuka `Kas Keluar Cepat`.
   - Memilih kategori: Plastik/Kemasan, Biaya Bensin/Logistik, Listrik/Air/Token, Konsumsi Karyawan, atau ATK.
   - Memasukkan nominal pengeluaran dan mengunggah foto struk/kuitansi asli.
2. **Status Pending**:
   - Data langsung terdata pada dashboard kasir sebagai pengurang estimasi uang fisik di laci kasir.
   - Transaksi masuk ke antrean verifikasi Akuntan.

---

### D. Alur Verifikasi & Audit Akuntan (Verification Queue)
Fitur kontrol internal agar pembukuan tidak dapat dimanipulasi sepihak:
1. **Pemeriksaan Dokumen**:
   - Akuntan membuka menu `Antrean Verifikasi (Split)`.
   - Memeriksa foto nota pembelian atau foto struk kas keluar yang diunggah staf.
2. **Keputusan Approval**:
   - **Jika Disetujui (Approve)**:
     - Sistem menerbitkan baris **General Ledger**:
       - Pembelian Tunai: `Persediaan (Dr)` vs `Kas/Bank (Cr)`
       - Pembelian Tempo: `Persediaan (Dr)` vs `Utang Usaha / Supplier (Cr)`
       - Kas Keluar: `Beban Operasional Toko (Dr)` vs `Kas Laci Kasir (Cr)`
     - Saldo kas dan neraca keuangan resmi terbarui.
   - **Jika Ditolak (Reject)**:
     - Akuntan wajib menyertakan alasan penolakan (misal: salah input nominal nota, kuantitas tidak sesuai fisik, atau nota tidak terbaca).
     - **Perlakuan Akuntansi Sesuai Kaidah**: Karena transaksi berstatus `PENDING` belum pernah diposting ke General Ledger, maka penolakan **tidak membentuk jurnal `5-104` (Beban Selisih Stok)**.
     - Sistem hanya melakukan **Rollback Stok Fisik** (mengembalikan stok gudang ke kondisi sebelum nota draf tersebut diinput) dan menandai status transaksi sebagai `REJECTED`. Akun beban `5-104` khusus dicadangkan untuk opname selisih fisik riil dan barang rusak/hilang di toko.

---

### E. Alur Kiosk Absensi & Penggajian Karyawan (Payroll)
Mencegah kecurangan absensi dan menghitung upah secara transparan:
1. **Absensi Mandiri (Clock In & Clock Out)**:
   - Karyawan memilih profil dan shift kerja (Shift Pagi atau Shift Siang).
   - Memasukkan 6-digit PIN keamanan dan mengambil foto live bukti kehadiran.
   - Sistem mencocokkan jam masuk dengan jam shift resmi (termasuk masa tenggang/grace period 15 menit). Keterlambatan dicatat otomatis.
2. **Perhitungan Slip Gaji Otomatis**:
   - Akuntan membuka menu `Hutang & Penggajian`.
   - Perhitungan upah mengacu pada nominal denda keterlambatan per hari hadir (sesuai kontrak kerja dan skema database):
     $$\text{Total Diterima} = (\text{Total Hari Hadir} \times \text{Upah Harian}) - (\text{Jumlah Hari Telat} \times \text{Denda Telat Harian})$$
   - Akuntan mencairkan gaji melalui rekening bank operasional:
     - **Debit**: Beban Gaji & Upah Karyawan (`5-102`)
     - **Kredit**: Kas di Bank (`1-102`)
   - Semua absensi yang sudah terbayar ditandai `is_paid = true`.

---

### F. Alur Laporan Finansial & Dashboard Owner (Executive)
Pemilik bisnis (Owner) dapat memantau kesehatan bisnis secara utuh:
1. **Laba Rugi Real-Time (Profit & Loss)**:
   - Pendapatan Bersih dikurangi HPP dan seluruh Beban Operasional/Upah.
   - Fitur **Toggle Filter**: Owner dapat melihat Laba Bersih berdasarkan *Hanya Transaksi yang telah Di-Approve* atau *Termasuk Transaksi Pending Approval*.
2. **Neraca Saldo & Posisi Likuiditas**:
   - Memantau ketersediaan uang tunai di laci kasir vs saldo kas di bank.
   - Memantau total kewajiban Utang Usaha (Accounts Payable) ke supplier dan jatuh temponya.
   - Valuasi total persediaan barang dagang di gudang berdasarkan HPP terkini.

---

## 3. Bagan Alur Data Transaksi (State Transition)

```mermaid
stateDiagram-v2
    [*] --> InputTransaksi: Admin/Kasir Input Nota Lapangan
    InputTransaksi --> StokUpdate: Stok Fisik Bertambah Sementara
    StokUpdate --> AntreanPending: Status PENDING (Belum Masuk GL)
    
    state AntreanPending {
        [*] --> ReviewAkuntan
        ReviewAkuntan --> CekBuktiNota: Periksa Foto Nota & Kesesuaian Fisik
    }
    
    AntreanPending --> Approved: Akuntan Menyetujui (Approve)
    AntreanPending --> Rejected: Akuntan Menolak (Reject / Draf Batal)
    
    state Approved {
        [*] --> PostingJurnal: Posting General Ledger (GL)
        PostingJurnal --> UpdateKeuangan: Kas/Bank Berkurang atau Hutang Dagang Terbit
    }
    
    state Rejected {
        [*] --> RollbackStokFisik: Koreksi Pengurangan Stok Fisik Saja
        RollbackStokFisik --> StatusBatal: Transaksi Ditandai REJECTED (Tanpa Jurnal Beban)
    }
    
    Approved --> [*]
    Rejected --> [*]
```

---

## 4. Struktur Database & Referensi Akun (14 Core COA)

Sistem menggunakan **14 Core Chart of Accounts (COA)** standar akuntansi ritel/UMKM yang telah mengakomodasi akun penarikan pemilik (*Prive*) serta kewajiban gaji akrual:

| Kode Akun | Nama Akun | Kategori | Saldo Normal | Deskripsi Operasional |
| :--- | :--- | :--- | :--- | :--- |
| `1-101` | Kas Laci Kasir | Aset | DEBIT | Uang fisik pada laci mesin kasir POS harian |
| `1-102` | Kas di Bank | Aset | DEBIT | Rekening bank operasional toko & transfer QRIS |
| `1-103` | Piutang Usaha | Aset | DEBIT | Piutang penjualan kredit kepada pihak ketiga |
| `1-104` | Persediaan Barang Dagang | Aset | DEBIT | Nilai perolehan stok fisik produk di gudang/toko |
| `2-101` | Utang Usaha / Supplier | Kewajiban | KREDIT | Hutang pembelian tempo kepada pemasok |
| `2-102` | Beban Gaji Terutang | Kewajiban | KREDIT | Upah karyawan yang sudah diakui namun belum ditransfer |
| `3-101` | Modal Pemilik | Ekuitas | KREDIT | Setoran ekuitas awal pemilik usaha |
| `3-102` | Laba Ditahan | Ekuitas | KREDIT | Akumulasi laba bersih periode sebelumnya |
| `3-103` | Prive (Penarikan Pemilik) | Ekuitas | DEBIT | Penarikan dana kas/bank oleh Owner untuk keperluan pribadi |
| `4-101` | Pendapatan Penjualan | Pendapatan | KREDIT | Omset bruto dari seluruh transaksi struk kasir |
| `5-101` | Beban Pokok Penjualan (HPP) | Beban | DEBIT | Nilai modal barang yang laku terjual (Moving Average) |
| `5-102` | Beban Gaji & Upah | Beban | DEBIT | Biaya upah shift harian karyawan |
| `5-103` | Beban Operasional Toko | Beban | DEBIT | Kas kecil (plastik, bensin, listrik, air, ATK) |
| `5-104` | Beban Selisih Stok & Rusak | Beban | DEBIT | Kerusakan barang fisik atau selisih hasil opname gudang |

---

## 5. Ringkasan Navigasi Per-Role pada Sidebar
Setiap akun yang login akan **langsung diarahkan ke dashboard masing-masing di urutan paling atas sidebar**:

1. **Admin (Gudang & Pengadaan)**:
   - `Dashboard Admin` (Paling Atas)
   - `Penerimaan Stok & Supplier` (Input & Form)
   - `Kas Keluar Cepat` (Input)
   - `Kiosk Absensi Live` (Absensi Shift)

2. **Kasir (Front-End & Penjualan)**:
   - `Dashboard Kasir` (Paling Atas)
   - `POS Kasir Terminal` (Checkout & Struk)
   - `Kas Keluar Cepat` (Input Kas Kecil)
   - `Kiosk Absensi Live` (Absensi Shift)

3. **Akuntan (Audit, Finansial & Payroll)**:
   - `Dashboard Akuntan` (Paling Atas)
   - `Antrean Verifikasi (Split)` (Audit & Approval Nota)
   - `Laporan Keuangan & GL` (Buku Besar, Laba Rugi, Arus Kas)
   - `Hutang & Penggajian` (Pelunasan Hutang & Payroll)
   - `Kiosk Absensi Live`

4. **Owner (Eksekutif)**:
   - `Dashboard Utama (Owner)` (Paling Atas - KPI & Metrik Laba Rugi)
   - `Laporan Keuangan & GL` (Read-Only: Audit & Analisis Keuangan)
   - `Antrean Verifikasi (Split)` (Read-Only Monitoring Antrean Audit)
   - `Hutang & Penggajian` (Read-Only Monitoring Pengeluaran Upah)
   - `POS Kasir Terminal` *(Monitoring Mode: Melihat transaksi meja kasir)*
   - `Penerimaan Stok & Supplier` *(Monitoring Mode: Memantau pengadaan stok barang)*
   - `Kas Keluar Cepat` *(Monitoring Mode: Memantau pengeluaran kas kecil kasir)*
   - `Kiosk Absensi Live` *(Monitoring Board Kehadiran Staff)*

> [!NOTE]
> **Catatan Mode Monitoring Owner**: Sesuai dengan spesifikasi PRD Bagian 2 Poin 4, hak akses Owner ke modul-modul operasional (POS Terminal, Penerimaan Stok, Kas Keluar) difungsikan sebagai **Monitoring / Read-Only** untuk mengawasi operasional tanpa mengintervensi atau membuat transaksi fiktif langsung di level kasir/gudang.
