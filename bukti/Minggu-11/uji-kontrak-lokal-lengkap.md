# Hasil uji kontrak API F-2, minggu 11

- Waktu: 16 Desember 2026 pukul 00.31 WIB
- Server F-2: http://127.0.0.1:8197
- Server F-1: http://127.0.0.1:4199
- SHA F-2: 095606b ditambah perubahan yang belum di-commit
- Versi yang dicatat server di jejak audit: F2-master-sdm (095606b-lokal)
- Kontrak: openapi.yaml v1.3.0
- Hasil: **48 dari 48 lulus**

| ID | API | Kasus | Peran | Permintaan | Harapan | Aktual | Hasil |
|---|---|---|---|---|---|---|---|
| CT-01 | API-01 | Daftar SDM oleh COO | COO | `GET /api/v1/sdm` | 200 | 200 | Lulus |
| CT-02 | API-01 | Daftar SDM oleh pegawai, tanpa kontak | PEGAWAI | `GET /api/v1/sdm` | 200 | 200 | Lulus |
| CT-03 | API-01 | Daftar SDM tanpa token | TANPA TOKEN | `GET /api/v1/sdm` | 401 | 401 | Lulus |
| CT-04 | API-02 | Detail profil oleh COO, dengan riwayat | COO | `GET /api/v1/sdm/01a1598a-6356-7933-8239-589944b35d30` | 200 | 200 | Lulus |
| CT-05 | API-02 | Detail pegawai lain, tanpa kontak dan riwayat | PEGAWAI | `GET /api/v1/sdm/01a1598a-6356-7933-8239-589944b35d30` | 200 | 200 | Lulus |
| CT-06 | API-02 | ID bukan UUID | COO | `GET /api/v1/sdm/EMP-005` | 400 | 400 | Lulus |
| CT-07 | API-02 | Profil tidak terdaftar | COO | `GET /api/v1/sdm/01a1598a-6356-7933-8239-000000000000` | 404 | 404 | Lulus |
| CT-08 | API-03 | Referensi SDM untuk modul lain | PEGAWAI | `GET /api/v1/referensi/sdm/01a1598a-6356-7933-8239-589944b35d30` | 200 | 200 | Lulus |
| CT-09 | API-03 | Referensi dengan ID bukan UUID (temuan F-4) | PEGAWAI | `GET /api/v1/referensi/sdm/EMP-005` | 400 | 400 | Lulus |
| CT-10 | API-03 | Referensi tidak terdaftar | PEGAWAI | `GET /api/v1/referensi/sdm/01a1598a-6356-7933-8239-000000000000` | 404 | 404 | Lulus |
| CT-11 | API-03 | Referensi tanpa token | TANPA TOKEN | `GET /api/v1/referensi/sdm/01a1598a-6356-7933-8239-589944b35d30` | 401 | 401 | Lulus |
| CT-12 | API-04 | Daftar jabatan | COO | `GET /api/v1/jabatan` | 200 | 200 | Lulus |
| CT-13 | API-04 | Nama jabatan sudah ada | COO | `POST /api/v1/jabatan` | 409 | 409 | Lulus |
| CT-14 | API-04 | Nama jabatan kosong | COO | `POST /api/v1/jabatan` | 400 | 400 | Lulus |
| CT-15 | API-04 | Pegawai menambah jabatan | PEGAWAI | `POST /api/v1/jabatan` | 403 | 403 | Lulus |
| CT-16 | API-05 | Nomor pegawai sudah dipakai | COO | `POST /api/v1/sdm` | 409 | 409 | Lulus |
| CT-17 | API-05 | Status kerja Magang ditolak | COO | `POST /api/v1/sdm` | 400 | 400 | Lulus |
| CT-18 | API-05 | Pegawai menambah profil | PEGAWAI | `POST /api/v1/sdm` | 403 | 403 | Lulus |
| CT-19 | API-06 | Ubah profil tanpa isi | COO | `PATCH /api/v1/sdm/01a1598a-6356-7933-8239-589944b35d30` | 400 | 400 | Lulus |
| CT-20 | API-06 | Ubah profil tidak terdaftar | COO | `PATCH /api/v1/sdm/01a1598a-6356-7933-8239-000000000000` | 404 | 404 | Lulus |
| CT-21 | API-07 | Tanggal efektif tidak valid | COO | `PATCH /api/v1/sdm/01a1598a-6356-7933-8239-589944b35d30/status` | 400 | 400 | Lulus |
| CT-22 | API-07 | Pegawai mengubah status | PEGAWAI | `PATCH /api/v1/sdm/01a1598a-6356-7933-8239-589944b35d30/status` | 403 | 403 | Lulus |
| CT-23 | API-08 | Pegawai mengubah kontak orang lain | PEGAWAI | `PATCH /api/v1/sdm/01a1598a-6356-7933-8239-589944b35d30/kontak` | 403 | 403 | Lulus |
| CT-24 | API-09 | Pegawai mengarsipkan profil | PEGAWAI | `DELETE /api/v1/sdm/01a1598a-6356-7933-8239-589944b35d30` | 403 | 403 | Lulus |
| CT-25 | API-10 | Daftar dan kelengkapan dokumen | COO | `GET /api/v1/sdm/01a1598a-6356-7933-8239-589944b35d30/dokumen` | 200 | 200 | Lulus |
| CT-26 | API-10 | Pegawai membuka dokumen | PEGAWAI | `GET /api/v1/sdm/01a1598a-6356-7933-8239-589944b35d30/dokumen` | 403 | 403 | Lulus |
| CT-27 | API-10 | Isi berkas tidak sesuai format | COO | `POST /api/v1/sdm/01a1598a-6356-7933-8239-589944b35d30/dokumen/KTP` | 400 | 400 | Lulus |
| CT-28 | API-10 | Berkas lebih dari 2 MB | COO | `POST /api/v1/sdm/01a1598a-6356-7933-8239-589944b35d30/dokumen/KTP` | 413 | 413 | Lulus |
| CT-29 | API-11 | Jejak audit oleh COO | COO | `GET /api/v1/audit-logs` | 200 | 200 | Lulus |
| CT-30 | API-11 | Pegawai membuka jejak audit | PEGAWAI | `GET /api/v1/audit-logs` | 403 | 403 | Lulus |
| CT-31 | API-04 | Tambah jabatan | COO | `POST /api/v1/jabatan` | 201 | 201 | Lulus |
| CT-32 | API-04 | Ubah nama jabatan | COO | `PATCH /api/v1/jabatan/01a27ac2-835e-741b-91cf-16da27e3c973` | 200 | 200 | Lulus |
| CT-33 | API-01 | Daftar SDM termasuk arsip | COO | `GET /api/v1/sdm?includeArsip=true` | 200 | 200 | Lulus |
| CT-34 | API-05 | Tambah profil | COO | `POST /api/v1/sdm` | 201 | 201 | Lulus |
| CT-35 | API-06 | Ubah nama profil | COO | `PATCH /api/v1/sdm/01a27ac2-8364-7e55-826e-9b0452a61950` | 200 | 200 | Lulus |
| CT-36 | API-07 | Ubah status kerja | COO | `PATCH /api/v1/sdm/01a27ac2-8364-7e55-826e-9b0452a61950/status` | 200 | 200 | Lulus |
| CT-37 | API-07 | Kirim ulang dengan correlation ID sama | COO | `PATCH /api/v1/sdm/01a27ac2-8364-7e55-826e-9b0452a61950/status` | 409 | 409 | Lulus |
| CT-38 | API-02 | Riwayat tercatat di detail | COO | `GET /api/v1/sdm/01a27ac2-8364-7e55-826e-9b0452a61950` | 200 | 200 | Lulus |
| CT-39 | API-08 | Ubah kontak | COO | `PATCH /api/v1/sdm/01a27ac2-8364-7e55-826e-9b0452a61950/kontak` | 200 | 200 | Lulus |
| CT-40 | API-10 | Unggah dokumen | COO | `POST /api/v1/sdm/01a27ac2-8364-7e55-826e-9b0452a61950/dokumen/KTP` | 201 | 201 | Lulus |
| CT-41 | API-10 | Unggah jenis yang sudah ada | COO | `POST /api/v1/sdm/01a27ac2-8364-7e55-826e-9b0452a61950/dokumen/KTP` | 409 | 409 | Lulus |
| CT-42 | API-10 | Ganti dokumen | COO | `PUT /api/v1/sdm/01a27ac2-8364-7e55-826e-9b0452a61950/dokumen/KTP` | 200 | 200 | Lulus |
| CT-43 | API-10 | Daftar dokumen setelah diganti | COO | `GET /api/v1/sdm/01a27ac2-8364-7e55-826e-9b0452a61950/dokumen` | 200 | 200 | Lulus |
| CT-44 | API-10 | Unduh dokumen | COO | `GET /api/v1/sdm/01a27ac2-8364-7e55-826e-9b0452a61950/dokumen/KTP` | 200 | 200 | Lulus |
| CT-45 | API-09 | Arsipkan profil | COO | `DELETE /api/v1/sdm/01a27ac2-8364-7e55-826e-9b0452a61950` | 200 | 200 | Lulus |
| CT-46 | API-09 | Arsipkan profil yang sudah diarsipkan | COO | `DELETE /api/v1/sdm/01a27ac2-8364-7e55-826e-9b0452a61950` | 400 | 400 | Lulus |
| CT-47 | API-03 | Referensi tetap mengenali profil arsip | PEGAWAI | `GET /api/v1/referensi/sdm/01a27ac2-8364-7e55-826e-9b0452a61950` | 200 | 200 | Lulus |
| CT-48 | API-11 | Perubahan tercatat di jejak audit | COO | `GET /api/v1/audit-logs?objectId=01a27ac2-8364-7e55-826e-9b0452a61950` | 200 | 200 | Lulus |

## Selisih dari kontrak

Tidak ada.

## Rincian

### CT-01 Daftar SDM oleh COO

- Permintaan: `GET /api/v1/sdm` (COO)
- Body: -
- Respons 200:

```json
{"total":16,"data":[{"employeeId":"01929b4a-5f10-7a22-9d44-3c8f1b2e7a01","nomorPegawai":"SDM-2026-001","namaLengkap":"Sandy Walsh","jabatanId":"01929b4a-83a1-7d55-8b12-9f7c2e4a6b10","jabatan":"Project Manager","statusKerja":"Karyawan","email":"(disamarkan)","nomorTelepon":"(disamarkan)","isArsip":false,"createdAt":"2026-12-15T17:31:36.640Z","updatedAt":"2026-12-15T17:31:36.640Z"},{"employeeId":"01a1598a-6356-7933-8239-589944b35d30","nomorPegawai":"SDM-2026-002","namaLengkap":"Rina Maharani","jabatanId":"01929b4a-83a1-7d55-8b12-9f7c2e4a6b11","jabatan":"Junior Programmer","statusKerja":"Kontrak","email":"(disamarkan)","nomorTelepon":"(disamarkan)","isArsip":false,"createdAt":"2026-12-15T17:31: ... (dipotong)
```

### CT-02 Daftar SDM oleh pegawai, tanpa kontak

- Permintaan: `GET /api/v1/sdm` (PEGAWAI)
- Body: -
- Respons 200:

```json
{"total":16,"data":[{"employeeId":"01929b4a-5f10-7a22-9d44-3c8f1b2e7a01","nomorPegawai":"SDM-2026-001","namaLengkap":"Sandy Walsh","jabatanId":"01929b4a-83a1-7d55-8b12-9f7c2e4a6b10","jabatan":"Project Manager","statusKerja":"Karyawan","isArsip":false,"createdAt":"2026-12-15T17:31:36.640Z","updatedAt":"2026-12-15T17:31:36.640Z"},{"employeeId":"01a1598a-6356-7933-8239-589944b35d30","nomorPegawai":"SDM-2026-002","namaLengkap":"Rina Maharani","jabatanId":"01929b4a-83a1-7d55-8b12-9f7c2e4a6b11","jabatan":"Junior Programmer","statusKerja":"Kontrak","isArsip":false,"createdAt":"2026-12-15T17:31:36.640Z","updatedAt":"2026-12-15T17:31:36.640Z"},{"employeeId":"01a1598a-7777-7933-8239-589944b35d31","nom ... (dipotong)
```

### CT-03 Daftar SDM tanpa token

- Permintaan: `GET /api/v1/sdm` (TANPA TOKEN)
- Body: -
- Respons 401:

```json
{"code":401,"message":"Sesi berakhir atau token tidak ditemukan."}
```

### CT-04 Detail profil oleh COO, dengan riwayat

- Permintaan: `GET /api/v1/sdm/01a1598a-6356-7933-8239-589944b35d30` (COO)
- Body: -
- Respons 200:

```json
{"data":{"employeeId":"01a1598a-6356-7933-8239-589944b35d30","nomorPegawai":"SDM-2026-002","namaLengkap":"Rina Maharani","jabatanId":"01929b4a-83a1-7d55-8b12-9f7c2e4a6b11","jabatan":"Junior Programmer","statusKerja":"Kontrak","email":"(disamarkan)","nomorTelepon":"(disamarkan)","isArsip":false,"createdAt":"2026-12-15T17:31:36.640Z","updatedAt":"2026-12-15T17:31:36.640Z","riwayatStatus":[]}}
```

### CT-05 Detail pegawai lain, tanpa kontak dan riwayat

- Permintaan: `GET /api/v1/sdm/01a1598a-6356-7933-8239-589944b35d30` (PEGAWAI)
- Body: -
- Respons 200:

```json
{"data":{"employeeId":"01a1598a-6356-7933-8239-589944b35d30","nomorPegawai":"SDM-2026-002","namaLengkap":"Rina Maharani","jabatanId":"01929b4a-83a1-7d55-8b12-9f7c2e4a6b11","jabatan":"Junior Programmer","statusKerja":"Kontrak","isArsip":false,"createdAt":"2026-12-15T17:31:36.640Z","updatedAt":"2026-12-15T17:31:36.640Z"}}
```

### CT-06 ID bukan UUID

- Permintaan: `GET /api/v1/sdm/EMP-005` (COO)
- Body: -
- Respons 400:

```json
{"code":400,"message":"Format employeeId tidak valid. Gunakan UUID."}
```

### CT-07 Profil tidak terdaftar

- Permintaan: `GET /api/v1/sdm/01a1598a-6356-7933-8239-000000000000` (COO)
- Body: -
- Respons 404:

```json
{"code":404,"message":"Profil SDM tidak ditemukan."}
```

### CT-08 Referensi SDM untuk modul lain

- Permintaan: `GET /api/v1/referensi/sdm/01a1598a-6356-7933-8239-589944b35d30` (PEGAWAI)
- Body: -
- Respons 200:

```json
{"employeeId":"01a1598a-6356-7933-8239-589944b35d30","nomorPegawai":"SDM-2026-002","namaLengkap":"Rina Maharani","jabatan":"Junior Programmer","statusKerja":"Kontrak","isArsip":false}
```

### CT-09 Referensi dengan ID bukan UUID (temuan F-4)

- Permintaan: `GET /api/v1/referensi/sdm/EMP-005` (PEGAWAI)
- Body: -
- Respons 400:

```json
{"code":400,"message":"Format employeeId tidak valid. Gunakan UUID."}
```

### CT-10 Referensi tidak terdaftar

- Permintaan: `GET /api/v1/referensi/sdm/01a1598a-6356-7933-8239-000000000000` (PEGAWAI)
- Body: -
- Respons 404:

```json
{"code":404,"message":"Profil SDM tidak ditemukan."}
```

### CT-11 Referensi tanpa token

- Permintaan: `GET /api/v1/referensi/sdm/01a1598a-6356-7933-8239-589944b35d30` (TANPA TOKEN)
- Body: -
- Respons 401:

```json
{"code":401,"message":"Sesi berakhir atau token tidak ditemukan."}
```

### CT-12 Daftar jabatan

- Permintaan: `GET /api/v1/jabatan` (COO)
- Body: -
- Respons 200:

```json
{"data":[{"jabatanId":"01929b4a-83a1-7d55-8b12-9f7c2e4a6b21","namaJabatan":"Account Manager"},{"jabatanId":"01929b4a-83a1-7d55-8b12-9f7c2e4a6b1b","namaJabatan":"Administrasi"},{"jabatanId":"01929b4a-83a1-7d55-8b12-9f7c2e4a6b1a","namaJabatan":"Akuntansi"},{"jabatanId":"01929b4a-83a1-7d55-8b12-9f7c2e4a6b1d","namaJabatan":"Chief Executive Officer"},{"jabatanId":"01929b4a-83a1-7d55-8b12-9f7c2e4a6b20","namaJabatan":"Chief Finance Officer"},{"jabatanId":"01929b4a-83a1-7d55-8b12-9f7c2e4a6b1e","namaJabatan":"Chief Operational Officer"},{"jabatanId":"01929b4a-83a1-7d55-8b12-9f7c2e4a6b1f","namaJabatan":"Chief Technical Officer"},{"jabatanId":"01929b4a-83a1-7d55-8b12-9f7c2e4a6b17","namaJabatan":"DevOps ... (dipotong)
```

### CT-13 Nama jabatan sudah ada

- Permintaan: `POST /api/v1/jabatan` (COO)
- Body: `{"namaJabatan":"project manager"}`
- Respons 409:

```json
{"code":409,"message":"Jabatan project manager sudah ada."}
```

### CT-14 Nama jabatan kosong

- Permintaan: `POST /api/v1/jabatan` (COO)
- Body: `{"namaJabatan":" "}`
- Respons 400:

```json
{"code":400,"message":"namaJabatan wajib diisi."}
```

### CT-15 Pegawai menambah jabatan

- Permintaan: `POST /api/v1/jabatan` (PEGAWAI)
- Body: `{"namaJabatan":"Tidak Boleh"}`
- Respons 403:

```json
{"code":403,"message":"Anda tidak memiliki izin mengakses data ini."}
```

### CT-16 Nomor pegawai sudah dipakai

- Permintaan: `POST /api/v1/sdm` (COO)
- Body: `{"nomorPegawai":"SDM-2026-002","namaLengkap":"Uji Kontrak","jabatanId":"01929b4a-83a1-7d55-8b12-9f7c2e4a6b21","statusKerja":"Kontrak"}`
- Respons 409:

```json
{"code":409,"message":"Nomor pegawai SDM-2026-002 sudah digunakan."}
```

### CT-17 Status kerja Magang ditolak

- Permintaan: `POST /api/v1/sdm` (COO)
- Body: `{"nomorPegawai":"SDM-2026-002","namaLengkap":"Uji Kontrak","jabatanId":"01929b4a-83a1-7d55-8b12-9f7c2e4a6b21","statusKerja":"Magang"}`
- Respons 400:

```json
{"code":400,"message":"statusKerja tidak valid. Pilihan: Komisaris, Direksi, Karyawan, Kontrak, Mitra, Tenaga Ahli"}
```

### CT-18 Pegawai menambah profil

- Permintaan: `POST /api/v1/sdm` (PEGAWAI)
- Body: `{"nomorPegawai":"SDM-2026-002","namaLengkap":"Uji Kontrak","jabatanId":"01929b4a-83a1-7d55-8b12-9f7c2e4a6b21","statusKerja":"Kontrak"}`
- Respons 403:

```json
{"code":403,"message":"Anda tidak memiliki izin mengakses data ini."}
```

### CT-19 Ubah profil tanpa isi

- Permintaan: `PATCH /api/v1/sdm/01a1598a-6356-7933-8239-589944b35d30` (COO)
- Body: `{}`
- Respons 400:

```json
{"code":400,"message":"Minimal salah satu dari nomorPegawai, namaLengkap, atau jabatanId wajib diisi."}
```

### CT-20 Ubah profil tidak terdaftar

- Permintaan: `PATCH /api/v1/sdm/01a1598a-6356-7933-8239-000000000000` (COO)
- Body: `{"namaLengkap":"Uji"}`
- Respons 404:

```json
{"code":404,"message":"Profil SDM tidak ditemukan."}
```

### CT-21 Tanggal efektif tidak valid

- Permintaan: `PATCH /api/v1/sdm/01a1598a-6356-7933-8239-589944b35d30/status` (COO)
- Body: `{"statusBaru":"Mitra","tanggalEfektif":"2026-02-31","alasanPerubahan":"Uji kontrak minggu 11"}`
- Respons 400:

```json
{"code":400,"message":"tanggalEfektif tidak valid. Gunakan format YYYY-MM-DD."}
```

### CT-22 Pegawai mengubah status

- Permintaan: `PATCH /api/v1/sdm/01a1598a-6356-7933-8239-589944b35d30/status` (PEGAWAI)
- Body: `{"statusBaru":"Mitra","tanggalEfektif":"2026-12-16","alasanPerubahan":"Uji kontrak minggu 11"}`
- Respons 403:

```json
{"code":403,"message":"Anda tidak memiliki izin mengakses data ini."}
```

### CT-23 Pegawai mengubah kontak orang lain

- Permintaan: `PATCH /api/v1/sdm/01a1598a-6356-7933-8239-589944b35d30/kontak` (PEGAWAI)
- Body: `{"nomorTelepon":"(disamarkan)"}`
- Respons 403:

```json
{"code":403,"message":"Akses ditolak: Anda tidak dapat mengubah profil SDM milik pegawai lain."}
```

### CT-24 Pegawai mengarsipkan profil

- Permintaan: `DELETE /api/v1/sdm/01a1598a-6356-7933-8239-589944b35d30` (PEGAWAI)
- Body: -
- Respons 403:

```json
{"code":403,"message":"Anda tidak memiliki izin mengakses data ini."}
```

### CT-25 Daftar dan kelengkapan dokumen

- Permintaan: `GET /api/v1/sdm/01a1598a-6356-7933-8239-589944b35d30/dokumen` (COO)
- Body: -
- Respons 200:

```json
{"data":[],"kelengkapan":{"jumlah":0,"total":5,"status":"0 dari 5"}}
```

### CT-26 Pegawai membuka dokumen

- Permintaan: `GET /api/v1/sdm/01a1598a-6356-7933-8239-589944b35d30/dokumen` (PEGAWAI)
- Body: -
- Respons 403:

```json
{"code":403,"message":"Anda tidak memiliki izin mengakses data ini."}
```

### CT-27 Isi berkas tidak sesuai format

- Permintaan: `POST /api/v1/sdm/01a1598a-6356-7933-8239-589944b35d30/dokumen/KTP` (COO)
- Body: `(berkas contoh image/png, 12 byte)`
- Respons 400:

```json
{"code":400,"message":"Format file tidak valid atau tidak sesuai. Unggah PDF, JPG, atau PNG."}
```

### CT-28 Berkas lebih dari 2 MB

- Permintaan: `POST /api/v1/sdm/01a1598a-6356-7933-8239-589944b35d30/dokumen/KTP` (COO)
- Body: `(berkas contoh image/png, 2097153 byte)`
- Respons 413:

```json
{"code":413,"message":"Ukuran file maksimal 2 MB."}
```

### CT-29 Jejak audit oleh COO

- Permintaan: `GET /api/v1/audit-logs` (COO)
- Body: -
- Respons 200:

```json
{"total":0,"data":[]}
```

### CT-30 Pegawai membuka jejak audit

- Permintaan: `GET /api/v1/audit-logs` (PEGAWAI)
- Body: -
- Respons 403:

```json
{"code":403,"message":"Anda tidak memiliki izin mengakses data ini."}
```

### CT-31 Tambah jabatan

- Permintaan: `POST /api/v1/jabatan` (COO)
- Body: `{"namaJabatan":"Uji Kontrak API"}`
- Respons 201:

```json
{"message":"Jabatan berhasil ditambahkan.","data":{"jabatanId":"01a27ac2-835e-741b-91cf-16da27e3c973","namaJabatan":"Uji Kontrak API"},"audit":{"eventId":"01a27ac2-835f-7d49-9c72-a8cb4fe7db4a","correlationId":"kontrak-1797355897585-CT-31","waktu":"2026-12-15T17:31:37.695Z"}}
```

### CT-32 Ubah nama jabatan

- Permintaan: `PATCH /api/v1/jabatan/01a27ac2-835e-741b-91cf-16da27e3c973` (COO)
- Body: `{"namaJabatan":"Uji Kontrak API 2"}`
- Respons 200:

```json
{"message":"Jabatan berhasil diperbarui.","data":{"jabatanId":"01a27ac2-835e-741b-91cf-16da27e3c973","namaJabatan":"Uji Kontrak API 2"},"audit":{"eventId":"01a27ac2-8362-778e-9a29-8a4446c7e00f","correlationId":"kontrak-1797355897585-CT-32","waktu":"2026-12-15T17:31:37.698Z"}}
```

### CT-33 Daftar SDM termasuk arsip

- Permintaan: `GET /api/v1/sdm?includeArsip=true` (COO)
- Body: -
- Respons 200:

```json
{"total":18,"data":[{"employeeId":"01929b4a-5f10-7a22-9d44-3c8f1b2e7a01","nomorPegawai":"SDM-2026-001","namaLengkap":"Sandy Walsh","jabatanId":"01929b4a-83a1-7d55-8b12-9f7c2e4a6b10","jabatan":"Project Manager","statusKerja":"Karyawan","email":"(disamarkan)","nomorTelepon":"(disamarkan)","isArsip":false,"createdAt":"2026-12-15T17:31:36.640Z","updatedAt":"2026-12-15T17:31:36.640Z"},{"employeeId":"01a1598a-6356-7933-8239-589944b35d30","nomorPegawai":"SDM-2026-002","namaLengkap":"Rina Maharani","jabatanId":"01929b4a-83a1-7d55-8b12-9f7c2e4a6b11","jabatan":"Junior Programmer","statusKerja":"Kontrak","email":"(disamarkan)","nomorTelepon":"(disamarkan)","isArsip":false,"createdAt":"2026-12-15T17:31: ... (dipotong)
```

### CT-34 Tambah profil

- Permintaan: `POST /api/v1/sdm` (COO)
- Body: `{"nomorPegawai":"SDM-2026-999","namaLengkap":"Uji Kontrak","jabatanId":"01929b4a-83a1-7d55-8b12-9f7c2e4a6b21","statusKerja":"Kontrak","email":"(disamarkan)","nomorTelepon":"(disamarkan)"}`
- Respons 201:

```json
{"message":"Profil SDM berhasil ditambahkan.","data":{"employeeId":"01a27ac2-8364-7e55-826e-9b0452a61950","nomorPegawai":"SDM-2026-999","namaLengkap":"Uji Kontrak","jabatanId":"01929b4a-83a1-7d55-8b12-9f7c2e4a6b21","statusKerja":"Kontrak","isArsip":false},"audit":{"eventId":"01a27ac2-8365-7420-8200-aa3b188335af","correlationId":"kontrak-1797355897585-CT-34","waktu":"2026-12-15T17:31:37.701Z"}}
```

### CT-35 Ubah nama profil

- Permintaan: `PATCH /api/v1/sdm/01a27ac2-8364-7e55-826e-9b0452a61950` (COO)
- Body: `{"namaLengkap":"Uji Kontrak Minggu 11"}`
- Respons 200:

```json
{"message":"Profil SDM berhasil diperbarui.","data":{"employeeId":"01a27ac2-8364-7e55-826e-9b0452a61950","nomorPegawai":"SDM-2026-999","namaLengkap":"Uji Kontrak Minggu 11","jabatanId":"01929b4a-83a1-7d55-8b12-9f7c2e4a6b21","statusKerja":"Kontrak","isArsip":false},"audit":{"eventId":"01a27ac2-8367-7a4a-920e-674fec514e0b","correlationId":"kontrak-1797355897585-CT-35","waktu":"2026-12-15T17:31:37.703Z"}}
```

### CT-36 Ubah status kerja

- Permintaan: `PATCH /api/v1/sdm/01a27ac2-8364-7e55-826e-9b0452a61950/status` (COO)
- Body: `{"statusBaru":"Tenaga Ahli","tanggalEfektif":"2026-12-16","alasanPerubahan":"Uji kontrak minggu 11"}`
- Respons 200:

```json
{"message":"Status kerja SDM berhasil diperbarui.","data":{"employeeId":"01a27ac2-8364-7e55-826e-9b0452a61950","nomorPegawai":"SDM-2026-999","namaLengkap":"Uji Kontrak Minggu 11","statusLama":"Kontrak","statusBaru":"Tenaga Ahli","tanggalEfektif":"2026-12-16"},"audit":{"eventId":"01a27ac2-8368-729d-afe6-a6a695804912","correlationId":"kontrak-1797355897585-CT-36","waktu":"2026-12-15T17:31:37.704Z"}}
```

### CT-37 Kirim ulang dengan correlation ID sama

- Permintaan: `PATCH /api/v1/sdm/01a27ac2-8364-7e55-826e-9b0452a61950/status` (COO)
- Body: `{"statusBaru":"Mitra","tanggalEfektif":"2026-12-16","alasanPerubahan":"Uji kontrak minggu 11"}`
- Respons 409:

```json
{"code":409,"message":"Permintaan dengan correlationId ini sudah diproses.","correlationId":"kontrak-1797355897585-CT-36"}
```

### CT-38 Riwayat tercatat di detail

- Permintaan: `GET /api/v1/sdm/01a27ac2-8364-7e55-826e-9b0452a61950` (COO)
- Body: -
- Respons 200:

```json
{"data":{"employeeId":"01a27ac2-8364-7e55-826e-9b0452a61950","nomorPegawai":"SDM-2026-999","namaLengkap":"Uji Kontrak Minggu 11","jabatanId":"01929b4a-83a1-7d55-8b12-9f7c2e4a6b21","jabatan":"Account Manager","statusKerja":"Tenaga Ahli","email":"(disamarkan)","nomorTelepon":"(disamarkan)","isArsip":false,"createdAt":"2026-12-15T17:31:37.700Z","updatedAt":"2026-12-15T17:31:37.704Z","riwayatStatus":[{"riwayatId":"01a27ac2-8368-729d-afe6-a6a5d7da538e","statusLama":"Kontrak","statusBaru":"Tenaga Ahli","tanggalEfektif":"2026-12-16","alasanPerubahan":"Uji kontrak minggu 11","dilakukanOleh":"01929b4a-71f0-7c10-9a3d-5e2b8f1c4d60","createdAt":"2026-12-15T17:31:37.704Z"}]}}
```

### CT-39 Ubah kontak

- Permintaan: `PATCH /api/v1/sdm/01a27ac2-8364-7e55-826e-9b0452a61950/kontak` (COO)
- Body: `{"nomorTelepon":"(disamarkan)"}`
- Respons 200:

```json
{"message":"Kontak profil SDM berhasil diperbarui.","data":{"employeeId":"01a27ac2-8364-7e55-826e-9b0452a61950","nomorPegawai":"SDM-2026-999","namaLengkap":"Uji Kontrak Minggu 11","email":"(disamarkan)","nomorTelepon":"(disamarkan)","rekeningBpjs":"•••• •••• ••••","dokumenIdentitas":"•••• •••• ••••"},"audit":{"eventId":"01a27ac2-836f-730f-bf17-ceed8cc02a90","correlationId":"kontrak-1797355897585-CT-39","waktu":"2026-12-15T17:31:37.711Z"}}
```

### CT-40 Unggah dokumen

- Permintaan: `POST /api/v1/sdm/01a27ac2-8364-7e55-826e-9b0452a61950/dokumen/KTP` (COO)
- Body: `(berkas contoh image/png, 600 byte)`
- Respons 201:

```json
{"message":"Dokumen SDM berhasil diunggah.","data":{"dokumenId":"01a27ac2-8371-7b09-8683-7b3f92a7cce1","jenisDokumen":"KTP","label":"KTP","namaFile":"contoh.png","mimeType":"image/png","ukuranByte":600,"diunggahOleh":"01929b4a-71f0-7c10-9a3d-5e2b8f1c4d60","diunggahPada":"2026-12-15T17:31:37.713Z"},"kelengkapan":{"jumlah":1,"total":5,"status":"1 dari 5"}}
```

### CT-41 Unggah jenis yang sudah ada

- Permintaan: `POST /api/v1/sdm/01a27ac2-8364-7e55-826e-9b0452a61950/dokumen/KTP` (COO)
- Body: `(berkas contoh image/png, 600 byte)`
- Respons 409:

```json
{"code":409,"message":"Dokumen untuk jenis ini sudah ada. Gunakan PUT untuk menggantinya."}
```

### CT-42 Ganti dokumen

- Permintaan: `PUT /api/v1/sdm/01a27ac2-8364-7e55-826e-9b0452a61950/dokumen/KTP` (COO)
- Body: `(berkas contoh image/png, 900 byte)`
- Respons 200:

```json
{"message":"Dokumen SDM berhasil diganti.","data":{"dokumenId":"01a27ac2-8371-7b09-8683-7b3f92a7cce1","jenisDokumen":"KTP","label":"KTP","namaFile":"pengganti.png","mimeType":"image/png","ukuranByte":900,"diunggahOleh":"01929b4a-71f0-7c10-9a3d-5e2b8f1c4d60","diunggahPada":"2026-12-15T17:31:37.715Z"},"kelengkapan":{"jumlah":1,"total":5,"status":"1 dari 5"}}
```

### CT-43 Daftar dokumen setelah diganti

- Permintaan: `GET /api/v1/sdm/01a27ac2-8364-7e55-826e-9b0452a61950/dokumen` (COO)
- Body: -
- Respons 200:

```json
{"data":[{"dokumenId":"01a27ac2-8371-7b09-8683-7b3f92a7cce1","jenisDokumen":"KTP","namaFile":"pengganti.png","mimeType":"image/png","ukuranByte":900,"diunggahOleh":"01929b4a-71f0-7c10-9a3d-5e2b8f1c4d60","diunggahPada":"2026-12-15T17:31:37.715Z","label":"KTP"}],"kelengkapan":{"jumlah":1,"total":5,"status":"1 dari 5"}}
```

### CT-44 Unduh dokumen

- Permintaan: `GET /api/v1/sdm/01a27ac2-8364-7e55-826e-9b0452a61950/dokumen/KTP` (COO)
- Body: -
- Respons 200:

```json
(berkas image/png, 900 byte)
```

### CT-45 Arsipkan profil

- Permintaan: `DELETE /api/v1/sdm/01a27ac2-8364-7e55-826e-9b0452a61950` (COO)
- Body: `{"alasan":"Uji kontrak selesai"}`
- Respons 200:

```json
{"message":"Profil SDM berhasil diarsipkan (soft delete).","data":{"employeeId":"01a27ac2-8364-7e55-826e-9b0452a61950","nomorPegawai":"SDM-2026-999","namaLengkap":"Uji Kontrak Minggu 11","isArsip":true},"audit":{"eventId":"01a27ac2-8377-72bd-85e9-fc703af12a82","correlationId":"kontrak-1797355897585-CT-45","waktu":"2026-12-15T17:31:37.719Z"}}
```

### CT-46 Arsipkan profil yang sudah diarsipkan

- Permintaan: `DELETE /api/v1/sdm/01a27ac2-8364-7e55-826e-9b0452a61950` (COO)
- Body: -
- Respons 400:

```json
{"code":400,"message":"Profil SDM sudah berstatus arsip."}
```

### CT-47 Referensi tetap mengenali profil arsip

- Permintaan: `GET /api/v1/referensi/sdm/01a27ac2-8364-7e55-826e-9b0452a61950` (PEGAWAI)
- Body: -
- Respons 200:

```json
{"employeeId":"01a27ac2-8364-7e55-826e-9b0452a61950","nomorPegawai":"SDM-2026-999","namaLengkap":"Uji Kontrak Minggu 11","jabatan":"Account Manager","statusKerja":"Tenaga Ahli","isArsip":true}
```

### CT-48 Perubahan tercatat di jejak audit

- Permintaan: `GET /api/v1/audit-logs?objectId=01a27ac2-8364-7e55-826e-9b0452a61950` (COO)
- Body: -
- Respons 200:

```json
{"total":5,"data":[{"eventId":"01a27ac2-8377-72bd-85e9-fc703af12a82","waktu":"2026-12-15T17:31:37.719Z","actorId":"01929b4a-71f0-7c10-9a3d-5e2b8f1c4d60","actorRole":"COO","aksi":"ARSIP_PROFIL_SDM","entitas":"profil_sdm","objectId":"01a27ac2-8364-7e55-826e-9b0452a61950","sebelum":{"is_arsip":false,"nomor_pegawai":"SDM-2026-999"},"sesudah":{"is_arsip":true,"nomor_pegawai":"SDM-2026-999"},"hasil":"BERHASIL","alasan":"Uji kontrak selesai","correlationId":"kontrak-1797355897585-CT-45","asalLayanan":"F2-master-sdm (095606b-lokal)"},{"eventId":"01a27ac2-836f-730f-bf17-ceed8cc02a90","waktu":"2026-12-15T17:31:37.711Z","actorId":"01929b4a-71f0-7c10-9a3d-5e2b8f1c4d60","actorRole":"COO","aksi":"UBAH_KON ... (dipotong)
```
