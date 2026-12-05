import express from 'express';
import { authenticate } from '../../middleware/auth.js';
import { authorize } from '../../middleware/rbac.js';
import { ROLES } from '../../constants/roles.js';
import * as ctrl from './dashboard.controller.js';

const router = express.Router();
router.use(authenticate);

router.get('/', authorize(ROLES.OWNER, ROLES.OFFICE), ctrl.getStats);

export default router;