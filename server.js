const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

const PORT = 3000;
const PUBLIC_DIR = __dirname;
const DB_FILE = path.join(__dirname, 'tickets-db.json');

function getLocalIP() {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return '127.0.0.1';
}

const LOCAL_IP = getLocalIP();
let currentTunnelUrl = '';

// Cargar o inicializar base de datos local centralizada en el servidor
let ticketsDB = [];
try {
  if (fs.existsSync(DB_FILE)) {
    ticketsDB = JSON.parse(fs.readFileSync(DB_FILE, 'utf8') || '[]');
  }
} catch (e) {
  ticketsDB = [];
}

function saveTicketsDB() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(ticketsDB, null, 2), 'utf8');
  } catch (e) {}
}

// Clientes conectados en tiempo real por SSE (Server-Sent Events)
const sseClients = new Set();

function broadcastSSE(data) {
  const msg = `data: ${JSON.stringify(data)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(msg);
    } catch (e) {
      sseClients.delete(client);
    }
  }
}

// Iniciar y mantener activo el túnel público HTTPS de Cloudflare (cloudflared) para que los celulares entren con 4G/5G sin Wi-Fi
function startPublicTunnel() {
  const cloudflaredPath = 'C:\\ProgramData\\cloudflared\\cloudflared.exe';
  const useCloudflared = fs.existsSync(cloudflaredPath);

  try {
    const proc = useCloudflared
      ? spawn(cloudflaredPath, ['tunnel', '--url', `http://${LOCAL_IP}:${PORT}`])
      : spawn('ssh', [
          '-o', 'StrictHostKeyChecking=no',
          '-o', 'ServerAliveInterval=30',
          '-R', `80:${LOCAL_IP}:${PORT}`,
          'nokey@localhost.run'
        ]);

    const parseOutput = (chunk) => {
      const text = chunk.toString();
      const cfMatch = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
      const lhrMatch = text.match(/https:\/\/[a-z0-9-]+\.lhr\.life/i);
      const found = (cfMatch && cfMatch[0]) || (lhrMatch && lhrMatch[0]);
      if (found) {
        const newUrl = found + '/';
        if (newUrl !== currentTunnelUrl) {
          currentTunnelUrl = newUrl;
          console.log(`🌐 URL Pública Cloudflare 4G/5G Activa para QR: ${currentTunnelUrl}`);
          broadcastSSE({ type: 'TUNNEL_URL_UPDATED', tunnelUrl: currentTunnelUrl });
        }
      }
    };

    proc.stdout.on('data', parseOutput);
    proc.stderr.on('data', parseOutput);

    proc.on('close', () => {
      setTimeout(startPublicTunnel, 3000);
    });
    proc.on('error', () => {});
  } catch (e) {}
}

const MIME_TYPES = {
  '.html': 'text/html; charset=UTF-8',
  '.js': 'text/javascript; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function readJsonBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', chunk => { body += chunk.toString(); });
    req.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'));
      } catch (e) {
        resolve({});
      }
    });
  });
}

const handleRequest = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url, `http://${req.headers.host || '192.168.2.193:3000'}`);
  const pathname = parsedUrl.pathname;

  // Endpoint para consultar la URL pública 4G/5G actual
  if (pathname === '/api/tunnel' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, tunnelUrl: currentTunnelUrl }));
    return;
  }

  // 1. Endpoint SSE en Tiempo Real
  if (pathname === '/api/stream' && req.method === 'GET') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*'
    });
    res.write(`data: ${JSON.stringify({ type: 'CONNECTED', tunnelUrl: currentTunnelUrl, timestamp: Date.now() })}\n\n`);
    sseClients.add(res);
    req.on('close', () => {
      sseClients.delete(res);
    });
    return;
  }

  // 2. Endpoint para verificar si un QR de 1 uso ya fue utilizado
  if (pathname === '/api/qr-check' && req.method === 'GET') {
    const qrToken = (parsedUrl.searchParams.get('qr') || '').trim();
    const existing = qrToken ? ticketsDB.find(t => t.qrToken === qrToken) : null;
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, used: Boolean(existing), ticket: existing || null }));
    return;
  }

  // 2b. Endpoint para disparar giro o resultado entre Celular y Ruleta PC
  if (pathname === '/api/event' && req.method === 'POST') {
    const payload = await readJsonBody(req);
    if (payload.type === 'TRIGGER_SPIN' && payload.qrToken) {
      const alreadyUsed = ticketsDB.find(t => t.qrToken === payload.qrToken);
      if (alreadyUsed) {
        console.log(`[QR BLOQUEADO - YA USADO 1 VEZ] QR: ${payload.qrToken}`);
        res.writeHead(409, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, alreadyUsed: true, ticket: alreadyUsed }));
        return;
      }
      if (payload.ticket && payload.ticket.codigo) {
        payload.ticket.qrToken = payload.qrToken;
        const exists = ticketsDB.find(t => t.codigo === payload.ticket.codigo);
        if (!exists) {
          ticketsDB.unshift(payload.ticket);
          saveTicketsDB();
        }
      }
    }
    console.log(`[EVENTO QR/RULETA] ${payload.type} | Sucursal: ${payload.branch}`);
    broadcastSSE(payload);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  // 3. Endpoint para obtener todos los Vouchers
  if (pathname === '/api/tickets' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, tickets: ticketsDB }));
    return;
  }

  // 4. Endpoint para registrar un nuevo Voucher
  if (pathname === '/api/tickets' && req.method === 'POST') {
    const ticket = await readJsonBody(req);
    if (ticket && ticket.codigo) {
      const exists = ticketsDB.find(t => t.codigo === ticket.codigo);
      if (!exists) {
        ticketsDB.unshift(ticket);
        saveTicketsDB();
      }
      broadcastSSE({ type: 'DB_UPDATED', ticket });
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, ticket }));
    return;
  }

  // 5. Endpoint para canjear un Voucher en Caja
  if (pathname === '/api/redeem' && req.method === 'POST') {
    const { codigo, sucursalCanje, notas, fechaCanje } = await readJsonBody(req);
    const cleanCode = (codigo || '').trim().toUpperCase();
    const item = ticketsDB.find(t => t.codigo === cleanCode);
    if (!item) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, message: `El voucher '${cleanCode}' no existe.` }));
      return;
    }
    if (item.estado === 'CANJEADO') {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        ok: false,
        alreadyRedeemed: true,
        message: `¡ALERTA! Este voucher ya fue CANJEADO el ${item.fechaCanje} en ${item.sucursalCanje}.`,
        ticket: item
      }));
      return;
    }
    item.estado = 'CANJEADO';
    item.sucursalCanje = sucursalCanje || 'Caja';
    item.cajeroNotas = notas || '';
    item.fechaCanje = fechaCanje || new Date().toLocaleString('es-AR');
    saveTicketsDB();
    broadcastSSE({ type: 'DB_UPDATED', ticket: item });

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, ticket: item }));
    return;
  }

  // Archivos estáticos (index.html, etc.)
  let cleanUrl = pathname;
  if (cleanUrl === '/' || cleanUrl === '') {
    cleanUrl = '/index.html';
  }

  const safePath = path.normalize(cleanUrl).replace(/^(\.\.[\/\\])+/, '');
  const filePath = path.join(PUBLIC_DIR, safePath);

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=UTF-8' });
      res.end('404 Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-cache'
    });

    if (cleanUrl === '/index.html') {
      console.log(`[HTTP GET] Sirviendo Ruleta Halloween a ${req.socket.remoteAddress} (${req.url})`);
      fs.readFile(filePath, 'utf8', (readErr, html) => {
        if (readErr) {
          res.end('Error reading index.html');
          return;
        }
        const injected = html.replace(
          /<script>/i,
          `<script>window.__LIVE_TUNNEL_URL__ = ${JSON.stringify(currentTunnelUrl || '')}; window.__LOCAL_SERVER_ORIGIN__ = ${JSON.stringify(`http://${LOCAL_IP}:${PORT}`)};\n`
        );
        res.end(injected);
      });
      return;
    }

    const stream = fs.createReadStream(filePath);
    stream.pipe(res);
  });
};

const server = http.createServer(handleRequest);

server.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(`🎄 Servidor Ruleta Navidad + API Real-Time Activo`);
  console.log(`------------------------------------------------------`);
  console.log(`💻 Local: http://localhost:${PORT}`);
  console.log(`📱 Red Local (Puerto 3000): http://${LOCAL_IP}:${PORT}`);
  console.log(`======================================================\n`);
  startPublicTunnel();
});

const server80 = http.createServer(handleRequest);
server80.on('error', () => {});
server80.listen(80, () => {
  console.log(`✅ Puerto 80 también activo: http://localhost/ y http://${LOCAL_IP}/`);
});
