import nodemailer from 'nodemailer';
import EmailLog from '../../../models/EmailLog.js';

// Setup SMTP Transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: process.env.SMTP_PORT === '465', // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendEmail(to, subject, html, template = 'custom') {
  try {
    if (!to) throw new Error('Recipient email is required');

    await transporter.sendMail({
      from: process.env.SMTP_FROM || '"ERP System" <noreply@erp.com>',
      to,
      subject,
      html,
    });

    await EmailLog.create({ to, subject, status: 'sent', template });
    return { success: true };
  } catch (error) {
    console.error('Email Send Error:', error.message);
    await EmailLog.create({ to, subject, status: 'failed', error: error.message, template });
    throw error;
  }
}

export async function sendOrderDispatchEmail(order) {
  const email = order.partyEmail;
  
  // 👇 ADD THESE LOGS 👇
  console.log('📧 [EMAIL] Attempting to send dispatch email...');
  console.log('📧 [EMAIL] Recipient:', email);

  if (!email) {
    console.log('⚠️ [EMAIL] Skipped: No email address found for this party.');
    return; 
  }
  

  const trackingLink = order.dispatchMeta?.courier?.trackingUrl || '#';
  const awb = order.dispatchMeta?.courier?.awb || 'Pending';

  // Premium HTML Template
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e4e4e7; border-radius: 8px; overflow: hidden;">
      <div style="background-color: #4f46e5; padding: 20px; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 24px;">Order Dispatched! 📦</h1>
      </div>
      <div style="padding: 30px; background-color: #ffffff;">
        <p style="font-size: 16px; color: #3f3f46;">Hi <strong>${order.partyName}</strong>,</p>
        <p style="font-size: 16px; color: #3f3f46;">Great news! Your order <strong>${order.orderNo}</strong> has been dispatched and is on its way to you.</p>
        
        <div style="background-color: #f4f4f5; padding: 15px; border-radius: 6px; margin: 20px 0;">
          <p style="margin: 0 0 10px 0; color: #71717a; font-size: 14px;">Tracking Details:</p>
          <p style="margin: 0; font-size: 16px; color: #18181b;"><strong>AWB Number:</strong> ${awb}</p>
        </div>

        <div style="text-align: center; margin-top: 30px;">
          <a href="${trackingLink}" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Track Your Order</a>
        </div>
        
        <p style="font-size: 14px; color: #71717a; margin-top: 30px;">Thank you for your business!</p>
      </div>
      <div style="background-color: #f8fafc; padding: 15px; text-align: center; font-size: 12px; color: #a1a1aa;">
        This is an automated email from your ERP System.
      </div>
    </div>
  `;

  await sendEmail(email, `Order ${order.orderNo} Dispatched`, html, 'dispatch');
}