import express from 'express';
import { authenticate } from '../../middleware/auth.js';
import { authorize } from '../../middleware/rbac.js';
import { ROLES } from '../../constants/roles.js';
import * as ctrl from './stock-audit.controller.js';

const router = express.Router();
router.use(authenticate, authorize(ROLES.OWNER, ROLES.STORE));

router.get('/', ctrl.list);
router.post('/', ctrl.start);
router.get('/:id', ctrl.getOne);
router.patch('/:id/count', ctrl.updateCount);
router.post('/:id/complete', ctrl.complete);

export default router;