import express from 'express';
import validate from '../../middleware/validate.js';
import { authenticate } from '../../middleware/auth.js';
import { authorize } from '../../middleware/rbac.js';
import { ROLES } from '../../constants/roles.js';
import * as ctrl from './invoices.controller.js';
import { z } from 'zod';

const router = express.Router();
router.use(authenticate);

router.get('/', authorize(ROLES.OWNER, ROLES.OFFICE), ctrl.list);
router.get('/:id', authorize(ROLES.OWNER, ROLES.OFFICE), ctrl.getOne);
router.get('/:id/pdf', authorize(ROLES.OWNER, ROLES.OFFICE), ctrl.downloadPdf);
router.post('/', authorize(ROLES.OWNER, ROLES.OFFICE), validate(z.object({ body: z.object({ orderId: z.string().regex(/^[a-f\d]{24}$/i) }) })), ctrl.create);
router.patch('/:id/eway', authorize(ROLES.OWNER, ROLES.OFFICE), ctrl.updateEwayBill);

export default router;