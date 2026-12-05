import mongoose from 'mongoose';

const allocationSchema = new mongoose.Schema({
  invoiceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Invoice', required: true },
  amountPaise: { type: Number, required: true, min: 0, validate: { validator: Number.isInteger, message: 'must be integer paise' } },
}, { _id: false });

const customerPaymentSchema = new mongoose.Schema({
  paymentNo: { type: String, required: true, unique: true, trim: true },
  partyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Party', required: true },
  amountPaise: { type: Number, required: true, min: 0, validate: { validator: Number.isInteger, message: 'must be integer paise' } },
  mode: { type: String, enum: ['cash', 'upi', 'bank', 'cheque', 'card'], required: true },
  referenceNo: { type: String, default: '', trim: true },
  paidAt: { type: Date, required: true },
  allocations: { type: [allocationSchema], default: [] },
  notes: { type: String, default: '', trim: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true, strict: true, versionKey: false });

customerPaymentSchema.index({ partyId: 1 });
customerPaymentSchema.index({ paymentNo: 1 }, { unique: true });

const CustomerPayment = mongoose.model('CustomerPayment', customerPaymentSchema);
export default CustomerPayment;