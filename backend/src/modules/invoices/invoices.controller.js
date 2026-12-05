import asyncHandler from '../../utils/asyncHandler.js';
import { writeAudit } from '../../middleware/audit.js';
import * as svc from './invoices.service.js';
import PDFDocument from 'pdfkit';

// Helper: Convert Paise to Words (Indian Numbering System)
function numberToWords(num) {
  const a = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  if ((num = num.toString()).length > 9) return 'Overflow';
  const n = ('000000000' + num).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
  if (!n) return '';
  let str = '';
  str += (n[1] != 0) ? (a[Number(n[1])] || b[n[1][0]] + ' ' + a[n[1][1]]) + 'Crore ' : '';
  str += (n[2] != 0) ? (a[Number(n[2])] || b[n[2][0]] + ' ' + a[n[2][1]]) + 'Lakh ' : '';
  str += (n[3] != 0) ? (a[Number(n[3])] || b[n[3][0]] + ' ' + a[n[3][1]]) + 'Thousand ' : '';
  str += (n[4] != 0) ? (a[Number(n[4])] || b[n[4][0]] + ' ' + a[n[4][1]]) + 'Hundred ' : '';
  str += (n[5] != 0) ? ((str != '') ? 'and ' : '') + (a[Number(n[5])] || b[n[5][0]] + ' ' + a[n[5][1]]) : '';
  return str.trim();
}

function getAmountInWords(paise) {
  const rupees = Math.floor(paise / 100);
  const paiseRem = paise % 100;
  let words = `Rupees ${numberToWords(rupees)}`;
  if (paiseRem > 0) {
    words += ` and ${numberToWords(paiseRem)} Paise`;
  }
  return words + ' Only';
}

export const create = asyncHandler(async (req, res) => {
  const invoice = await svc.generateInvoiceFromOrder(req.body.orderId, req.user._id);
  await writeAudit(req, { action: 'invoice.create', entity: 'Invoice', entityId: invoice._id, after: { invoiceNo: invoice.invoiceNo } });
  res.status(201).json({ success: true, data: { invoice } });
});

export const list = asyncHandler(async (req, res) => {
  const result = await svc.listInvoices(req.query);
  res.json({ success: true, data: result });
});

export const getOne = asyncHandler(async (req, res) => {
  const invoice = await svc.getInvoice(req.params.id);
  res.json({ success: true, data: { invoice } });
});

// ===== GENERATE PREMIUM PDF =====
// ===== GENERATE PREMIUM PDF WITH LETTERHEAD =====
export const downloadPdf = asyncHandler(async (req, res) => {
  const inv = await svc.getInvoice(req.params.id);

  const doc = new PDFDocument({ margin: 40, size: 'A4' });
  
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${inv.invoiceNo}.pdf"`);
  doc.pipe(res);

  const pageWidth = 595.28;
  const rightAlign = 555.28;

  // ==========================================
  // 1. COMPANY LETTERHEAD (Premium Header)
  // ==========================================
  
  // Top Accent Bar (Indigo)
  doc.rect(0, 0, pageWidth, 8).fill('#4f46e5'); 
  
  // Light Gray Background for Letterhead
  doc.rect(0, 8, pageWidth, 110).fill('#f8fafc');

  // Logo Box (Indigo Square with Initial)
  doc.rect(40, 30, 45, 45).fill('#4f46e5');
  doc.fillColor('#ffffff').fontSize(24).font('Helvetica-Bold').text(inv.businessSnapshot.name[0] || 'B', 40, 40, { width: 45, align: 'center' });

  // Company Name & Tagline
  doc.fillColor('#18181b').fontSize(18).font('Helvetica-Bold').text(inv.businessSnapshot.name, 100, 32);
  doc.fillColor('#4f46e5').fontSize(9).font('Helvetica-Oblique').text('Manufacturing & Wholesale', 100, 54);

  // Company Address & GSTIN
  doc.fillColor('#71717a').fontSize(8).font('Helvetica');
  doc.text(`GSTIN: ${inv.businessSnapshot.gstin}`, 100, 68);
  doc.text(inv.businessSnapshot.address, 100, 80, { width: 250 });
  doc.text(`Phone: ${inv.businessSnapshot.phone}`, 100, 92);

  // Right side: Tax Invoice Title & Invoice No
  doc.fillColor('#18181b').fontSize(16).font('Helvetica-Bold').text('TAX INVOICE', 350, 32, { align: 'right', width: 205 });
  doc.fillColor('#71717a').fontSize(9).font('Helvetica');
  doc.text(`Invoice No: ${inv.invoiceNo}`, 350, 54, { align: 'right', width: 205 });
  doc.text(`Date: ${new Date(inv.issuedAt).toLocaleDateString('en-IN')}`, 350, 66, { align: 'right', width: 205 });
  doc.text(`Place of Supply: ${inv.placeOfSupply || 'N/A'}`, 350, 78, { align: 'right', width: 205 });
    // Inside downloadPdf, after Place of Supply
  if (inv.ewayBillNo) {
    doc.text(`E-Way Bill No: ${inv.ewayBillNo}`, 350, 98, { align: 'right', width: 205 });
    doc.text(`Vehicle No: ${inv.vehicleNo || 'N/A'}`, 350, 110, { align: 'right', width: 205 });
  }

  // ==========================================
  // 2. BILL TO SECTION
  // ==========================================
  
  const billY = 140;
  doc.fontSize(9).font('Helvetica-Bold').fillColor('#a1a1aa').text('BILLED TO', 40, billY);
  doc.fontSize(11).font('Helvetica-Bold').fillColor('#18181b').text(inv.partySnapshot.name, 40, billY + 12);
  
  let partyMetaY = billY + 26;
  doc.fontSize(9).font('Helvetica').fillColor('#71717a');
  if (inv.partySnapshot.gstin) {
    doc.text(`GSTIN: ${inv.partySnapshot.gstin}`, 40, partyMetaY);
    partyMetaY += 12;
  }
  doc.text(inv.partySnapshot.address, 40, partyMetaY, { width: 250 });
  if (inv.partySnapshot.phone) {
    doc.text(`Phone: ${inv.partySnapshot.phone}`, 40, partyMetaY + 12);
  }

  // ==========================================
  // 3. ITEMS TABLE
  // ==========================================
  
  const tableTop = 210;
  
  // Table Header
  doc.rect(40, tableTop, 515, 20).fill('#f4f4f5');
  doc.fillColor('#18181b').fontSize(8).font('Helvetica-Bold');
  doc.text('#', 45, tableTop + 6);
  doc.text('ITEM', 65, tableTop + 6);
  doc.text('HSN', 260, tableTop + 6);
  doc.text('QTY', 320, tableTop + 6, { width: 50, align: 'right' });
  doc.text('RATE', 380, tableTop + 6, { width: 50, align: 'right' });
  doc.text('TAX', 440, tableTop + 6, { width: 40, align: 'right' });
  doc.text('TOTAL', 490, tableTop + 6, { width: 65, align: 'right' });

  let y = tableTop + 25;
  doc.font('Helvetica').fontSize(9).fillColor('#3f3f46');
  
  inv.items.forEach((item, index) => {
    doc.moveTo(40, y + 15).lineTo(rightAlign, y + 15).lineWidth(0.5).strokeColor('#f4f4f5').stroke();
    
    doc.text(String(index + 1), 45, y);
    doc.font('Helvetica-Bold').text(item.name, 65, y, { width: 190 });
    doc.font('Helvetica').text(item.hsnCode || '—', 260, y);
    doc.text(`${item.qty} ${item.unitSymbol || ''}`, 320, y, { width: 50, align: 'right' });
    doc.text(`Rs. ${(item.unitPricePaise / 100).toFixed(2)}`, 380, y, { width: 50, align: 'right' });
    doc.text(`${item.taxRate}%`, 440, y, { width: 40, align: 'right' });
    doc.font('Helvetica-Bold').text(`Rs. ${(item.lineTotalPaise / 100).toFixed(2)}`, 490, y, { width: 65, align: 'right' });
    
    y += 20;
  });

  // ==========================================
  // 4. HSN SUMMARY (MANDATORY FOR GST)
  // ==========================================
  y += 20;
  doc.fontSize(9).font('Helvetica-Bold').fillColor('#18181b').text('HSN-wise Tax Summary', 40, y);
  y += 15;
  
  doc.rect(40, y, 515, 18).fill('#f4f4f5');
  doc.fillColor('#18181b').fontSize(8).font('Helvetica-Bold');
  doc.text('HSN', 45, y + 5);
  doc.text('TAXABLE VALUE', 120, y + 5, { width: 90, align: 'right' });
  if (!inv.isInterState) {
    doc.text('CGST', 230, y + 5, { width: 70, align: 'right' });
    doc.text('SGST', 320, y + 5, { width: 70, align: 'right' });
  } else {
    doc.text('IGST', 230, y + 5, { width: 120, align: 'right' });
  }
  doc.text('TOTAL TAX', 420, y + 5, { width: 125, align: 'right' });
  
  y += 20;
  doc.font('Helvetica').fontSize(9).fillColor('#3f3f46');

  const hsnMap = {};
  inv.items.forEach(item => {
    const key = `${item.hsnCode || 'N/A'}-${item.taxRate}`;
    if (!hsnMap[key]) {
      hsnMap[key] = { hsn: item.hsnCode || 'N/A', taxable: 0, cgst: 0, sgst: 0, igst: 0, totalTax: 0 };
    }
    hsnMap[key].taxable += item.lineSubtotalPaise;
    hsnMap[key].totalTax += item.lineTaxPaise;
    if (inv.isInterState) {
      hsnMap[key].igst += item.lineTaxPaise;
    } else {
      const half = Math.round(item.lineTaxPaise / 2);
      hsnMap[key].cgst += half;
      hsnMap[key].sgst += (item.lineTaxPaise - half);
    }
  });

  Object.values(hsnMap).forEach(h => {
    doc.moveTo(40, y + 15).lineTo(rightAlign, y + 15).lineWidth(0.5).strokeColor('#f4f4f5').stroke();
    doc.text(h.hsn, 45, y);
    doc.text(`Rs. ${(h.taxable / 100).toFixed(2)}`, 120, y, { width: 90, align: 'right' });
    if (!inv.isInterState) {
      doc.text(`Rs. ${(h.cgst / 100).toFixed(2)}`, 230, y, { width: 70, align: 'right' });
      doc.text(`Rs. ${(h.sgst / 100).toFixed(2)}`, 320, y, { width: 70, align: 'right' });
    } else {
      doc.text(`Rs. ${(h.igst / 100).toFixed(2)}`, 230, y, { width: 120, align: 'right' });
    }
    doc.text(`Rs. ${(h.totalTax / 100).toFixed(2)}`, 420, y, { width: 125, align: 'right' });
    y += 18;
  });

  // ==========================================
  // 5. TOTALS & AMOUNT IN WORDS
  // ==========================================
  y += 20;
  
  // Left side: Amount in words
  doc.fontSize(9).font('Helvetica-Bold').fillColor('#18181b').text('Amount in Words:', 40, y);
  doc.font('Helvetica-Oblique').fillColor('#71717a').text(getAmountInWords(inv.grandTotalPaise), 40, y + 12, { width: 250 });

  // Right side: Final Totals
  const totalsX = 350;
  doc.fontSize(9).font('Helvetica').fillColor('#3f3f46');
  
  doc.text('Subtotal:', totalsX, y);
  doc.text(`Rs. ${(inv.subTotalPaise / 100).toFixed(2)}`, 490, y, { width: 65, align: 'right' });
  
  y += 15;
  if (!inv.isInterState) {
    doc.text('CGST:', totalsX, y);
    doc.text(`Rs. ${(inv.taxBreakdown.cgstPaise / 100).toFixed(2)}`, 490, y, { width: 65, align: 'right' });
    y += 15;
    doc.text('SGST:', totalsX, y);
    doc.text(`Rs. ${(inv.taxBreakdown.sgstPaise / 100).toFixed(2)}`, 490, y, { width: 65, align: 'right' });
  } else {
    doc.text('IGST:', totalsX, y);
    doc.text(`Rs. ${(inv.taxBreakdown.igstPaise / 100).toFixed(2)}`, 490, y, { width: 65, align: 'right' });
  }

  y += 15;
  doc.rect(totalsX - 10, y, 215, 24).fill('#e0e7ff'); // Light indigo background
  doc.fontSize(10).font('Helvetica-Bold').fillColor('#3730a3');
  doc.text('Grand Total:', totalsX, y + 7);
  doc.fontSize(12).text(`Rs. ${(inv.grandTotalPaise / 100).toFixed(2)}`, 480, y + 5, { width: 75, align: 'right' });

  // ==========================================
  // 6. FOOTER & SIGNATURE
  // ==========================================
  const footerY = 700;
  doc.fontSize(8).font('Helvetica').fillColor('#a1a1aa');
  doc.text('This is a computer-generated invoice.', 40, footerY);
  doc.text('Subject to Mumbai Jurisdiction.', 40, footerY + 12);

  doc.fontSize(9).font('Helvetica-Bold').fillColor('#3f3f46');
  doc.text(`For ${inv.businessSnapshot.name}`, 400, footerY - 20, { width: 155, align: 'center' });
  
  // Signature Line
  doc.moveTo(430, footerY + 20).lineTo(525, footerY + 20).lineWidth(0.5).strokeColor('#a1a1aa').stroke();
  doc.fontSize(8).font('Helvetica').text('Authorized Signatory', 400, footerY + 25, { width: 155, align: 'center' });

  doc.end(); // Finalize PDF
});





export const updateEwayBill = asyncHandler(async (req, res) => {
  const { ewayBillNo, vehicleNo } = req.body;
  const inv = await Invoice.findByIdAndUpdate(
    req.params.id, 
    { ewayBillNo, vehicleNo }, 
    { new: true }
  );
  if (!inv) return res.status(404).json({ success: false, message: 'Invoice not found' });
  
  await writeAudit(req, { 
    action: 'invoice.update_eway', 
    entity: 'Invoice', 
    entityId: inv._id, 
    after: { ewayBillNo, vehicleNo } 
  });
  
  res.json({ success: true, data: { invoice: inv } });
});