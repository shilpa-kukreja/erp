import asyncHandler from '../../utils/asyncHandler.js';
import { writeAudit } from '../../middleware/audit.js';
import * as svc from './orders.service.js';

export const create = asyncHandler(async (req, res) => {
  const order = await svc.createOrder(req.body, req.user._id);
  await writeAudit(req, { action: 'order.create', entity: 'SalesOrder', entityId: order.id, after: { orderNo: order.orderNo, total: order.grandTotalPaise } });
  res.status(201).json({ success: true, data: { order } });
});

export const list = asyncHandler(async (req, res) => {
  const result = await svc.listOrders(req.query);
  res.json({ success: true, data: result });
});

export const getOne = asyncHandler(async (req, res) => {
  const order = await svc.getOrder(req.params.id);
  res.json({ success: true, data: { order } });
});

export const confirm = asyncHandler(async (req, res) => {
  const order = await svc.confirmOrder(req.params.id, req.user._id);
  await writeAudit(req, { action: 'order.confirm', entity: 'SalesOrder', entityId: order.id, after: { status: 'confirmed' } });
  res.json({ success: true, data: { order } });
});

export const pack = asyncHandler(async (req, res) => {
  const order = await svc.packOrder(req.params.id, req.user._id);
  await writeAudit(req, { action: 'order.pack', entity: 'SalesOrder', entityId: order.id, after: { status: 'packed' } });
  res.json({ success: true, data: { order } });
});

export const dispatch = asyncHandler(async (req, res) => {
  const order = await svc.dispatchOrder(req.params.id, req.user._id);
  await writeAudit(req, { action: 'order.dispatch', entity: 'SalesOrder', entityId: order.id, after: { status: 'dispatched' } });
  res.json({ success: true, data: { order } });
});

export const deliver = asyncHandler(async (req, res) => {
  const order = await svc.deliverOrder(req.params.id);
  await writeAudit(req, { action: 'order.deliver', entity: 'SalesOrder', entityId: order.id, after: { status: 'delivered' } });
  res.json({ success: true, data: { order } });
});

export const cancel = asyncHandler(async (req, res) => {
  const order = await svc.cancelOrder(req.params.id);
  await writeAudit(req, { action: 'order.cancel', entity: 'SalesOrder', entityId: order.id, after: { status: 'cancelled' } });
  res.json({ success: true, data: { order } });
});