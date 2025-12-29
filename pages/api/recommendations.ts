import fs from 'fs/promises';
import path from 'path';
import type { NextApiRequest, NextApiResponse } from 'next';
import { getEmbedding, cosine } from '../../lib/embeddings';

const OPPORTUNITIES = path.join(process.cwd(), 'data', 'opportunities.json');
const EMBEDS = path.join(process.cwd(), 'data', 'opportunities_embeddings.json');

function scoreMatch(skills: string[], opp: any) {
  const need = (opp.skills || []).map((s: string) => s.toLowerCase());
  const have = (skills || []).map((s: string) => s.toLowerCase());
  const common = need.filter((s: string) => have.includes(s));
  return common.length;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const body = req.method === 'GET' ? req.query : req.body;
    const skills = (body.skills || []) as string[];
    const age = body.age ? Number(body.age) : undefined;
    const textForEmbedding = (body.textForEmbedding as string) || (skills || []).join(' ');

    const raw = await fs.readFile(OPPORTUNITIES, 'utf8');
    let data = JSON.parse(raw || '[]');

    if (age) {
      data = data.filter((o: any) => (!o.minAge || age >= o.minAge) && (!o.maxAge || age <= o.maxAge));
    }

    // Try semantic matching if embeddings exist and OPENAI_API_KEY present
    let useSemantic = false;
    let queryEmb: number[] | null = null;
    try {
      const embRaw = await fs.readFile(EMBEDS, 'utf8');
      const embeds = JSON.parse(embRaw || '{}');
      if (Object.keys(embeds).length > 0 && process.env.OPENAI_API_KEY) {
        useSemantic = true;
        queryEmb = await getEmbedding(textForEmbedding);
        if (!queryEmb) useSemantic = false;
        else {
          // attach similarity scores
          data = data.map((o: any) => ({ ...o, score: 0 }));
          const scores = data.map((o: any) => {
            const oppEmb = embeds[o.id];
            const sim = oppEmb && Array.isArray(oppEmb) ? cosine(queryEmb as number[], oppEmb) : 0;
            return sim;
          });
          for (let i = 0; i < data.length; i++) data[i].score = scores[i];
          data.sort((a: any, b: any) => b.score - a.score || a.title.localeCompare(b.title));
          return res.status(200).json(data.slice(0, 10));
        }
      }
    } catch (e) {
      // ignore and fallback to basic match
      useSemantic = false;
    }

    // fallback: simple skills overlap score
    const scored = data
      .map((o: any) => ({ ...o, score: scoreMatch(skills, o) }))
      .sort((a: any, b: any) => b.score - a.score || a.title.localeCompare(b.title));

    res.status(200).json(scored.slice(0, 10));
  } catch (e: any) {
    res.status(500).json({ error: e?.message || String(e) });
  }
}
