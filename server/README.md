# E-SPP (Electronic Sistem Pembayaran Pendidikan)

E-SPP adalah sistem administrasi pembayaran pendidikan berbasis web yang modern dengan arsitektur **RESTful API**.

## 🏗️ Arsitektur Sistem

Sistem ini bekerja dengan memisahkan dua komponen utama:
1.  **Server (Backend)**: Berbasis PHP Native yang menyediakan API JSON.
2.  **Clients (Frontend)**: Berbasis HTML/JS yang mengonsumsi API menggunakan `fetch` API.

## 🚀 Fitur & Alur Kerja

### 1. Peran Pengguna (Roles)
- **Admin**: Full akses manajemen User & Program Studi.
- **Staff**: Manajemen Tagihan & Konfirmasi Pembayaran.
- **Mahasiswa**: Melihat tagihan & riwayat pembayaran.

### 2. Alur Utama Pembayaran
1.  **Staff** input tagihan mahasiswa.
2.  **Mahasiswa** bayar & lapor.
3.  **Staff** konfirmasi pembayaran.

## 📊 Skema Database

- `users`: Akun & Profile Mahasiswa/Staff/Admin.
- `programs`: Program Studi & Biaya.
- `bills`: Data Tagihan Mahasiswa.
- `payments`: Histori Pembayaran.
- `activity_logs`: Log Audit user.

## ⚙️ Kredensial Default (Testing)

- **Username**: `admin` | **Password**: `admin123`
- **Username**: `staff01` | **Password**: `admin123`

---
*Dokumentasi lengkap tersedia di file README.md utama pada root project.*