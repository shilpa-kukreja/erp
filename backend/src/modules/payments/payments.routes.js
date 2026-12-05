import express from 'express';
import validate from '../../middleware/validate.js';
import { authenticate } from '../../middleware/auth.js';
import { authorize } from '../../middleware/rbac.js';
import { ROLES } from '../../constants/roles.js';
import { createPaymentSchema, listPaymentsQuery } from './payments.validators.js';
import * as ctrl from './payments.controller.js';
import { z } from 'zod';

const router = express.Router();
router.use(authenticate);

const READ = [ROLES.OWNER, ROLES.OFFICE];
const WRITE = [ROLES.OWNER, ROLES.OFFICE];

router.get('/', authorize(...READ), validate(listPaymentsQuery), ctrl.list);
router.post('/', authorize(...WRITE), validate(createPaymentSchema), ctrl.create);

router.get('/aging', authorize(...READ), ctrl.aging);
router.get('/party/:id', authorize(...READ), validate(z.object({ params: z.object({ id: z.string().regex(/^[a-f\d]{24}$/i) }) })), ctrl.partyLedger);

export default router;