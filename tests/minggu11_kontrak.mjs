// Uji kontrak API F-2 (minggu 11). Mencocokkan respons server dengan openapi.yaml v1.3.0.
//
//   node tests/minggu11_kontrak.mjs                    server lokal, tanpa mengubah data
//   node tests/minggu11_kontrak.mjs --tulis            server lokal, termasuk tambah/ubah/arsip
//   node tests/minggu11_kontrak.mjs --online           server online, tanpa mengubah data
//   node tests/minggu11_kontrak.mjs --online --tulis   server online, termasuk tambah/ubah/arsip
//
// --tulis membuat satu profil "Uji Kontrak", lalu mengarsipkannya di akhir, dan satu jabatan "Uji Kontrak API".
// Hasil disimpan di bukti/Minggu-11/. Token tidak dicatat; email dan nomor telepon disamarkan.
import 'dotenv/config';
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

const online = process.argv.includes('--online');
const tulis = process.argv.includes('--tulis');
const F2 = (process.env.UJI_F2_URL || (online ? 'https://ppl-f2-sdm.onrender.com' : `http://localhost:${process.env.PORT || 8080}`)).replace(/\/$/, '');
const F1 = (process.env.UJI_F1_URL || (online ? 'https://ppl-f-13948.containers.snapdeploy.app' : process.env.F1_BASE_URL || 'http://127.0.0.1:4100')).replace(/\/$/, '');
const SANDI_DEMO = process.env.UJI_PASSWORD || 'Password123!'; // sandi demo data awal F-1, bukan akun asli

// ---------- Bentuk respons menurut openapi.yaml ----------
const GALAT = { code: 'bulat', message: 'teks' };
const JABATAN = { jabatanId: 'uuid', namaJabatan: 'teks' };
const PROFIL = {
  employeeId: 'uuid', nomorPegawai: 'teks', namaLengkap: 'teks', jabatanId: 'uuid', jabatan: 'teks',
  statusKerja: 'teks', isArsip: 'boolean', createdAt: 'waktu', updatedAt: 'waktu',
};
const KONTAK = { email: 'teks?', nomorTelepon: 'teks?' };
const RIWAYAT = {
  riwayatId: 'uuid', statusLama: 'teks', statusBaru: 'teks', tanggalEfektif: 'tanggal', alasanPerubahan: 'teks',
  dilakukanOleh: 'uuid', createdAt: 'waktu',
};
const DOKUMEN = {
  dokumenId: 'uuid', jenisDokumen: 'teks', label: 'teks', namaFile: 'teks', mimeType: 'teks',
  ukuranByte: 'bulat', diunggahOleh: 'uuid', diunggahPada: 'waktu',
};
const KELENGKAPAN = { jumlah: 'bulat', total: 'bulat', status: 'teks' };
const MUTASI = { message: 'teks', data: 'objek', audit: { eventId: 'uuid', correlationId: 'teks', waktu: 'waktu' } };
const REFERENSI = {
  employeeId: 'uuid', nomorPegawai: 'teks', namaLengkap: 'teks', jabatan: 'teks', statusKerja: 'teks', isArsip: 'boolean',
};
const AUDIT = {
  eventId: 'uuid', waktu: 'waktu', actorId: 'uuid', actorRole: 'teks', aksi: 'teks', entitas: 'teks', objectId: 'uuid',
  sebelum: 'objek?', sesudah: 'objek?', hasil: 'teks', alasan: 'teks?', correlationId: 'teks', asalLayanan: 'teks',
};

const cekTipe = {
  teks: (v) => typeof v === 'string',
  bulat: (v) => Number.isInteger(v),
  boolean: (v) => typeof v === 'boolean',
  objek: (v) => v !== null && typeof v === 'object' && !Array.isArray(v),
  uuid: (v) => typeof v === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v),
  waktu: (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(v),
  tanggal: (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v),
};

// salah: kontrak dilanggar. tambahan: field dikirim server tetapi belum ada di openapi.yaml.
function bandingkan(nilai, bentuk, jalur, hasil) {
  if (typeof bentuk === 'string') {
    const boleh = bentuk.endsWith('?');
    const tipe = boleh ? bentuk.slice(0, -1) : bentuk;
    if (nilai === undefined) hasil.salah.add(`${jalur} tidak dikirim`);
    else if (!(boleh && nilai === null) && !cekTipe[tipe](nilai)) hasil.salah.add(`${jalur} seharusnya ${tipe}`);
    return;
  }
  if (Array.isArray(bentuk)) {
    if (!Array.isArray(nilai)) return void hasil.salah.add(`${jalur} seharusnya daftar`);
    nilai.forEach((isi) => bandingkan(isi, bentuk[0], `${jalur}[]`, hasil));
    return;
  }
  if (!cekTipe.objek(nilai)) return void hasil.salah.add(`${jalur} seharusnya objek`);
  for (const [nama, isi] of Object.entries(bentuk)) bandingkan(nilai[nama], isi, jalur ? `${jalur}.${nama}` : nama, hasil);
  for (const nama of Object.keys(nilai)) if (!(nama in bentuk)) hasil.tambahan.add(jalur ? `${jalur}.${nama}` : nama);
}

// ---------- Pengirim permintaan ----------
const jeda = (ms) => new Promise((selesai) => setTimeout(selesai, ms));
const samarkan = (teks) => teks
  .replace(/("(?:email|nomorTelepon|nomor_telepon)"\s*:\s*)"[^"]*"/g, '$1"(disamarkan)"')
  .replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, '(token disamarkan)');

async function login(username) {
  for (let percobaan = 1; ; percobaan += 1) {
    let respons = null;
    try {
      respons = await fetch(`${F1}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emailOrUsername: username, password: SANDI_DEMO }),
        signal: AbortSignal.timeout(60000),
      });
    } catch { /* F-1 belum dapat dihubungi */ }
    if (respons?.ok) return (await respons.json()).accessToken;
    if (respons && respons.status < 500) throw new Error(`Login ${username} ke F-1 ditolak (${respons.status}).`);
    if (percobaan === (online ? 8 : 2)) throw new Error(`F-1 di ${F1} tidak dapat dihubungi. Jalankan F-1 atau periksa F1_BASE_URL di .env.`);
    console.log('F-1 belum siap, dicoba lagi...');
    await jeda(online ? 15000 : 1000);
  }
}

const token = {};
let versiServer = ''; // asalLayanan pada jejak audit, memuat APP_COMMIT_SHA server
const catatan = [];
const awalanId = `kontrak-${Date.now()}`;

async function uji(api, nama, { peran = 'COO', metode = 'GET', path, body, berkas, tipe, header = {} }, status, bentuk, syarat) {
  const nomor = `CT-${String(catatan.length + 1).padStart(2, '0')}`;
  const headers = { 'x-correlation-id': `${awalanId}-${nomor}`, ...header };
  if (token[peran]) headers.Authorization = `Bearer ${token[peran]}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (tipe) headers['Content-Type'] = tipe;

  const hasil = { salah: new Set(), tambahan: new Set() };
  let data = null;
  let tampilan = '';
  let statusNyata = 0;
  try {
    const respons = await fetch(`${F2}/api/v1${path}`, {
      method: metode, headers, body: berkas ?? (body === undefined ? undefined : JSON.stringify(body)), signal: AbortSignal.timeout(90000),
    });
    statusNyata = respons.status;
    if ((respons.headers.get('content-type') || '').includes('application/json')) {
      data = await respons.json();
      tampilan = samarkan(JSON.stringify(data));
    } else {
      data = Buffer.from(await respons.arrayBuffer());
      tampilan = `(berkas ${respons.headers.get('content-type')}, ${data.length} byte)`;
    }
    if (statusNyata !== status) hasil.salah.add(`status ${statusNyata}, seharusnya ${status}`);
    else {
      if (bentuk) bandingkan(data, bentuk, '', hasil);
      const pesan = syarat?.(data);
      if (pesan) hasil.salah.add(pesan);
    }
  } catch (galat) {
    hasil.salah.add(`permintaan gagal: ${galat.message}`);
  }

  const lulus = hasil.salah.size === 0;
  catatan.push({
    nomor, api, nama, peran, permintaan: `${metode} /api/v1${path}`, status, statusNyata, lulus,
    body: body === undefined ? (berkas ? `(berkas contoh ${tipe}, ${berkas.length} byte)` : '-') : samarkan(JSON.stringify(body)),
    tampilan: tampilan.length > 700 ? `${tampilan.slice(0, 700)} ... (dipotong)` : tampilan,
    salah: [...hasil.salah], tambahan: [...hasil.tambahan],
  });
  console.log(`${lulus ? 'LULUS' : 'GAGAL'}  ${nomor}  ${statusNyata}  ${nama}${lulus ? '' : `  <- ${[...hasil.salah].join('; ')}`}`);
  return lulus || statusNyata === status ? data : null;
}

// ---------- Data contoh ----------
const ID_TIDAK_ADA = '01a1598a-6356-7933-8239-000000000000';
const png = (ukuran = 600) => {
  const isi = Buffer.alloc(ukuran);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(isi);
  return isi;
};
const status = (nilai, tanggal = '2026-12-16') => ({ statusBaru: nilai, tanggalEfektif: tanggal, alasanPerubahan: 'Uji kontrak minggu 11' });

async function jalankan() {
  console.log(`F-2: ${F2}\nF-1: ${F1}\nMode: ${tulis ? 'lengkap (membuat data uji)' : 'aman (tidak mengubah data)'}\n`);
  token.COO = await login('yuril.salsabila');
  token.PEGAWAI = await login('dwi.saputra');

  // API-01 daftar SDM
  const daftar = await uji('API-01', 'Daftar SDM oleh COO', { path: '/sdm' }, 200, { total: 'bulat', data: [{ ...PROFIL, ...KONTAK }] });
  await uji('API-01', 'Daftar SDM oleh pegawai, tanpa kontak', { peran: 'PEGAWAI', path: '/sdm' }, 200, { total: 'bulat', data: [PROFIL] },
    (d) => (d.data.some((p) => 'email' in p || 'nomorTelepon' in p) ? 'kontak ikut terkirim ke pegawai' : null));
  await uji('API-01', 'Daftar SDM tanpa token', { peran: 'TANPA TOKEN', path: '/sdm' }, 401, GALAT);
  if (!daftar?.data?.length) throw new Error('Daftar SDM kosong. Jalankan node database/setup.js.');
  const contoh = daftar.data.find((p) => p.nomorPegawai === 'SDM-2026-002') || daftar.data[0];

  // API-02 detail
  await uji('API-02', 'Detail profil oleh COO, dengan riwayat', { path: `/sdm/${contoh.employeeId}` }, 200, { data: { ...PROFIL, ...KONTAK, riwayatStatus: [RIWAYAT] } });
  await uji('API-02', 'Detail pegawai lain, tanpa kontak dan riwayat', { peran: 'PEGAWAI', path: `/sdm/${contoh.employeeId}` }, 200, { data: PROFIL },
    (d) => (['email', 'nomorTelepon', 'riwayatStatus'].some((k) => k in d.data) ? 'data terbatas ikut terkirim ke pegawai' : null));
  await uji('API-02', 'ID bukan UUID', { path: '/sdm/EMP-005' }, 400, GALAT);
  await uji('API-02', 'Profil tidak terdaftar', { path: `/sdm/${ID_TIDAK_ADA}` }, 404, GALAT);

  // API-03 referensi lintas modul
  await uji('API-03', 'Referensi SDM untuk modul lain', { peran: 'PEGAWAI', path: `/referensi/sdm/${contoh.employeeId}` }, 200, REFERENSI);
  await uji('API-03', 'Referensi dengan ID bukan UUID (temuan F-4)', { peran: 'PEGAWAI', path: '/referensi/sdm/EMP-005' }, 400, GALAT);
  await uji('API-03', 'Referensi tidak terdaftar', { peran: 'PEGAWAI', path: `/referensi/sdm/${ID_TIDAK_ADA}` }, 404, GALAT);
  await uji('API-03', 'Referensi tanpa token', { peran: 'TANPA TOKEN', path: `/referensi/sdm/${contoh.employeeId}` }, 401, GALAT);

  // API-04 jabatan
  const jabatan = await uji('API-04', 'Daftar jabatan', { path: '/jabatan' }, 200, { data: [JABATAN] });
  const jabatanId = jabatan?.data?.[0]?.jabatanId;
  await uji('API-04', 'Nama jabatan sudah ada', { metode: 'POST', path: '/jabatan', body: { namaJabatan: 'project manager' } }, 409, GALAT);
  await uji('API-04', 'Nama jabatan kosong', { metode: 'POST', path: '/jabatan', body: { namaJabatan: ' ' } }, 400, GALAT);
  await uji('API-04', 'Pegawai menambah jabatan', { peran: 'PEGAWAI', metode: 'POST', path: '/jabatan', body: { namaJabatan: 'Tidak Boleh' } }, 403, GALAT);

  // API-05 sampai API-09, permintaan yang harus ditolak
  const baru = { nomorPegawai: contoh.nomorPegawai, namaLengkap: 'Uji Kontrak', jabatanId, statusKerja: 'Kontrak' };
  await uji('API-05', 'Nomor pegawai sudah dipakai', { metode: 'POST', path: '/sdm', body: baru }, 409, GALAT);
  await uji('API-05', 'Status kerja Magang ditolak', { metode: 'POST', path: '/sdm', body: { ...baru, statusKerja: 'Magang' } }, 400, GALAT);
  await uji('API-05', 'Pegawai menambah profil', { peran: 'PEGAWAI', metode: 'POST', path: '/sdm', body: baru }, 403, GALAT);
  await uji('API-06', 'Ubah profil tanpa isi', { metode: 'PATCH', path: `/sdm/${contoh.employeeId}`, body: {} }, 400, GALAT);
  await uji('API-06', 'Ubah profil tidak terdaftar', { metode: 'PATCH', path: `/sdm/${ID_TIDAK_ADA}`, body: { namaLengkap: 'Uji' } }, 404, GALAT);
  await uji('API-07', 'Tanggal efektif tidak valid', { metode: 'PATCH', path: `/sdm/${contoh.employeeId}/status`, body: status('Mitra', '2026-02-31') }, 400, GALAT);
  await uji('API-07', 'Pegawai mengubah status', { peran: 'PEGAWAI', metode: 'PATCH', path: `/sdm/${contoh.employeeId}/status`, body: status('Mitra') }, 403, GALAT);
  await uji('API-08', 'Pegawai mengubah kontak orang lain', { peran: 'PEGAWAI', metode: 'PATCH', path: `/sdm/${contoh.employeeId}/kontak`, body: { nomorTelepon: '081200000999' } }, 403, GALAT);
  await uji('API-09', 'Pegawai mengarsipkan profil', { peran: 'PEGAWAI', metode: 'DELETE', path: `/sdm/${contoh.employeeId}` }, 403, GALAT);

  // API-10 dokumen
  const dok = `/sdm/${contoh.employeeId}/dokumen`;
  await uji('API-10', 'Daftar dan kelengkapan dokumen', { path: dok }, 200, { data: [DOKUMEN], kelengkapan: KELENGKAPAN });
  await uji('API-10', 'Pegawai membuka dokumen', { peran: 'PEGAWAI', path: dok }, 403, GALAT);
  await uji('API-10', 'Isi berkas tidak sesuai format', { metode: 'POST', path: `${dok}/KTP`, berkas: Buffer.from('bukan gambar'), tipe: 'image/png' }, 400, GALAT);
  await uji('API-10', 'Berkas lebih dari 2 MB', { metode: 'POST', path: `${dok}/KTP`, berkas: png(2 * 1024 * 1024 + 1), tipe: 'image/png' }, 413, GALAT);

  // API-11 jejak audit
  await uji('API-11', 'Jejak audit oleh COO', { path: '/audit-logs' }, 200, { total: 'bulat', data: [AUDIT] });
  await uji('API-11', 'Pegawai membuka jejak audit', { peran: 'PEGAWAI', path: '/audit-logs' }, 403, GALAT);

  if (!tulis) return;

  // Alur berhasil dengan data uji sendiri
  const lama = jabatan.data.find((j) => j.namaJabatan.startsWith('Uji Kontrak API'));
  let jabatanUji = lama?.jabatanId;
  if (!lama) {
    const hasil = await uji('API-04', 'Tambah jabatan', { metode: 'POST', path: '/jabatan', body: { namaJabatan: 'Uji Kontrak API' } }, 201, MUTASI);
    jabatanUji = hasil?.data?.jabatanId;
  }
  const namaBaru = lama?.namaJabatan === 'Uji Kontrak API 2' ? 'Uji Kontrak API' : 'Uji Kontrak API 2';
  await uji('API-04', 'Ubah nama jabatan', { metode: 'PATCH', path: `/jabatan/${jabatanUji}`, body: { namaJabatan: namaBaru } }, 200, MUTASI);

  // Nomor milik profil arsip tetap terpakai
  const semua = await uji('API-01', 'Daftar SDM termasuk arsip', { path: '/sdm?includeArsip=true' }, 200, { total: 'bulat', data: [{ ...PROFIL, ...KONTAK }] });
  const terpakai = new Set((semua || daftar).data.map((p) => p.nomorPegawai));
  let urut = 999;
  while (urut > 0 && terpakai.has(`SDM-2026-${String(urut).padStart(3, '0')}`)) urut -= 1;
  const nomorPegawai = `SDM-2026-${String(urut).padStart(3, '0')}`;
  const dibuat = await uji('API-05', 'Tambah profil', { metode: 'POST', path: '/sdm', body: { ...baru, nomorPegawai, email: 'uji.kontrak@example.com', nomorTelepon: '081200000000' } }, 201, MUTASI);
  const id = dibuat?.data?.employeeId;
  if (!id) throw new Error('Profil uji gagal dibuat, alur berikutnya tidak dapat dijalankan.');

  try {
    await uji('API-06', 'Ubah nama profil', { metode: 'PATCH', path: `/sdm/${id}`, body: { namaLengkap: 'Uji Kontrak Minggu 11' } }, 200, MUTASI);
    await uji('API-07', 'Ubah status kerja', { metode: 'PATCH', path: `/sdm/${id}/status`, body: status('Tenaga Ahli') }, 200, MUTASI);
    await uji('API-07', 'Kirim ulang dengan correlation ID sama', { metode: 'PATCH', path: `/sdm/${id}/status`, body: status('Mitra'), header: { 'x-correlation-id': `${awalanId}-CT-${String(catatan.length).padStart(2, '0')}` } }, 409, { ...GALAT, correlationId: 'teks' });
    await uji('API-02', 'Riwayat tercatat di detail', { path: `/sdm/${id}` }, 200, { data: { ...PROFIL, ...KONTAK, riwayatStatus: [RIWAYAT] } },
      (d) => (d.data.statusKerja === 'Tenaga Ahli' && d.data.riwayatStatus?.length === 1 ? null : 'status atau riwayat tidak sesuai perubahan'));
    await uji('API-08', 'Ubah kontak', { metode: 'PATCH', path: `/sdm/${id}/kontak`, body: { nomorTelepon: '081200000001' } }, 200, MUTASI);
    const berkas = png();
    await uji('API-10', 'Unggah dokumen', { metode: 'POST', path: `/sdm/${id}/dokumen/KTP`, berkas, tipe: 'image/png', header: { 'x-file-name': 'contoh.png' } }, 201, { message: 'teks', data: DOKUMEN, kelengkapan: KELENGKAPAN },
      (d) => (d.kelengkapan.jumlah === 1 ? null : 'kelengkapan tidak bertambah'));
    await uji('API-10', 'Unggah jenis yang sudah ada', { metode: 'POST', path: `/sdm/${id}/dokumen/KTP`, berkas, tipe: 'image/png' }, 409, GALAT);
    await uji('API-10', 'Ganti dokumen', { metode: 'PUT', path: `/sdm/${id}/dokumen/KTP`, berkas: png(900), tipe: 'image/png', header: { 'x-file-name': 'pengganti.png' } }, 200, { message: 'teks', data: DOKUMEN, kelengkapan: KELENGKAPAN });
    await uji('API-10', 'Daftar dokumen setelah diganti', { path: `/sdm/${id}/dokumen` }, 200, { data: [DOKUMEN], kelengkapan: KELENGKAPAN });
    await uji('API-10', 'Unduh dokumen', { path: `/sdm/${id}/dokumen/KTP` }, 200, null, (d) => (Buffer.isBuffer(d) && d.equals(png(900)) ? null : 'isi berkas berbeda dari yang diunggah'));
  } finally {
    await uji('API-09', 'Arsipkan profil', { metode: 'DELETE', path: `/sdm/${id}`, body: { alasan: 'Uji kontrak selesai' } }, 200, MUTASI);
  }
  await uji('API-09', 'Arsipkan profil yang sudah diarsipkan', { metode: 'DELETE', path: `/sdm/${id}` }, 400, GALAT);
  await uji('API-03', 'Referensi tetap mengenali profil arsip', { peran: 'PEGAWAI', path: `/referensi/sdm/${id}` }, 200, REFERENSI, (d) => (d.isArsip ? null : 'isArsip seharusnya true'));
  await uji('API-11', 'Perubahan tercatat di jejak audit', { path: `/audit-logs?objectId=${id}` }, 200, { total: 'bulat', data: [AUDIT] },
    (d) => {
      versiServer = d.data[0]?.asalLayanan || '';
      return d.total === 5 ? null : `catatan audit ${d.total}, seharusnya 5 (tambah, profil, status, kontak, arsip)`;
    });
}

// ---------- Laporan ----------
function simpanLaporan(berhenti) {
  let sha = '(isi SHA commit di Render)';
  if (!online) {
    try {
      const program = existsSync('/usr/bin/git') ? '/usr/bin/git' : 'git';
      const git = (perintah) => execSync(`${program} ${perintah}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
      sha = git('rev-parse --short HEAD');
      if (git('status --porcelain -- src openapi.yaml database')) sha += ' ditambah perubahan yang belum di-commit';
    } catch { sha = '-'; }
  }
  const aman = (teks) => String(teks).replace(/\|/g, '\\|');
  const lulus = catatan.filter((c) => c.lulus).length;
  const waktu = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(new Date());
  const tambahan = [...new Set(catatan.flatMap((c) => c.tambahan.map((t) => `${c.permintaan.split(' ')[0]} ${c.api}: ${t}`)))];
  const isi = [
    '# Hasil uji kontrak API F-2, minggu 11', '',
    `- Waktu: ${waktu} WIB`, `- Server F-2: ${F2}`, `- Server F-1: ${F1}`, `- SHA F-2: ${sha}`,
    ...(versiServer ? [`- Versi yang dicatat server di jejak audit: ${versiServer}`] : []),
    '- Kontrak: openapi.yaml v1.3.0', `- Hasil: **${lulus} dari ${catatan.length} lulus**`,
    ...(berhenti ? [`- Pengujian berhenti: ${berhenti}`] : []), '',
    '| ID | API | Kasus | Peran | Permintaan | Harapan | Aktual | Hasil |', '|---|---|---|---|---|---|---|---|',
    ...catatan.map((c) => `| ${c.nomor} | ${c.api} | ${aman(c.nama)} | ${c.peran} | \`${c.permintaan}\` | ${c.status} | ${c.statusNyata || '-'} | ${c.lulus ? 'Lulus' : 'Gagal'} |`), '',
    '## Selisih dari kontrak', '',
    ...(catatan.some((c) => !c.lulus) ? catatan.filter((c) => !c.lulus).map((c) => `- ${c.nomor} ${c.nama}: ${c.salah.join('; ')}`) : ['Tidak ada.']), '',
    ...(tambahan.length ? ['Field yang dikirim server tetapi belum ada di openapi.yaml:', '', ...tambahan.map((t) => `- ${t}`), ''] : []),
    '## Rincian', '',
    ...catatan.flatMap((c) => [`### ${c.nomor} ${c.nama}`, '', `- Permintaan: \`${c.permintaan}\` (${c.peran})`, `- Body: ${c.body === '-' ? '-' : `\`${c.body}\``}`, `- Respons ${c.statusNyata || '-'}:`, '', '```json', c.tampilan || '-', '```', '']),
  ].join('\n');
  mkdirSync(new URL('../bukti/Minggu-11/', import.meta.url), { recursive: true });
  const nama = `uji-kontrak-${online ? 'online' : 'lokal'}${tulis ? '-lengkap' : ''}.md`;
  writeFileSync(new URL(`../bukti/Minggu-11/${nama}`, import.meta.url), isi);
  console.log(`\n${lulus} dari ${catatan.length} lulus. Laporan: bukti/Minggu-11/${nama}`);
  return lulus === catatan.length;
}

let berhenti = '';
try {
  await jalankan();
} catch (galat) {
  berhenti = galat.message;
  console.error(`\nBerhenti: ${berhenti}`);
}
if (catatan.length) process.exitCode = simpanLaporan(berhenti) && !berhenti ? 0 : 1;
else process.exitCode = 1;
