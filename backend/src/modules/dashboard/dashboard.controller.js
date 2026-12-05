import asyncHandler from '../../utils/asyncHandler.js';
import * as svc from './dashboard.service.js';

export const getStats = asyncHandler(async (req, res) => {
  const data = await svc.getDashboardStats();
  res.json({ success: true, data });
});