import Product from '../../models/Product.js';
import StockBalance from '../../models/StockBalance.js';
import { sendEmail } from '../integrations/email/email.service.js';
import env from '../../config/env.js';

export async function checkAndSendReorderAlerts() {
  // 1. Fetch all active products that have a reorder point set
  const products = await Product.find({ isActive: true, reorderPoint: { $gt: 0 } }).lean();
  
  // 2. Aggregate physical stock across all godowns
  const balances = await StockBalance.aggregate([
    { $group: { _id: '$productId', physical: { $sum: '$physicalQty' } } }
  ]);
  const stockMap = balances.reduce((acc, curr) => { acc[curr._id.toString()] = curr.physical; return acc; }, {});

  // 3. Find items that are below the reorder point
  const lowStockItems = [];
  products.forEach(p => {
    const physical = stockMap[p._id.toString()] || 0;
    if (physical < p.reorderPoint) {
      lowStockItems.push({
        name: p.name,
        sku: p.sku,
        physical,
        reorderPoint: p.reorderPoint,
        reorderQty: p.reorderQty,
      });
    }
  });

  if (lowStockItems.length === 0) {
    console.log('✅ [REORDER] All stock levels are healthy. No alert sent.');
    return { success: true, count: 0 };
  }

  // 4. Build the HTML Email
  const rows = lowStockItems.map(i => `
    <tr>
      <td style="padding: 10px; border-bottom: 1px solid #eee;">${i.name}</td>
      <td style="padding: 10px; border-bottom: 1px solid #eee; font-family: monospace;">${i.sku}</td>
      <td style="padding: 10px; border-bottom: 1px solid #eee; color: #dc2626; font-weight: bold;">${i.physical}</td>
      <td style="padding: 10px; border-bottom: 1px solid #eee;">${i.reorderPoint}</td>
      <td style="padding: 10px; border-bottom: 1px solid #eee;">${i.reorderQty}</td>
    </tr>
  `).join('');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e4e4e7; border-radius: 8px; overflow: hidden;">
      <div style="background-color: #dc2626; padding: 20px; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 24px;">⚠️ Low Stock Alert</h1>
      </div>
      <div style="padding: 30px; background-color: #ffffff;">
        <p style="font-size: 16px; color: #3f3f46;">Hello Owner,</p>
        <p style="font-size: 16px; color: #3f3f46;">The following items have fallen below their reorder point. Please purchase them soon to avoid stockouts.</p>
        
        <table style="width: 100%; border-collapse: collapse; margin-top: 20px; text-align: left;">
          <thead>
            <tr style="background-color: #f4f4f5;">
              <th style="padding: 10px; border-bottom: 2px solid #e4e4e7;">Product</th>
              <th style="padding: 10px; border-bottom: 2px solid #e4e4e7;">SKU</th>
              <th style="padding: 10px; border-bottom: 2px solid #e4e4e7;">Current Stock</th>
              <th style="padding: 10px; border-bottom: 2px solid #e4e4e7;">Reorder Point</th>
              <th style="padding: 10px; border-bottom: 2px solid #e4e4e7;">Suggested Qty</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
        
        <div style="text-align: center; margin-top: 30px;">
          <a href="${env.CLIENT_URL || 'http://localhost:3000'}/stock" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Go to Inventory</a>
        </div>
      </div>
    </div>
  `;

  // 5. Send the email
  const ownerEmail = process.env.ADMIN_EMAIL || process.env.SMTP_USER; // Send to the SMTP user if no admin email is set
  
  try {
    await sendEmail(ownerEmail, `⚠️ Low Stock Alert: ${lowStockItems.length} items need attention`, html, 'reorder_alert');
    console.log(`✅ [REORDER] Alert sent successfully for ${lowStockItems.length} items.`);
    return { success: true, count: lowStockItems.length, items: lowStockItems };
  } catch (err) {
    console.error('❌ [REORDER] Failed to send alert:', err.message);
    throw err;
  }
}