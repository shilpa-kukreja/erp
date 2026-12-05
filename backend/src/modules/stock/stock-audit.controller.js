import asyncHandler from '../../utils/asyncHandler.js';
import { writeAudit } from '../../middleware/audit.js';
import * as svc from './stock-audit.service.js';

export const start = asyncHandler(async (req, res) => {
  const audit = await svc.startAudit(req.body.godownId, req.user._id);
  await writeAudit(req, { action: 'audit.start', entity: 'StockAudit', entityId: audit._id });
  res.status(201).json({ success: true, data: { audit } });
});

export const updateCount = asyncHandler(async (req, res) => {
  const audit = await svc.updateCountedQty(req.params.id, req.body.productId, req.body.countedQty);
  res.json({ success: true, data: { audit } });
});

export const complete = asyncHandler(async (req, res) => {
  const audit = await svc.completeAudit(req.params.id, req.user._id);
  await writeAudit(req, { action: 'audit.complete', entity: 'StockAudit', entityId: audit._id });
  res.json({ success: true, data: { audit } });
});

export const list = asyncHandler(async (req, res) => {
  const audits = await svc.listAudits();
  res.json({ success: true, data: audits });
});

export const getOne = asyncHandler(async (req, res) => {
  const audit = await svc.getAudit(req.params.id);
  res.json({ success: true, data: { audit } });
});