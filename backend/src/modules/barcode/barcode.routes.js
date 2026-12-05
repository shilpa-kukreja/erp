import express from 'express';
import { authenticate } from '../../middleware/auth.js';
import * as ctrl from './barcode.controller.js';

const router = express.Router();
router.use(authenticate);

router.get('/code128/:text', ctrl.generateCode128);

export default router;