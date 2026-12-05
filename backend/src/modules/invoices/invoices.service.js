import mongoose from 'mongoose';
import Invoice from '../../models/Invoice.js';
import SalesOrder from '../../models/SalesOrder.js';
import Party from '../../models/Party.js';
import Product from '../../models/Product.js';
import { getNextSequence } from '../../models/Counter.js';
import env from '../../config/env.js';

function httpError(status, message) { const e = new Error(message); e.status = status; return e; }

export async function generateInvoiceFromOrder(orderId, userId) {
  const order = await SalesOrder.findById(orderId).populate('partyId').lean();
  if (!order) throw httpError(404, 'Order not found');
  
  if (!['confirmed', 'packed', 'dispatched', 'delivered'].includes(order.status)) {
    throw httpError(400, 'Only confirmed or dispatched orders can be invoiced');
  }

  const existing = await Invoice.findOne({ orderId }).lean();
  if (existing) throw httpError(409, 'Invoice already generated for this order');

  const party = order.partyId;
  
  // Determine intra-state vs inter-state (default to business state from env)
  const businessState = (env.BUSINESS_STATE || 'Maharashtra').toLowerCase();
  const partyState = (party.address?.state || '').toLowerCase();
  const isInterState = partyState !== '' && partyState !== businessState;

  // Calculate taxes
  let totalTax = 0;
  const invoiceItems = [];

  for (const item of order.items) {
    // Fetch HSN from product master (as it might not be in order snapshot)
    const prod = await Product.findById(item.productId).select('hsnCode').lean();
    
    totalTax += item.lineTaxPaise;
    invoiceItems.push({
      productId: item.productId,
      name: item.name,
      sku: item.sku,
      hsnCode: prod?.hsnCode || '',
      unitSymbol: item.unitSymbol,
      qty: item.qty,
      unitPricePaise: item.unitPricePaise,
      taxRate: item.taxRate,
      lineSubtotalPaise: item.lineSubtotalPaise,
      lineTaxPaise: item.lineTaxPaise,
      lineTotalPaise: item.lineTotalPaise,
    });
  }

  const taxBreakdown = { cgstPaise: 0, sgstPaise: 0, igstPaise: 0 };
  if (isInterState) {
    taxBreakdown.igstPaise = totalTax;
  } else {
    taxBreakdown.cgstPaise = Math.round(totalTax / 2);
    taxBreakdown.sgstPaise = totalTax - taxBreakdown.cgstPaise; // Handle odd paise
  }

  const year = new Date().getFullYear();
  const seq = await getNextSequence(`invoice_${year}`);
  const invoiceNo = `INV-${year}-${String(seq).padStart(4, '0')}`;

  const invoice = await Invoice.create({
    invoiceNo,
    orderId,
    partyId: party._id,
    items: invoiceItems,
      paidPaise: 0,          // 👈 Add this
    status: 'issued',
    subTotalPaise: order.subTotalPaise,
    taxPaise: order.taxPaise,
    grandTotalPaise: order.grandTotalPaise,
    isInterState,
    taxBreakdown,
     placeOfSupply: party.address?.state || env.BUSINESS_STATE || 'Maharashtra',
    businessSnapshot: {
      name: 'My ERP Company', // Replace with actual settings later
      gstin: '27AAAAA0000A1Z5', // Replace with actual settings later
      address: '123 Business Park, Mumbai',
      phone: '9876543210',
    },
    partySnapshot: {
      name: party.name,
      gstin: party.gstin || '',
      address: `${party.address?.line1 || ''}, ${party.address?.city || ''}, ${party.address?.state || ''}`.trim(),
      phone: party.phone || '',
    },
    dueDate: new Date(Date.now() + (party.creditDays || 0) * 86400000),
    createdBy: userId,
  });

  return invoice;
}

export async function listInvoices(q) {
  const page = Math.max(1, parseInt(q.page, 10) || 1);
  const limit = Math.min(100, parseInt(q.limit, 10) || 20);
  
  const filter = {};
  if (q.partyId) filter.partyId = q.partyId;
  if (q.status) filter.status = q.status;

  const [items, total] = await Promise.all([
    Invoice.find(filter).populate('partyId', 'name').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Invoice.countDocuments(filter),
  ]);
  return { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } };
}

export async function getInvoice(id) {
  const inv = await Invoice.findById(id).populate('partyId', 'name').lean();
  if (!inv) throw httpError(404, 'Invoice not found');
  return inv;
}