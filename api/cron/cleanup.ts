import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db } from '../_lib/db.js';
import { workspaces } from '../_lib/schema.js';
import { lt } from 'drizzle-orm';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!db) {
    return res.status(503).json({ error: { code: 'DB_UNAVAILABLE', message: 'Database not configured.' } });
  }
  const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const deleted = await db
    .delete(workspaces)
    .where(lt(workspaces.lastSeenAt, cutoff))
    .returning({ id: workspaces.id });

  return res.status(200).json({ ok: true, deletedCount: deleted.length });
}
