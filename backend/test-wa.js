import makeWASocket, { useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } from '@whiskeysockets/baileys';
import qrcodeTerminal from 'qrcode-terminal';
import pino from 'pino';
import fs from 'fs/promises';

async function test() {
  try {
    console.log("1. Cleaning old folder...");
    await fs.rm('test-auth', { recursive: true, force: true });

    console.log("2. Fetching latest Baileys version...");
    const { version } = await fetchLatestBaileysVersion();
    console.log("   Using version:", version);

    console.log("3. Loading auth state...");
    const { state, saveCreds } = await useMultiFileAuthState('test-auth');

    console.log("4. Creating socket...");
    const sock = makeWASocket({
      version,
      auth: state,
      printQRInTerminal: false, // 👈 TURN THIS OFF
      logger: pino({ level: 'silent' }),
      browser: ['ERP System', 'Chrome', '1.0.0']
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update) => {
      const { connection, lastDisconnect, qr } = update;
      
      if (qr) {
        console.log("\n📸 QR Code Generated! Scan below:");
        // 👇 THIS DRAWS THE QR CODE IN THE TERMINAL 👇
        qrcodeTerminal.generate(qr, { small: true });
      }

      if (connection === 'open') {
        console.log("✅ CONNECTED SUCCESSFULLY!");
        process.exit(0);
      }
      
      if (connection === 'close') {
        const code = lastDisconnect?.error?.output?.statusCode;
        console.log(`❌ CLOSED. Code: ${code}`);
        process.exit(1);
      }
    });
  } catch (err) {
    console.error("🚨 FATAL ERROR:", err);
  }
}

test();