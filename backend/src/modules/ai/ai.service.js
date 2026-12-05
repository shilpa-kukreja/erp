import OpenAI from 'openai';
import Product from '../../models/Product.js';
import StockBalance from '../../models/StockBalance.js';
import Invoice from '../../models/Invoice.js';
import SalesOrder from '../../models/SalesOrder.js';
import Party from '../../models/Party.js';

const openai = new OpenAI({
  apiKey: process.env.AI_API_KEY,
  baseURL: process.env.AI_BASE_URL,
});

// 🧠 THE ULTIMATE TOOLBOX (14 SMART TOOLS)
const tools = [
  { type: "function", function: { name: "get_company_health", description: "Get a complete overview: Total sales, Receivables, Pending orders, Low stock count, and Stock Valuation.", parameters: { type: "object", properties: {} } } },
  { type: "function", function: { name: "get_monthly_profit", description: "Get Revenue, COGS, and Net Profit for the current month.", parameters: { type: "object", properties: {} } } },
  { type: "function", function: { name: "get_top_debtors", description: "Get top 5 dealers who owe the most money.", parameters: { type: "object", properties: {} } } },
  { type: "function", function: { name: "get_dealer_performance", description: "Get total purchases and outstanding balance for a specific dealer.", parameters: { type: "object", properties: { dealerName: { type: "string" } }, required: ["dealerName"] } } },
  { type: "function", function: { name: "get_low_stock_alerts", description: "Get a list of products below their reorder point.", parameters: { type: "object", properties: {} } } },
  { type: "function", function: { name: "get_stock_level", description: "Get current physical stock of a specific product.", parameters: { type: "object", properties: { productName: { type: "string" } }, required: ["productName"] } } },
  { type: "function", function: { name: "get_top_selling_products", description: "Get top 5 best-selling products by revenue.", parameters: { type: "object", properties: {} } } },
  { type: "function", function: { name: "get_daily_sales", description: "Get day-by-day sales breakdown for the last 7 days.", parameters: { type: "object", properties: {} } } },
  { type: "function", function: { name: "get_pending_orders", description: "Get a list of orders currently pending (draft, confirmed, packed).", parameters: { type: "object", properties: {} } } },
  { type: "function", function: { name: "get_stockout_prediction", description: "Predicts how many days until a product runs out of stock based on average daily sales.", parameters: { type: "object", properties: { productName: { type: "string" } }, required: ["productName"] } } },
  { type: "function", function: { name: "get_sales_growth", description: "Compares this month's sales to last month's sales to calculate growth percentage.", parameters: { type: "object", properties: {} } } },
  { type: "function", function: { name: "get_dead_stock", description: "Finds products that have had ZERO sales in the last 30 days. Money stuck in inventory.", parameters: { type: "object", properties: {} } } },
  { type: "function", function: { name: "get_churn_risk_dealers", description: "Finds dealers who have NOT placed any order in the last 60 days. High risk of losing them.", parameters: { type: "object", properties: {} } } },
  { type: "function", function: { name: "get_profit_bleeders", description: "Finds products where the profit margin is less than 10%. You are barely making money on these.", parameters: { type: "object", properties: {} } } }
];

export async function askERP(question) {
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  
  const initialMessages = [
    { 
      role: "system", 
      content: `You are the elite AI Virtual CFO and Strategic Board Member for this business. Today is ${today}.
You have full database access via tools. 

YOUR PERSONA:
You are ruthless about profitability. You don't just read numbers; you find hidden problems.

MANDATORY FORMAT FOR FINAL RESPONSE:
Always structure your response using these exact emojis and headings:
📊 **Executive Summary**
(The hard data, tables, and numbers. Use Markdown tables.)

⚠️ **Critical Warnings**
(Any risks you found: dead stock, high debt, low margins, churn risks. Use bold text for emphasis.)

🚀 **Strategic Action Plan**
(3 specific, aggressive steps the owner must take immediately.)` 
    },
    { role: "user", content: question }
  ];

  try {
    // ==========================================
    // STEP 1: CALL AI WITH TOOLS
    // ==========================================
    const response = await openai.chat.completions.create({
      model: process.env.AI_MODEL,
      messages: initialMessages,
      tools: tools,
      tool_choice: "auto",
    });

    const responseMessage = response.choices[0].message;

    // If AI didn't call any tools, just return the text
    if (!responseMessage.tool_calls || responseMessage.tool_calls.length === 0) {
      return responseMessage.content;
    }

    // ==========================================
    // STEP 2: EXECUTE ALL TOOLS
    // ==========================================
    let allToolResults = {};

    for (const toolCall of responseMessage.tool_calls) {
      const functionName = toolCall.function.name;
      const args = JSON.parse(toolCall.function.arguments);
      let functionResult = {};

      // 1. COMPANY HEALTH
      if (functionName === 'get_company_health') {
         const invoices = await Invoice.find({ status: { $ne: 'cancelled' } }).lean();
         const todayDate = new Date(); todayDate.setHours(0,0,0,0);
         let todaySales = 0;
         invoices.forEach(inv => { if (new Date(inv.issuedAt) >= todayDate) todaySales += inv.grandTotalPaise; });
         
         const receivables = invoices.filter(i => ['issued', 'partially_paid'].includes(i.status)).reduce((s, i) => s + (i.grandTotalPaise - i.paidPaise), 0);
         const pendingOrders = await SalesOrder.countDocuments({ status: { $in: ['draft', 'confirmed', 'packed'] } });
         
         const balances = await StockBalance.aggregate([{ $group: { _id: '$productId', qty: { $sum: '$physicalQty' } } }]);
         const products = await Product.find().lean();
         const prodMap = products.reduce((acc, p) => { acc[p._id.toString()] = p; return acc; }, {});
         let stockValue = 0;
         balances.forEach(b => { const p = prodMap[b._id.toString()]; if (p) stockValue += (b.qty * (p.costPerUnitPaise || 0)); });
         
         let lowStockCount = 0;
         products.forEach(p => {
           const b = balances.find(x => x._id.toString() === p._id.toString());
           if ((b?.qty || 0) < p.reorderPoint) lowStockCount++;
         });

         functionResult = { todaySales: `₹${(todaySales/100).toLocaleString('en-IN')}`, totalReceivables: `₹${(receivables/100).toLocaleString('en-IN')}`, pendingOrders, lowStockCount, stockValuation: `₹${(stockValue/100).toLocaleString('en-IN')}` };
      }
      // 2. MONTHLY PROFIT
      else if (functionName === 'get_monthly_profit') {
         const monthAgo = new Date(); monthAgo.setDate(1); monthAgo.setHours(0,0,0,0);
         const invoices = await Invoice.find({ status: { $ne: 'cancelled' }, issuedAt: { $gte: monthAgo } }).populate('items.productId').lean();
         let revenue = 0, cogs = 0;
         invoices.forEach(inv => inv.items.forEach(item => { revenue += item.lineSubtotalPaise; cogs += (item.qty * (item.productId?.costPerUnitPaise || 0)); }));
         functionResult = { revenue: `₹${(revenue/100).toLocaleString('en-IN')}`, cogs: `₹${(cogs/100).toLocaleString('en-IN')}`, netProfit: `₹${((revenue-cogs)/100).toLocaleString('en-IN')}`, margin: revenue > 0 ? `${(((revenue-cogs)/revenue)*100).toFixed(1)}%` : '0%' };
      }
      // 3. TOP DEBTORS
      else if (functionName === 'get_top_debtors') {
         const invoices = await Invoice.find({ status: { $in: ['issued', 'partially_paid'] } }).populate('partyId', 'name').lean();
         const debtorMap = {};
         invoices.forEach(inv => {
           const due = inv.grandTotalPaise - inv.paidPaise;
           if (due > 0 && inv.partyId) {
             const pid = inv.partyId._id.toString();
             if (!debtorMap[pid]) debtorMap[pid] = { name: inv.partyId.name, due: 0 };
             debtorMap[pid].due += due;
           }
         });
         const sorted = Object.values(debtorMap).sort((a,b) => b.due - a.due).slice(0, 5);
         functionResult = { topDebtors: sorted.map(d => ({ name: d.name, outstanding: `₹${(d.due/100).toLocaleString('en-IN')}` })) };
      }
      // 4. DEALER PERFORMANCE
      else if (functionName === 'get_dealer_performance') {
         const party = await Party.findOne({ name: new RegExp(args.dealerName, 'i') }).lean();
         if (!party) functionResult = { error: `Dealer '${args.dealerName}' not found.` };
         else {
           const invoices = await Invoice.find({ partyId: party._id }).lean();
           let totalSales = 0, totalPaid = 0, totalDue = 0;
           invoices.forEach(inv => { totalSales += inv.grandTotalPaise; totalPaid += inv.paidPaise; totalDue += (inv.grandTotalPaise - inv.paidPaise); });
           functionResult = { dealerName: party.name, totalOrders: invoices.length, totalSales: `₹${(totalSales/100).toLocaleString('en-IN')}`, outstandingDues: `₹${(totalDue/100).toLocaleString('en-IN')}` };
         }
      }
      // 5. LOW STOCK ALERTS
      else if (functionName === 'get_low_stock_alerts') {
         const products = await Product.find({ isActive: true, type: { $ne: 'traded' } }).lean();
         const balances = await StockBalance.aggregate([{ $group: { _id: '$productId', physical: { $sum: '$physicalQty' } } }]);
         const stockMap = balances.reduce((acc, curr) => { acc[curr._id.toString()] = curr.physical; return acc; }, {});
         const lowStockItems = [];
         products.forEach(p => {
           const physical = stockMap[p._id.toString()] || 0;
           if (physical < p.reorderPoint) lowStockItems.push({ name: p.name, current: physical, reorder: p.reorderPoint });
         });
         functionResult = { count: lowStockItems.length, items: lowStockItems };
      }
      // 6. STOCK LEVEL
      else if (functionName === 'get_stock_level') {
         const product = await Product.findOne({ name: new RegExp(args.productName, 'i') }).lean();
         if (!product) functionResult = { error: `Product '${args.productName}' not found.` };
         else {
           const balances = await StockBalance.aggregate([{ $match: { productId: product._id } }, { $group: { _id: null, total: { $sum: '$physicalQty' } } }]);
           functionResult = { productName: product.name, stock: balances[0]?.total || 0, unit: product.unit?.symbol || 'units' };
         }
      }
      // 7. TOP SELLING PRODUCTS
      else if (functionName === 'get_top_selling_products') {
         const top = await Invoice.aggregate([
           { $unwind: '$items' },
           { $group: { _id: '$items.productId', name: { $first: '$items.name' }, totalRev: { $sum: '$items.lineSubtotalPaise' } } },
           { $sort: { totalRev: -1 } }, { $limit: 5 }
         ]);
         functionResult = { topProducts: top.map(t => ({ name: t.name, revenue: `₹${(t.totalRev/100).toLocaleString('en-IN')}` })) };
      }
      // 8. DAILY SALES
      else if (functionName === 'get_daily_sales') {
         const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
         const data = await Invoice.aggregate([
           { $match: { status: { $ne: 'cancelled' }, issuedAt: { $gte: weekAgo } } },
           { $group: { _id: { $dateToString: { format: "%d-%m-%Y", date: "$issuedAt" } }, revenue: { $sum: '$grandTotalPaise' } } },
           { $sort: { _id: 1 } }
         ]);
         functionResult = { dailySales: data.map(d => ({ date: d._id, revenue: `₹${(d.revenue/100).toLocaleString('en-IN')}` })) };
      }
      // 9. PENDING ORDERS
      else if (functionName === 'get_pending_orders') {
         const orders = await SalesOrder.find({ status: { $in: ['draft', 'confirmed', 'packed'] } }).populate('partyId', 'name').lean();
         functionResult = { count: orders.length, orders: orders.map(o => ({ orderNo: o.orderNo, party: o.partyId?.name, status: o.status })) };
      }
      // 10. STOCKOUT PREDICTION
      else if (functionName === 'get_stockout_prediction') {
         const product = await Product.findOne({ name: new RegExp(args.productName, 'i') }).lean();
         if (!product) functionResult = { error: `Product '${args.productName}' not found.` };
         else {
           const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
           const invoices = await Invoice.find({ 'items.productId': product._id, issuedAt: { $gte: thirtyDaysAgo } }).lean();
           let qtySold = 0;
           invoices.forEach(inv => inv.items.forEach(item => { if (item.productId.toString() === product._id.toString()) qtySold += item.qty; }));
           
           const balances = await StockBalance.aggregate([{ $match: { productId: product._id } }, { $group: { _id: null, total: { $sum: '$physicalQty' } } }]);
           const currentStock = balances[0]?.total || 0;
           const avgDailySales = qtySold / 30;
           
           functionResult = { 
             product: product.name, 
             currentStock: `${currentStock} ${product.unit?.symbol || 'units'}`, 
             last30DaysSales: `${qtySold} units`,
             avgDailySales: `${avgDailySales.toFixed(2)} units/day`,
             daysUntilStockout: avgDailySales > 0 ? Math.floor(currentStock / avgDailySales) : 'N/A'
           };
         }
      }
      // 11. SALES GROWTH
      else if (functionName === 'get_sales_growth') {
         const thisMonthStart = new Date(); thisMonthStart.setDate(1); thisMonthStart.setHours(0,0,0,0);
         const lastMonthStart = new Date(thisMonthStart); lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);
         const lastMonthEnd = new Date(thisMonthStart); lastMonthEnd.setDate(0); lastMonthEnd.setHours(23,59,59,999);

         const thisMonthInvoices = await Invoice.find({ status: { $ne: 'cancelled' }, issuedAt: { $gte: thisMonthStart } }).lean();
         const lastMonthInvoices = await Invoice.find({ status: { $ne: 'cancelled' }, issuedAt: { $gte: lastMonthStart, $lte: lastMonthEnd } }).lean();

         const thisMonthRev = thisMonthInvoices.reduce((s, i) => s + i.grandTotalPaise, 0);
         const lastMonthRev = lastMonthInvoices.reduce((s, i) => s + i.grandTotalPaise, 0);
         
         let growth = 0;
         if (lastMonthRev > 0) growth = ((thisMonthRev - lastMonthRev) / lastMonthRev) * 100;

         functionResult = {
           thisMonthRevenue: `₹${(thisMonthRev/100).toLocaleString('en-IN')}`,
           lastMonthRevenue: `₹${(lastMonthRev/100).toLocaleString('en-IN')}`,
           growthPercentage: `${growth.toFixed(1)}%`,
           status: growth > 0 ? 'Growing 📈' : (growth < 0 ? 'Declining 📉' : 'Stagnant ➖')
         };
      }
      // 12. DEAD STOCK
      else if (functionName === 'get_dead_stock') {
         const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
         const recentSales = await Invoice.aggregate([
           { $match: { issuedAt: { $gte: thirtyDaysAgo } } },
           { $unwind: '$items' },
           { $group: { _id: '$items.productId', qty: { $sum: '$items.qty' } } }
         ]);
         const soldIds = recentSales.map(s => s._id.toString());
         
         const products = await Product.find({ isActive: true, type: { $ne: 'traded' } }).lean();
         const balances = await StockBalance.aggregate([{ $group: { _id: '$productId', qty: { $sum: '$physicalQty' } } }]);
         
         const deadStock = [];
         products.forEach(p => {
           const stock = balances.find(b => b._id.toString() === p._id.toString())?.qty || 0;
           if (stock > 0 && !soldIds.includes(p._id.toString())) {
             deadStock.push({ name: p.name, stockQty: stock, stockValue: `₹${((stock * (p.costPerUnitPaise || 0))/100).toLocaleString('en-IN')}` });
           }
         });
         functionResult = { deadStockCount: deadStock.length, items: deadStock.slice(0, 5) };
      }
      // 13. CHURN RISK DEALERS
      else if (functionName === 'get_churn_risk_dealers') {
         const sixtyDaysAgo = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
         const activeRecent = await Invoice.find({ issuedAt: { $gte: sixtyDaysAgo } }).distinct('partyId');
         
         const parties = await Party.find({ type: { $in: ['dealer', 'distributor'] }, isActive: true }).lean();
         const churnRisk = parties.filter(p => !activeRecent.includes(p._id.toString()));
         
         functionResult = { churnRiskCount: churnRisk.length, dealers: churnRisk.slice(0, 5).map(p => ({ name: p.name, city: p.address?.city || 'N/A' })) };
      }
      // 14. PROFIT BLEEDERS
      else if (functionName === 'get_profit_bleeders') {
         const invoices = await Invoice.find({ status: { $ne: 'cancelled' } }).populate('items.productId').lean();
         const productStats = {};
         
         invoices.forEach(inv => inv.items.forEach(item => {
           if (!item.productId) return;
           const pid = item.productId._id.toString();
           if (!productStats[pid]) productStats[pid] = { name: item.productId.name, rev: 0, cost: 0 };
           productStats[pid].rev += item.lineSubtotalPaise;
           productStats[pid].cost += (item.qty * (item.productId.costPerUnitPaise || 0));
         }));

         const bleeders = Object.values(productStats)
           .map(p => ({ ...p, margin: p.rev > 0 ? ((p.rev - p.cost) / p.rev) * 100 : 0 }))
           .filter(p => p.margin < 10 && p.rev > 0)
           .sort((a,b) => a.margin - b.margin)
           .slice(0, 5)
           .map(p => ({ name: p.name, margin: `${p.margin.toFixed(1)}%`, revenue: `₹${(p.rev/100).toLocaleString('en-IN')}` }));

         functionResult = { bleederCount: bleeders.length, items: bleeders };
      }

      // Add result to our collection
      allToolResults[functionName] = functionResult;
    }

    // ==========================================
    // STEP 3: FINAL CALL (NO TOOLS, FRESH MESSAGES)
    // ==========================================
    // 👇 THIS IS THE FIX: We create a completely new message array. 
    // We do NOT pass the 'tools' array, and we do NOT pass the tool_calls history.
    // This prevents the model from hallucinating fake tools.

    const finalMessages = [
      { 
        role: "system", 
        content: `You are the elite AI Virtual CFO. The user asked: "${question}". 
Here is the live data fetched from the database: 
${JSON.stringify(allToolResults, null, 2)}

Based ON THIS DATA ONLY, generate your final response.
MANDATORY FORMAT:
📊 **Executive Summary**
⚠️ **Critical Warnings**
🚀 **Strategic Action Plan` 
      }
    ];

    const finalResponse = await openai.chat.completions.create({
      model: process.env.AI_MODEL,
      messages: finalMessages,
      // 🚫 NO 'tools' PARAMETER HERE. GUARANTEED NO TOOL ERRORS.
    });

    return finalResponse.choices[0].message.content;

  } catch (error) {
    console.error('AI Error:', error);
    throw new Error('Failed to get response from AI');
  }
}