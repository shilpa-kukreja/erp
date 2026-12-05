import asyncHandler from '../../utils/asyncHandler.js';
import * as svc from './tally.service.js';

export const exportSales = asyncHandler(async (req, res) => {
  const { from, to, format = 'csv' } = req.query;
  if (!from || !to) return res.status(400).send('Date range required');

  const result = await svc.generateSalesExport(from, to, format);
  res.setHeader('Content-Type', result.mime);
  res.setHeader('Content-Disposition', `attachment; filename="Sales_Export_${from}_to_${to}.${result.ext}"`);
  res.send(result.data);
});

export const exportPurchase = asyncHandler(async (req, res) => {
  const { from, to, format = 'csv' } = req.query;
  if (!from || !to) return res.status(400).send('Date range required');

  const result = await svc.generatePurchaseExport(from, to, format);
  res.setHeader('Content-Type', result.mime);
  res.setHeader('Content-Disposition', `attachment; filename="Purchase_Export_${from}_to_${to}.${result.ext}"`);
  res.send(result.data);
});


export const exportProducts = asyncHandler(async (req, res) => {
  const { format = 'csv' } = req.query;
  const result = await svc.generateProductExport(format);
  res.setHeader('Content-Type', result.mime);
  res.setHeader('Content-Disposition', `attachment; filename="Masters_Products.${result.ext}"`);
  res.send(result.data);
});

export const exportParties = asyncHandler(async (req, res) => {
  const { format = 'csv' } = req.query;
  const result = await svc.generatePartyExport(format);
  res.setHeader('Content-Type', result.mime);
  res.setHeader('Content-Disposition', `attachment; filename="Masters_Parties.${result.ext}"`);
  res.send(result.data);
});

export const exportStock = asyncHandler(async (req, res) => {
  const { format = 'csv' } = req.query;
  const result = await svc.generateStockExport(format);
  res.setHeader('Content-Type', result.mime);
  res.setHeader('Content-Disposition', `attachment; filename="Stock_Summary.${result.ext}"`);
  res.send(result.data);
});