import express from 'express';
import { authenticate } from '../../middleware/auth.js';
import { authorize } from '../../middleware/rbac.js';
import { ROLES } from '../../constants/roles.js';
import * as ctrl from './reorder.controller.js';

const router = express.Router();
router.use(authenticate, authorize(ROLES.OWNER, ROLES.OFFICE));

router.post('/trigger', ctrl.triggerAlerts);

export default router;