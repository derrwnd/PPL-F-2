import { Request, Response } from 'express';
import { uuidv7 } from 'uuidv7';
import { pool } from '../config/db';
import { writeAuditLog } from '../services/audit.service';

// Enam status kerja sesuai jawaban mitra (Q-06)
const ALLOWED_STATUS = ['Komisaris', 'Direksi', 'Karyawan', 'Kontrak', 'Mitra', 'Tenaga Ahli'];
const MAX_NAMA_LENGKAP = 150; // profil_sdm.nama_lengkap VARCHAR(150)
const MAX_EMAIL = 150; // profil_sdm.email VARCHAR(150)
const MAX_TELEPON = 30; // profil_sdm.nomor_telepon VARCHAR(30)
const NOMOR_PEGAWAI_REGEX = /^SDM-2026-(00[1-9]|0[1-9][0-9]|[1-9][0-9]{2})$/;

// Tanggal harus YYYY-MM-DD dan benar-benar ada di kalender (2026-02-31 ditolak)
const isTanggalValid = (nilai: unknown) => {
  if (typeof nilai !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(nilai) || nilai.startsWith('0000')) return false;
  const tanggal = new Date(`${nilai}T00:00:00Z`);
  return !Number.isNaN(tanggal.getTime()) && tanggal.toISOString().slice(0, 10) === nilai;
};

// Mengembalikan pesan kesalahan, atau null jika email dan nomorTelepon dapat disimpan
const cekKontak = (email: unknown, nomorTelepon: unknown): string | null => {
  for (const [nama, nilai, maks] of [['email', email, MAX_EMAIL], ['nomorTelepon', nomorTelepon, MAX_TELEPON]] as const) {
    if (nilai === undefined || nilai === null) continue;
    if (typeof nilai !== 'string' && typeof nilai !== 'number') return `${nama} harus berupa teks.`;
    if (String(nilai).trim().length > maks) return `${nama} maksimal ${maks} karakter.`;
  }
  return null;
};

// Helper kompatibel dengan token JWT F-1 (accountId, roleCode) maupun middleware lama
export const getActor = (req: Request) => {
  const user = (req as any).user || {};
  return {
    actorId: user.accountId || user.id || '01929b4a-71f0-7c10-9a3d-5e2b8f1c4d60',
    actorRole: user.roleCode || user.role || 'COO',
  };
};

// BR-03: hanya COO/ADMIN yang boleh melihat dan mengelola kontak semua pegawai
const isCooOrAdmin = (req: Request) => ['COO', 'ADMIN'].includes(String(getActor(req).actorRole).toUpperCase());

const resolvedOwnEmployeeId = Symbol('resolvedOwnEmployeeId');
type RequestWithResolvedEmployeeId = Request & {
  [resolvedOwnEmployeeId]?: string;
};

// JWT F-1 hanya membawa accountId, jadi employeeId pemilik akun ditanyakan ke F-1.
// Mengembalikan null jika pemilik tidak dapat dipastikan; pemanggil wajib menolak akses.
const getOwnEmployeeId = async (req: Request): Promise<string | null> => {
  const resolved = (req as RequestWithResolvedEmployeeId)[resolvedOwnEmployeeId];
  if (resolved) return resolved;

  try {
    const f1Url = process.env.F1_BASE_URL || 'http://127.0.0.1:4100';
    const f1Res = await fetch(`${f1Url}/identity/accounts/${getActor(req).actorId}`, {
      headers: { Authorization: String(req.headers.authorization) },
      signal: AbortSignal.timeout(3000),
    });
    if (!f1Res.ok) return null;
    const f1Data: any = await f1Res.json();
    return f1Data.employeeId || f1Data.data?.employeeId || null;
  } catch {
    return null;
  }
};

// Menghapus email dan nomor telepon dari profil sebelum dikirim ke pengguna yang tidak berhak
const tanpaKontak = ({ email, nomorTelepon, ...profil }: any) => profil;

// GET /api/v1/jabatan
export const getAllJabatan = async (_req: Request, res: Response) => {
  try {
    const result = await pool.query('SELECT jabatan_id AS "jabatanId", nama_jabatan AS "namaJabatan" FROM jabatan ORDER BY nama_jabatan ASC');
    return res.status(200).json({ data: result.rows });
  } catch (error: any) {
    return res.status(500).json({ code: 500, message: error.message });
  }
};

// GET /api/v1/sdm
export const getAllSdm = async (req: Request, res: Response) => {
  try {
    const includeArsip = req.query.includeArsip === 'true';
    const query = `
      SELECT
        p.employee_id AS "employeeId",
        p.nomor_pegawai AS "nomorPegawai",
        p.nama_lengkap AS "namaLengkap",
        p.jabatan_id AS "jabatanId",
        j.nama_jabatan AS "jabatan",
        p.status_kerja AS "statusKerja",
        p.email,
        p.nomor_telepon AS "nomorTelepon",
        p.is_arsip AS "isArsip",
        p.created_at AS "createdAt",
        p.updated_at AS "updatedAt"
      FROM profil_sdm p
      JOIN jabatan j ON p.jabatan_id = j.jabatan_id
      ${includeArsip ? '' : 'WHERE p.is_arsip = FALSE'}
      ORDER BY p.nomor_pegawai ASC
    `;
    const result = await pool.query(query);
    const data = isCooOrAdmin(req) ? result.rows : result.rows.map(tanpaKontak);
    return res.status(200).json({ total: result.rowCount, data });
  } catch (error: any) {
    return res.status(500).json({ code: 500, message: error.message });
  }
};

// GET /api/v1/sdm/:employeeId
export const getSdmById = async (req: Request, res: Response) => {
  try {
    const { employeeId } = req.params;
    const query = `
      SELECT
        p.employee_id AS "employeeId",
        p.nomor_pegawai AS "nomorPegawai",
        p.nama_lengkap AS "namaLengkap",
        p.jabatan_id AS "jabatanId",
        j.nama_jabatan AS "jabatan",
        p.status_kerja AS "statusKerja",
        p.email,
        p.nomor_telepon AS "nomorTelepon",
        p.is_arsip AS "isArsip",
        p.created_at AS "createdAt",
        p.updated_at AS "updatedAt"
      FROM profil_sdm p
      JOIN jabatan j ON p.jabatan_id = j.jabatan_id
      WHERE p.employee_id = $1
    `;
    const result = await pool.query(query, [employeeId]);

    if (result.rowCount === 0) {
      return res.status(404).json({ code: 404, message: 'Profil SDM tidak ditemukan.' });
    }

    // Kontak hanya untuk COO/ADMIN dan pemilik profil
    const bolehLihatKontak = isCooOrAdmin(req) || (await getOwnEmployeeId(req)) === result.rows[0].employeeId;
    const data: Record<string, unknown> = bolehLihatKontak
      ? result.rows[0]
      : tanpaKontak(result.rows[0]);

    if (isCooOrAdmin(req)) {
      const riwayat = await pool.query(
        `SELECT riwayat_id AS "riwayatId", status_lama AS "statusLama", status_baru AS "statusBaru",
                to_char(tanggal_efektif, 'YYYY-MM-DD') AS "tanggalEfektif", alasan_perubahan AS "alasanPerubahan",
                dilakukan_oleh AS "dilakukanOleh", created_at AS "createdAt"
         FROM riwayat_status WHERE employee_id = $1 ORDER BY created_at DESC`,
        [employeeId],
      );
      data.riwayatStatus = riwayat.rows;
    }

    return res.status(200).json({
      data,
    });
  } catch (error: any) {
    return res.status(500).json({ code: 500, message: error.message });
  }
};

export const getOwnSdm = async (req: Request, res: Response) => {
  const employeeId = await getOwnEmployeeId(req);
  if (!employeeId) {
    return res.status(503).json({
      code: 503,
      message: 'Kepemilikan profil tidak dapat diverifikasi ke layanan identitas F-1. Coba lagi beberapa saat.',
    });
  }

  req.params.employeeId = employeeId;
  (req as RequestWithResolvedEmployeeId)[resolvedOwnEmployeeId] = employeeId;
  return getSdmById(req, res);
};

// GET /api/v1/referensi/sdm/:employeeId (Dikonsumsi F-3, F-4, F-5, D-1, E-3)
export const getReferensiSdm = async (req: Request, res: Response) => {
  try {
    const { employeeId } = req.params;
    const query = `
      SELECT
        p.employee_id AS "employeeId",
        p.nomor_pegawai AS "nomorPegawai",
        p.nama_lengkap AS "namaLengkap",
        j.nama_jabatan AS "jabatan",
        p.status_kerja AS "statusKerja",
        p.is_arsip AS "isArsip"
      FROM profil_sdm p
      JOIN jabatan j ON p.jabatan_id = j.jabatan_id
      WHERE p.employee_id = $1
    `;
    const result = await pool.query(query, [employeeId]);

    if (result.rowCount === 0) {
      return res.status(404).json({ code: 404, message: 'Profil SDM tidak ditemukan.' });
    }

    return res.status(200).json(result.rows[0]);
  } catch (error: any) {
    return res.status(500).json({ code: 500, message: error.message });
  }
};

// POST /api/v1/sdm (BR-01: Unikasi & Batas Format Nomor Pegawai)
export const createSdm = async (req: Request, res: Response) => {
  const { nomorPegawai, namaLengkap, jabatanId, statusKerja, email, nomorTelepon, rekeningBpjs, dokumenIdentitas } = req.body;

  if (!nomorPegawai || !namaLengkap || !jabatanId || !statusKerja) {
    return res.status(400).json({
      code: 400,
      message: 'nomorPegawai, namaLengkap, jabatanId, dan statusKerja wajib diisi.',
    });
  }

  if (typeof namaLengkap !== 'string' || namaLengkap.trim() === '') {
    return res.status(400).json({ code: 400, message: 'namaLengkap tidak boleh kosong.' });
  }

  if (namaLengkap.trim().length > MAX_NAMA_LENGKAP) {
    return res.status(400).json({ code: 400, message: `namaLengkap maksimal ${MAX_NAMA_LENGKAP} karakter.` });
  }

  const galatKontak = cekKontak(email, nomorTelepon);
  if (galatKontak) {
    return res.status(400).json({ code: 400, message: galatKontak });
  }

  // Normalisasi kapital dan validasi batas SDM-2026-001 s.d. SDM-2026-999
  const normalizedNomor = String(nomorPegawai).trim().toUpperCase();
  if (!NOMOR_PEGAWAI_REGEX.test(normalizedNomor)) {
    return res.status(400).json({
      code: 400,
      message: 'Format atau rentang nomorPegawai tidak valid. Gunakan format SDM-2026-001 hingga SDM-2026-999.',
    });
  }

  if (!ALLOWED_STATUS.includes(statusKerja)) {
    return res.status(400).json({
      code: 400,
      message: `statusKerja tidak valid. Pilihan: ${ALLOWED_STATUS.join(', ')}`,
    });
  }

  const { actorId, actorRole } = getActor(req);
  const correlationId = (req.headers['x-correlation-id'] as string) || uuidv7();
  const simulateFail = req.headers['x-simulate-audit-fail'] === 'true';

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const employeeId = uuidv7();
    const insertQuery = `
      INSERT INTO profil_sdm (
        employee_id, nomor_pegawai, nama_lengkap, jabatan_id, status_kerja,
        email, nomor_telepon, rekening_bpjs, dokumen_identitas, is_arsip
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, FALSE)
      RETURNING *;
    `;

    const insertRes = await client.query(insertQuery, [employeeId, normalizedNomor, namaLengkap.trim(), jabatanId, statusKerja, email || null, nomorTelepon || null, rekeningBpjs || null, dokumenIdentitas || null]);

    const createdSdm = insertRes.rows[0];

    const auditRecord = await writeAuditLog(client, {
      actorId,
      actorRole,
      aksi: 'TAMBAH_PROFIL_SDM',
      entitas: 'profil_sdm',
      objectId: employeeId,
      sebelum: null,
      sesudah: createdSdm,
      hasil: 'BERHASIL',
      alasan: 'Pendaftaran profil SDM baru',
      correlationId,
      simulateFail,
    });

    await client.query('COMMIT');

    return res.status(201).json({
      message: 'Profil SDM berhasil ditambahkan.',
      data: {
        employeeId: createdSdm.employee_id,
        nomorPegawai: createdSdm.nomor_pegawai,
        namaLengkap: createdSdm.nama_lengkap,
        jabatanId: createdSdm.jabatan_id,
        statusKerja: createdSdm.status_kerja,
        isArsip: createdSdm.is_arsip,
      },
      audit: {
        eventId: auditRecord.event_id,
        correlationId: auditRecord.correlation_id,
        waktu: auditRecord.waktu,
      },
    });
  } catch (error: any) {
    await client.query('ROLLBACK');
    // Kode 23505 = Unique constraint violation di PostgreSQL
    if (error.code === '23505') {
      return res.status(409).json({
        code: 409,
        message: `Nomor pegawai ${normalizedNomor} sudah digunakan.`,
      });
    }
    if (error.code === '23503') {
      return res.status(400).json({
        code: 400,
        message: 'jabatanId tidak ditemukan pada master jabatan.',
      });
    }
    return res.status(500).json({
      code: 500,
      message: 'Gagal menyimpan profil SDM (transaksi dibatalkan).',
      detail: error.message,
    });
  } finally {
    client.release();
  }
};

// PATCH /api/v1/sdm/:employeeId (FTR-K02-05: Ubah Nama, Jabatan, dan Nomor Pegawai)
export const updateProfilSdm = async (req: Request, res: Response) => {
  const employeeId = String(req.params.employeeId);
  const body = req.body ?? {};

  // Status dan kontak punya endpoint sendiri agar riwayat status dan aturan BR-03 tidak terlewati
  if (body.statusKerja !== undefined || body.email !== undefined || body.nomorTelepon !== undefined) {
    return res.status(400).json({
      code: 400,
      message: 'Gunakan /sdm/{employeeId}/status untuk status kerja dan /sdm/{employeeId}/kontak untuk email atau nomorTelepon.',
    });
  }

  const dikirim = ['nomorPegawai', 'namaLengkap', 'jabatanId'].filter((nama) => body[nama] !== undefined);
  if (dikirim.length === 0) {
    return res.status(400).json({ code: 400, message: 'Minimal salah satu dari nomorPegawai, namaLengkap, atau jabatanId wajib diisi.' });
  }

  const kosong = dikirim.find((nama) => typeof body[nama] !== 'string' || body[nama].trim() === '');
  if (kosong) {
    return res.status(400).json({ code: 400, message: `${kosong} tidak boleh kosong.` });
  }

  if (body.namaLengkap?.trim().length > MAX_NAMA_LENGKAP) {
    return res.status(400).json({ code: 400, message: `namaLengkap maksimal ${MAX_NAMA_LENGKAP} karakter.` });
  }

  const normalizedNomor = body.nomorPegawai?.trim().toUpperCase();
  if (normalizedNomor !== undefined && !NOMOR_PEGAWAI_REGEX.test(normalizedNomor)) {
    return res.status(400).json({
      code: 400,
      message: 'Format atau rentang nomorPegawai tidak valid. Gunakan format SDM-2026-001 hingga SDM-2026-999.',
    });
  }

  const { actorId, actorRole } = getActor(req);
  const correlationId = (req.headers['x-correlation-id'] as string) || uuidv7();
  const simulateFail = req.headers['x-simulate-audit-fail'] === 'true';

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const currentRes = await client.query('SELECT * FROM profil_sdm WHERE employee_id = $1 FOR UPDATE', [employeeId]);

    if (currentRes.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ code: 404, message: 'Profil SDM tidak ditemukan.' });
    }

    const beforeData = currentRes.rows[0];

    if (beforeData.is_arsip) {
      await client.query('ROLLBACK');
      return res.status(400).json({ code: 400, message: 'Profil SDM sudah diarsipkan sehingga tidak dapat diubah.' });
    }

    const nilaiBaru: Record<string, string> = {
      nomor_pegawai: normalizedNomor ?? beforeData.nomor_pegawai,
      nama_lengkap: body.namaLengkap?.trim() ?? beforeData.nama_lengkap,
      jabatan_id: body.jabatanId?.toLowerCase() ?? beforeData.jabatan_id,
    };
    const berubah = Object.keys(nilaiBaru).filter((kolom) => nilaiBaru[kolom] !== beforeData[kolom]);

    if (berubah.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ code: 400, message: 'Tidak ada data profil yang berubah.' });
    }

    const updateRes = await client.query(
      `UPDATE profil_sdm SET nomor_pegawai = $1, nama_lengkap = $2, jabatan_id = $3, updated_at = NOW()
       WHERE employee_id = $4 RETURNING *`,
      [nilaiBaru.nomor_pegawai, nilaiBaru.nama_lengkap, nilaiBaru.jabatan_id, employeeId],
    );
    const afterData = updateRes.rows[0];

    // Audit hanya memuat kolom yang benar-benar berubah
    const ambilBerubah = (data: Record<string, any>) => Object.fromEntries(berubah.map((kolom) => [kolom, data[kolom]]));

    const auditRecord = await writeAuditLog(client, {
      actorId,
      actorRole,
      aksi: 'UBAH_PROFIL_SDM',
      entitas: 'profil_sdm',
      objectId: employeeId,
      sebelum: ambilBerubah(beforeData),
      sesudah: ambilBerubah(afterData),
      hasil: 'BERHASIL',
      alasan: 'Perubahan data profil SDM',
      correlationId,
      simulateFail,
    });

    await client.query('COMMIT');

    return res.status(200).json({
      message: 'Profil SDM berhasil diperbarui.',
      data: {
        employeeId: afterData.employee_id,
        nomorPegawai: afterData.nomor_pegawai,
        namaLengkap: afterData.nama_lengkap,
        jabatanId: afterData.jabatan_id,
        statusKerja: afterData.status_kerja,
        isArsip: afterData.is_arsip,
      },
      audit: {
        eventId: auditRecord.event_id,
        correlationId: auditRecord.correlation_id,
        waktu: auditRecord.waktu,
      },
    });
  } catch (error: any) {
    await client.query('ROLLBACK');
    if (error.code === '23505') {
      return res.status(409).json({ code: 409, message: `Nomor pegawai ${normalizedNomor} sudah digunakan.` });
    }
    if (error.code === '23503') {
      return res.status(400).json({ code: 400, message: 'jabatanId tidak ditemukan pada master jabatan.' });
    }
    return res.status(500).json({
      code: 500,
      message: 'Gagal memperbarui profil SDM (transaksi dibatalkan).',
      detail: error.message,
    });
  } finally {
    client.release();
  }
};

// PATCH /api/v1/sdm/:employeeId/status (BR-02: Transisi Status Kerja & Mandatori Alasan + Audit)
export const updateStatusKerja = async (req: Request, res: Response) => {
  const employeeId = String(req.params.employeeId);
  const { statusBaru, tanggalEfektif, alasanPerubahan } = req.body;

  if (!statusBaru || !tanggalEfektif || !alasanPerubahan || String(alasanPerubahan).trim() === '') {
    return res.status(400).json({
      code: 400,
      message: 'statusBaru, tanggalEfektif, dan alasanPerubahan wajib diisi.',
    });
  }

  if (typeof alasanPerubahan !== 'string') {
    return res.status(400).json({ code: 400, message: 'alasanPerubahan harus berupa teks.' });
  }

  if (!isTanggalValid(tanggalEfektif)) {
    return res.status(400).json({ code: 400, message: 'tanggalEfektif tidak valid. Gunakan format YYYY-MM-DD.' });
  }

  if (!ALLOWED_STATUS.includes(statusBaru)) {
    return res.status(400).json({
      code: 400,
      message: `statusBaru tidak valid. Pilihan: ${ALLOWED_STATUS.join(', ')}`,
    });
  }

  const { actorId, actorRole } = getActor(req);
  const correlationId = (req.headers['x-correlation-id'] as string) || uuidv7();
  const simulateFail = req.headers['x-simulate-audit-fail'] === 'true';

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const currentRes = await client.query('SELECT * FROM profil_sdm WHERE employee_id = $1 FOR UPDATE', [employeeId]);

    if (currentRes.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ code: 404, message: 'Profil SDM tidak ditemukan.' });
    }

    const beforeData = currentRes.rows[0];

    if (beforeData.is_arsip) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        code: 400,
        message: 'Profil SDM sudah diarsipkan sehingga status kerja tidak dapat diubah.',
      });
    }

    // Kasus Batas TC-06: Tolak jika statusBaru sama dengan status kerja saat ini
    if (beforeData.status_kerja === statusBaru) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        code: 400,
        message: `Transisi ditolak: status kerja pegawai sudah berstatus '${statusBaru}'.`,
      });
    }

    const updateRes = await client.query(
      `UPDATE profil_sdm SET status_kerja = $1, updated_at = NOW()
       WHERE employee_id = $2 RETURNING *`,
      [statusBaru, employeeId],
    );
    const afterData = updateRes.rows[0];

    await client.query(
      `INSERT INTO riwayat_status (
        riwayat_id, employee_id, status_lama, status_baru, tanggal_efektif, alasan_perubahan, dilakukan_oleh
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [uuidv7(), employeeId, beforeData.status_kerja, statusBaru, tanggalEfektif, alasanPerubahan.trim(), actorId],
    );

    const auditRecord = await writeAuditLog(client, {
      actorId,
      actorRole,
      aksi: 'UBAH_STATUS_KERJA',
      entitas: 'profil_sdm',
      objectId: employeeId,
      sebelum: { status_kerja: beforeData.status_kerja },
      sesudah: { status_kerja: afterData.status_kerja, tanggal_efektif: tanggalEfektif },
      hasil: 'BERHASIL',
      alasan: alasanPerubahan.trim(),
      correlationId,
      simulateFail,
    });

    await client.query('COMMIT');

    return res.status(200).json({
      message: 'Status kerja SDM berhasil diperbarui.',
      data: {
        employeeId: afterData.employee_id,
        nomorPegawai: afterData.nomor_pegawai,
        namaLengkap: afterData.nama_lengkap,
        statusLama: beforeData.status_kerja,
        statusBaru: afterData.status_kerja,
        tanggalEfektif,
      },
      audit: {
        eventId: auditRecord.event_id,
        correlationId: auditRecord.correlation_id,
        waktu: auditRecord.waktu,
      },
    });
  } catch (error: any) {
    await client.query('ROLLBACK');
    return res.status(500).json({
      code: 500,
      message: 'Transaksi dibatalkan (rollback) karena kegagalan sistem/audit.',
      detail: error.message,
    });
  } finally {
    client.release();
  }
};

// DELETE /api/v1/sdm/:employeeId (Soft Delete / Pengarsipan SDM + Audit)
export const archiveSdm = async (req: Request, res: Response) => {
  const employeeId = String(req.params.employeeId);
  const alasanArsip = req.body?.alasan || 'Pengarsipan data pegawai berelasi (soft delete)';
  const { actorId, actorRole } = getActor(req);
  const correlationId = (req.headers['x-correlation-id'] as string) || uuidv7();
  const simulateFail = req.headers['x-simulate-audit-fail'] === 'true';

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const currentRes = await client.query('SELECT * FROM profil_sdm WHERE employee_id = $1 FOR UPDATE', [employeeId]);

    if (currentRes.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ code: 404, message: 'Profil SDM tidak ditemukan.' });
    }

    const beforeData = currentRes.rows[0];

    if (beforeData.is_arsip) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        code: 400,
        message: 'Profil SDM sudah berstatus arsip.',
      });
    }

    const updateRes = await client.query(
      `UPDATE profil_sdm SET is_arsip = TRUE, updated_at = NOW()
       WHERE employee_id = $1 RETURNING *`,
      [employeeId],
    );
    const afterData = updateRes.rows[0];

    const auditRecord = await writeAuditLog(client, {
      actorId,
      actorRole,
      aksi: 'ARSIP_PROFIL_SDM',
      entitas: 'profil_sdm',
      objectId: employeeId,
      sebelum: { is_arsip: beforeData.is_arsip, nomor_pegawai: beforeData.nomor_pegawai },
      sesudah: { is_arsip: afterData.is_arsip, nomor_pegawai: afterData.nomor_pegawai },
      hasil: 'BERHASIL',
      alasan: alasanArsip,
      correlationId,
      simulateFail,
    });

    await client.query('COMMIT');

    return res.status(200).json({
      message: 'Profil SDM berhasil diarsipkan (soft delete).',
      data: {
        employeeId: afterData.employee_id,
        nomorPegawai: afterData.nomor_pegawai,
        namaLengkap: afterData.nama_lengkap,
        isArsip: afterData.is_arsip,
      },
      audit: {
        eventId: auditRecord.event_id,
        correlationId: auditRecord.correlation_id,
        waktu: auditRecord.waktu,
      },
    });
  } catch (error: any) {
    await client.query('ROLLBACK');
    return res.status(500).json({
      code: 500,
      message: 'Transaksi pengarsipan dibatalkan (rollback).',
      detail: error.message,
    });
  } finally {
    client.release();
  }
};

// PATCH /api/v1/sdm/:employeeId/kontak (BR-03: Self-Service Pegawai)
export const updateKontakMandiri = async (req: Request, res: Response) => {
  const employeeId = String(req.params.employeeId);
  const { email, nomorTelepon, statusKerja, jabatanId, nomorPegawai } = req.body;
  const { actorId, actorRole } = getActor(req);
  const roleUpper = String(actorRole).toUpperCase();

  // Tolak jika pegawai biasa mencoba mengubah field manajerial lewat endpoint kontak
  if (roleUpper !== 'COO' && roleUpper !== 'ADMIN' && (statusKerja !== undefined || jabatanId !== undefined || nomorPegawai !== undefined)) {
    return res.status(403).json({
      code: 403,
      message: 'Akses ditolak: Pegawai hanya diperbolehkan mengubah email dan nomor telepon pribadi.',
    });
  }

  if (!email && !nomorTelepon) {
    return res.status(400).json({
      code: 400,
      message: 'Minimal salah satu dari email atau nomorTelepon wajib diisi.',
    });
  }

  const galatKontak = cekKontak(email, nomorTelepon);
  if (galatKontak) {
    return res.status(400).json({ code: 400, message: galatKontak });
  }

  // Selain COO/ADMIN hanya boleh mengubah profil sendiri. Jika pemilik tidak dapat dipastikan, tolak.
  if (!isCooOrAdmin(req)) {
    const ownEmployeeId = await getOwnEmployeeId(req);
    if (!ownEmployeeId) {
      return res.status(503).json({
        code: 503,
        message: 'Kepemilikan profil tidak dapat diverifikasi ke layanan identitas F-1. Coba lagi beberapa saat.',
      });
    }
    if (ownEmployeeId !== employeeId.toLowerCase()) {
      return res.status(403).json({
        code: 403,
        message: 'Akses ditolak: Anda tidak dapat mengubah profil SDM milik pegawai lain.',
      });
    }
  }

  const correlationId = (req.headers['x-correlation-id'] as string) || uuidv7();
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const currentRes = await client.query('SELECT * FROM profil_sdm WHERE employee_id = $1 FOR UPDATE', [employeeId]);

    if (currentRes.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ code: 404, message: 'Profil SDM tidak ditemukan.' });
    }

    const beforeData = currentRes.rows[0];

    const newEmail = email !== undefined ? String(email).trim() : beforeData.email;
    const newPhone = nomorTelepon !== undefined ? String(nomorTelepon).trim() : beforeData.nomor_telepon;

    const updateRes = await client.query(
      `UPDATE profil_sdm
       SET email = $1, nomor_telepon = $2, updated_at = NOW()
       WHERE employee_id = $3
       RETURNING *`,
      [newEmail, newPhone, employeeId],
    );
    const afterData = updateRes.rows[0];

    const auditRecord = await writeAuditLog(client, {
      actorId,
      actorRole,
      aksi: 'UBAH_KONTAK_MANDIRI',
      entitas: 'profil_sdm',
      objectId: employeeId,
      sebelum: { email: beforeData.email, nomor_telepon: beforeData.nomor_telepon },
      sesudah: { email: afterData.email, nomor_telepon: afterData.nomor_telepon },
      hasil: 'BERHASIL',
      alasan: 'Pembaruan kontak mandiri oleh pengguna',
      correlationId,
    });

    await client.query('COMMIT');

    return res.status(200).json({
      message: 'Kontak profil SDM berhasil diperbarui.',
      data: {
        employeeId: afterData.employee_id,
        nomorPegawai: afterData.nomor_pegawai,
        namaLengkap: afterData.nama_lengkap,
        email: afterData.email,
        nomorTelepon: afterData.nomor_telepon,
        rekeningBpjs: '•••• •••• ••••',
        dokumenIdentitas: '•••• •••• ••••',
      },
      audit: {
        eventId: auditRecord.event_id,
        correlationId: auditRecord.correlation_id,
        waktu: auditRecord.waktu,
      },
    });
  } catch (error: any) {
    await client.query('ROLLBACK');
    return res.status(500).json({
      code: 500,
      message: 'Gagal memperbarui kontak profil SDM.',
      detail: error.message,
    });
  } finally {
    client.release();
  }
};

export const updateOwnKontak = async (req: Request, res: Response) => {
  const employeeId = await getOwnEmployeeId(req);
  if (!employeeId) {
    return res.status(503).json({
      code: 503,
      message: 'Kepemilikan profil tidak dapat diverifikasi ke layanan identitas F-1. Coba lagi beberapa saat.',
    });
  }

  req.params.employeeId = employeeId;
  (req as RequestWithResolvedEmployeeId)[resolvedOwnEmployeeId] = employeeId;
  return updateKontakMandiri(req, res);
};