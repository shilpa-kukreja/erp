import asyncHandler from '../../utils/asyncHandler.js';
import * as svc from './reorder.service.js';

export const triggerAlerts = asyncHandler(async (req, res) => {
  const result = await svc.checkAndSendReorderAlerts();
  res.json({ success: true, data: result });
});