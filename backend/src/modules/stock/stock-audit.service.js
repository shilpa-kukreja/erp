import mongoose from 'mongoose';
import StockAudit from '../../models/StockAudit.js';
import StockBalance from '../../models/StockBalance.js';
import StockLedger from '../../models/StockLedger.js';
import Product from '../../models/Product.js';
import Godown from '../../models/Godown.js';
import { getNextSequence } from '../../models/Counter.js';

function httpError(status, message) { const e = new Error(message); e.status = status; return e; }

export async function startAudit(godownId, userId) {
  const godown = await Godown.findById(godownId).lean();
  if (!godown) throw httpError(404, 'Godown not found');

  // Fetch all stock currently in this godown
  const balances = await StockBalance.find({ godownId, physicalQty: { $gt: 0 } })
    .populate({ path: 'productId', select: 'name sku unit', populate: { path: 'unit', select: 'symbol' } })
    .lean();

  if (balances.length === 0) throw httpError(400, 'No stock found in this godown to audit.');

  const items = balances.map(b => ({
    productId: b.productId._id,
    productName: b.productId.name,
    productSku: b.productId.sku,
    unitSymbol: b.productId.unit?.symbol || 'pc',
    systemQty: b.physicalQty,
    countedQty: 0,
  }));

  const year = new Date().getFullYear();
  const seq = await getNextSequence(`stock_audit_${year}`);
  const auditNo = `AUD-${year}-${String(seq).padStart(4, '0')}`;

  const audit = await StockAudit.create({
    auditNo, godownId, godownName: godown.name, items, createdBy: userId
  });

  return audit;
}

export async function updateCountedQty(auditId, productId, countedQty) {
  const audit = await StockAudit.findById(auditId);
  if (!audit) throw httpError(404, 'Audit not found');
  if (audit.status !== 'open') throw httpError(400, 'Audit is already completed');

  const item = audit.items.find(i => i.productId.toString() === productId);
  if (!item) throw httpError(404, 'Product not found in this audit');

  item.countedQty = countedQty;
  await audit.save();
  return audit;
}

export async function completeAudit(auditId, userId) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      const audit = await StockAudit.findById(auditId).session(session);
      if (!audit) throw httpError(404, 'Audit not found');
      if (audit.status !== 'open') throw httpError(400, 'Audit already processed');

      for (const item of audit.items) {
        const diff = item.countedQty - item.systemQty;
        
        if (diff !== 0) {
          // 1. Update StockBalance
          const updated = await StockBalance.findOneAndUpdate(
            { productId: item.productId, godownId: audit.godownId },
            { $inc: { physicalQty: diff } },
            { new: true, session }
          );
          if (!updated || updated.physicalQty < 0) {
            throw httpError(400, `Adjustment for ${item.productName} would make stock negative.`);
          }

          // 2. Create StockLedger Entry
          await StockLedger.create([{
            productId: item.productId,
            godownId: audit.godownId,
            qtyChange: diff,
            qtyBefore: updated.physicalQty - diff,
            qtyAfter: updated.physicalQty,
            reason: 'adjustment',
            refType: 'manual',
            refId: audit._id,
            note: `Stock Audit ${audit.auditNo} (System: ${item.systemQty}, Counted: ${item.countedQty})`,
            userId,
          }], { session });
        }
      }

      audit.status = 'completed';
      audit.completedAt = new Date();
      await audit.save({ session });
      result = audit;
    });
    return result;
  } finally {
    await session.endSession();
  }
}

export async function listAudits() {
  return StockAudit.find().sort({ createdAt: -1 }).limit(50).lean();
}

export async function getAudit(id) {
  const a = await StockAudit.findById(id).lean();
  if (!a) throw httpError(404, 'Audit not found');
  return a;
}