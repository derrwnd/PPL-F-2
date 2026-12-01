import { Request, Response, NextFunction } from 'express';
import { uuidv7 } from 'uuidv7';
import { pool } from '../config/db';

declare global {
  namespace Express {
    interface Request {
      correlationId?: string;
    }
  }
}

const HEADER = 'x-correlation-id';
const MUTATION_METHODS = ['POST', 'PATCH', 'DELETE'];
const MAX_LENGTH = 100; // audit_logs.correlation_id VARCHAR(100)

export const correlationId = async (req: Request, res: Response, next: NextFunction) => {
  const incoming = req.headers[HEADER];
  const provided = typeof incoming === 'string' && incoming.trim() !== '' ? incoming.trim() : null;

  if (provided && provided.length > MAX_LENGTH) {
    return res.status(400).json({ code: 400, message: `x-correlation-id maksimal ${MAX_LENGTH} karakter.` });
  }

  const id = provided ?? uuidv7();
  req.correlationId = id;
  // Disamakan ke header agar controller yang membaca req.headers tetap memakai ID yang sama.
  req.headers[HEADER] = id;
  res.setHeader(HEADER, id);

  // AU-06: ID buatan server pasti baru, jadi hanya ID dari klien yang perlu dicek.
  if (!provided || !MUTATION_METHODS.includes(req.method)) {
    return next();
  }

  try {
    const existing = await pool.query('SELECT 1 FROM audit_logs WHERE correlation_id = $1 LIMIT 1', [id]);
    if ((existing.rowCount ?? 0) > 0) {
      return res.status(409).json({
        code: 409,
        message: 'Permintaan dengan correlationId ini sudah diproses.',
        correlationId: id,
      });
    }
    return next();
  } catch (error) {
    return next(error);
  }
};
