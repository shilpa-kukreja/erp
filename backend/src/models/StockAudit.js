import mongoose from 'mongoose';

const auditItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  productName: { type: String, required: true },
  productSku: { type: String, required: true },
  unitSymbol: { type: String },
  systemQty: { type: Number, required: true },  // What the ERP thinks we have
  countedQty: { type: Number, default: 0 },     // What the staff physically scanned
}, { _id: false });

const stockAuditSchema = new mongoose.Schema({
  auditNo: { type: String, required: true, unique: true },
  godownId: { type: mongoose.Schema.Types.ObjectId, ref: 'Godown', required: true },
  godownName: { type: String, required: true },
  status: { type: String, enum: ['open', 'review', 'completed'], default: 'open' },
  items: { type: [auditItemSchema], default: [] },
  notes: { type: String, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  completedAt: { type: Date, default: null },
}, { timestamps: true, strict: true, versionKey: false });

stockAuditSchema.index({ status: 1, createdAt: -1 });

const StockAudit = mongoose.model('StockAudit', stockAuditSchema);
export default StockAudit;