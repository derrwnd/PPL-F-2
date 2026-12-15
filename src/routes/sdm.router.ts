import { Router } from 'express';
import {
  getAllJabatan,
  getAllSdm,
  getSdmById,
  getOwnSdm,
  getReferensiSdm,
  createSdm,
  updateProfilSdm,
  updateStatusKerja,
  updateKontakMandiri,
  updateOwnKontak,
  archiveSdm,
} from '../controllers/sdm.controller';
import { createJabatan, updateJabatan } from '../controllers/jabatan.controller';
import { getAuditLogs } from '../controllers/audit.controller';
import {
  getDokumen,
  getDokumenFile,
  parseDokumenUpload,
  replaceDokumen,
  uploadDokumen,
} from '../controllers/dokumen.controller';
import { authenticateToken, requireCOOOrAdmin } from '../middlewares/auth.middleware';
import { validateUuid } from '../middlewares/uuid.middleware';

const router = Router();
const cekEmployeeId = validateUuid('params', 'employeeId');

router.get('/jabatan', authenticateToken, getAllJabatan);
router.post('/jabatan', authenticateToken, requireCOOOrAdmin, createJabatan);
router.patch('/jabatan/:jabatanId', authenticateToken, requireCOOOrAdmin, validateUuid('params', 'jabatanId'), updateJabatan);
router.get('/referensi/sdm/:employeeId', authenticateToken, cekEmployeeId, getReferensiSdm);
router.get('/sdm', authenticateToken, getAllSdm);
router.get('/sdm/self', authenticateToken, getOwnSdm);
router.get('/sdm/:employeeId', authenticateToken, cekEmployeeId, getSdmById);
router.post('/sdm', authenticateToken, requireCOOOrAdmin, validateUuid('body', 'jabatanId'), createSdm);
router.patch('/sdm/:employeeId', authenticateToken, requireCOOOrAdmin, cekEmployeeId, validateUuid('body', 'jabatanId'), updateProfilSdm);
router.patch('/sdm/:employeeId/status', authenticateToken, requireCOOOrAdmin, cekEmployeeId, updateStatusKerja);
router.patch('/sdm/self/kontak', authenticateToken, updateOwnKontak);
router.patch('/sdm/:employeeId/kontak', authenticateToken, cekEmployeeId, updateKontakMandiri);
router.delete('/sdm/:employeeId', authenticateToken, requireCOOOrAdmin, cekEmployeeId, archiveSdm);
router.get('/sdm/:employeeId/dokumen', authenticateToken, requireCOOOrAdmin, cekEmployeeId, getDokumen);
router.get('/sdm/:employeeId/dokumen/:jenisDokumen', authenticateToken, requireCOOOrAdmin, cekEmployeeId, getDokumenFile);
router.post('/sdm/:employeeId/dokumen/:jenisDokumen', authenticateToken, requireCOOOrAdmin, cekEmployeeId, parseDokumenUpload, uploadDokumen);
router.put('/sdm/:employeeId/dokumen/:jenisDokumen', authenticateToken, requireCOOOrAdmin, cekEmployeeId, parseDokumenUpload, replaceDokumen);

// Jejak Audit (Read-only & khusus COO/ADMIN)
router.get('/audit-logs', authenticateToken, requireCOOOrAdmin, validateUuid('query', 'objectId'), getAuditLogs);

export default router;