import express, { Request, RequestHandler, Response } from 'express';
import { uuidv7 } from 'uuidv7';
import { pool } from '../config/db';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';

const MAX_DOKUMEN_SIZE = 2 * 1024 * 1024;
const JENIS_DOKUMEN = ['KTP', 'NPWP', 'KARTU_KELUARGA', 'IJAZAH', 'TRANSKRIP'] as const;
const MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'] as const;

type JenisDokumen = (typeof JENIS_DOKUMEN)[number];
type MimeType = (typeof MIME_TYPES)[number];

const labelDokumen: Record<JenisDokumen, string> = {
  KTP: 'KTP',
  NPWP: 'NPWP',
  KARTU_KELUARGA: 'Kartu Keluarga',
  IJAZAH: 'Ijazah',
  TRANSKRIP: 'Transkrip',
};

const getJenisDokumen = (value: string | undefined): JenisDokumen | null => {
  const normalized = value?.trim().toUpperCase().replace(/[\s-]+/g, '_');
  return JENIS_DOKUMEN.find((jenis) => jenis === normalized) || null;
};

const getJenisDokumenParam = (value: string | string[] | undefined): JenisDokumen | null =>
  getJenisDokumen(typeof value === 'string' ? value : undefined);

export const parseDokumenUpload: RequestHandler = (req, res, next) => {
  const mimeType = req.get('content-type')?.split(';', 1)[0].trim().toLowerCase();
  if (!MIME_TYPES.includes(mimeType as MimeType)) {
    return res.status(400).json({
      code: 400,
      message: 'Content-Type harus application/pdf, image/jpeg, atau image/png.',
    });
  }

  express.raw({ type: () => true, limit: MAX_DOKUMEN_SIZE })(req, res, (error) => {
    if (error && typeof error === 'object' && 'status' in error && error.status === 413) {
      return res.status(413).json({ code: 413, message: 'Ukuran file maksimal 2 MB.' });
    }
    if (error) return next(error);
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      return res.status(400).json({ code: 400, message: 'Kirim isi file sebagai raw request body.' });
    }
    return next();
  });
};

const detectMimeType = (contents: Buffer): MimeType | null => {
  if (contents.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'image/jpeg';
  if (contents.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return 'image/png';
  }
  if (contents.subarray(0, 1024).includes(Buffer.from('%PDF-'))) return 'application/pdf';
  return null;
};

const getSafeFileName = (req: Request, mimeType: MimeType): string => {
  const providedName = req.get('x-file-name')?.trim();
  const safeName = providedName?.replace(/[\\/\r\n"]/g, '_').slice(0, 255);
  if (safeName) return safeName;
  const extension = mimeType === 'application/pdf' ? 'pdf' : mimeType === 'image/jpeg' ? 'jpg' : 'png';
  return `dokumen.${extension}`;
};

const employeeExists = async (employeeId: string): Promise<boolean> => {
  const result = await pool.query('SELECT 1 FROM profil_sdm WHERE employee_id = $1', [employeeId]);
  return result.rowCount !== 0;
};

const invalidJenisDokumen = (res: Response) =>
  res.status(400).json({
    code: 400,
    message: `jenisDokumen tidak valid. Pilihan: ${JENIS_DOKUMEN.join(', ')}.`,
  });

export const getDokumen = async (req: Request, res: Response) => {
  const employeeId = String(req.params.employeeId);
  try {
    if (!(await employeeExists(employeeId))) {
      return res.status(404).json({ code: 404, message: 'Profil SDM tidak ditemukan.' });
    }

    const result = await pool.query(
      `SELECT dokumen_id AS "dokumenId", jenis_dokumen AS "jenisDokumen", nama_file AS "namaFile",
              mime_type AS "mimeType", ukuran_byte AS "ukuranByte",
              diunggah_oleh AS "diunggahOleh", diunggah_pada AS "diunggahPada"
       FROM dokumen_sdm WHERE employee_id = $1 ORDER BY jenis_dokumen`,
      [employeeId],
    );
    const jumlahDokumen = result.rowCount || 0;

    return res.status(200).json({
      data: result.rows.map((dokumen) => ({
        ...dokumen,
        label: labelDokumen[dokumen.jenisDokumen as JenisDokumen],
      })),
      kelengkapan: {
        jumlah: jumlahDokumen,
        total: JENIS_DOKUMEN.length,
        status: `${jumlahDokumen} dari ${JENIS_DOKUMEN.length}`,
      },
    });
  } catch (error) {
    console.error('Gagal mengambil daftar dokumen SDM:', error);
    return res.status(500).json({ code: 500, message: 'Gagal mengambil daftar dokumen SDM.' });
  }
};

export const getDokumenFile = async (req: Request, res: Response) => {
  const employeeId = String(req.params.employeeId);
  const jenisDokumen = getJenisDokumenParam(req.params.jenisDokumen);
  if (!jenisDokumen) return invalidJenisDokumen(res);

  try {
    if (!(await employeeExists(employeeId))) {
      return res.status(404).json({ code: 404, message: 'Profil SDM tidak ditemukan.' });
    }
    const result = await pool.query(
      `SELECT nama_file, mime_type, isi_file FROM dokumen_sdm
       WHERE employee_id = $1 AND jenis_dokumen = $2`,
      [employeeId, jenisDokumen],
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ code: 404, message: 'Dokumen SDM tidak ditemukan.' });
    }

    const dokumen = result.rows[0];
    res.setHeader('Content-Type', dokumen.mime_type);
    const encodedFileName = encodeURIComponent(dokumen.nama_file).replace(/[!'()*]/g, (character) =>
      `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
    );
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodedFileName}`);
    res.setHeader('Content-Length', dokumen.isi_file.length);
    return res.status(200).send(dokumen.isi_file);
  } catch (error) {
    console.error('Gagal mengambil file dokumen SDM:', error);
    return res.status(500).json({ code: 500, message: 'Gagal mengambil file dokumen SDM.' });
  }
};

const saveDokumen = async (req: Request, res: Response, replace: boolean) => {
  const employeeId = String(req.params.employeeId);
  const jenisDokumen = getJenisDokumenParam(req.params.jenisDokumen);
  if (!jenisDokumen) return invalidJenisDokumen(res);

  const mimeType = req.get('content-type')?.split(';', 1)[0].trim().toLowerCase() as MimeType;
  const contents = Buffer.isBuffer(req.body) ? req.body : null;
  if (!contents || contents.length === 0) {
    return res.status(400).json({ code: 400, message: 'Isi file tidak ditemukan.' });
  }
  if (contents.length > MAX_DOKUMEN_SIZE) {
    return res.status(413).json({ code: 413, message: 'Ukuran file maksimal 2 MB.' });
  }
  if (!MIME_TYPES.includes(mimeType) || detectMimeType(contents) !== mimeType) {
    return res.status(400).json({
      code: 400,
      message: 'Format file tidak valid atau tidak sesuai. Unggah PDF, JPG, atau PNG.',
    });
  }

  const actorId = (req as AuthenticatedRequest).user?.accountId;
  if (!actorId) {
    return res.status(401).json({ code: 401, message: 'Pengguna belum terautentikasi.' });
  }

  const namaFile = getSafeFileName(req, mimeType);
  const dokumenId = uuidv7();
  const query = replace
    ? `UPDATE dokumen_sdm
         SET nama_file = $1, mime_type = $2, ukuran_byte = $3, isi_file = $4,
             diunggah_oleh = $5, diunggah_pada = NOW()
         WHERE employee_id = $6 AND jenis_dokumen = $7
         RETURNING dokumen_id AS "dokumenId", jenis_dokumen AS "jenisDokumen",
                   nama_file AS "namaFile", mime_type AS "mimeType",
                   ukuran_byte AS "ukuranByte", diunggah_oleh AS "diunggahOleh",
                   diunggah_pada AS "diunggahPada"`
    : `INSERT INTO dokumen_sdm (
           dokumen_id, employee_id, jenis_dokumen, nama_file, mime_type,
           ukuran_byte, isi_file, diunggah_oleh
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING dokumen_id AS "dokumenId", jenis_dokumen AS "jenisDokumen",
                   nama_file AS "namaFile", mime_type AS "mimeType",
                   ukuran_byte AS "ukuranByte", diunggah_oleh AS "diunggahOleh",
                   diunggah_pada AS "diunggahPada"`;
  const values = replace
    ? [namaFile, mimeType, contents.length, contents, actorId, employeeId, jenisDokumen]
    : [dokumenId, employeeId, jenisDokumen, namaFile, mimeType, contents.length, contents, actorId];
  const client = await pool.connect();
  let transactionStarted = false;
  try {
    await client.query('BEGIN');
    transactionStarted = true;
    const result = await client.query(query, values);
    if (result.rowCount === 0) {
      await client.query('ROLLBACK');
      transactionStarted = false;
      return res.status(404).json({ code: 404, message: 'Dokumen yang akan diganti tidak ditemukan.' });
    }

    const countResult = await client.query(
      'SELECT COUNT(*)::int AS "jumlahDokumen" FROM dokumen_sdm WHERE employee_id = $1',
      [employeeId],
    );
    const jumlahDokumen: number = countResult.rows[0].jumlahDokumen;
    const data = result.rows[0];
    await client.query('COMMIT');
    transactionStarted = false;
    return res.status(replace ? 200 : 201).json({
      message: replace ? 'Dokumen SDM berhasil diganti.' : 'Dokumen SDM berhasil diunggah.',
      data: {
        dokumenId: data.dokumenId,
        jenisDokumen: data.jenisDokumen,
        label: labelDokumen[data.jenisDokumen as JenisDokumen],
        namaFile: data.namaFile,
        mimeType: data.mimeType,
        ukuranByte: data.ukuranByte,
        diunggahOleh: data.diunggahOleh,
        diunggahPada: data.diunggahPada,
      },
      kelengkapan: {
        jumlah: jumlahDokumen,
        total: JENIS_DOKUMEN.length,
        status: `${jumlahDokumen} dari ${JENIS_DOKUMEN.length}`,
      },
    });
  } catch (error) {
    if (transactionStarted) await client.query('ROLLBACK');
    if (error && typeof error === 'object' && 'code' in error && error.code === '23505') {
      return res.status(409).json({
        code: 409,
        message: 'Dokumen untuk jenis ini sudah ada. Gunakan PUT untuk menggantinya.',
      });
    }
    if (error && typeof error === 'object' && 'code' in error && error.code === '23503') {
      return res.status(404).json({ code: 404, message: 'Profil SDM tidak ditemukan.' });
    }
    console.error('Gagal menyimpan dokumen SDM:', error);
    return res.status(500).json({ code: 500, message: 'Gagal menyimpan dokumen SDM.' });
  } finally {
    client.release();
  }
};

export const uploadDokumen = (req: Request, res: Response) => saveDokumen(req, res, false);
export const replaceDokumen = (req: Request, res: Response) => saveDokumen(req, res, true);
