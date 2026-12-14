import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'node:crypto';
import { db } from './db.js';
import { workspaces } from './schema.js';
import { eq } from 'drizzle-orm';

const RATE_WINDOW_MS = 60 * 1000;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, limit: number): { allowed: boolean; retryAfter: number } {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return { allowed: true, retryAfter: 0 };
  }
  if (bucket.count >= limit) {
    return { allowed: false, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  bucket.count += 1;
  return { allowed: true, retryAfter: 0 };
}

export function setSecurityHeaders(res: VercelResponse) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  const allowedOrigin = process.env.ALLOWED_ORIGIN;
  if (allowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Workspace-Id, Idempotency-Key');
  }
}

export function sendError(
  res: VercelResponse,
  status: number,
  code: string,
  message: string,
  fields?: Record<string, string>
) {
  return res.status(status).json({
    error: { code, message, ...(fields ? { fields } : {}) },
  });
}

export function logEvent(level: 'info' | 'error', event: string, meta: Record<string, unknown> = {}) {
  console.log(
    JSON.stringify({
      ts: new Date().toISOString(),
      level,
      requestId: crypto.randomUUID(),
      event,
      ...meta,
    })
  );
}

export async function requireWorkspace(req: VercelRequest, res: VercelResponse): Promise<string | null> {
  if (!db) {
    sendError(res, 503, 'DB_UNAVAILABLE', 'Database is not configured.');
    return null;
  }
  const wsId = req.headers['x-workspace-id'];
  if (!wsId || typeof wsId !== 'string') {
    sendError(res, 401, 'UNAUTHORIZED', 'Missing X-Workspace-Id header.');
    return null;
  }

  try {
    const [ws] = await db.select().from(workspaces).where(eq(workspaces.id, wsId)).limit(1);
    if (!ws) {
      sendError(res, 401, 'INVALID_WORKSPACE', 'Workspace not found or expired.');
      return null;
    }

    // Update last_seen_at at most once per minute
    if (Date.now() - new Date(ws.lastSeenAt).getTime() > 60_000) {
      await db
        .update(workspaces)
        .set({ lastSeenAt: new Date() })
        .where(eq(workspaces.id, wsId));
    }
    return ws.id;
  } catch (err) {
    logEvent('error', 'workspace_lookup_failed', { error: String(err) });
    sendError(res, 503, 'DB_UNAVAILABLE', 'Database temporarily unavailable.');
    return null;
  }
}
