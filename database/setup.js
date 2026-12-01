require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

async function setupDatabase() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    throw new Error('DATABASE_URL belum diatur di dalam file .env');
  }

  const url = new URL(dbUrl);
  const targetDb = url.pathname.replace('/', '');

  // 1. Koneksi ke database default 'postgres' untuk membuat database target
  url.pathname = '/postgres';
  const adminClient = new Client({ connectionString: url.toString() });

  try {
    await adminClient.connect();
    const res = await adminClient.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [targetDb]
    );
    if (res.rowCount === 0) {
      await adminClient.query(`CREATE DATABASE ${targetDb}`);
      console.log(`Database '${targetDb}' berhasil dibuat.`);
    } else {
      console.log(`Database '${targetDb}' sudah tersedia.`);
    }
  } finally {
    await adminClient.end();
  }

  // 2. Koneksi ke database target dan jalankan file schema.sql
  const appClient = new Client({ connectionString: dbUrl });
  try {
    await appClient.connect();
    const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await appClient.query(sql);

    const check = await appClient.query(
      'SELECT nomor_pegawai, nama_lengkap, status_kerja, is_arsip FROM profil_sdm ORDER BY nomor_pegawai'
    );
    console.log('Tabel dan data seed berhasil diimpor:');
    console.table(check.rows);
  } finally {
    await appClient.end();
  }
}

setupDatabase().catch((err) => {
  console.error('Gagal setup database:', err.message);
  process.exit(1);
});