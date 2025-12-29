import fs from 'fs/promises';
import path from 'path';
import type { NextApiRequest, NextApiResponse } from 'next';

const OPPORTUNITIES = path.join(process.cwd(), 'data', 'opportunities.json');

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const raw = await fs.readFile(OPPORTUNITIES, 'utf8');
    const data = JSON.parse(raw || '[]');

    // optional filtering by query params
    const { skill, age } = req.query;
    let out = data;
    if (skill) {
      out = out.filter((o: any) => (o.skills || []).map((s: string) => s.toLowerCase()).includes(String(skill).toLowerCase()));
    }
    if (age) {
      const a = Number(age);
      out = out.filter((o: any) => (!o.minAge || a >= o.minAge) && (!o.maxAge || a <= o.maxAge));
    }

    res.status(200).json(out);
  } catch (e: any) {
    res.status(500).json({ error: e?.message || String(e) });
  }
}
