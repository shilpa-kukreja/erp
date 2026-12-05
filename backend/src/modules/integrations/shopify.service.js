import crypto from 'crypto';
import mongoose from 'mongoose';
import SalesOrder from '../../models/SalesOrder.js';
import Product from '../../models/Product.js';
import Party from '../../models/Party.js';
import Godown from '../../models/Godown.js';
import WebhookEvent from '../../models/WebhookEvent.js';
import * as stockService from '../stock/stock.service.js';
import { getNextSequence } from '../../models/Counter.js'; // 👈 MAKE SURE THIS IS HERE

export function verifyShopifyWebhook(rawBody, hmacHeader, secret) {
  if (!hmacHeader) return false;
  const generatedHash = crypto
    .createHmac('sha256', secret)
    .update(rawBody, 'utf8')
    .digest('base64');
  return crypto.timingSafeEqual(Buffer.from(generatedHash), Buffer.from(hmacHeader));
}

export async function processShopifyOrder(rawBody, hmacHeader, secret) {
  // 1. Verify HMAC (Uncomment this when using real Shopify)
  if (!verifyShopifyWebhook(rawBody, hmacHeader, secret)) {
    throw new Error('Invalid HMAC signature');
  }

  // 2. Parse the Buffer into JSON
  let payload;
  try {
    payload = JSON.parse(rawBody.toString('utf8'));
  } catch (err) {
    throw new Error('Failed to parse webhook JSON');
  }

  const shopifyOrderId = payload.id.toString();
  const topic = 'orders/create';

  // 3. Idempotency Check
  const existingOrder = await SalesOrder.findOne({ sourceOrderId: shopifyOrderId });
  if (existingOrder) {
    await WebhookEvent.create({ eventId: shopifyOrderId, topic, status: 'success', error: 'Order already exists (skipped)' });
    return;
  }

  const session = await mongoose.startSession();
  
  try {
    await session.withTransaction(async () => {
      // 4. Find or Create the Party
      const customerName = payload.customer ? `${payload.customer.first_name} ${payload.customer.last_name}`.trim() : 'Shopify Customer';
      const customerPhone = payload.customer?.phone || payload.shipping_address?.phone || '';
      
      let party = await Party.findOne({ name: customerName, type: 'customer' }).session(session);
      if (!party) {
        party = await Party.create([{
          type: 'customer',
          name: customerName,
          phone: customerPhone,
          address: {
            line1: payload.shipping_address?.address1 || '',
            city: payload.shipping_address?.city || '',
            state: payload.shipping_address?.province || '',
            pincode: payload.shipping_address?.zip || '',
          }
        }], { session });
        party = party[0];
      }

      // 5. Get Default Godown
      const godown = await Godown.findOne({ isDefault: true }).session(session);
      if (!godown) throw new Error('No default godown configured in ERP');

      // 6. Map Line Items
      const items = [];
      let subTotalPaise = 0;
      let taxPaise = 0;

      for (const line of payload.line_items) {
        const sku = line.sku;
        if (!sku) continue;

        const product = await Product.findOne({ sku: sku }).session(session);
        if (!product) {
          throw new Error(`Product with SKU ${sku} not found in ERP. Order failed.`);
        }

        const qty = line.quantity;
        const unitPricePaise = Math.round(parseFloat(line.price) * 100);
        const lineSub = qty * unitPricePaise;
        const lineTax = Math.round((lineSub * product.taxRate) / 100);

        subTotalPaise += lineSub;
        taxPaise += lineTax;

        items.push({
          productId: product._id,
          name: product.name,
          sku: product.sku,
          unitSymbol: 'pc',
          qty,
          unitPricePaise,
          taxRate: product.taxRate,
          lineSubtotalPaise: lineSub,
          lineTaxPaise: lineTax,
          lineTotalPaise: lineSub + lineTax,
        });
      }

      if (items.length === 0) throw new Error('No matching items in order');

      // 7. Generate Order No
      const year = new Date().getFullYear();
      const seq = await getNextSequence(`order_${year}`);
      const orderNo = `ORD-${year}-${String(seq).padStart(4, '0')}`;

      // 8. Create SalesOrder
      const order = await SalesOrder.create([{
        orderNo,
        partyId: party._id,
        godownId: godown._id,
        channel: 'online',
        sourceOrderId: shopifyOrderId,
        items,
        subTotalPaise,
        taxPaise,
        grandTotalPaise: subTotalPaise + taxPaise,
        status: 'confirmed',
        confirmedAt: new Date(),
        createdBy: new mongoose.Types.ObjectId(), // System user
        notes: `Shopify Order Name: ${payload.name}`,
      }], { session });

      // 9. Reserve Stock
      const stockItems = items.map(i => ({ productId: i.productId, godownId: godown._id, qty: i.qty }));
      try {
        await stockService.reserveStock({ orderId: order[0]._id, items: stockItems }, null);
      } catch (err) {
        throw new Error(`Stock reservation failed: ${err.message}`);
      }

      // 10. Log Success
      await WebhookEvent.create([{
        eventId: shopifyOrderId,
        topic,
        status: 'success',
        payload: { orderNo }
      }], { session });
    });

  } catch (error) {
    await WebhookEvent.create({ eventId: shopifyOrderId, topic, status: 'failed', error: error.message });
    throw error;
  } finally {
    await session.endSession();
  }
}