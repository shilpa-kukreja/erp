import asyncHandler from '../../utils/asyncHandler.js';
import * as svc from './ai.service.js';

export const chatWithAI = asyncHandler(async (req, res) => {
  const { question } = req.body;
  if (!question) return res.status(400).json({ success: false, message: 'Question is required' });

  const answer = await svc.askERP(question);
  res.json({ success: true, data: { answer } });
});