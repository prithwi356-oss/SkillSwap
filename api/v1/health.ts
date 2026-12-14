import type { VercelRequest, VercelResponse } from '@vercel/node';
import { setSecurityHeaders } from '../_lib/http.js';
import { db } from '../_lib/db.js';
import { sql } from 'drizzle-orm';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setSecurityHeaders(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: { code: 'METHOD_NOT_ALLOWED', message: 'GET only' } });

  try {
    if (db) {
      await db.execute(sql`SELECT 1`);
    }
    return res.status(200).json({
      ok: true,
      status: 'healthy',
      db: db ? 'connected' : 'unconfigured',
      timestamp: new Date().toISOString(),
    });
  } catch {
    return res.status(503).json({
      error: { code: 'DB_UNAVAILABLE', message: 'Database temporarily unavailable.' },
    });
  }
}
