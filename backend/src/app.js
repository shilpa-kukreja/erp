import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import dns from "dns";
import env from './config/env.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

import authRoutes from './modules/auth/auth.routes.js';
import userRoutes from './modules/users/users.routes.js';
import masterdataRoutes from './modules/masterdata/masterdata.routes.js';
import stockRoutes from './modules/stock/stock.routes.js';
import purchaseRoutes from './modules/purchase/purchase.routes.js';
import productionRoutes from './modules/production/production.routes.js';
import supplierPaymentsRoutes from './modules/supplier-payments/supplier-payments.routes.js';
import purchaseReturnsRoutes from './modules/purchase-returns/purchase-returns.routes.js';
import ordersRoutes from './modules/orders/orders.routes.js';
import invoicesRoutes from './modules/invoices/invoices.routes.js';
import paymentsRoutes from './modules/payments/payments.routes.js';
import dashboardRoutes from './modules/dashboard/dashboard.routes.js';
import reportsRoutes from './modules/reports/reports.routes.js';
import barcodeRoutes from './modules/barcode/barcode.routes.js';
import tallyRoutes from './modules/tally/tally.routes.js';
import shopifyRoutes from './modules/integrations/shopify.routes.js';
import shiprocketRoutes from './modules/integrations/shiprocket.routes.js';
// import whatsappRoutes from './modules/integrations/whatsapp/whatsapp.routes.js';
import emailRoutes from './modules/integrations/email/email.routes.js';
import stockAuditRoutes from './modules/stock/stock-audit.routes.js';
import reorderRoutes from './modules/reports/reorder.routes.js';
import chatRoutes from './modules/chat/chat.routes.js';
import aiRoutes from './modules/ai/ai.routes.js';
import blinkitRoutes from './modules/integrations/blinkit/blinkit.routes.js';

const app = express();

app.set('trust proxy', 1);
dns.setServers(["1.1.1.1", "8.8.8.8"]);

// app.use(helmet());

// To this:
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));


app.use(cors({
  origin: env.CLIENT_URL.split(',').map((s) => s.trim()),
  credentials: true,
}));

// 1. Cookie Parser & Logger MUST be first
app.use(cookieParser());
app.use(morgan(env.isProd ? 'combined' : 'dev'));

// 2. Shopify Webhook ONLY gets the Raw Body Parser
app.use('/api/webhooks/shopify/orders', express.raw({ type: 'application/json' }));
app.use('/api/webhooks/shopify', shopifyRoutes);

// 3. Global JSON parser for everything else
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/health', (req, res) => res.json({ ok: true, env: env.NODE_ENV }));

// 4. Mount all other routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/masterdata', masterdataRoutes);
app.use('/api/stock', stockRoutes);
app.use('/api/purchase', purchaseRoutes);
app.use('/api/production', productionRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/supplier-payments', supplierPaymentsRoutes);
app.use('/api/purchase-returns', purchaseReturnsRoutes);
app.use('/api/invoices', invoicesRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/barcodes', barcodeRoutes);
app.use('/api/tally', tallyRoutes);
app.use('/api/integrations/shiprocket', shiprocketRoutes);
app.use('/api/integrations/email', emailRoutes);
// app.use('/api/integrations/whatsapp', whatsappRoutes);
app.use('/api/stock-audits', stockAuditRoutes);
app.use('/api/reports/reorder', reorderRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/chat', chatRoutes);
// Serve uploaded files statically
app.use('/uploads', express.static('uploads'));
app.use('/api/integrations/blinkit', blinkitRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;