import mongoose from 'mongoose';

const webhookEventSchema = new mongoose.Schema({
  provider: { type: String, required: true, default: 'shopify' },
  eventId: { type: String, required: true }, // e.g., Shopify Order ID
  topic: { type: String, required: true },   // e.g., 'orders/create'
  status: { type: String, enum: ['success', 'failed'], required: true },
  error: { type: String, default: null },
  payload: { type: mongoose.Schema.Types.Mixed },
}, { timestamps: true });

webhookEventSchema.index({ eventId: 1 });
webhookEventSchema.index({ createdAt: -1 });

export default mongoose.model('WebhookEvent', webhookEventSchema);