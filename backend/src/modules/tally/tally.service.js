import Invoice from '../../models/Invoice.js';
import PurchaseBill from '../../models/PurchaseBill.js';
import Product from '../../models/Product.js';
import Party from '../../models/Party.js';
import StockBalance from '../../models/StockBalance.js';

// Helper to escape XML special characters
const escapeXml = (unsafe) => {
  if (!unsafe) return '';
  return unsafe.replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case '\'': return '&apos;';
      case '"': return '&quot;';
    }
  });
};

// Format date to YYYYMMDD for Tally XML
const tallyDate = (dateObj) => {
  const d = new Date(dateObj);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
};

export async function generateSalesExport(from, to, format) {
  const invoices = await Invoice.find({
    issuedAt: { $gte: new Date(from), $lte: new Date(new Date(to).setHours(23, 59, 59)) },
    status: { $ne: 'cancelled' }
  }).populate('partyId').lean();

  if (format === 'csv') {
    const header = 'Voucher Date,Voucher Type,Invoice No,Party Name,GSTIN,Item Name,HSN,Qty,Unit,Rate,Amount,CGST,SGST,IGST,Total\n';
    let rows = '';
    
    invoices.forEach(inv => {
      inv.items.forEach(item => {
        const cgst = inv.isInterState ? 0 : (item.lineTaxPaise / 2 / 100).toFixed(2);
        const sgst = inv.isInterState ? 0 : (item.lineTaxPaise / 2 / 100).toFixed(2);
        const igst = inv.isInterState ? (item.lineTaxPaise / 100).toFixed(2) : 0;
        
        rows += `${new Date(inv.issuedAt).toISOString().split('T')[0]},Sales,${inv.invoiceNo},"${inv.partySnapshot.name}",${inv.partySnapshot.gstin || ''},"${item.name}",${item.hsnCode || ''},${item.qty},${item.unitSymbol},${(item.unitPricePaise / 100).toFixed(2)},${(item.lineSubtotalPaise / 100).toFixed(2)},${cgst},${sgst},${igst},${(item.lineTotalPaise / 100).toFixed(2)}\n`;
      });
    });
    return { data: header + rows, ext: 'csv', mime: 'text/csv' };
  }

  // Tally XML Generation
  let xml = `<ENVELOPE>\n<HEADER>\n<TALLYREQUEST>Import Data</TALLYREQUEST>\n</HEADER>\n<BODY>\n<IMPORTDATA>\n<REQUESTDESC>\n<REPORTNAME>Vouchers</REPORTNAME>\n</REQUESTDESC>\n<REQUESTDATA>\n`;
  
  invoices.forEach(inv => {
    xml += `<TALLYMESSAGE>\n<VOUCHER VCHTYPE="Sales" ACTION="Create">\n`;
    xml += `<DATE>${tallyDate(inv.issuedAt)}</DATE>\n`;
    xml += `<NARRATION>Invoice ${inv.invoiceNo}</NARRATION>\n`;
    xml += `<VOUCHERTYPENAME>Sales</VOUCHERTYPENAME>\n`;
    xml += `<PARTYLEDGERNAME>${escapeXml(inv.partySnapshot.name)}</PARTYLEDGERNAME>\n`;
    
    // Inventory Entries
    inv.items.forEach(item => {
      xml += `<ALLINVENTORYENTRIES.LIST>\n`;
      xml += `<STOCKITEMNAME>${escapeXml(item.name)}</STOCKITEMNAME>\n`;
      xml += `<ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>\n`;
      xml += `<RATE>${(item.unitPricePaise / 100).toFixed(2)}/pc</RATE>\n`;
      xml += `<AMOUNT>${(item.lineTotalPaise / 100).toFixed(2)}</AMOUNT>\n`;
      xml += `<ACTUALQTY>${item.qty} ${item.unitSymbol}</ACTUALQTY>\n`;
      xml += `<BILLEDQTY>${item.qty} ${item.unitSymbol}</BILLEDQTY>\n`;
      xml += `</ALLINVENTORYENTRIES.LIST>\n`;
    });

    // Ledger Entries (Party and Sales)
    xml += `<ALLLEDGERENTRIES.LIST>\n`;
    xml += `<LEDGERNAME>${escapeXml(inv.partySnapshot.name)}</LEDGERNAME>\n`;
    xml += `<ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>\n`;
    xml += `<AMOUNT>-${(inv.grandTotalPaise / 100).toFixed(2)}</AMOUNT>\n`;
    xml += `</ALLLEDGERENTRIES.LIST>\n`;

    xml += `<ALLLEDGERENTRIES.LIST>\n`;
    xml += `<LEDGERNAME>Sales Account</LEDGERNAME>\n`;
    xml += `<ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>\n`;
    xml += `<AMOUNT>${(inv.subTotalPaise / 100).toFixed(2)}</AMOUNT>\n`;
    xml += `</ALLLEDGERENTRIES.LIST>\n`;

    xml += `</VOUCHER>\n</TALLYMESSAGE>\n`;
  });

  xml += `</REQUESTDATA>\n</IMPORTDATA>\n</BODY>\n</ENVELOPE>`;
  return { data: xml, ext: 'xml', mime: 'application/xml' };
}

export async function generatePurchaseExport(from, to, format) {
  const bills = await PurchaseBill.find({
    billDate: { $gte: new Date(from), $lte: new Date(new Date(to).setHours(23, 59, 59)) },
    status: 'confirmed'
  }).populate('supplierId').lean();

  if (format === 'csv') {
    const header = 'Voucher Date,Voucher Type,Bill No,Supplier Name,GSTIN,Item Name,Qty,Rate,Amount\n';
    let rows = '';
    bills.forEach(b => {
      b.items.forEach(item => {
        rows += `${new Date(b.billDate).toISOString().split('T')[0]},Purchase,${b.billNo},"${b.supplierId?.name || ''}",${b.supplierId?.gstin || ''},"${item.name}",${item.qty},${(item.ratePaise / 100).toFixed(2)},${(item.lineTotalPaise / 100).toFixed(2)}\n`;
      });
    });
    return { data: header + rows, ext: 'csv', mime: 'text/csv' };
  }

  // Tally XML Generation for Purchases
  let xml = `<ENVELOPE>\n<HEADER>\n<TALLYREQUEST>Import Data</TALLYREQUEST>\n</HEADER>\n<BODY>\n<IMPORTDATA>\n<REQUESTDESC>\n<REPORTNAME>Vouchers</REPORTNAME>\n</REQUESTDESC>\n<REQUESTDATA>\n`;
  
  bills.forEach(b => {
    xml += `<TALLYMESSAGE>\n<VOUCHER VCHTYPE="Purchase" ACTION="Create">\n`;
    xml += `<DATE>${tallyDate(b.billDate)}</DATE>\n`;
    xml += `<NARRATION>Bill ${b.billNo}</NARRATION>\n`;
    xml += `<VOUCHERTYPENAME>Purchase</VOUCHERTYPENAME>\n`;
    xml += `<PARTYLEDGERNAME>${escapeXml(b.supplierId?.name || 'Unknown')}</PARTYLEDGERNAME>\n`;
    
    b.items.forEach(item => {
      xml += `<ALLINVENTORYENTRIES.LIST>\n`;
      xml += `<STOCKITEMNAME>${escapeXml(item.name)}</STOCKITEMNAME>\n`;
      xml += `<ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>\n`;
      xml += `<RATE>${(item.ratePaise / 100).toFixed(2)}/pc</RATE>\n`;
      xml += `<AMOUNT>${(item.lineTotalPaise / 100).toFixed(2)}</AMOUNT>\n`;
      xml += `<ACTUALQTY>${item.qty} pc</ACTUALQTY>\n`;
      xml += `<BILLEDQTY>${item.qty} pc</BILLEDQTY>\n`;
      xml += `</ALLINVENTORYENTRIES.LIST>\n`;
    });

    xml += `<ALLLEDGERENTRIES.LIST>\n`;
    xml += `<LEDGERNAME>${escapeXml(b.supplierId?.name || 'Unknown')}</LEDGERNAME>\n`;
    xml += `<ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>\n`;
    xml += `<AMOUNT>${(b.grandTotalPaise / 100).toFixed(2)}</AMOUNT>\n`;
    xml += `</ALLLEDGERENTRIES.LIST>\n`;

    xml += `<ALLLEDGERENTRIES.LIST>\n`;
    xml += `<LEDGERNAME>Purchase Account</LEDGERNAME>\n`;
    xml += `<ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>\n`;
    xml += `<AMOUNT>-${(b.subTotalPaise / 100).toFixed(2)}</AMOUNT>\n`;
    xml += `</ALLLEDGERENTRIES.LIST>\n`;

    xml += `</VOUCHER>\n</TALLYMESSAGE>\n`;
  });

  xml += `</REQUESTDATA>\n</IMPORTDATA>\n</BODY>\n</ENVELOPE>`;
  return { data: xml, ext: 'xml', mime: 'application/xml' };
}




// ==========================================
// 1. PRODUCT MASTER (Stock Items)
// ==========================================
export async function generateProductExport(format) {
  // We need the unit symbol, so we populate it
  const products = await Product.find({ isActive: true }).populate('unit').lean();

  if (format === 'csv') {
    const header = 'Item Name,SKU,HSN Code,Unit,GST Rate,Base Price\n';
    let rows = '';
    products.forEach(p => {
      rows += `"${p.name}",${p.sku},${p.hsnCode || ''},${p.unit?.symbol || 'pc'},${p.taxRate}%,${(p.basePricePaise / 100).toFixed(2)}\n`;
    });
    return { data: header + rows, ext: 'csv', mime: 'text/csv' };
  }

  // Tally XML for Stock Items
  let xml = `<ENVELOPE>\n<HEADER>\n<TALLYREQUEST>Import Data</TALLYREQUEST>\n</HEADER>\n<BODY>\n<IMPORTDATA>\n<REQUESTDESC>\n<REPORTNAME>All Masters</REPORTNAME>\n</REQUESTDESC>\n<REQUESTDATA>\n`;
  
  products.forEach(p => {
    xml += `<TALLYMESSAGE>\n<STOCKITEM NAME="${escapeXml(p.name)}" ACTION="Create">\n`;
    xml += `<NAME>${escapeXml(p.name)}</NAME>\n`;
    xml += `<BASEUNITS>${p.unit?.symbol || 'pc'}</BASEUNITS>\n`;
    xml += `<GSTAPPLICABLE>Applicable</GSTAPPLICABLE>\n`;
    xml += `<GSTTYPEOFSUPPLY>Goods</GSTTYPEOFSUPPLY>\n`;
    xml += `<HSNCODE>${p.hsnCode || ''}</HSNCODE>\n`;
    xml += `<GSTRATE>${p.taxRate}</GSTRATE>\n`;
    xml += `<OPENINGBALANCE>0 ${p.unit?.symbol || 'pc'}</OPENINGBALANCE>\n`;
    xml += `<OPENINGRATE>0</OPENINGRATE>\n`;
    xml += `<OPENINGVALUE>0</OPENINGVALUE>\n`;
    xml += `</STOCKITEM>\n</TALLYMESSAGE>\n`;
  });

  xml += `</REQUESTDATA>\n</IMPORTDATA>\n</BODY>\n</ENVELOPE>`;
  return { data: xml, ext: 'xml', mime: 'application/xml' };
}

// ==========================================
// 2. PARTY MASTER (Ledgers)
// ==========================================
export async function generatePartyExport(format) {
  const parties = await Party.find({ isActive: true }).lean();

  if (format === 'csv') {
    const header = 'Party Name,Type,GSTIN,Phone,Email,City,State,Credit Days,Credit Limit\n';
    let rows = '';
    parties.forEach(p => {
      rows += `"${p.name}",${p.type},${p.gstin || ''},${p.phone || ''},${p.email || ''},"${p.address?.city || ''}","${p.address?.state || ''}",${p.creditDays || 0},${(p.creditLimitPaise / 100).toFixed(2)}\n`;
    });
    return { data: header + rows, ext: 'csv', mime: 'text/csv' };
  }

  // Tally XML for Ledgers
  let xml = `<ENVELOPE>\n<HEADER>\n<TALLYREQUEST>Import Data</TALLYREQUEST>\n</HEADER>\n<BODY>\n<IMPORTDATA>\n<REQUESTDESC>\n<REPORTNAME>All Masters</REPORTNAME>\n</REQUESTDESC>\n<REQUESTDATA>\n`;
  
  parties.forEach(p => {
    const isSupplier = p.type === 'supplier';
    xml += `<TALLYMESSAGE>\n<LEDGER NAME="${escapeXml(p.name)}" ACTION="Create">\n`;
    xml += `<NAME>${escapeXml(p.name)}</NAME>\n`;
    xml += `<PARENT>${isSupplier ? 'Sundry Creditors' : 'Sundry Debtors'}</PARENT>\n`;
    xml += `<ISBILLWISEON>Yes</ISBILLWISEON>\n`;
    if (p.gstin) {
      xml += `<PARTYGSTIN>${p.gstin}</PARTYGSTIN>\n`;
      xml += `<GSTREGISTRATIONTYPE>Regular</GSTREGISTRATIONTYPE>\n`;
    }
    // Address & Contact
    if (p.address?.line1) xml += `<ADDRESS>${escapeXml(p.address.line1)}</ADDRESS>\n`;
    if (p.address?.city) xml += `<LEDGSTSTATE>${escapeXml(p.address.state)}</LEDGSTSTATE>\n`;
    if (p.phone) xml += `<LEDGERPHONE>${escapeXml(p.phone)}</LEDGERPHONE>\n`;
    
    xml += `<OPENINGBALANCE>0</OPENINGBALANCE>\n`;
    xml += `</LEDGER>\n</TALLYMESSAGE>\n`;
  });

  xml += `</REQUESTDATA>\n</IMPORTDATA>\n</BODY>\n</ENVELOPE>`;
  return { data: xml, ext: 'xml', mime: 'application/xml' };
}

// ==========================================
// 3. STOCK SUMMARY (Current Balances)
// ==========================================
export async function generateStockExport(format) {
  const products = await Product.find({ isActive: true }).populate('unit').lean();
  const balances = await StockBalance.aggregate([
    { $group: { _id: '$productId', physical: { $sum: '$physicalQty' } } }
  ]);
  const stockMap = balances.reduce((acc, curr) => { acc[curr._id.toString()] = curr.physical; return acc; }, {});

  if (format === 'csv') {
    const header = 'Item Name,SKU,Current Qty,Unit,Cost Value (Rs)\n';
    let rows = '';
    products.forEach(p => {
      const qty = stockMap[p._id.toString()] || 0;
      const costValue = (qty * (p.costPerUnitPaise || 0)) / 100;
      rows += `"${p.name}",${p.sku},${qty},${p.unit?.symbol || 'pc'},${costValue.toFixed(2)}\n`;
    });
    return { data: header + rows, ext: 'csv', mime: 'text/csv' };
  }

  // Tally XML for Stock Summary is complex to import directly as vouchers, 
  // so for XML we provide a generic physical stock report XML.
  let xml = `<ENVELOPE>\n<HEADER>\n<TALLYREQUEST>Export Data</TALLYREQUEST>\n</HEADER>\n<BODY>\n<EXPORTDATA>\n<REQUESTDESC>\n<REPORTNAME>Stock Summary</REPORTNAME>\n<STATICVARIABLES>\n<SVFROMDATE>20200101</SVFROMDATE>\n<SVTODATE>20991231</SVTODATE>\n</STATICVARIABLES>\n</REQUESTDESC>\n<REQUESTDATA>\n`;
  
  products.forEach(p => {
    const qty = stockMap[p._id.toString()] || 0;
    if (qty === 0) return;
    xml += `<STOCKITEM NAME="${escapeXml(p.name)}">\n`;
    xml += `<CLOSINGBALANCE>${qty} ${p.unit?.symbol || 'pc'}</CLOSINGBALANCE>\n`;
    xml += `</STOCKITEM>\n`;
  });

  xml += `</REQUESTDATA>\n</EXPORTDATA>\n</BODY>\n</ENVELOPE>`;
  return { data: xml, ext: 'xml', mime: 'application/xml' };
}