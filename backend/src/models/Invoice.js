import mongoose from 'mongoose';

const invoiceItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  name: { type: String, required: true },
  sku: { type: String, required: true },
  hsnCode: { type: String, default: '' },
  unitSymbol: { type: String },
  qty: { type: Number, required: true },
  unitPricePaise: { type: Number, required: true },
  taxRate: { type: Number, required: true },
  lineSubtotalPaise: { type: Number, required: true },
  lineTaxPaise: { type: Number, required: true },
  lineTotalPaise: { type: Number, required: true },
}, { _id: false });

const invoiceSchema = new mongoose.Schema({
  invoiceNo: { type: String, required: true, unique: true },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'SalesOrder', required: true },
  partyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Party', required: true },
  items: { type: [invoiceItemSchema], required: true },
  
  subTotalPaise: { type: Number, required: true },
  taxPaise: { type: Number, required: true },
  grandTotalPaise: { type: Number, required: true },
  ewayBillNo: { type: String, default: '', trim: true },
  vehicleNo: { type: String, default: '', trim: true },
  
  isInterState: { type: Boolean, default: false },
  taxBreakdown: {
    cgstPaise: { type: Number, default: 0 },
    sgstPaise: { type: Number, default: 0 },
    igstPaise: { type: Number, default: 0 },
  },
  placeOfSupply: { type: String, default: '' },
  
  paidPaise: { type: Number, default: 0, min: 0 },
  status: { type: String, enum: ['issued', 'partially_paid', 'paid', 'cancelled'], default: 'issued' },
  
  // Snapshots (so invoice never changes if master data changes)
  businessSnapshot: {
    name: { type: String, required: true },
    gstin: { type: String, default: '' },
    address: { type: String, default: '' },
    phone: { type: String, default: '' },
  },
  partySnapshot: {
    name: { type: String, required: true },
    gstin: { type: String, default: '' },
    address: { type: String, default: '' },
    phone: { type: String, default: '' },
  },
  
  issuedAt: { type: Date, default: Date.now },
  dueDate: { type: Date, default: null },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true, strict: true, versionKey: false });

invoiceSchema.index({ partyId: 1, status: 1 });
invoiceSchema.index({ orderId: 1 }, { unique: true }); // One invoice per order
invoiceSchema.index({ invoiceNo: 1 }, { unique: true });

const Invoice = mongoose.model('Invoice', invoiceSchema);
export default Invoice;