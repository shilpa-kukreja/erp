import asyncHandler from '../../utils/asyncHandler.js';
import WebhookEvent from '../../models/WebhookEvent.js';

export const getLogs = asyncHandler(async (req, res) => {
  const logs = await WebhookEvent.find({ provider: 'shopify' }).sort({ createdAt: -1 }).limit(50);
  res.json({ success: true, data: logs });
});