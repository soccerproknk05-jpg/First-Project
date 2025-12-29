import fs from 'fs/promises';
import path from 'path';
import type { NextApiRequest, NextApiResponse } from 'next';
import { getServerSession } from 'next-auth/next';
import { authOptions } from './auth/[...nextauth]';
import { getSupabaseClient } from '../../lib/supabaseClient';

const RESUMES_PATH = path.join(process.cwd(), 'data', 'resumes.json');

async function readResumes() {
  try {
    const raw = await fs.readFile(RESUMES_PATH, 'utf8');
    return JSON.parse(raw || '[]');
  } catch {
    return [];
  }
}

async function writeResumes(data: any) {
  await fs.mkdir(path.join(process.cwd(), 'data'), { recursive: true });
  await fs.writeFile(RESUMES_PATH, JSON.stringify(data, null, 2), 'utf8');
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const session = await getServerSession(req, res, authOptions as any);
  if (!session?.user?.email) return res.status(401).json({ error: 'Not authenticated' });

  if (req.method !== 'POST') return res.status(405).end();

  const supabase = getSupabaseClient();

  try {
    const { resume } = req.body;
    if (!resume) return res.status(400).json({ error: 'Missing resume' });

    if (supabase) {
      // insert into 'resumes' table
      const id = `res-${Date.now()}`;
      await supabase.from('resumes').insert([{ id, owner: session.user.email, resume, created_at: new Date().toISOString() }]);
      return res.status(200).json({ ok: true, id });
    }

    const all = await readResumes();
    const id = `res-${Date.now()}`;
    const entry = { id, owner: session.user.email, resume, createdAt: new Date().toISOString() };
    all.push(entry);
    await writeResumes(all);

    res.status(200).json({ ok: true, id });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || String(e) });
  }
}
