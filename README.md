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
  "username": "yuril.salsabila",
  "password": "Password123!"
}
```

Sertakan `accessToken` yang diperoleh pada setiap *request* ke F-2:

```http
Authorization: Bearer <accessToken>
x-correlation-id: <id-pelacakan-opsional>
```

## 📑 Kesepakatan Integrasi & Standar Data

Modul ini sepenuhnya mengacu pada **Kontrak API F-1** dan **Spesifikasi OpenAPI F-2 v1.2.0**:

1. **Format Identifier (ID):**
   - Primary Key teknis (`employeeId`, `jabatanId`, `riwayatId`, `dokumenId`, `akunId`) menggunakan format **`string (UUID v7)`** yang dihasilkan otomatis oleh sistem atau diselaraskan dengan identitas F-1.
   - Identitas internal manual NIP/NIK yang diinput COO/Admin diwadahi pada atribut **`nomorPegawai`**.
2. **Format Waktu:** Menggunakan standar **ISO 8601 UTC** (`YYYY-MM-DDTHH:mm:ssZ`) untuk *timestamp* audit (`dibuatPada`, `diubahPada`) dan format `YYYY-MM-DD` untuk tanggal bisnis (`tanggalEfektif`).
3. **Format Status Enum:** Ditulis menggunakan huruf kecil (*lowercase*), contoh: `komisaris`, `direksi`, `karyawan`, `kontrak`, `mitra`, `tenaga_ahli`.
4. **Perlindungan Atribut Sensitif:** Data sensitif (`rekeningBpjs` dan `dokumenIdentitas`) otomatis disamarkan menjadi `"•••• •••• ••••"` pada respons API dan rekaman audit.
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

Buat berkas `.env` di akar direktori proyek dan sesuaikan konfigurasi port, koneksi PostgreSQL, kunci rahasia JWT (sama dengan F-1), serta URL layanan F-1:

```env
PORT=8080
DATABASE_URL=postgresql://postgres:password@localhost:5432/erp_f2_sdm
JWT_SECRET=isi_sama_persis_dengan_JWT_SECRET_F1
APP_COMMIT_SHA=v1.1.0-minggu9
F1_BASE_URL=http://127.0.0.1:4100
```

### 5. Inisialisasi Database & Data Awal (`database/schema.sql`)

Jalankan skrip inisialisasi otomatis untuk membuat database `erp_f2_sdm`, struktur 4 tabel (`jabatan`, `profil_sdm`, `riwayat_status`, `audit_logs`), serta data awal (*seed*) termasuk referensi `employeeId` yang telah diselaraskan dengan dataset identitas Kelompok F-1:

```bash
node database/setup.js
```

*(Alternatif: buat database `erp_f2_sdm` secara manual di pgAdmin 4, lalu eksekusi isi berkas `database/schema.sql`).*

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
| **GET** | `/sdm` | Mencari dan menampilkan daftar profil SDM | Semua Peran Aktif |
| **POST** | `/sdm` | Menambahkan profil SDM baru | `COO`, `ADMIN` |
| **GET** | `/sdm/:employeeId` | Menampilkan detail profil SDM | Semua Peran Aktif |
| **PUT** | `/sdm/:employeeId` | Memperbarui data profil SDM secara penuh | `COO`, `ADMIN` |
| **PATCH** | `/sdm/:employeeId/kontak` | Pembaruan kontak pribadi (`email`, `nomorTelepon`) | Pemilik Profil (*Self-Service*) |
| **PATCH** | `/sdm/:employeeId/status` | Memperbarui status kerja dan mencatat riwayat status | `COO`, `ADMIN` |
| **PATCH** | `/sdm/:employeeId/arsip` | Mengarsipkan (*soft-delete*) profil SDM | `COO`, `ADMIN` |
| **GET** | `/referensi/sdm/:employeeId` | Menyediakan data referensi aman untuk F-1 & ERP | Layanan Internal Terotorisasi |
| **GET** | `/audit-logs` | Membaca rekaman jejak audit transaksi (*immutable*) | `COO`, `ADMIN` |

## 📝 Contoh Pengujian Endpoint API

### 1. Ambil Daftar Profil SDM (`COO` / `ADMIN`)

- **Request:** `GET http://localhost:8080/api/v1/sdm`
- **Headers:**
  - `Authorization: Bearer <accessToken_COO>`
  - `x-correlation-id: req-sdm-list-001`
- **Response (`200 OK`):**

```json
{
  "items": [
    {
      "employeeId": "01929b4a-5f10-7a22-9d44-3c8f1b2e7a01",
      "nomorPegawai": "SDM-2026-001",
      "namaLengkap": "Sandy Walsh",
      "jabatanId": "01929b4a-83a1-7d55-8b12-9f7c2e4a6b10",
      "namaJabatan": "Project Manager",
      "statusKerja": "karyawan",
      "email": "sandy.walsh@example.com",
      "nomorTelepon": "081200000001",
      "rekeningBpjs": "•••• •••• ••••",
      "dokumenIdentitas": "•••• •••• ••••",
      "dibuatPada": "2026-10-20T10:00:00Z"
    }
  ],
  "page": 1,
  "limit": 20,
  "total": 1
}
```

### 2. Tambah Profil SDM Baru (Kasus Berhasil)

- **Request:** `POST http://localhost:8080/api/v1/sdm`
- **Headers:**
  - `Authorization: Bearer <accessToken_COO>`
  - `Content-Type: application/json`
  - `x-correlation-id: req-sdm-create-001`
- **Body (JSON):**

```json
{
  "nomorPegawai": "SDM-2026-002",
  "namaLengkap": "Rina Maharani",
  "jabatanId": "01929b4a-83a1-7d55-8b12-9f7c2e4a6b10",
  "statusKerja": "kontrak"
}
```

- **Response (`201 Created`):**

```json
{
  "employeeId": "01a1598a-6356-7933-8239-589944b35d30",
  "nomorPegawai": "SDM-2026-002",
  "namaLengkap": "Rina Maharani",
  "jabatanId": "01929b4a-83a1-7d55-8b12-9f7c2e4a6b10",
  "statusKerja": "kontrak",
  "email": null,
  "nomorTelepon": null,
  "rekeningBpjs": "•••• •••• ••••",
  "dokumenIdentitas": "•••• •••• ••••",
  "dibuatPada": "2026-10-20T13:40:04.062Z"
}
```

### 3. Tambah Profil SDM Baru (Kasus Ditolak Duplikat)

- **Request:** `POST http://localhost:8080/api/v1/sdm` (mengirim `nomorPegawai` yang sama)
- **Response (`409 Conflict`):**

```json
{
  "code": 409,
  "message": "Nomor identitas internal sudah digunakan."
}
```

## 👥 Tim Penyusun (Kelompok 2 / Kelas F)

- **Asep Deri Hermawan**
- **Asep Saepul Milah**
- **Fauzi Ahmad Rhamdani**
- **Ade Rizqy Maulana**
- **Muhammad Haekal Al Ghazy**