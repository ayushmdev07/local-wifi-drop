import http from 'http';
import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';
import qrcode from 'qrcode-terminal';
import { getLocalIPv4Address, generateSessionToken } from './config/network.js';
import { createAuthTokenMiddleware } from './middleware/authToken.js';
import { createFileRoutes } from './routes/fileRoutes.js';
import { registerSyncHandlers } from './sockets/syncHandler.js';
import { DROP_DIRECTORY } from './middleware/upload.js';
import path from 'path';
import { fileURLToPath } from 'url';
import QRCode from 'qrcode';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT || 5050;
const LOCAL_IP = getLocalIPv4Address();
const SESSION_TOKEN = generateSessionToken(6);
const SERVER_URL = `http://${LOCAL_IP}:${PORT}`;

const app = express();
const httpServer = http.createServer(app);
const dropHistory = [];

const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

app.use(cors());
app.use(express.json());

// Serve the PC Drag & Drop Web UI
app.use(express.static(path.join(__dirname, 'public')));

// Localhost-only config so the PC browser auto-pairs without typing the token
app.get('/api/local-config', async (req, res) => {
  const remoteIp = req.socket.remoteAddress || '';
  const isLocalhost =
    remoteIp === '127.0.0.1' ||
    remoteIp === '::1' ||
    remoteIp === '::ffff:127.0.0.1';

  if (!isLocalhost) {
    return res.status(403).json({ error: 'Local PC access only' });
  }

  const qrPayload = JSON.stringify({
    url: SERVER_URL,
    token: SESSION_TOKEN,
  });
  const qrDataUrl = await QRCode.toDataURL(qrPayload, {
    width: 220,
    margin: 2,
  });

  return res.json({
    serverUrl: SERVER_URL,
    token: SESSION_TOKEN,
    qrDataUrl,
  });
});

// Public health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Local Wi-Fi Drop server is running',
    serverUrl: SERVER_URL,
  });
});

// Protected file upload & download routes
const requireSessionToken = createAuthTokenMiddleware(SESSION_TOKEN);
app.use('/api', requireSessionToken, createFileRoutes(io, dropHistory));

// Protected Socket.io connection
io.use((socket, next) => {
  const clientToken = socket.handshake.auth?.token;
  if (clientToken !== SESSION_TOKEN) {
    return next(new Error('Invalid session token'));
  }
  next();
});

registerSyncHandlers(io, dropHistory);

httpServer.listen(PORT, '0.0.0.0', () => {
  const pairingPayload = JSON.stringify({
    url: SERVER_URL,
    token: SESSION_TOKEN,
  });

  console.clear();
  console.log('===============================================');
  console.log('   Local Wi-Fi File & Clipboard Drop Server    ');
  console.log('===============================================');
  console.log(`URL   : ${SERVER_URL}`);
  console.log(`Token : ${SESSION_TOKEN}`);
  console.log(`Saves : ${DROP_DIRECTORY}`);
  console.log('\nScan this QR code from the mobile app:\n');

  qrcode.generate(pairingPayload, { small: true });
});