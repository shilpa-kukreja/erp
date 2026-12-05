import asyncHandler from '../../utils/asyncHandler.js';
import { writeAudit } from '../../middleware/audit.js';
import * as svc from './payments.service.js';

export const create = asyncHandler(async (req, res) => {
  const payment = await svc.recordPayment(req.body, req.user._id);
  await writeAudit(req, { action: 'payment.create', entity: 'CustomerPayment', entityId: payment._id, after: { amountPaise: payment.amountPaise, partyId: payment.partyId } });
  res.status(201).json({ success: true, data: { payment } });
});

export const list = asyncHandler(async (req, res) => {
  const result = await svc.listPayments(req.query);
  res.json({ success: true, data: result });
});

export const aging = asyncHandler(async (req, res) => {
  const data = await svc.getAgingSummary();
  res.json({ success: true, data });
});

export const partyLedger = asyncHandler(async (req, res) => {
  const data = await svc.getPartyLedger(req.params.id);
  res.json({ success: true, data });
});