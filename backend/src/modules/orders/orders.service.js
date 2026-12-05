import mongoose from 'mongoose';
import SalesOrder from '../../models/SalesOrder.js';
import Party from '../../models/Party.js';
import Product from '../../models/Product.js';
import Godown from '../../models/Godown.js';
import * as stockService from '../stock/stock.service.js';
import { getNextSequence } from '../../models/Counter.js';
import * as emailService from '../integrations/email/email.service.js';

function httpError(status, message) { const e = new Error(message); e.status = status; return e; }
function paginate(pageStr, limitStr) {
  const page = Math.max(1, parseInt(pageStr, 10) || 1);
  const limit = Math.min(200, Math.max(1, parseInt(limitStr, 10) || 20));
  return { page, limit, skip: (page - 1) * limit };
}
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const pub = (o) => ({
  id: o._id.toString(),
  orderNo: o.orderNo,
  partyId: o.partyId?._id?.toString() || o.partyId?.toString(),
  partyName: o.partyId?.name || null,
  partyPhone: o.partyId?.phone || null,
  partyEmail: o.partyId?.email || null, // 👈 ADDED EMAIL HERE
  partyType: o.partyId?.type || null,
  godownId: o.godownId?._id?.toString() || o.godownId?.toString(),
  godownName: o.godownId?.name || null,
  channel: o.channel,
  items: o.items.map((i) => ({
    ...i,
    productId: i.productId.toString(),
  })),
  subTotalPaise: o.subTotalPaise,
  taxPaise: o.taxPaise,
  grandTotalPaise: o.grandTotalPaise,
  status: o.status,
  packingMeta: o.packingMeta,
  dispatchMeta: o.dispatchMeta,
  notes: o.notes,
  createdAt: o.createdAt,
  confirmedAt: o.confirmedAt,
  cancelledAt: o.cancelledAt,
});

// Resolve effective price for a party+product combo
async function getPrice(party, productId) {
  const rule = (party.pricingRules || []).find((r) => r.productId.toString() === productId.toString());
  if (rule) return rule.pricePaise;

  const prod = await Product.findById(productId).lean();
  if (!prod) throw httpError(404, 'Product not found');
  return prod.basePricePaise;
}

export async function createOrder(body, userId) {
  const party = await Party.findById(body.partyId).lean();
  if (!party) throw httpError(404, 'Party not found');
  if (party.type === 'supplier') throw httpError(400, 'Cannot create sales order for a supplier');

  const godown = await Godown.findById(body.godownId).lean();
  if (!godown) throw httpError(404, 'Godown not found');

  const items = [];
  for (const it of body.items) {
    const product = await Product.findById(it.productId).lean();
    if (!product) throw httpError(404, `Product ${it.productId} not found`);

    const unitPricePaise = await getPrice(party, it.productId);
    const lineSub = Math.round(it.qty * unitPricePaise);
    const lineTax = Math.round((lineSub * product.taxRate) / 100);

    items.push({
      productId: product._id,
      name: product.name,
      sku: product.sku,
      unitSymbol: product.unit?.symbol || 'pc',
      qty: it.qty,
      unitPricePaise,
      taxRate: product.taxRate,
      lineSubtotalPaise: lineSub,
      lineTaxPaise: lineTax,
      lineTotalPaise: lineSub + lineTax,
    });
  }

  const subTotalPaise = items.reduce((s, i) => s + i.lineSubtotalPaise, 0);
  const taxPaise = items.reduce((s, i) => s + i.lineTaxPaise, 0);
  const grandTotalPaise = subTotalPaise + taxPaise;

  const year = new Date().getFullYear();
  const seq = await getNextSequence(`order_${year}`);
  const orderNo = `ORD-${year}-${String(seq).padStart(4, '0')}`;

  const order = await SalesOrder.create({
    orderNo,
    partyId: party._id,
    godownId: godown._id,
    channel: 'wholesale',
    items,
    subTotalPaise,
    taxPaise,
    grandTotalPaise,
    status: 'draft',
    notes: body.notes || '',
    createdBy: userId,
  });

  return getOrder(order._id.toString());
}

export async function listOrders(q) {
  const { page, limit, skip } = paginate(q.page, q.limit);
  const filter = {};
  if (q.status) filter.status = q.status;
  if (q.partyId) filter.partyId = q.partyId;
  if (q.from || q.to) {
    filter.createdAt = {};
    if (q.from) filter.createdAt.$gte = new Date(q.from);
    if (q.to) filter.createdAt.$lte = new Date(q.to);
  }
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), 'i');
    filter.$or = [{ orderNo: rx }];
  }

  const [items, total] = await Promise.all([
    SalesOrder.find(filter)
      .populate('partyId', 'name phone type email') // 👈 ADDED EMAIL
      .populate('godownId', 'name')
      .sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    SalesOrder.countDocuments(filter),
  ]);
  return { items: items.map(pub), pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } };
}

export async function getOrder(id) {
  const o = await SalesOrder.findById(id)
    .populate('partyId', 'name phone type gstin email') // 👈 ADDED EMAIL
    .populate('godownId', 'name')
    .lean();
  if (!o) throw httpError(404, 'Order not found');
  return pub(o);
}

export async function confirmOrder(id, userId) {
  const order = await SalesOrder.findById(id);
  if (!order) throw httpError(404, 'Order not found');
  if (order.status !== 'draft') throw httpError(400, 'Only draft orders can be confirmed');

  const stockItems = order.items.map((i) => ({
    productId: i.productId,
    godownId: order.godownId,
    qty: i.qty,
  }));

  try {
    await stockService.reserveStock({ orderId: order._id, items: stockItems }, userId);
  } catch (err) {
    throw httpError(400, err.message || 'Stock reservation failed');
  }

  order.status = 'confirmed';
  order.confirmedAt = new Date();
  await order.save();

  return getOrder(id);
}

export async function packOrder(id, userId) {
  const order = await SalesOrder.findById(id);
  if (!order) throw httpError(404, 'Order not found');
  if (order.status !== 'confirmed') throw httpError(400, 'Order must be confirmed before packing');

  order.status = 'packed';
  order.packingMeta = { packedBy: userId, packedAt: new Date() };
  await order.save();
  return getOrder(id);
}

export async function dispatchOrder(id, userId) {
  const order = await SalesOrder.findById(id);
  if (!order) throw httpError(404, 'Order not found');
  if (order.status !== 'packed') throw httpError(400, 'Order must be packed before dispatch');

  await stockService.consumeStock({ orderId: order._id }, userId);

  order.status = 'dispatched';
  const existingCourier = order.dispatchMeta?.courier || {};

  order.dispatchMeta = {
    dispatchedBy: userId,
    dispatchedAt: new Date(),
    courier: {
      provider: existingCourier.provider || 'manual',
      awb: existingCourier.awb || null,
      trackingUrl: existingCourier.trackingUrl || null,
      shipmentId: existingCourier.shipmentId || null
    }
  };

  await order.save();

  const populatedOrder = await getOrder(id);
  
  // Trigger Email
  emailService.sendOrderDispatchEmail(populatedOrder).catch(err => console.log('Email Dispatch Msg failed:', err));
  
  return populatedOrder;
}

export async function deliverOrder(id) {
  const order = await SalesOrder.findById(id);
  if (!order) throw httpError(404, 'Order not found');
  if (order.status !== 'dispatched') throw httpError(400, 'Order must be dispatched before delivering');

  order.status = 'delivered';
  await order.save();
  return getOrder(id);
}

export async function cancelOrder(id) {
  const order = await SalesOrder.findById(id);
  if (!order) throw httpError(404, 'Order not found');
  if (['dispatched', 'delivered', 'cancelled'].includes(order.status)) {
    throw httpError(400, `Cannot cancel an order that is ${order.status}`);
  }

  if (['confirmed', 'packed'].includes(order.status)) {
    await stockService.releaseStock({ orderId: order._id });
  }

  order.status = 'cancelled';
  order.cancelledAt = new Date();
  await order.save();
  return getOrder(id);
}