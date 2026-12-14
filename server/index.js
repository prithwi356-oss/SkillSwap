import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  bookSlot,
  cancelBooking,
  completeBooking,
  rateBooking,
  createOffer,
  getBalance,
} from '../src/lib/rules.js';
import { createSeedData, SCHEMA_VERSION } from '../src/lib/seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, 'data.json');
const PORT = Number(process.env.PORT) || 3001;

function loadDb() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      if (parsed && parsed.schemaVersion === SCHEMA_VERSION) {
        return parsed;
      }
    }
  } catch {
    // Fallback to seed data
  }
  const seed = createSeedData();
  saveDb(seed);
  return seed;
}

let writeQueue = Promise.resolve();
function saveDb(state) {
  writeQueue = writeQueue.then(() =>
    fs.promises.writeFile(DATA_FILE, JSON.stringify(state, null, 2), 'utf8')
  );
  return writeQueue;
}

let dbState = loadDb();

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1e6) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 204, {});
  }

  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;

  try {
    if (req.method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, { ok: true, status: 'healthy', timestamp: new Date().toISOString() });
    }

    if (req.method === 'GET' && pathname === '/api/state') {
      const balances = {};
      for (const m of dbState.members) {
        balances[m.id] = getBalance(dbState, m.id);
      }
      return sendJson(res, 200, { ok: true, data: { ...dbState, balances } });
    }

    if (req.method === 'POST' && pathname === '/api/bookings') {
      const body = await readBody(req);
      const result = bookSlot(dbState, body);
      if (!result.ok) return sendJson(res, 400, result);
      dbState = result.data.state;
      await saveDb(dbState);
      return sendJson(res, 201, { ok: true, data: { booking: result.data.booking } });
    }

    const cancelMatch = pathname.match(/^\/api\/bookings\/([^/]+)\/cancel$/);
    if (req.method === 'POST' && cancelMatch) {
      const body = await readBody(req);
      const result = cancelBooking(dbState, { bookingId: cancelMatch[1], memberId: body.memberId });
      if (!result.ok) return sendJson(res, 400, result);
      dbState = result.data.state;
      await saveDb(dbState);
      return sendJson(res, 200, { ok: true, data: { refund: result.data.refund } });
    }

    const completeMatch = pathname.match(/^\/api\/bookings\/([^/]+)\/complete$/);
    if (req.method === 'POST' && completeMatch) {
      const body = await readBody(req);
      const result = completeBooking(dbState, { bookingId: completeMatch[1], mentorId: body.mentorId });
      if (!result.ok) return sendJson(res, 400, result);
      dbState = result.data.state;
      await saveDb(dbState);
      return sendJson(res, 200, { ok: true, data: { earned: result.data.earned } });
    }

    const rateMatch = pathname.match(/^\/api\/bookings\/([^/]+)\/rate$/);
    if (req.method === 'POST' && rateMatch) {
      const body = await readBody(req);
      const result = rateBooking(dbState, { bookingId: rateMatch[1], learnerId: body.learnerId, rating: body.rating });
      if (!result.ok) return sendJson(res, 400, result);
      dbState = result.data.state;
      await saveDb(dbState);
      return sendJson(res, 200, { ok: true, data: { rating: result.data.rating } });
    }

    if (req.method === 'POST' && pathname === '/api/offers') {
      const body = await readBody(req);
      const result = createOffer(dbState, body);
      if (!result.ok) return sendJson(res, 400, result);
      dbState = result.data.state;
      await saveDb(dbState);
      return sendJson(res, 201, { ok: true, data: { offer: result.data.offer } });
    }

    if (req.method === 'POST' && pathname === '/api/reset') {
      dbState = createSeedData();
      await saveDb(dbState);
      return sendJson(res, 200, { ok: true, data: dbState });
    }

    return sendJson(res, 404, { ok: false, error: 'Endpoint not found' });
  } catch (err) {
    return sendJson(res, 400, { ok: false, error: err.message || 'Bad request' });
  }
});

server.listen(PORT, () => {
  console.log(`SkillSwap API server running at http://localhost:${PORT}`);
});
