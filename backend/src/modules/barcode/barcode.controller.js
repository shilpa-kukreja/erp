import bwipjs from 'bwip-js';
import asyncHandler from '../../utils/asyncHandler.js';

export const generateCode128 = asyncHandler(async (req, res) => {
  const text = req.params.text;
  if (!text) return res.status(400).send('No text provided');

  try {
    const png = await bwipjs.toBuffer({
      bcid: 'code128',
      text: text,
      scale: 3,
      height: 10,
      includetext: true,
      textxalign: 'center',
    });
    
    res.set('Content-Type', 'image/png');
    res.send(png);
  } catch (err) {
    res.status(500).send('Error generating barcode');
  }
});