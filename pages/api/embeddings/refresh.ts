import fs from 'fs/promises';
import path from 'path';
import type { NextApiRequest, NextApiResponse } from 'next';
import { getEmbedding } from '../../../lib/embeddings';

const OPPS = path.join(process.cwd(), 'data', 'opportunities.json');
const OUT = path.join(process.cwd(), 'data', 'opportunities_embeddings.json');

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();

  try {
    const raw = await fs.readFile(OPPS, 'utf8');
    const ops = JSON.parse(raw || '[]');

    const out: Record<string, number[]> = {};
    for (const o of ops) {
      const text = [o.title, o.description, (o.skills || []).join(' ')].filter(Boolean).join('\n');
      try {
        const emb = await getEmbedding(text);
        if (emb) out[o.id] = emb;
      } catch (e) {
        console.error('embed error', e);
      }
    }

    await fs.writeFile(OUT, JSON.stringify(out, null, 2), 'utf8');
    res.status(200).json({ ok: true, count: Object.keys(out).length });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || String(e) });
  }
}
