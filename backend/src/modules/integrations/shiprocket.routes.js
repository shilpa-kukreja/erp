import express from 'express';
import { authenticate } from '../../middleware/auth.js';
import { authorize } from '../../middleware/rbac.js';
import { ROLES } from '../../constants/roles.js';
import * as ctrl from './shiprocket.controller.js';

const router = express.Router();
router.use(authenticate, authorize(ROLES.OWNER, ROLES.OFFICE, ROLES.DISPATCH));

router.post('/create/:id', ctrl.createShipment);

export default router;