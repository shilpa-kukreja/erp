import express from 'express';
import multer from 'multer';
import { authenticate } from '../../../middleware/auth.js';
import { authorize } from '../../../middleware/rbac.js';
import { ROLES } from '../../../constants/roles.js';
import * as ctrl from './blinkit.controller.js';

const router = express.Router();
// Use memory storage so we don't save the file to the disk
const upload = multer({ storage: multer.memoryStorage() });

router.use(authenticate, authorize(ROLES.OWNER, ROLES.OFFICE));

router.post('/upload', upload.single('file'), ctrl.uploadExcel);
router.get('/reports', ctrl.getReports);
router.get('/uploads', ctrl.getUploads);
router.delete('/uploads/:uploadBatchId', ctrl.deleteUpload);
router.get('/summary', ctrl.getGroupedSummary);
router.get('/distinct', ctrl.getDistinctValues);
router.get('/facets', ctrl.getFacets);
router.get('/export', ctrl.exportFilteredExcel);

export default router;