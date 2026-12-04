# Daftar Sandi & Informasi Akun Pengguna SIMAK

Dokumen ini berisi daftar akun default, email, PIN / sandi, peran (*role*), shift, serta detail kepegawaian yang terdaftar di sistem SIMAK (`simak.sql`, `database/schema.sql`, dan `src/services/mockDatabaseService.ts`).

> **Catatan Keamanan:** Jangan bagikan dokumen ini ke pihak di luar internal perusahaan. Jika ada perubahan email atau PIN/sandi melalui aplikasi, data di database akan ikut berubah dari nilai default di bawah ini.

---

## 1. Daftar Akun Default

| ID User | Nama | Role | Email | PIN / Sandi | Shift | Upah Harian | Denda Telat / Jam | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `usr-owner-1` | Denny Yulloh | `owner` | `owner@simak.local` | `12345` | - | Rp 0 | Rp 0 | Aktif |
| `usr-accountant-1` | Karina | `accountant` | `accountant@simak.local` | `202511003AK` | `shift-pagi` | Rp 150.000 | Rp 30.000 | Aktif |
| `usr-admin-1` | Diki (Admin Gudang) | `admin` | `diki@simak.local` | `202511001AG` | `shift-pagi` | Rp 130.000 | Rp 25.000 | Aktif |
| `usr-admin-2` | Sodik (Distribusi) | `distribusi` | `sodik@simak.local` | `202511002AP` | `shift-pagi` | Rp 130.000 | Rp 25.000 | Aktif |

---

## 2. Daftar Shift Kerja

| ID Shift | Nama Shift | Jam Masuk | Jam Pulang | Toleransi Keterlambatan |
| :--- | :--- | :--- | :--- | :--- |
| `shift-pagi` | Shift Pagi (08:00 - 16:00) | `08:00:00` | `16:00:00` | 15 menit |
| `shift-siang` | Shift Siang (13:00 - 21:00) | `13:00:00` | `21:00:00` | 15 menit |

---

## 3. Ringkasan Hak Akses Per Role

- **Owner (`owner`)**: Akses penuh seluruh sistem (Dashboard eksekutif, Laporan Keuangan, Persetujuan/Audit, Manajemen Akun & Pengaturan). Dapat melihat serta mengubah **Nama**, **Email**, dan **PIN / Sandi** milik seluruh pengguna melalui menu **Pengaturan**.
- **Akuntan (`accountant`)**: Mengelola keuangan, kas masuk/keluar cepat, faktur & invoice, foto barang dan nota, jurnal akuntansi, serta laporan stok & keuangan.
- **Admin (`admin`)**: Mengelola operasional gudang/distribusi, stok barang, surat jalan (termasuk catatan retur di surat jalan), serta harga jual di admin.

---

## 4. Cara Login & Mengelola Sandi

1. **Login ke Dashboard Sistem**:
   - Buka halaman login SIMAK.
   - Masukkan **Email Akun** dan **PIN / Sandi** sesuai tabel di atas (gunakan ikon mata di kanan kolom sandi untuk melihat ketikan).
2. **Absensi Kiosk (Masuk / Pulang)**:
   - Pilih mode absensi pada halaman login, lalu masukkan **PIN / Sandi** karyawan masing-masing.
3. **Melihat & Mengubah Email / Sandi**:
   - **Khusus Owner**: Buka menu **Pengaturan**, lalu pada bagian manajemen akun pengguna, Owner dapat melihat seluruh daftar user beserta email & PIN/sandinya saat ini, serta langsung mengedit nama, email, atau PIN/sandi user mana pun.
   - **Pengguna Biasa**: Dapat mengganti PIN/sandi miliknya sendiri melalui menu **Pengaturan**.
