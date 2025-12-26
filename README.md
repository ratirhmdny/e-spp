# E-SPP (Electronic Sistem Pembayaran Pendidikan)

E-SPP adalah sistem administrasi pembayaran pendidikan berbasis web yang modern dengan arsitektur **RESTful API**. Sistem ini dirancang untuk memisahkan logika backend dan antarmuka frontend secara bersih.

## 🏗️ Arsitektur Sistem

Sistem ini bekerja dengan memisahkan dua komponen utama:
1.  **Server (Backend)**: Berbasis PHP Native yang menyediakan API JSON.
2.  **Clients (Frontend)**: Berbasis HTML/JS yang mengonsumsi API menggunakan `fetch` API.

```mermaid
graph LR
    User((User/Student)) <--> Frontend[Frontend - clients/]
    Frontend <--> API[API - server/api/]
    API <--> DB[(MySQL Database)]
```

## 🚀 Fitur & Alur Kerja

### 1. Peran Pengguna (Roles)
- **Admin**: Mengelola semua data termasuk akun pengguna (Staff/Admin/Mahasiswa) dan Program Studi.
- **Staff**: Fokus pada pembuatan tagihan (Bills) dan mengonfirmasi bukti pembayaran dari mahasiswa.
- **Mahasiswa**: Melihat daftar tagihan, mengunggah bukti pembayaran, dan melihat laporan pembayaran pribadi.

### 2. Alur Utama Pembayaran
1.  **Staff** membuat tagihan untuk **Mahasiswa**.
2.  **Mahasiswa** melihat tagihan di dashboard mereka.
3.  **Mahasiswa** melakukan transfer dan mengunggah konfirmasi (di masa mendatang) atau melaporkan ke Staff.
4.  **Staff** memperbarui status tagihan menjadi **Lunas (Paid)**.

## 🛠️ Teknologi

- **Backend**: PHP 8 (REST API, JWT-like Bearer Token, Middleware).
- **Frontend**: Vanilla JS (ES6), Bootstrap 5, Custom Design System.
- **Database**: MySQL (InnoDB, Foreign Key Constraints).
- **Library**: Chart.js (Dashboard), FontAwesome 6 (Icons), Inter (Typography).

## � Skema Database

Sistem terdiri dari 6 tabel utama:
- `users`: Data akun (Admin, Staff, Mahasiswa).
- `programs`: Data Program Studi (Prodi) dan biaya SPP.
- `bills`: Data tagihan yang dikaitkan ke mahasiswa.
- `payments`: Pencatatan histori pembayaran.
- `activity_logs`: Log aktivitas pengguna untuk audit keamanan.
- `csrf_tokens`: Keamanan session token.

## 📡 Dokumentasi API (Endpoints)

Sistem ini menggunakan RESTful API. Dokumentasi lengkap dalam Bahasa Indonesia tersedia di file [API_DOCUMENTATION.md](server/api/API_DOCUMENTATION.md).

| Method | Endpoint | Deskripsi | Akses |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/login` | Autentikasi & mendapatkan token | Publik |
| `GET` | `/api/users` | Daftar semua pengguna | Admin/Staff |
| `POST` | `/api/bills` | Membuat tagihan baru | Staff/Admin |
| `GET` | `/api/bills` | Melihat daftar tagihan | Semua Role |
| `PUT` | `/api/bills/{id}` | Memperbarui data/status tagihan | Staff/Admin |
| `GET` | `/api/dashboard/stats` | Data statistik untuk dashboard | Semua Role |

## ⚙️ Cara Instalasi

1.  **Setup Database**:
    - Import `server/sql/database_structure.sql` melalui phpMyAdmin.
    - Konfigurasi di `server/config/database.php`.
2.  **Kredensial Default (Testing)**:
    - **Username**: `admin` | **Password**: `admin123`
    - **Username**: `staff01` | **Password**: `admin123`
3.  **Akses**:
    - Buka `http://localhost/e-spp-app/` di browser.

---
*Dikembangkan dengan fokus pada performa, keamanan data, dan kemudahan navigasi.*
