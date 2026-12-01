import { Router } from 'express';
import {
  getAllJabatan,
  getAllSdm,
  getSdmById,
  getReferensiSdm,
  createSdm,
  updateStatusKerja,
  archiveSdm,
} from '../controllers/sdm.controller';
import { getAuditLogs } from '../controllers/audit.controller';
import { authenticateToken, requireCOOOrAdmin } from '../middlewares/auth.middleware';

const router = Router();

router.get('/jabatan', authenticateToken, getAllJabatan);
router.get('/referensi/sdm/:employeeId', authenticateToken, getReferensiSdm);
router.get('/sdm', authenticateToken, getAllSdm);
router.get('/sdm/:employeeId', authenticateToken, getSdmById);
router.post('/sdm', authenticateToken, requireCOOOrAdmin, createSdm);
router.patch('/sdm/:employeeId/status', authenticateToken, requireCOOOrAdmin, updateStatusKerja);
router.delete('/sdm/:employeeId', authenticateToken, requireCOOOrAdmin, archiveSdm);
router.get('/audit-logs', authenticateToken, requireCOOOrAdmin, getAuditLogs);

export default router;