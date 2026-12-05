import env from './config/env.js';
import connectDB from './config/db.js';
import http from 'http';
import { initSocket } from './config/socket.js';
import app from './app.js';
import cron from 'node-cron';
import { checkAndSendReorderAlerts } from './modules/reports/reorder.service.js';

process.on('unhandledRejection', (reason) => console.error('🔥 Unhandled Rejection:', reason));
process.on('uncaughtException', (err) => console.error('🔥 Uncaught Exception:', err));

(async () => {
  await connectDB();

  const httpServer = http.createServer(app);
  initSocket(httpServer);

  // 👇 SETUP CRON JOB (Every day at 8:00 AM) 👇
  cron.schedule('0 8 * * *', () => {
    console.log('⏰ [CRON] Running daily low stock check...');
    checkAndSendReorderAlerts().catch(err => console.error('Cron Reorder Error:', err));
  }, {
    timezone: "Asia/Kolkata" // Set to Indian Standard Time
  });

  // 👇 ONLY ONE LISTEN COMMAND 👇
  httpServer.listen(env.PORT, () => {
    console.log(`🚀 Backend running on port ${env.PORT} (${env.NODE_ENV})`);
    console.log(`⏰ [CRON] Low stock email scheduled for 8:00 AM daily.`);
  });
})();