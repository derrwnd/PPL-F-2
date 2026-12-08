# 🏢 ERP PT Anaheim Nimbus Universal — Modul F-2 (Master SDM dan Tenaga Ahli)

Repositori backend untuk **Modul F-2 (Master SDM dan Tenaga Ahli)** pada sistem ERP PT Anaheim Nimbus Universal, dikembangkan oleh **Kelompok 2 Kelas F (PPL 2026)**.

Layanan ini bertanggung jawab mengelola seluruh data induk pegawai (*Master SDM*), tenaga ahli, master jabatan, riwayat transisi status kerja, metadata berkas dokumen identitas, serta pencatatan jejak audit transaksi.

## 🛠️ Teknologi dan Dependensi

- **Runtime:** Node.js (v20+)
- **Framework:** Express.js + TypeScript
- **Database:** PostgreSQL (`erp_f2_sdm`)
- **Development Runner:** `tsx` (TypeScript Execution Engine)
- **ID Generator:** `uuidv7` (Universally Unique Identifier Version 7)
- **Keamanan & Otorisasi:** Bearer Token (JWT) terintegrasi dengan Layanan Identitas F-1

## 🔐 Spesifikasi API & Autentikasi (OpenAPI v1.2.0)

Kontrak API resmi layanan Master SDM (Kelompok F-2) mengacu pada spesifikasi **OpenAPI v1.2.0**. Seluruh permintaan ke endpoint terproteksi wajib menggunakan **Bearer JWT** asli yang diterbitkan oleh layanan Identitas & Hak Akses (**Kelompok F-1**).

### Cara Mendapatkan Token Uji (F-1)

Kirim permintaan login ke layanan F-1 (`POST http://127.0.0.1:4100/auth/login`):

```json
{
  "emailOrUsername": "yuril.salsabila",
  "password": "Password123!"
}
```

Sertakan `accessToken` yang diperoleh pada setiap *request* ke F-2:

```http
Authorization: Bearer <accessToken>
x-correlation-id: <id-pelacakan-opsional>
```

`x-correlation-id` maksimal 100 karakter. Untuk `POST`, `PATCH`, dan `DELETE`, gunakan ID baru pada setiap permintaan; ID yang sudah tercatat di jejak audit ditolak dengan `409`.

## 📑 Kesepakatan Integrasi & Standar Data

Modul ini sepenuhnya mengacu pada **Kontrak API F-1** dan **Spesifikasi OpenAPI F-2 v1.2.0**:

1. **Format Identifier (ID):**
   - Primary Key teknis (`employeeId`, `jabatanId`, `riwayatId`, `eventId`) menggunakan format **`string (UUID v7)`** yang dihasilkan otomatis oleh sistem atau diselaraskan dengan identitas F-1.
   - Identitas internal manual NIP/NIK yang diinput COO/Admin diwadahi pada atribut **`nomorPegawai`** dengan format `SDM-2026-001` sampai `SDM-2026-999`.
2. **Format Waktu:** Menggunakan standar **ISO 8601 UTC** (`YYYY-MM-DDTHH:mm:ssZ`) untuk *timestamp* (`createdAt`, `updatedAt`, `waktu`) dan format `YYYY-MM-DD` untuk tanggal bisnis (`tanggalEfektif`).
3. **Format Status Kerja:** Nilai yang diterima adalah `Karyawan`, `Kontrak`, `Tenaga Ahli`, `Magang`, dan `Mitra`. Penulisan huruf besar dan kecil harus sama persis; `kontrak` ditolak dengan `400`.
4. **Perlindungan Atribut Sensitif:** Data sensitif (`rekeningBpjs` dan `dokumenIdentitas`) tidak dikirim pada daftar, detail, dan referensi SDM, serta disamarkan menjadi `"•••• •••• ••••"` pada respons ubah kontak dan rekaman audit. `email` dan `nomorTelepon` pada daftar SDM hanya dikirim kepada `COO` dan `ADMIN`; pada detail profil juga kepada pemilik profil.
5. **Otorisasi Lintas Layanan:** Menggunakan *Header Authorization* (`Bearer <accessToken>`) yang divalidasi berdasarkan `roleCode` dari layanan F-1.

## 🚀 Panduan Memulai (Quick Start)

### 1. Prasyarat

Pastikan komputer Anda telah terinstal **Node.js** (v20.0.0 atau lebih baru), **PostgreSQL**, dan **Git**.

### 2. Kloning Repositori

```bash
git clone https://github.com/derrwnd/PPL-F-2.git
cd PPL-F-2
```

### 3. Instalasi Dependency

```bash
npm install
```

### 4. Konfigurasi Environment (`.env`)

Salin `.env.example` menjadi `.env`:

```bash
cp .env.example .env
```

Lalu sesuaikan nilainya:

| Variabel | Keterangan |
| :--- | :--- |
| `PORT` | Port server F-2, bawaan `8080` |
| `DATABASE_URL` | Koneksi PostgreSQL (wajib) |
| `JWT_SECRET` | Harus sama persis dengan `JWT_SECRET` F-1 (wajib) |
| `F1_BASE_URL` | Alamat layanan F-1, bawaan `http://127.0.0.1:4100` |
| `APP_COMMIT_SHA` | Versi yang dicatat di jejak audit |

Berkas `.env` berisi rahasia dan tidak boleh di-commit.

### 5. Inisialisasi Database & Data Awal (`database/schema.sql`)

Jalankan skrip inisialisasi otomatis untuk membuat database `erp_f2_sdm`, struktur 4 tabel (`jabatan`, `profil_sdm`, `riwayat_status`, `audit_logs`), serta data awal (*seed*) termasuk referensi `employeeId` yang telah diselaraskan dengan dataset identitas Kelompok F-1:

```bash
node database/setup.js
```

*(Alternatif: buat database `erp_f2_sdm` secara manual di pgAdmin 4, lalu eksekusi isi berkas `database/schema.sql`).*

Skrip ini tidak mengubah data yang sudah ada. Untuk mendapatkan data awal terbaru, arahkan `DATABASE_URL` ke nama database baru, lalu jalankan skripnya lagi.

### 6. Menjalankan Server Lokal

```bash
# Menjalankan server pengembangan dengan hot-reload
npm run dev
```

Server akan aktif dan siap menerima permintaan HTTP di **`http://localhost:8080`**.

## 🔌 Rangkuman API Endpoints (v1)

Base URL: `http://localhost:8080/api/v1`

| Metode | Endpoint | Deskripsi | Akses Peran |
| :--- | :--- | :--- | :--- |
| **GET** | `/jabatan` | Menampilkan daftar master jabatan | Semua Peran |
| **GET** | `/sdm` | Menampilkan daftar profil SDM aktif; `?includeArsip=true` menyertakan arsip | Semua Peran (kontak hanya untuk `COO`, `ADMIN`) |
| **POST** | `/sdm` | Menambahkan profil SDM baru | `COO`, `ADMIN` |
| **GET** | `/sdm/:employeeId` | Menampilkan detail profil SDM dan riwayat status | Semua Peran (kontak hanya untuk `COO`, `ADMIN`, dan pemilik profil) |
| **PATCH** | `/sdm/:employeeId/kontak` | Pembaruan kontak pribadi (`email`, `nomorTelepon`) | Pemilik Profil, `COO`, `ADMIN` |
| **PATCH** | `/sdm/:employeeId/status` | Memperbarui status kerja dan mencatat riwayat status | `COO`, `ADMIN` |
| **DELETE** | `/sdm/:employeeId` | Mengarsipkan (*soft-delete*) profil SDM | `COO`, `ADMIN` |
| **GET** | `/referensi/sdm/:employeeId` | Menyediakan data referensi SDM untuk modul lain | Semua Peran |
| **GET** | `/audit-logs` | Membaca maksimal 100 jejak audit terbaru; filter `objectId` dan `aksi` | `COO`, `ADMIN` |

Semua endpoint memerlukan token F-1. Jika F-1 tidak dapat dihubungi, perubahan kontak oleh selain `COO` dan `ADMIN` ditolak dengan `503`, dan pemilik profil belum dapat melihat kontaknya.

## 📝 Contoh Pengujian Endpoint API

### 1. Ambil Daftar Profil SDM (`COO` / `ADMIN`)

- **Request:** `GET http://localhost:8080/api/v1/sdm`
- **Headers:**
  - `Authorization: Bearer <accessToken_COO>`
  - `x-correlation-id: req-sdm-list-001`
- **Response (`200 OK`), dipersingkat menjadi satu profil:**

```json
{
  "total": 16,
  "data": [
    {
      "employeeId": "01929b4a-5f10-7a22-9d44-3c8f1b2e7a01",
      "nomorPegawai": "SDM-2026-001",
      "namaLengkap": "Sandy Walsh",
      "jabatanId": "01929b4a-83a1-7d55-8b12-9f7c2e4a6b10",
      "jabatan": "Project Manager",
      "statusKerja": "Karyawan",
      "email": "sandy.walsh@anaheimnimbus.co.id",
      "nomorTelepon": "081234567890",
      "isArsip": false,
      "createdAt": "2026-12-08T18:31:59.556Z",
      "updatedAt": "2026-12-08T18:31:59.556Z"
    }
  ]
}
```

Untuk peran selain `COO` dan `ADMIN`, `email` dan `nomorTelepon` tidak disertakan.

### 2. Tambah Profil SDM Baru (Kasus Berhasil)

- **Request:** `POST http://localhost:8080/api/v1/sdm`
- **Headers:**
  - `Authorization: Bearer <accessToken_COO>`
  - `Content-Type: application/json`
  - `x-correlation-id: req-sdm-create-001`
- **Body (JSON):**

```json
{
  "nomorPegawai": "SDM-2026-150",
  "namaLengkap": "Budi Santoso",
  "jabatanId": "01929b4a-83a1-7d55-8b12-9f7c2e4a6b11",
  "statusKerja": "Kontrak"
}
```

- **Response (`201 Created`):**

```json
{
  "message": "Profil SDM berhasil ditambahkan.",
  "data": {
    "employeeId": "01a256ed-453b-7405-af64-3b86dcb1b98f",
    "nomorPegawai": "SDM-2026-150",
    "namaLengkap": "Budi Santoso",
    "jabatanId": "01929b4a-83a1-7d55-8b12-9f7c2e4a6b11",
    "statusKerja": "Kontrak",
    "isArsip": false
  },
  "audit": {
    "eventId": "01a256ed-453b-7405-af64-3b878933305b",
    "correlationId": "req-sdm-create-001"
  }
}
```

### 3. Tambah Profil SDM Baru (Kasus Ditolak Duplikat)

- **Request:** `POST http://localhost:8080/api/v1/sdm` dengan `nomorPegawai` yang sama dan `x-correlation-id` baru, misalnya `req-sdm-create-002`
- **Response (`409 Conflict`):**

```json
{
  "code": 409,
  "message": "Nomor pegawai SDM-2026-150 sudah digunakan."
}
```

## 👥 Tim Penyusun (Kelompok 2 / Kelas F)

- **Asep Deri Hermawan**
- **Asep Saepul Milah**
- **Fauzi Ahmad Rhamdani**
- **Ade Rizqy Maulana**
- **Muhammad Haekal Al Ghazy**
