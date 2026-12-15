-- ==========================================================
-- SKEMA DATABASE MODUL F-2 (MASTER SDM) - POSTGRESQL
-- ==========================================================

-- 1. Tabel Master Jabatan
CREATE TABLE IF NOT EXISTS jabatan (
    jabatan_id UUID PRIMARY KEY,
    nama_jabatan VARCHAR(100) UNIQUE NOT NULL
);

-- 2. Tabel Profil SDM (Entitas Utama)
CREATE TABLE IF NOT EXISTS profil_sdm (
    employee_id UUID PRIMARY KEY,
    nomor_pegawai VARCHAR(20) UNIQUE NOT NULL,
    nama_lengkap VARCHAR(150) NOT NULL,
    jabatan_id UUID NOT NULL REFERENCES jabatan(jabatan_id),
    status_kerja VARCHAR(30) NOT NULL,
    email VARCHAR(150),
    nomor_telepon VARCHAR(30),
    rekening_bpjs TEXT,
    dokumen_identitas TEXT,
    is_arsip BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2a. Dokumen SDM disimpan sebagai BLOB agar tidak hilang saat server restart
CREATE TABLE IF NOT EXISTS dokumen_sdm (
    dokumen_id UUID PRIMARY KEY,
    employee_id UUID NOT NULL REFERENCES profil_sdm(employee_id) ON DELETE CASCADE,
    jenis_dokumen VARCHAR(30) NOT NULL CHECK (
        jenis_dokumen IN ('KTP', 'NPWP', 'KARTU_KELUARGA', 'IJAZAH', 'TRANSKRIP')
    ),
    nama_file TEXT NOT NULL,
    mime_type VARCHAR(30) NOT NULL CHECK (
        mime_type IN ('application/pdf', 'image/jpeg', 'image/png')
    ),
    ukuran_byte INTEGER NOT NULL CHECK (ukuran_byte > 0 AND ukuran_byte <= 2097152),
    isi_file BYTEA NOT NULL,
    diunggah_oleh UUID NOT NULL,
    diunggah_pada TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (employee_id, jenis_dokumen)
);

-- 3. Tabel Riwayat Perubahan Status Kerja
CREATE TABLE IF NOT EXISTS riwayat_status (
    riwayat_id UUID PRIMARY KEY,
    employee_id UUID NOT NULL REFERENCES profil_sdm(employee_id),
    status_lama VARCHAR(30) NOT NULL,
    status_baru VARCHAR(30) NOT NULL,
    tanggal_efektif DATE NOT NULL,
    alasan_perubahan TEXT NOT NULL,
    dilakukan_oleh UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Tabel Jejak Audit (Immutable Audit Trail - Tugas Minggu 9)
CREATE TABLE IF NOT EXISTS audit_logs (
    event_id UUID PRIMARY KEY,
    waktu TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actor_id UUID NOT NULL,
    actor_role VARCHAR(30) NOT NULL,
    aksi VARCHAR(50) NOT NULL,
    entitas VARCHAR(50) NOT NULL,
    object_id UUID NOT NULL,
    sebelum JSONB,
    sesudah JSONB,
    hasil VARCHAR(20) NOT NULL,
    alasan TEXT,
    correlation_id VARCHAR(100) NOT NULL,
    asal_layanan VARCHAR(100) NOT NULL DEFAULT 'F2-master-sdm'
);

-- ==========================================================
-- DATA SEED AWAL (KONSISTEN DENGAN F-1, F-4, DAN F-5)
-- ==========================================================

-- Seed 13 Pilihan Jabatan Awal
INSERT INTO jabatan (jabatan_id, nama_jabatan) VALUES
    ('01929b4a-83a1-7d55-8b12-9f7c2e4a6b10', 'Project Manager'),
    ('01929b4a-83a1-7d55-8b12-9f7c2e4a6b11', 'Junior Programmer'),
    ('01929b4a-83a1-7d55-8b12-9f7c2e4a6b12', 'Senior Programmer'),
    ('01929b4a-83a1-7d55-8b12-9f7c2e4a6b13', 'IOT Technician'),
    ('01929b4a-83a1-7d55-8b12-9f7c2e4a6b14', 'System Analyst'),
    ('01929b4a-83a1-7d55-8b12-9f7c2e4a6b15', 'UI/UX Designer'),
    ('01929b4a-83a1-7d55-8b12-9f7c2e4a6b16', 'Quality Assurance'),
    ('01929b4a-83a1-7d55-8b12-9f7c2e4a6b17', 'DevOps Engineer'),
    ('01929b4a-83a1-7d55-8b12-9f7c2e4a6b18', 'Network Engineer'),
    ('01929b4a-83a1-7d55-8b12-9f7c2e4a6b19', 'Technical Writer'),
    ('01929b4a-83a1-7d55-8b12-9f7c2e4a6b1a', 'Akuntansi'),
    ('01929b4a-83a1-7d55-8b12-9f7c2e4a6b1b', 'Administrasi'),
    ('01929b4a-83a1-7d55-8b12-9f7c2e4a6b1c', 'Human Resources')
ON CONFLICT DO NOTHING;

-- Seed 6 Jabatan Tambahan untuk peran akun F-1 (CEO, COO, CTO, CFO, AM, TL)
INSERT INTO jabatan (jabatan_id, nama_jabatan) VALUES
    ('01929b4a-83a1-7d55-8b12-9f7c2e4a6b1d', 'Chief Executive Officer'),
    ('01929b4a-83a1-7d55-8b12-9f7c2e4a6b1e', 'Chief Operational Officer'),
    ('01929b4a-83a1-7d55-8b12-9f7c2e4a6b1f', 'Chief Technical Officer'),
    ('01929b4a-83a1-7d55-8b12-9f7c2e4a6b20', 'Chief Finance Officer'),
    ('01929b4a-83a1-7d55-8b12-9f7c2e4a6b21', 'Account Manager'),
    ('01929b4a-83a1-7d55-8b12-9f7c2e4a6b22', 'Technical Lead')
ON CONFLICT DO NOTHING;

-- Seed 5 Jabatan dari jawaban mitra (Q-06) yang belum ada di atas
INSERT INTO jabatan (jabatan_id, nama_jabatan) VALUES
    ('01929b4a-83a1-7d55-8b12-9f7c2e4a6b23', 'Komisaris Utama'),
    ('01929b4a-83a1-7d55-8b12-9f7c2e4a6b24', 'Komisaris'),
    ('01929b4a-83a1-7d55-8b12-9f7c2e4a6b25', 'Pajak'),
    ('01929b4a-83a1-7d55-8b12-9f7c2e4a6b26', 'Karyalaksana'),
    ('01929b4a-83a1-7d55-8b12-9f7c2e4a6b27', 'Middle Programmer')
ON CONFLICT DO NOTHING;

-- Database lama: samakan nama COO dan CTO dengan jawaban mitra
UPDATE jabatan SET nama_jabatan = 'Chief Operational Officer' WHERE nama_jabatan = 'Chief Operating Officer';
UPDATE jabatan SET nama_jabatan = 'Chief Technical Officer' WHERE nama_jabatan = 'Chief Technology Officer';

-- Seed 5 Profil SDM Awal
INSERT INTO profil_sdm (
    employee_id, nomor_pegawai, nama_lengkap, jabatan_id, status_kerja,
    email, nomor_telepon, rekening_bpjs, dokumen_identitas, is_arsip
) VALUES
    ('01929b4a-5f10-7a22-9d44-3c8f1b2e7a01', 'SDM-2026-001', 'Sandy Walsh', '01929b4a-83a1-7d55-8b12-9f7c2e4a6b10', 'Karyawan', 'sandy.walsh@anaheimnimbus.co.id', '081234567890', 'BCA-1234567890 / BPJS-001', '3273010101900001', FALSE),
    ('01a1598a-6356-7933-8239-589944b35d30', 'SDM-2026-002', 'Rina Maharani', '01929b4a-83a1-7d55-8b12-9f7c2e4a6b11', 'Kontrak', 'rina.maharani@anaheimnimbus.co.id', '081234567891', 'Mandiri-9876543210 / BPJS-002', '3273010202950002', FALSE),
    ('01a1598a-7777-7933-8239-589944b35d31', 'SDM-2026-003', 'Bagus Pratama', '01929b4a-83a1-7d55-8b12-9f7c2e4a6b13', 'Tenaga Ahli', 'bagus.pratama@anaheimnimbus.co.id', '081234567892', 'BNI-1122334455 / BPJS-003', '3273010303920003', FALSE),
    ('01a1598a-8888-7933-8239-589944b35d32', 'SDM-2026-004', 'Dewi Lestari', '01929b4a-83a1-7d55-8b12-9f7c2e4a6b1a', 'Karyawan', 'dewi.lestari@anaheimnimbus.co.id', '081234567893', 'BRI-5566778899 / BPJS-004', '3273010404930004', FALSE),
    ('01a1598a-9999-7933-8239-589944b35d33', 'SDM-2026-005', 'Fajar Nugroho', '01929b4a-83a1-7d55-8b12-9f7c2e4a6b1b', 'Mitra', 'fajar.nugroho@anaheimnimbus.co.id', '081234567894', 'BCA-9988776655 / BPJS-005', '3273010505910005', TRUE)
ON CONFLICT DO NOTHING;

-- Seed Riwayat Status Awal Sandy Walsh
INSERT INTO riwayat_status (
    riwayat_id, employee_id, status_lama, status_baru, tanggal_efektif, alasan_perubahan, dilakukan_oleh
) VALUES
    ('01929b4a-9000-7a11-8b22-1c3d4e5f6a70', '01929b4a-5f10-7a22-9d44-3c8f1b2e7a01', 'Kontrak', 'Karyawan', '2026-01-15', 'Pengangkatan pegawai tetap awal tahun', '01929b4a-71f0-7c10-9a3d-5e2b8f1c4d60')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- SEED TAMBAHAN: SINKRONISASI DATASET IDENTITAS KELOMPOK F-1 (INTEGRASI LINTAS TIM)
-- ============================================================================
INSERT INTO profil_sdm (
  employee_id,
  nomor_pegawai,
  nama_lengkap,
  jabatan_id,
  status_kerja,
  email,
  nomor_telepon,
  rekening_bpjs,
  dokumen_identitas,
  is_arsip
) VALUES
  (
    '01929b4a-5f10-7a22-9d44-3c8f1b2e7a9f',
    'SDM-2026-101',
    'Super Admin',
    (SELECT jabatan_id FROM jabatan WHERE nama_jabatan = 'Administrasi'),
    'Karyawan',
    'super.admin@anaheimnimbus.co.id',
    '081200000101',
    'BCA-1000000101 / BPJS-101',
    '3273010101900101',
    FALSE
  ),
  (
    '01929b4a-5f10-7a22-9d44-3c8f1b2e7a90',
    'SDM-2026-102',
    'Yuril Salsabila',
    (SELECT jabatan_id FROM jabatan WHERE nama_jabatan = 'Chief Operational Officer'),
    'Karyawan',
    'yuril.salsabila@anaheimnimbus.co.id',
    '081200000102',
    'BCA-1000000102 / BPJS-102',
    '3273010101910102',
    FALSE
  ),
  (
    '01929b4a-5f10-7a22-9d44-3c8f1b2e7a92',
    'SDM-2026-103',
    'Dwi Saputra',
    (SELECT jabatan_id FROM jabatan WHERE nama_jabatan = 'Administrasi'),
    'Karyawan',
    'dwi.saputra@anaheimnimbus.co.id',
    '081200000103',
    'BCA-1000000103 / BPJS-103',
    '3273010101950103',
    FALSE
  ),
  (
    '01929b4a-5f10-7a22-9d44-3c8f1b2e7a93',
    'SDM-2026-104',
    'Amaliyah',
    (SELECT jabatan_id FROM jabatan WHERE nama_jabatan = 'System Analyst'),
    'Tenaga Ahli',
    'amaliyah@anaheimnimbus.co.id',
    '081200000104',
    'BCA-1000000104 / BPJS-104',
    '3273010101940104',
    FALSE
  ),
  (
    '01929b4a-5f10-7a22-9d44-3c8f1b2e7a94',
    'SDM-2026-105',
    'Icha Aprilia',
    (SELECT jabatan_id FROM jabatan WHERE nama_jabatan = 'Project Manager'),
    'Tenaga Ahli',
    'icha.aprilia@anaheimnimbus.co.id',
    '081200000105',
    'BCA-1000000105 / BPJS-105',
    '3273010101930105',
    TRUE
  ),
  (
    '01929b4a-5f10-7a22-9d44-3c8f1b2e7a95',
    'SDM-2026-106',
    'Maelani',
    (SELECT jabatan_id FROM jabatan WHERE nama_jabatan = 'Technical Writer'),
    'Karyawan',
    'maelani.tw@anaheimnimbus.co.id',
    '081200000106',
    'BCA-1000000106 / BPJS-106',
    '3273010101960106',
    FALSE
  ),
  (
    '01929b4a-5f10-7a22-9d44-3c8f1b2e7a96',
    'SDM-2026-107',
    'Amaliyah (Technical Lead)',
    (SELECT jabatan_id FROM jabatan WHERE nama_jabatan = 'Technical Lead'),
    'Karyawan',
    'amaliyah.tl@anaheimnimbus.co.id',
    '081200000107',
    'BCA-1000000107 / BPJS-107',
    '3273010101940107',
    FALSE
  ),
  (
    '01929b4a-5f10-7a22-9d44-3c8f1b2e7a97',
    'SDM-2026-108',
    'Account Manager',
    (SELECT jabatan_id FROM jabatan WHERE nama_jabatan = 'Account Manager'),
    'Karyawan',
    'account.manager@anaheimnimbus.co.id',
    '081200000108',
    'BCA-1000000108 / BPJS-108',
    '3273010101920108',
    FALSE
  ),
  (
    '01929b4a-5f10-7a22-9d44-3c8f1b2e7a98',
    'SDM-2026-109',
    'PM Uji',
    (SELECT jabatan_id FROM jabatan WHERE nama_jabatan = 'Project Manager'),
    'Karyawan',
    'pm.uji@anaheimnimbus.co.id',
    '081200000109',
    'BCA-1000000109 / BPJS-109',
    '3273010101900109',
    FALSE
  ),
  (
    '01929b4a-5f10-7a22-9d44-3c8f1b2e7a99',
    'SDM-2026-110',
    'CEO Uji',
    (SELECT jabatan_id FROM jabatan WHERE nama_jabatan = 'Chief Executive Officer'),
    'Karyawan',
    'ceo.uji@anaheimnimbus.co.id',
    '081200000110',
    'BCA-1000000110 / BPJS-110',
    '3273010101900110',
    FALSE
  ),
  (
    '01929b4a-5f10-7a22-9d44-3c8f1b2e7a9a',
    'SDM-2026-111',
    'CTO Uji',
    (SELECT jabatan_id FROM jabatan WHERE nama_jabatan = 'Chief Technical Officer'),
    'Karyawan',
    'cto.uji@anaheimnimbus.co.id',
    '081200000111',
    'BCA-1000000111 / BPJS-111',
    '3273010101900111',
    FALSE
  ),
  (
    '01929b4a-5f10-7a22-9d44-3c8f1b2e7a9b',
    'SDM-2026-112',
    'CFO Uji',
    (SELECT jabatan_id FROM jabatan WHERE nama_jabatan = 'Chief Finance Officer'),
    'Karyawan',
    'cfo.uji@anaheimnimbus.co.id',
    '081200000112',
    'BCA-1000000112 / BPJS-112',
    '3273010101900112',
    FALSE
  ),
  (
    '01929b4a-5f10-7a22-9d44-3c8f1b2e7a9c',
    'SDM-2026-113',
    'Service Account F-4',
    (SELECT jabatan_id FROM jabatan WHERE nama_jabatan = 'Administrasi'),
    'Karyawan',
    'svc.f4@anaheimnimbus.co.id',
    '081200000113',
    'BCA-1000000113 / BPJS-113',
    '3273010101900113',
    FALSE
  )
ON CONFLICT (employee_id) DO NOTHING;