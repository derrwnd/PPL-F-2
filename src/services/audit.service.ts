import { PoolClient } from 'pg';
import { uuidv7 } from 'uuidv7';

export interface AuditPayload {
  actorId: string;
  actorRole: string;
  aksi:
    | 'TAMBAH_PROFIL_SDM'
    | 'UBAH_STATUS_KERJA'
    | 'ARSIP_PROFIL_SDM'
    | 'UBAH_KONTAK_MANDIRI'
    | 'UBAH_PROFIL_SDM'
    | 'TAMBAH_JABATAN'
    | 'UBAH_JABATAN';
  entitas: string;
  objectId: string;
  sebelum: Record<string, any> | null;
  sesudah: Record<string, any> | null;
  hasil: 'BERHASIL' | 'DITOLAK';
  alasan?: string;
  correlationId: string;
  simulateFail?: boolean;
}

export const maskSensitiveData = (snapshot: Record<string, any> | null) => {
  if (!snapshot) return null;
  const sanitized = { ...snapshot };
  if (sanitized.rekening_bpjs) sanitized.rekening_bpjs = '•••• •••• ••••';
  if (sanitized.dokumen_identitas) sanitized.dokumen_identitas = '•••• •••• ••••';
  return sanitized;
};

export const writeAuditLog = async (client: PoolClient, data: AuditPayload) => {
  if (data.simulateFail) {
    throw new Error('SIMULATED_AUDIT_WRITE_FAILURE: Simulasi kegagalan pencatatan audit.');
  }

  const eventId = uuidv7();
  const waktu = new Date().toISOString();
  const asalLayanan = `F2-master-sdm (${process.env.APP_COMMIT_SHA || 'v1.1.0-minggu9'})`;

  const query = `
    INSERT INTO audit_logs (
      event_id, waktu, actor_id, actor_role, aksi, entitas,
      object_id, sebelum, sesudah, hasil, alasan, correlation_id, asal_layanan
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
    RETURNING *;
  `;

  const values = [
    eventId,
    waktu,
    data.actorId,
    data.actorRole,
    data.aksi,
    data.entitas,
    data.objectId,
    JSON.stringify(maskSensitiveData(data.sebelum)),
    JSON.stringify(maskSensitiveData(data.sesudah)),
    data.hasil,
    data.alasan || null,
    data.correlationId,
    asalLayanan,
  ];

  const result = await client.query(query, values);
  return result.rows[0];
};