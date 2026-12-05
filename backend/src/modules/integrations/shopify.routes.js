import express from 'express';
import { authenticate } from '../../middleware/auth.js';
import { authorize } from '../../middleware/rbac.js';
import { ROLES } from '../../constants/roles.js';
import * as ctrl from './shopify.controller.js';
import * as svc from './shopify.service.js';

const router = express.Router();

// Public Webhook Route
router.post('/orders', async (req, res) => {
  try {
    const SHOPIFY_SECRET = process.env.SHOPIFY_WEBHOOK_SECRET || 'my_shopify_secret';
    const hmacHeader = req.headers['x-shopify-hmac-sha256'];

    // req.body is a Buffer here. Pass it to the service.
    await svc.processShopifyOrder(req.body, hmacHeader, SHOPIFY_SECRET);
    
    res.status(200).send('Webhook processed successfully');
  } catch (error) {
    console.error('❌ Shopify Webhook Error:', error); // 👈 Added better logging
    res.status(200).send('Webhook received but failed processing');
  }
});

// Protected Logs Route (for frontend)
router.get('/logs', authenticate, authorize(ROLES.OWNER, ROLES.OFFICE), ctrl.getLogs);

export default router;