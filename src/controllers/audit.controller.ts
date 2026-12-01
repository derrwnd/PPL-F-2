import { Request, Response } from 'express';
import { pool } from '../config/db';

// GET /api/v1/audit-logs (Khusus COO & ADMIN - Pembuktian AU-04)
export const getAuditLogs = async (req: Request, res: Response) => {
  try {
    const { objectId, aksi } = req.query;
    const conditions: string[] = [];
    const params: any[] = [];

    if (objectId) {
      params.push(String(objectId));
      conditions.push(`object_id = $${params.length}`);
    }

    if (aksi) {
      params.push(String(aksi).toUpperCase());
      conditions.push(`aksi = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const query = `
      SELECT
        event_id AS "eventId",
        waktu,
        actor_id AS "actorId",
        actor_role AS "actorRole",
        aksi,
        entitas,
        object_id AS "objectId",
        sebelum,
        sesudah,
        hasil,
        alasan,
        correlation_id AS "correlationId",
        asal_layanan AS "asalLayanan"
      FROM audit_logs
      ${whereClause}
      ORDER BY waktu DESC
      LIMIT 100
    `;

    const result = await pool.query(query, params);
    return res.status(200).json({
      total: result.rowCount,
      data: result.rows,
    });
  } catch (error: any) {
    return res.status(500).json({
      code: 500,
      message: 'Gagal mengambil data jejak audit.',
      detail: error.message,
    });
  }
};