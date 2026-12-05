import mongoose from 'mongoose';

const emailLogSchema = new mongoose.Schema({
  to: { type: String, required: true },
  subject: { type: String, required: true },
  status: { type: String, enum: ['sent', 'failed'], required: true },
  error: { type: String, default: null },
  template: { type: String, default: 'custom' },
}, { timestamps: true });

emailLogSchema.index({ createdAt: -1 });

export default mongoose.model('EmailLog', emailLogSchema);