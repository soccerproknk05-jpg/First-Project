import fs from 'fs/promises';
import path from 'path';
import type { NextApiRequest, NextApiResponse } from 'next';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../auth/[...nextauth]';

const QUEUE = path.join(process.cwd(), 'data', 'embed_queue.json');

async function readQueue() {
  try {
    const raw = await fs.readFile(QUEUE, 'utf8');
    return JSON.parse(raw || '[]');
  } catch {
    return [];
  }
}

async function writeQueue(q: any) {
  await fs.mkdir(path.join(process.cwd(), 'data'), { recursive: true });
  await fs.writeFile(QUEUE, JSON.stringify(q, null, 2), 'utf8');
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const session = await getServerSession(req, res, authOptions as any);
  if (!session) return res.status(401).json({ error: 'Not authenticated' });

  if (req.method !== 'POST') return res.status(405).end();

  try {
    const items = Array.isArray(req.body) ? req.body : [req.body];
    const q = await readQueue();
    for (const it of items) {
      if (!it.id || !it.text) continue;
      q.push({ id: it.id, text: it.text, status: 'pending', enqueuedAt: new Date().toISOString() });
    }
    await writeQueue(q);
    res.status(200).json({ ok: true, enqueued: items.length });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || String(e) });
  }
}
