# Dokumentasi API E-SPP

## URL Dasar
```
http://localhost/e-spp-app/server/api
```

## Autentikasi

Semua endpoint yang diproteksi memerlukan token JWT di header Authorization:
```
Authorization: Bearer {token}
```

### Mendapatkan Token
Untuk mendapatkan token, gunakan endpoint `/login`.

---

## Endpoint

### Autentikasi

#### POST /login
Autentikasi pengguna dan terima token JWT.

**Body Request:**
```json
{
  "username": "admin@university.ac.id",
  "password": "admin123"
}
```

**Respons (200 OK):**
```json
{
  "success": true,
  "message": "Login berhasil",
  "data": {
    "token": "eyJ0eXAiOiJKV1QiLCJhbGc...",
    "refresh_token": "eyJ0eXAiOiJKV1QiLCJhbGc...",
    "token_type": "Bearer",
    "expires_in": 3600,
    "user": {
      "id": 1,
      "username": "admin",
      "email": "admin@university.ac.id",
      "full_name": "Administrator",
      "role": "admin",
      "nim": null,
      "program_id": null
    }
  }
}
```

**Respons Error (401 Unauthorized):**
```json
{
  "success": false,
  "message": "Kredensial tidak valid"
}
```

---

#### POST /refresh-token
Perbarui token akses yang sudah kedaluwarsa.

**Body Request:**
```json
{
  "refresh_token": "eyJ0eXAiOiJKV1QiLCJhbGc..."
}
```

**Respons (200 OK):**
```json
{
  "success": true,
  "message": "Token berhasil diperbarui",
  "data": {
    "token": "eyJ0eXAiOiJKV1QiLCJhbGc...",
    "refresh_token": "eyJ0eXAiOiJKV1QiLCJhbGc...",
    "token_type": "Bearer",
    "expires_in": 3600
  }
}
```

---

#### GET /me
Dapatkan informasi pengguna yang sedang terautentikasi.

**Header:**
```
Authorization: Bearer {token}
```

**Respons (200 OK):**
```json
{
  "success": true,
  "message": "Data pengguna berhasil diambil",
  "data": {
    "id": 1,
    "username": "admin",
    "email": "admin@university.ac.id",
    "full_name": "Administrator",
    "role": "admin",
    "status": "active",
    "created_at": "2025-01-01 00:00:00"
  }
}
```

---

#### POST /logout
Logout pengguna (penghapusan token di sisi client).

**Header:**
```
Authorization: Bearer {token}
```

**Respons (200 OK):**
```json
{
  "success": true,
  "message": "Berhasil logout",
  "data": null
}
```

---

### Pengguna (Users)

#### GET /users
Dapatkan semua pengguna dengan paginasi.

**Header:**
```
Authorization: Bearer {token}
```

**Parameter Query:**
- `page` (opsional, default: 1) - Nomor halaman
- `per_page` (opsional, default: 10) - Item per halaman
- `search` (opsional) - Query pencarian

**Contoh:**
```
GET /users?page=1&per_page=10&search=john
```

**Respons (200 OK):**
```json
{
  "success": true,
  "message": "Pengguna berhasil diambil",
  "data": [
    {
      "id": 1,
      "username": "admin",
      "email": "admin@university.ac.id",
      "full_name": "Administrator",
      "role": "admin",
      "status": "active",
      "created_at": "2025-01-01 00:00:00"
    }
  ],
  "pagination": {
    "total": 50,
    "page": 1,
    "per_page": 10,
    "total_pages": 5
  }
}
```

**Akses:** Admin, Staff

---

#### GET /users/{id}
Dapatkan satu pengguna berdasarkan ID.

**Header:**
```
Authorization: Bearer {token}
```

**Respons (200 OK):**
```json
{
  "success": true,
  "message": "Pengguna berhasil diambil",
  "data": {
    "id": 1,
    "username": "admin",
    "email": "admin@university.ac.id",
    "full_name": "Administrator",
    "role": "admin",
    "status": "active",
    "nim": null,
    "program_id": null,
    "created_at": "2025-01-01 00:00:00"
  }
}
```

**Akses:** Admin, Staff, atau pengguna itu sendiri

---

#### POST /users
Buat pengguna baru.

**Header:**
```
Authorization: Bearer {token}
```

**Body Request:**
```json
{
  "username": "userbaru",
  "email": "userbaru@university.ac.id",
  "password": "password123",
  "full_name": "User Baru",
  "role": "mahasiswa",
  "status": "active",
  "nim": "123456789",
  "program_id": 1
}
```

**Respons (201 Created):**
```json
{
  "success": true,
  "message": "Pengguna berhasil dibuat",
  "data": {
    "id": 10,
    "username": "userbaru",
    "email": "userbaru@university.ac.id",
    "full_name": "User Baru",
    "role": "mahasiswa",
    "status": "active",
    "nim": "123456789",
    "program_id": 1
  }
}
```

**Error Validasi (422 Unprocessable Entity):**
```json
{
  "success": false,
  "message": "Validasi gagal",
  "errors": {
    "username": "Username harus diisi",
    "email": "Format email tidak valid"
  }
}
```

**Akses:** Admin saja

---

#### PUT /users/{id}
Perbarui pengguna yang ada.

**Header:**
```
Authorization: Bearer {token}
```

**Body Request:**
```json
{
  "email": "updated@university.ac.id",
  "full_name": "Nama Terupdate",
  "status": "inactive"
}
```

**Catatan:** Kata sandi bersifat opsional. Jika tidak diisi, kata sandi saat ini tetap tidak berubah.

**Respons (200 OK):**
```json
{
  "success": true,
  "message": "Pengguna berhasil diperbarui",
  "data": {
    "id": 10,
    "username": "userbaru",
    "email": "updated@university.ac.id",
    "full_name": "Nama Terupdate",
    "role": "mahasiswa",
    "status": "inactive"
  }
}
```

**Akses:** Admin, atau pengguna itu sendiri (field terbatas)

---

#### DELETE /users/{id}
Hapus pengguna.

**Header:**
```
Authorization: Bearer {token}
```

**Respons (204 No Content):**
```json
{
  "success": true,
  "message": "Pengguna berhasil dihapus",
  "data": null
}
```

**Akses:** Admin saja

---

### Program Studi

#### GET /programs
Dapatkan semua program studi.

**Header:**
```
Authorization: Bearer {token}
```

**Parameter Query:**
- `page` (opsional, default: 1)
- `per_page` (opsional, default: 10)
- `search` (opsional)

**Respons (200 OK):**
```json
{
  "success": true,
  "message": "Program studi berhasil diambil",
  "data": [
    {
      "id": 1,
      "code": "TI",
      "name": "Teknik Informatika",
      "description": "Program Studi Teknik Informatika",
      "created_at": "2025-01-01 00:00:00"
    }
  ],
  "pagination": {
    "total": 5,
    "page": 1,
    "per_page": 10,
    "total_pages": 1
  }
}
```

---

#### GET /programs/{id}
Dapatkan satu program studi.

**Respons:** Mirip dengan GET /programs tetapi mengembalikan objek tunggal.

---

#### POST /programs
Buat program studi baru.

**Body Request:**
```json
{
  "code": "SI",
  "name": "Sistem Informasi",
  "description": "Program Studi Sistem Informasi"
}
```

**Akses:** Admin saja

---

#### PUT /programs/{id}
Perbarui program studi.

**Akses:** Admin saja

---

#### DELETE /programs/{id}
Hapus program studi.

**Akses:** Admin saja

---

### Tagihan (Bills)

#### GET /bills
Dapatkan semua tagihan (difilter berdasarkan role).

**Header:**
```
Authorization: Bearer {token}
```

**Parameter Query:**
- `page`, `per_page`, `search`

**Respons (200 OK):**
```json
{
  "success": true,
  "message": "Tagihan berhasil diambil",
  "data": [
    {
      "id": 1,
      "user_id": 5,
      "title": "SPP Semester 1",
      "description": "Pembayaran SPP Semester 1 2025",
      "amount": 5000000,
      "due_date": "2025-02-01",
      "status": "unpaid",
      "created_at": "2025-01-01 00:00:00"
    }
  ],
  "pagination": {...}
}
```

**Catatan:** Mahasiswa hanya dapat melihat tagihan mereka sendiri.

---

#### POST /bills
Buat tagihan baru.

**Body Request:**
```json
{
  "user_id": 5,
  "title": "SPP Semester 1",
  "description": "Pembayaran SPP Semester 1 2025",
  "amount": 5000000,
  "due_date": "2025-02-01",
  "status": "unpaid"
}
```

**Akses:** Admin, Staff

---

### Pembayaran (Payments)

#### GET /payments
Dapatkan semua pembayaran (difilter berdasarkan role).

**Respons:** Struktur mirip dengan tagihan.

---

#### POST /payments
Buat pembayaran baru.

**Body Request:**
```json
{
  "bill_id": 1,
  "amount": 5000000,
  "payment_date": "2025-01-15",
  "payment_method": "transfer",
  "notes": "Pembayaran via BCA"
}
```

**Akses:** Admin, Staff

---

### Dashboard

#### GET /dashboard/stats
Dapatkan statistik dashboard (berbasis role).

**Header:**
```
Authorization: Bearer {token}
```

**Respons untuk Admin/Staff (200 OK):**
```json
{
  "success": true,
  "message": "Statistik dashboard berhasil diambil",
  "data": {
    "total_users": 100,
    "total_mahasiswa": 85,
    "total_programs": 5,
    "total_bills": 250,
    "unpaid_bills": 50,
    "total_payments": 200,
    "total_collected": 500000000,
    "total_due": 100000000,
    "this_month_payments": 50000000
  }
}
```

**Respons untuk Mahasiswa (200 OK):**
```json
{
  "success": true,
  "message": "Statistik dashboard berhasil diambil",
  "data": {
    "total_bills": 10,
    "paid_bills": 7,
    "unpaid_bills": 3,
    "total_paid": 35000000,
    "total_due": 15000000
  }
}
```

---

#### GET /dashboard/charts
Dapatkan data grafik untuk dashboard.

**Header:**
```
Authorization: Bearer {token}
```

**Respons (200 OK):**
```json
{
  "success": true,
  "message": "Data grafik berhasil diambil",
  "data": {
    "payments_by_month": [
      {
        "month": "2025-01",
        "count": 50,
        "total": 25000000
      }
    ],
    "payments_by_program": [
      {
        "program_name": "Teknik Informatika",
        "payment_count": 100,
        "total_amount": 500000000
      }
    ]
  }
}
```

**Akses:** Admin, Staff saja

---

## Kode Status HTTP

- `200 OK` - Permintaan berhasil
- `201 Created` - Sumber daya berhasil dibuat
- `204 No Content` - Sumber daya berhasil dihapus
- `400 Bad Request` - Data permintaan tidak valid
- `401 Unauthorized` - Token autentikasi hilang atau tidak valid
- `403 Forbidden` - Izin tidak cukup
- `404 Not Found` - Sumber daya tidak ditemukan
- `422 Unprocessable Entity` - Kesalahan validasi
- `500 Internal Server Error` - Kesalahan server

---

## Format Respons Error

Semua respons error mengikuti format ini:

```json
{
  "success": false,
  "message": "Pesan error di sini",
  "errors": {
    "nama_field": "Pesan error spesifik field"
  }
}
```

---

## Pengujian dengan cURL

### Contoh Login
```bash
curl -X POST http://localhost/e-spp-app/server/api/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin@university.ac.id","password":"admin123"}'
```

### Contoh Ambil Pengguna
```bash
curl -X GET "http://localhost/e-spp-app/server/api/users?page=1&per_page=10" \
  -H "Authorization: Bearer TOKEN_ANDA_DI_SINI"
```

### Contoh Buat Pengguna
```bash
curl -X POST http://localhost/e-spp-app/server/api/users \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN_ANDA_DI_SINI" \
  -d '{
    "username": "userbaru",
    "email": "userbaru@university.ac.id",
    "password": "password123",
    "full_name": "User Baru",
    "role": "mahasiswa",
    "status": "active"
  }'
```

---

## Contoh JavaScript

```javascript
// Login
const response = await fetch('http://localhost/e-spp-app/server/api/login', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    username: 'admin@university.ac.id',
    password: 'admin123'
  })
});

const data = await response.json();
const token = data.data.token;

// Ambil pengguna
const usersResponse = await fetch('http://localhost/e-spp-app/server/api/users', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

const usersData = await usersResponse.json();
console.log(usersData.data);
```

---

## Catatan

1. **Kedaluwarsa Token**: Token akses kedaluwarsa setelah 1 jam. Gunakan token refresh untuk mendapatkan token akses baru.
2. **Akses Berbasis Role**: Beberapa endpoint dibatasi untuk role tertentu (admin, staff, mahasiswa).
3. **Paginasi**: Semua endpoint daftar mendukung paginasi dengan parameter `page` dan `per_page`.
4. **Pencarian**: Endpoint daftar mendukung fitur pencarian melalui parameter `search`.
5. **CORS**: CORS diaktifkan untuk semua origin dalam mode pengembangan. Konfigurasikan dengan tepat untuk produksi.
