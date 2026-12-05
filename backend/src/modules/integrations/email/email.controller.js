import asyncHandler from '../../../utils/asyncHandler.js';
import EmailLog from '../../../models/EmailLog.js';

export const getLogs = asyncHandler(async (req, res) => {
  const logs = await EmailLog.find().sort({ createdAt: -1 }).limit(50);
  res.json({ success: true, data: logs });
});