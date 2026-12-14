import type { VercelRequest, VercelResponse } from '@vercel/node';
import { setSecurityHeaders, sendError, checkRateLimit } from '../../_lib/http.js';
import { db } from '../../_lib/db.js';
import { workspaces, members } from '../../_lib/schema.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setSecurityHeaders(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return sendError(res, 405, 'METHOD_NOT_ALLOWED', 'POST only');

  const ip = (req.headers['x-forwarded-for'] as string) || 'local';
  const rl = checkRateLimit(`ws-create:${ip}`, 10);
  if (!rl.allowed) {
    res.setHeader('Retry-After', String(rl.retryAfter));
    return sendError(res, 429, 'RATE_LIMITED', 'Too many workspace requests.');
  }

  if (!db) {
    return sendError(res, 503, 'DB_UNAVAILABLE', 'Database is not configured.');
  }

  try {
    const [ws] = await db.insert(workspaces).values({}).returning();
    const seedMembers = [
      { workspaceId: ws.id, name: 'Aarav Mehta', avatarColor: '#C85A32' },
      { workspaceId: ws.id, name: 'Diya Nair', avatarColor: '#2F6F5E' },
      { workspaceId: ws.id, name: 'Kabir Sharma', avatarColor: '#5B4B8A' },
      { workspaceId: ws.id, name: 'Ananya Iyer', avatarColor: '#B45309' },
      { workspaceId: ws.id, name: 'Rohan Kulkarni', avatarColor: '#2563EB' },
      { workspaceId: ws.id, name: 'Meera Krishnan', avatarColor: '#9D174D' },
    ];
    await db.insert(members).values(seedMembers);
    return res.status(201).json({ ok: true, data: { workspaceId: ws.id } });
  } catch {
    return sendError(res, 500, 'INTERNAL_ERROR', 'Failed to create workspace.');
  }
}
