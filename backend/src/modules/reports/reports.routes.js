import express from 'express';
import { authenticate } from '../../middleware/auth.js';
import { authorize } from '../../middleware/rbac.js';
import { ROLES } from '../../constants/roles.js';
import * as ctrl from './reports.controller.js';

const router = express.Router();
router.use(authenticate, authorize(ROLES.OWNER, ROLES.OFFICE));

router.get('/profit', ctrl.getProfit);
router.get('/dealers', ctrl.getDealerSales);

export default router;