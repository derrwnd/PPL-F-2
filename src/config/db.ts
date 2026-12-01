import 'dotenv/config';
import { Pool } from 'pg';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL belum diatur di dalam file .env');
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export const checkDbConnection = async (): Promise<void> => {
  const client = await pool.connect();
  try {
    await client.query('SELECT 1');
    console.log('[DB] Koneksi PostgreSQL erp_f2_sdm berhasil terhubung.');
  } finally {
    client.release();
  }
};