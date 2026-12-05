import express from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { authenticate } from '../../middleware/auth.js';
import * as ctrl from './chat.controller.js';

const dir = 'uploads/chat';
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, dir),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`),
});
const upload = multer({ storage });

const router = express.Router();
router.use(authenticate);

router.get('/contacts', ctrl.getContacts);
router.get('/messages', ctrl.getMessages);
router.post('/upload', upload.single('file'), ctrl.uploadFile); // Change 'image' to 'file'
router.delete('/messages/:id', ctrl.deleteMessage); // 👈 NEW

export default router;