import { IncomingForm } from 'formidable';
import fs from 'fs/promises';
import path from 'path';
import type { NextApiRequest, NextApiResponse } from 'next';
import { parse } from 'csv-parse/sync';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../auth/[...nextauth]';
import { getEmbedding } from '../../../lib/embeddings';
import { moderateText } from '../../../lib/moderation';

export const config = { api: { bodyParser: false } };

const OPPS = path.join(process.cwd(), 'data', 'opportunities.json');
const EMBEDS = path.join(process.cwd(), 'data', 'opportunities_embeddings.json');

async function readJson(p: string, fallback: any) {
  try {
    const raw = await fs.readFile(p, 'utf8');
    return JSON.parse(raw || '');
  } catch {
    return fallback;
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const session = await getServerSession(req, res, authOptions as any);
  if (!session) return res.status(401).json({ error: 'Not authenticated' });

  if (req.method !== 'POST') return res.status(405).end();

  const form = new IncomingForm({ keepExtensions: true });
  form.parse(req, async (err, fields, files) => {
    try {
      if (err) throw err;
      const file = (files.file as any) || Object.values(files)[0];
      if (!file) return res.status(400).json({ error: 'No CSV uploaded' });

      const data = await fs.readFile(file.filepath || file.path, 'utf8');
      const records = parse(data, { columns: true, skip_empty_lines: true });

      const existing = await readJson(OPPS, []);
      const embeds = await readJson(EMBEDS, {});

      const added: any[] = [];
      for (let i = 0; i < records.length; i++) {
        const r = records[i];
        const id = r.id || `opp-${Date.now()}-${i}`;
        const skills = (r.skills || '').split(/[;,]/).map((s: string) => s.trim()).filter(Boolean);
        const minAge = r.minAge ? Number(r.minAge) : undefined;
        const maxAge = r.maxAge ? Number(r.maxAge) : undefined;
        const remote = String((r.remote || '').toLowerCase()) === 'true' || String((r.remote || '')).toLowerCase() === 'remote';

        const opp = {
          id,
          title: r.title || r.name || 'Untitled',
          type: r.type || 'other',
          description: r.description || r.desc || '',
          minAge,
          maxAge,
          location: r.location || 'Any',
          skills,
          remote,
        };

        // moderate description and title
        try {
          const mod = await moderateText([opp.title, opp.description].join('\n'));
          if (!mod.safe) {
            (opp as any).flagged = true;
            (opp as any).flagReasons = mod.reasons;
          }
        } catch (e) {
          // ignore moderation errors
        }

        existing.push(opp);

        // compute embedding if possible
        try {
          const text = [opp.title, opp.description, (opp.skills || []).join(' ')].join('\n');
          const emb = await getEmbedding(text);
          if (emb) embeds[opp.id] = emb;
        } catch (e) {
          console.error('embedding failed for', id, e);
        }

        added.push(opp);
      }

      await fs.mkdir(path.dirname(OPPS), { recursive: true });
      await fs.writeFile(OPPS, JSON.stringify(existing, null, 2), 'utf8');
      await fs.mkdir(path.dirname(EMBEDS), { recursive: true });
      await fs.writeFile(EMBEDS, JSON.stringify(embeds, null, 2), 'utf8');

      res.status(200).json({ ok: true, addedCount: added.length, addedIds: added.map((a) => a.id) });
    } catch (e: any) {
      res.status(500).json({ error: e?.message || String(e) });
    }
  });
}
