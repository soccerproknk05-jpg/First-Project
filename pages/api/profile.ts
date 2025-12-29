import { promises as fs } from 'fs';
import path from 'path';
import type { NextApiRequest, NextApiResponse } from 'next';
import { getServerSession } from 'next-auth/next';
import { authOptions } from './auth/[...nextauth]';
import { getSupabaseClient } from '../../lib/supabaseClient';

const DATA_PATH = path.join(process.cwd(), 'data', 'users.json');

async function readData() {
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    return JSON.parse(raw || '{}');
  } catch {
    return {};
  }
}

async function writeData(obj: any) {
  await fs.mkdir(path.join(process.cwd(), 'data'), { recursive: true });
  await fs.writeFile(DATA_PATH, JSON.stringify(obj, null, 2), 'utf8');
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const session = await getServerSession(req, res, authOptions as any);
  if (!session?.user?.email) return res.status(401).json({ error: 'Not authenticated' });

  const email = session.user.email as string;
  const supabase = getSupabaseClient();

  if (req.method === 'POST') {
    const body = req.body;

    if (supabase) {
      // upsert into 'profiles' table with primary key 'id' = email
      await supabase.from('profiles').upsert({ id: email, email, ...body, updated_at: new Date().toISOString() });
      return res.status(200).json({ ok: true, supabase: true });
    }

    const db = await readData();
    db[email] = { ...(db[email] || {}), ...body, updatedAt: new Date().toISOString() };
    await writeData(db);
    return res.status(200).json({ ok: true });
  }

  if (req.method === 'GET') {
    if (supabase) {
      const { data } = await supabase.from('profiles').select('*').eq('id', email).limit(1).single();
      return res.status(200).json(data || null);
    }

    const db = await readData();
    return res.status(200).json(db[email] || null);
  }

  res.status(405).end();
}
