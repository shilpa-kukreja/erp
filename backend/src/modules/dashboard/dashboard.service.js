import mongoose from 'mongoose';
import Invoice from '../../models/Invoice.js';
import SalesOrder from '../../models/SalesOrder.js';
import Product from '../../models/Product.js';
import StockBalance from '../../models/StockBalance.js';
import PurchaseBill from '../../models/PurchaseBill.js';

export async function getDashboardStats() {
  const now = new Date();
  // Ensure we catch all sales from the start of the local day
const startOfToday = new Date();
startOfToday.setHours(0, 0, 0, 0);
  const startOf7DaysAgo = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);

  // 1. Today's Sales
  const todayInvoices = await Invoice.find({ 
    issuedAt: { $gte: startOfToday },
    status: { $ne: 'cancelled' }
  }).lean();
  const todaySalesPaise = todayInvoices.reduce((sum, inv) => sum + inv.grandTotalPaise, 0);

  // 2. Receivables
  const unpaidInvoices = await Invoice.find({ status: { $in: ['issued', 'partially_paid'] } }).lean();
  const totalReceivablesPaise = unpaidInvoices.reduce((sum, inv) => sum + (inv.grandTotalPaise - inv.paidPaise), 0);

  // 3. Pending Orders
  const pendingOrdersCount = await SalesOrder.countDocuments({ status: { $in: ['draft', 'confirmed', 'packed'] } });

  // 4. Low Stock (Aggregate physical qty per product vs reorderPoint)
  const products = await Product.find({ isActive: true, type: { $ne: 'traded' } }).lean();
  const balances = await StockBalance.aggregate([
    { $group: { _id: '$productId', physical: { $sum: '$physicalQty' } } }
  ]);
  const stockMap = balances.reduce((acc, curr) => { acc[curr._id.toString()] = curr.physical; return acc; }, {});
  
  let lowStockCount = 0;
  let lowStockItems = [];
  products.forEach(p => {
    const physical = stockMap[p._id.toString()] || 0;
    if (physical < p.reorderPoint) {
      lowStockCount++;
      if (lowStockItems.length < 5) { // Keep top 5 for dashboard
        lowStockItems.push({ name: p.name, sku: p.sku, physical, reorderPoint: p.reorderPoint });
      }
    }
  });

  // 5. 7-Day Sales Trend
  const recentInvoices = await Invoice.find({ 
    issuedAt: { $gte: startOf7DaysAgo },
    status: { $ne: 'cancelled' }
  }).lean();

  const trendMap = {};
  for (let i = 0; i < 7; i++) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const dateStr = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    trendMap[dateStr] = 0;
  }

  recentInvoices.forEach(inv => {
    const dateStr = new Date(inv.issuedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    if (trendMap[dateStr] !== undefined) {
      trendMap[dateStr] += inv.grandTotalPaise;
    }
  });
  
  // Convert to array for Recharts (reversed so oldest is first)
  const salesTrend = Object.entries(trendMap).map(([date, amount]) => ({
    date,
    amount: amount / 100 // convert to rupees for charting
  })).reverse();

  // 6. Recent Orders (Last 5)
  const recentOrders = await SalesOrder.find()
    .populate('partyId', 'name')
    .sort({ createdAt: -1 })
    .limit(5)
    .lean();

  return {
    stats: {
      todaySalesPaise,
      totalReceivablesPaise,
      pendingOrdersCount,
      lowStockCount,
    },
    lowStockItems,
    salesTrend,
    recentOrders: recentOrders.map(o => ({
      id: o._id,
      orderNo: o.orderNo,
      partyName: o.partyId?.name || 'Unknown',
      amountPaise: o.grandTotalPaise,
      status: o.status,
      createdAt: o.createdAt,
    }))
  };
}