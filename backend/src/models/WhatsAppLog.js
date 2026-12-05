import mongoose from 'mongoose';

const whatsappLogSchema = new mongoose.Schema({
  to: { type: String, required: true },
  message: { type: String, required: true },
  status: { type: String, enum: ['sent', 'failed'], required: true },
  error: { type: String, default: null },
  template: { type: String, default: 'custom' }, // e.g., 'order_confirm', 'dispatch'
}, { timestamps: true });

whatsappLogSchema.index({ createdAt: -1 });

export default mongoose.model('WhatsAppLog', whatsappLogSchema);