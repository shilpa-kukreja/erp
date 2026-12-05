import axios from 'axios';
import SalesOrder from '../../models/SalesOrder.js';
import env from '../../config/env.js';

const BASE_URL = 'https://apiv2.shiprocket.in/v1/external';

let cachedToken = null;
let tokenExpiry = null;

async function getShiprocketToken() {
  if (cachedToken && tokenExpiry && Date.now() < tokenExpiry) {
    return cachedToken;
  }

  const res = await axios.post(`${BASE_URL}/auth/login`, {
    email: process.env.SHIPROCKET_EMAIL,
    password: process.env.SHIPROCKET_PASSWORD,
  });

  cachedToken = res.data.token;
  // Shiprocket tokens are valid for 10 days, we cache for 9 days
  tokenExpiry = Date.now() + 9 * 24 * 60 * 60 * 1000; 
  return cachedToken;
}

export async function createShipmentForOrder(orderId) {
  const order = await SalesOrder.findById(orderId).populate('partyId').lean();
  if (!order) throw new Error('Order not found');
  if (order.status !== 'packed') throw new Error('Order must be packed before creating a shipment');
  if (order.dispatchMeta?.courier?.awb) throw new Error('Shipment already created for this order');

  const token = await getShiprocketToken();

  // 1. Create Ad-hoc Order in Shiprocket
  const payload = {
    order_id: order.orderNo,
    order_date: new Date(order.createdAt).toISOString().split('T')[0],
    pickup_location: "Primary", // Needs to match your Shiprocket pickup location name
    billing_customer_name: order.partyId.name,
    billing_last_name: "",
    billing_address: order.partyId.address?.line1 || 'Address Not Provided',
    billing_city: order.partyId.address?.city || 'Mumbai',
    billing_pincode: order.partyId.address?.pincode || '400001',
    billing_state: order.partyId.address?.state || 'Maharashtra',
    billing_country: "India",
    billing_email: order.partyId.email || "test@example.com",
    billing_phone: order.partyId.phone || "9999999999",
    shipping_is_billing: true,
    order_items: order.items.map(item => ({
      name: item.name,
      sku: item.sku,
      units: item.qty,
      selling_price: item.unitPricePaise / 100,
    })),
    payment_method: "Prepaid", // Change to COD if needed
    sub_total: order.subTotalPaise / 100,
    length: 10, breadth: 10, height: 10, weight: 0.5, // Default dimensions for now
  };

  const createRes = await axios.post(`${BASE_URL}/orders/create/adhoc`, payload, {
    headers: { Authorization: `Bearer ${token}` }
  });

  const shipmentId = createRes.data.shipment_id;

  // 2. Assign AWB (Courier)
  const awbRes = await axios.post(`${BASE_URL}/courier/assign/awb`, {
    shipment_id: shipmentId
  }, {
    headers: { Authorization: `Bearer ${token}` }
  });

  const awb = awbRes.data.response.data.awb_code;
  const courierName = awbRes.data.response.data.courier_name;
  const trackingUrl = `https://shiprocket.co/tracking/${awb}`;

  // 3. Save AWB to ERP
  await SalesOrder.findByIdAndUpdate(orderId, {
    $set: {
      'dispatchMeta.courier': {
        provider: courierName,
        awb: awb,
        trackingUrl: trackingUrl,
        shipmentId: shipmentId
      }
    }
  });

  return { awb, courierName, trackingUrl };
}