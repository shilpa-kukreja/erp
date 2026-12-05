import express from 'express';
import { authenticate } from '../../middleware/auth.js';
import { authorize } from '../../middleware/rbac.js';
import { ROLES } from '../../constants/roles.js';
import * as ctrl from './tally.controller.js';

const router = express.Router();
router.use(authenticate, authorize(ROLES.OWNER, ROLES.OFFICE));

router.get('/sales', ctrl.exportSales);
router.get('/purchase', ctrl.exportPurchase);
router.get('/products', ctrl.exportProducts);
router.get('/parties', ctrl.exportParties);
router.get('/stock', ctrl.exportStock);


export default router;