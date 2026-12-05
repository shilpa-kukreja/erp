import mongoose from 'mongoose';
import CustomerPayment from '../../models/CustomerPayment.js';
import Invoice from '../../models/Invoice.js';
import Party from '../../models/Party.js';
import { getNextSequence } from '../../models/Counter.js';

function httpError(status, message) { const e = new Error(message); e.status = status; return e; }
function paginate(pageStr, limitStr) {
  const page = Math.max(1, parseInt(pageStr, 10) || 1);
  const limit = Math.min(200, Math.max(1, parseInt(limitStr, 10) || 20));
  return { page, limit, skip: (page - 1) * limit };
}

export async function recordPayment(body, userId) {
  const session = await mongoose.startSession();
  try {
    let resultPaymentId;
    
    await session.withTransaction(async () => {
      const party = await Party.findById(body.partyId).session(session).lean();
      if (!party) throw httpError(404, 'Party not found');

      let remainingAmount = body.amountPaise;
      const finalAllocations = [];

      // 1. Manual Allocations (if provided)
      if (body.allocations && body.allocations.length > 0) {
        for (const alloc of body.allocations) {
          if (remainingAmount < alloc.amountPaise) {
            throw httpError(400, 'Total allocation exceeds payment amount');
          }

          const inv = await Invoice.findById(alloc.invoiceId).session(session);
          if (!inv) throw httpError(404, `Invoice ${alloc.invoiceId} not found`);
          if (inv.partyId.toString() !== body.partyId) throw httpError(400, 'Invoice does not belong to this party');
          if (inv.status === 'cancelled') throw httpError(400, 'Cannot allocate to a cancelled invoice');

          const due = inv.grandTotalPaise - inv.paidPaise;
          if (alloc.amountPaise > due) {
            throw httpError(400, `Allocation exceeds due amount for invoice ${inv.invoiceNo}. Due: ${due / 100}`);
          }

          inv.paidPaise += alloc.amountPaise;
          inv.status = inv.paidPaise >= inv.grandTotalPaise ? 'paid' : 'partially_paid';
          await inv.save({ session });

          finalAllocations.push({ invoiceId: inv._id, amountPaise: alloc.amountPaise });
          remainingAmount -= alloc.amountPaise;
        }
      }

      // 2. FIFO Auto-Allocation for remaining amount
      if (remainingAmount > 0) {
        const openInvoices = await Invoice.find({
          partyId: body.partyId,
          status: { $in: ['issued', 'partially_paid'] },
        }).sort({ issuedAt: 1 }).session(session);

        for (const inv of openInvoices) {
          if (remainingAmount <= 0) break;
          const due = inv.grandTotalPaise - inv.paidPaise;
          if (due <= 0) continue;

          const allocAmount = Math.min(remainingAmount, due);
          inv.paidPaise += allocAmount;
          inv.status = inv.paidPaise >= inv.grandTotalPaise ? 'paid' : 'partially_paid';
          await inv.save({ session });

          finalAllocations.push({ invoiceId: inv._id, amountPaise: allocAmount });
          remainingAmount -= allocAmount;
        }
      }

      // remainingAmount > 0 is treated as an advance (unallocated)

      const year = new Date().getFullYear();
      const seq = await getNextSequence(`customer_payment_${year}`);
      const paymentNo = `PAY-${year}-${String(seq).padStart(4, '0')}`;

      const payment = await CustomerPayment.create([{
        paymentNo,
        partyId: body.partyId,
        amountPaise: body.amountPaise,
        mode: body.mode,
        referenceNo: body.referenceNo || '',
        paidAt: new Date(body.paidAt),
        notes: body.notes || '',
        allocations: finalAllocations,
        createdBy: userId,
      }], { session });

      resultPaymentId = payment[0]._id;
    });

    return getPayment(resultPaymentId.toString());
  } finally {
    await session.endSession();
  }
}

export async function getPayment(id) {
  const p = await CustomerPayment.findById(id)
    .populate('partyId', 'name phone type')
    .populate('allocations.invoiceId', 'invoiceNo')
    .lean();
  if (!p) throw httpError(404, 'Payment not found');
  return p;
}

export async function listPayments(q) {
  const { page, limit, skip } = paginate(q.page, q.limit);
  const filter = {};
  if (q.partyId) filter.partyId = q.partyId;

  const [items, total] = await Promise.all([
    CustomerPayment.find(filter)
      .populate('partyId', 'name')
      .sort({ paidAt: -1 }).skip(skip).limit(limit).lean(),
    CustomerPayment.countDocuments(filter),
  ]);
  return { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } };
}

export async function getAgingSummary() {
  const openInvoices = await Invoice.find({ status: { $in: ['issued', 'partially_paid'] } })
    .populate('partyId', 'name')
    .lean();

  const now = new Date();
  const partyMap = {};

  for (const inv of openInvoices) {
    const due = inv.grandTotalPaise - inv.paidPaise;
    
    // 👇 FIX: Skip fully paid invoices BEFORE creating the row
    if (due <= 0) continue; 

    const partyIdStr = inv.partyId._id.toString();
    if (!partyMap[partyIdStr]) {
      partyMap[partyIdStr] = {
        partyId: partyIdStr,
        partyName: inv.partyId.name,
        d30: 0, d60: 0, d90: 0, d90plus: 0, total: 0
      };
    }

    const ageDays = Math.floor((now - new Date(inv.issuedAt)) / 86400000);
    const record = partyMap[partyIdStr];

    if (ageDays <= 30) record.d30 += due;
    else if (ageDays <= 60) record.d60 += due;
    else if (ageDays <= 90) record.d90 += due;
    else record.d90plus += due;

    record.total += due;
  }

  return Object.values(partyMap).sort((a, b) => b.total - a.total);
}

export async function getPartyLedger(partyId) {
  const party = await Party.findById(partyId).lean();
  if (!party) throw httpError(404, 'Party not found');

  const invoices = await Invoice.find({ partyId }).sort({ issuedAt: -1 }).lean();
  
  const now = new Date();
  const ledger = invoices.map(inv => {
    const due = inv.grandTotalPaise - inv.paidPaise;
    const ageDays = Math.floor((now - new Date(inv.issuedAt)) / 86400000);
    return {
      id: inv._id,
      invoiceNo: inv.invoiceNo,
      issuedAt: inv.issuedAt,
      grandTotalPaise: inv.grandTotalPaise,
      paidPaise: inv.paidPaise,
      balancePaise: due,
      status: inv.status,
      ageDays: due > 0 ? ageDays : 0,
    };
  });

  return { party, invoices: ledger };
}