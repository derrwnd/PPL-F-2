import { Request, Response, NextFunction } from 'express';

const UUID_REGEX = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// Menolak ID yang bukan UUID sebelum sampai ke PostgreSQL (BUG-INT-03).
// Nilai kosong dilewatkan karena field wajib diperiksa di controller.
export const validateUuid = (lokasi: 'params' | 'query' | 'body', nama: string) => (req: Request, res: Response, next: NextFunction) => {
  const nilai = req[lokasi]?.[nama];
  if (nilai && (typeof nilai !== 'string' || !UUID_REGEX.test(nilai))) {
    return res.status(400).json({ code: 400, message: `Format ${nama} tidak valid. Gunakan UUID.` });
  }
  return next();
};