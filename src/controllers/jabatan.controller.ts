import { Request, Response } from 'express';
import { PoolClient } from 'pg';
import { uuidv7 } from 'uuidv7';
import { pool } from '../config/db';
import { writeAuditLog } from '../services/audit.service';
import { getActor } from './sdm.controller';

const MAX_NAMA_JABATAN = 100; // jabatan.nama_jabatan VARCHAR(100)

// Mengembalikan pesan kesalahan, atau null jika nama jabatan boleh dipakai.
const cekNamaJabatan = (nama: unknown): string | null => {
  if (typeof nama !== 'string' || nama.trim() === '') return 'namaJabatan wajib diisi.';
  if (nama.trim().length > MAX_NAMA_JABATAN) return `namaJabatan maksimal ${MAX_NAMA_JABATAN} karakter.`;
  return null;
};

// Nama dibandingkan tanpa membedakan huruf besar dan kecil. Tabel dikunci agar dua permintaan
// yang datang bersamaan tidak sama-sama lolos pemeriksaan.
const namaSudahDipakai = async (client: PoolClient, nama: string, kecualiId: string | null) => {
  await client.query('LOCK TABLE jabatan IN SHARE ROW EXCLUSIVE MODE');
  const hasil = await client.query(
    'SELECT 1 FROM jabatan WHERE LOWER(nama_jabatan) = LOWER($1) AND ($2::uuid IS NULL OR jabatan_id <> $2::uuid) LIMIT 1',
    [nama, kecualiId],
  );
  return (hasil.rowCount ?? 0) > 0;
};

// POST /api/v1/jabatan (FTR-K02-02: Tambah Master Jabatan)
export const createJabatan = async (req: Request, res: Response) => {
  const galat = cekNamaJabatan(req.body?.namaJabatan);
  if (galat) {
    return res.status(400).json({ code: 400, message: galat });
  }

  const namaJabatan = req.body.namaJabatan.trim();
  const { actorId, actorRole } = getActor(req);
  const correlationId = (req.headers['x-correlation-id'] as string) || uuidv7();
  const simulateFail = req.headers['x-simulate-audit-fail'] === 'true';

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    if (await namaSudahDipakai(client, namaJabatan, null)) {
      await client.query('ROLLBACK');
      return res.status(409).json({ code: 409, message: `Jabatan ${namaJabatan} sudah ada.` });
    }

    const jabatanId = uuidv7();
    const insertRes = await client.query('INSERT INTO jabatan (jabatan_id, nama_jabatan) VALUES ($1, $2) RETURNING *', [jabatanId, namaJabatan]);

    const auditRecord = await writeAuditLog(client, {
      actorId,
      actorRole,
      aksi: 'TAMBAH_JABATAN',
      entitas: 'jabatan',
      objectId: jabatanId,
      sebelum: null,
      sesudah: insertRes.rows[0],
      hasil: 'BERHASIL',
      alasan: 'Penambahan master jabatan',
      correlationId,
      simulateFail,
    });

    await client.query('COMMIT');

    return res.status(201).json({
      message: 'Jabatan berhasil ditambahkan.',
      data: { jabatanId, namaJabatan },
      audit: { eventId: auditRecord.event_id, correlationId: auditRecord.correlation_id, waktu: auditRecord.waktu },
    });
  } catch (error: any) {
    await client.query('ROLLBACK');
    return res.status(500).json({
      code: 500,
      message: 'Gagal menyimpan jabatan (transaksi dibatalkan).',
      detail: error.message,
    });
  } finally {
    client.release();
  }
};

// PATCH /api/v1/jabatan/:jabatanId (FTR-K02-02: Ubah Nama Jabatan)
export const updateJabatan = async (req: Request, res: Response) => {
  const galat = cekNamaJabatan(req.body?.namaJabatan);
  if (galat) {
    return res.status(400).json({ code: 400, message: galat });
  }

  const jabatanId = String(req.params.jabatanId);
  const namaJabatan = req.body.namaJabatan.trim();
  const { actorId, actorRole } = getActor(req);
  const correlationId = (req.headers['x-correlation-id'] as string) || uuidv7();
  const simulateFail = req.headers['x-simulate-audit-fail'] === 'true';

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const dipakai = await namaSudahDipakai(client, namaJabatan, jabatanId);
    const currentRes = await client.query('SELECT * FROM jabatan WHERE jabatan_id = $1', [jabatanId]);

    if (currentRes.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ code: 404, message: 'Jabatan tidak ditemukan.' });
    }

    if (dipakai) {
      await client.query('ROLLBACK');
      return res.status(409).json({ code: 409, message: `Jabatan ${namaJabatan} sudah ada.` });
    }

    const beforeData = currentRes.rows[0];

    if (beforeData.nama_jabatan === namaJabatan) {
      await client.query('ROLLBACK');
      return res.status(400).json({ code: 400, message: 'Nama jabatan sama dengan nama saat ini.' });
    }

    const updateRes = await client.query('UPDATE jabatan SET nama_jabatan = $1 WHERE jabatan_id = $2 RETURNING *', [namaJabatan, jabatanId]);

    const auditRecord = await writeAuditLog(client, {
      actorId,
      actorRole,
      aksi: 'UBAH_JABATAN',
      entitas: 'jabatan',
      objectId: jabatanId,
      sebelum: { nama_jabatan: beforeData.nama_jabatan },
      sesudah: { nama_jabatan: updateRes.rows[0].nama_jabatan },
      hasil: 'BERHASIL',
      alasan: 'Perubahan nama jabatan',
      correlationId,
      simulateFail,
    });

    await client.query('COMMIT');

    return res.status(200).json({
      message: 'Jabatan berhasil diperbarui.',
      data: { jabatanId, namaJabatan },
      audit: { eventId: auditRecord.event_id, correlationId: auditRecord.correlation_id, waktu: auditRecord.waktu },
    });
  } catch (error: any) {
    await client.query('ROLLBACK');
    return res.status(500).json({
      code: 500,
      message: 'Gagal memperbarui jabatan (transaksi dibatalkan).',
      detail: error.message,
    });
  } finally {
    client.release();
  }
};