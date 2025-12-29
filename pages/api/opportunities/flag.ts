import fs from 'fs/promises';
import path from 'path';
import type { NextApiRequest, NextApiResponse } from 'next';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../auth/[...nextauth]';

const OPPS = path.join(process.cwd(), 'data', 'opportunities.json');

async function readOpps() {
  try {
    const raw = await fs.readFile(OPPS, 'utf8');
    return JSON.parse(raw || '[]');
  } catch {
    return [];
  }
}

async function writeOpps(data: any) {
  await fs.mkdir(path.join(process.cwd(), 'data'), { recursive: true });
  await fs.writeFile(OPPS, JSON.stringify(data, null, 2), 'utf8');
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const session = await getServerSession(req, res, authOptions as any);
  if (!session) return res.status(401).json({ error: 'Not authenticated' });

  if (req.method !== 'POST') return res.status(405).end();

  try {
    const { id, action } = req.body;
    if (!id || !action) return res.status(400).json({ error: 'Missing id or action' });

    const opps = await readOpps();
    const idx = opps.findIndex((o: any) => o.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Not found' });

    if (action === 'clear') {
      delete opps[idx].flagged;
      delete opps[idx].flagReasons;
    } else if (action === 'reject') {
      opps.splice(idx, 1);
    } else if (action === 'flag') {
      opps[idx].flagged = true;
      opps[idx].flagReasons = opps[idx].flagReasons || ['manually flagged'];
    }

    await writeOpps(opps);
    res.status(200).json({ ok: true });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || String(e) });
  }
}
