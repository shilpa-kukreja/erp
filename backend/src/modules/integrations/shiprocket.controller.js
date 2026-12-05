import asyncHandler from '../../utils/asyncHandler.js';
import * as svc from './shiprocket.service.js';

export const createShipment = asyncHandler(async (req, res) => {
  const result = await svc.createShipmentForOrder(req.params.id);
  res.json({ success: true, data: result });
});