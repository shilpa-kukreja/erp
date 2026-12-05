import express from 'express';
import { authenticate } from '../../middleware/auth.js';
import { authorize } from '../../middleware/rbac.js';
import { ROLES } from '../../constants/roles.js';
import * as ctrl from './ai.controller.js';

const router = express.Router();
// Only Owner and Office can access AI (for security)
router.use(authenticate, authorize(ROLES.OWNER, ROLES.OFFICE)); 

router.post('/chat', ctrl.chatWithAI);

export default router;