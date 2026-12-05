import express from 'express';
import validate from '../../middleware/validate.js';
import { authenticate } from '../../middleware/auth.js';
import { authorize } from '../../middleware/rbac.js';
import { ROLES } from '../../constants/roles.js';
import { createOrderSchema, idParam, listOrdersQuery } from './orders.validators.js';
import * as ctrl from './orders.controller.js';

const READ = [ROLES.OWNER, ROLES.OFFICE, ROLES.STORE, ROLES.DISPATCH];
const WRITE = [ROLES.OWNER, ROLES.OFFICE];

const router = express.Router();
router.use(authenticate);

router.get('/',    authorize(...READ),  validate(listOrdersQuery), ctrl.list);
router.get('/:id', authorize(...READ),  validate(idParam),         ctrl.getOne);
router.post('/',   authorize(...WRITE), validate(createOrderSchema), ctrl.create);

// Status actions
router.post('/:id/confirm',  authorize(...WRITE), validate(idParam), ctrl.confirm);
router.post('/:id/pack',     authorize(...WRITE, ROLES.DISPATCH), validate(idParam), ctrl.pack);
router.post('/:id/dispatch', authorize(...WRITE, ROLES.DISPATCH), validate(idParam), ctrl.dispatch);
router.post('/:id/deliver',  authorize(...WRITE), validate(idParam), ctrl.deliver);
router.post('/:id/cancel',   authorize(...WRITE), validate(idParam), ctrl.cancel);

export default router;