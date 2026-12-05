import asyncHandler from '../../utils/asyncHandler.js';
import * as svc from './reports.service.js';

export const getProfit = asyncHandler(async (req, res) => {
  const data = await svc.getProfitReport();
  res.json({ success: true, data });
});

export const getDealerSales = asyncHandler(async (req, res) => {
  const data = await svc.getDealerSalesReport();
  res.json({ success: true, data });
});