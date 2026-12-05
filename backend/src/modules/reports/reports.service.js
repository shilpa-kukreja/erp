import Invoice from '../../models/Invoice.js';
import Product from '../../models/Product.js';
import Party from '../../models/Party.js';
import mongoose from 'mongoose';

export async function getProfitReport() {
  // Fetch all valid invoices and populate product details to get cost
  const invoices = await Invoice.find({ status: { $ne: 'cancelled' } })
    .populate('items.productId', 'name sku costPerUnitPaise')
    .lean();

  let totalRevenue = 0;
  let totalCogs = 0;
  const productMap = {};
  const monthlyTrend = {};

  invoices.forEach(inv => {
    const date = new Date(inv.issuedAt);
    const monthYear = date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });

    if (!monthlyTrend[monthYear]) {
      monthlyTrend[monthYear] = { revenue: 0, profit: 0 };
    }

    inv.items.forEach(item => {
      const revenue = item.lineSubtotalPaise; // Excluding GST for true revenue
      const qty = item.qty;
      const cost = (item.productId?.costPerUnitPaise || 0) * qty; // COGS
      const profit = revenue - cost;

      totalRevenue += revenue;
      totalCogs += cost;

      monthlyTrend[monthYear].revenue += revenue / 100;
      monthlyTrend[monthYear].profit += profit / 100;

      // Aggregate by product
      const pid = item.productId?._id?.toString() || 'unknown';
      if (!productMap[pid]) {
        productMap[pid] = {
          name: item.productId?.name || 'Unknown',
          sku: item.productId?.sku || 'N/A',
          qtySold: 0,
          revenuePaise: 0,
          cogsPaise: 0,
          profitPaise: 0,
        };
      }
      productMap[pid].qtySold += qty;
      productMap[pid].revenuePaise += revenue;
      productMap[pid].cogsPaise += cost;
      productMap[pid].profitPaise += profit;
    });
  });

  // Format product list for table
  const productList = Object.values(productMap).map(p => ({
    ...p,
    margin: p.revenuePaise > 0 ? ((p.profitPaise / p.revenuePaise) * 100).toFixed(1) : '0.0'
  })).sort((a, b) => b.profitPaise - a.profitPaise);

  // Format monthly trend for chart (reverse chronological)
  const chartData = Object.entries(monthlyTrend)
    .map(([month, data]) => ({ month, ...data }))
    .reverse();

  return {
    summary: {
      totalRevenuePaise: totalRevenue,
      totalCogsPaise: totalCogs,
      totalProfitPaise: totalRevenue - totalCogs,
      marginPercent: totalRevenue > 0 ? (((totalRevenue - totalCogs) / totalRevenue) * 100).toFixed(1) : '0.0'
    },
    productList,
    chartData
  };
}

export async function getDealerSalesReport() {
  const parties = await Party.find({ type: { $in: ['dealer', 'distributor', 'customer'] } }).lean();
  const invoices = await Invoice.find({ status: { $ne: 'cancelled' } }).lean();

  const dealerMap = {};

  // Initialize all dealers (even if they have 0 sales)
  parties.forEach(p => {
    dealerMap[p._id.toString()] = {
      id: p._id,
      name: p.name,
      type: p.type,
      city: p.address?.city || '—',
      ordersCount: 0,
      totalSalesPaise: 0,
      paidPaise: 0,
      balancePaise: 0,
    };
  });

  // Aggregate invoice data
  invoices.forEach(inv => {
    const pid = inv.partyId.toString();
    if (dealerMap[pid]) {
      dealerMap[pid].ordersCount += 1;
      dealerMap[pid].totalSalesPaise += inv.grandTotalPaise;
      dealerMap[pid].paidPaise += inv.paidPaise;
      dealerMap[pid].balancePaise += (inv.grandTotalPaise - inv.paidPaise);
    }
  });

  // Convert to array and sort by highest sales
  return Object.values(dealerMap)
    .filter(d => d.ordersCount > 0) // Only show dealers with at least 1 order
    .sort((a, b) => b.totalSalesPaise - a.totalSalesPaise);
}