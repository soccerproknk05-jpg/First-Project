import { IncomingForm } from 'formidable';
import fs from 'fs/promises';
import path from 'path';
import type { NextApiRequest, NextApiResponse } from 'next';
import { parseResume } from '../../lib/parseResume';
import { getServerSession } from 'next-auth/next';
import { authOptions } from './auth/[...nextauth]';
import { getSupabaseClient } from '../../lib/supabaseClient';

const UPLOAD_DIR = path.join(process.cwd(), 'uploads');
const UPLOAD_META = path.join(process.cwd(), 'data', 'uploads.json');

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();

  const session = await getServerSession(req, res, authOptions as any);
  if (!session?.user?.email) return res.status(401).json({ error: 'Not authenticated' });

  const form = new IncomingForm({ keepExtensions: true });

  form.parse(req, async (err, fields, files) => {
    try {
      if (err) throw err;

      const file = (files.file as any) || files.resume || Object.values(files)[0];
      if (!file) return res.status(400).json({ error: 'No file uploaded' });

      const tmpPath = file.filepath || file.path;
      const mimeType = file.mimetype || file.type;
      const originalName = file.originalFilename || file.name || 'resume';

      const parsedText = await parseResume(tmpPath, mimeType);

      // Call OpenAI (requires OPENAI_API_KEY)
      const openaiKey = process.env.OPENAI_API_KEY;
      let aiSuggestions: any = null;

      if (openaiKey) {
        const prompt = `You are an assistant that helps teenagers (ages 12-17) improve resumes.\n\nResume text:\n${parsedText}\n\nReturn only valid JSON with the keys: \n- summary: short (1-2 sentences)\n- improvements: array of up to 5 suggestions (strings)\n- suggestedSkills: array of skill strings\n- recommendedSteps: array of 3 concrete steps (strings)\n
Please respond with a single JSON object.`;

        const r = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${openaiKey}`,
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [{ role: 'user', content: prompt }],
            max_tokens: 800,
          }),
        });

        const data = await r.json();
        const content = data?.choices?.[0]?.message?.content || null;
        try {
          aiSuggestions = content ? JSON.parse(content) : null;
        } catch {
          // fallback to raw string
          aiSuggestions = { raw: content };
        }
      }

      const supabase = getSupabaseClient();

      if (supabase) {
        // upload to Supabase Storage bucket 'resumes' (create manually in Supabase dashboard)
        const bucket = 'resumes';
        const destName = `${Date.now()}-${originalName.replace(/\s+/g, '_')}`;
        const fileBuffer = await fs.readFile(tmpPath);
        await supabase.storage.from(bucket).upload(destName, fileBuffer, { contentType: mimeType });

        // store metadata in 'uploads' table
        const { data: dbEntry } = await supabase.from('uploads').insert([{ id: destName, owner: session.user.email, original_name: originalName, path: destName, mime_type: mimeType, parsed_text: parsedText, ai_suggestions: aiSuggestions, created_at: new Date().toISOString() }]);

        return res.status(200).json({ parsedText, aiSuggestions, meta: dbEntry?.[0] || null });
      }

      // fallback to filesystem storage
      await fs.mkdir(UPLOAD_DIR, { recursive: true });
      const destName = `${Date.now()}-${originalName.replace(/\s+/g, '_')}`;
      const destPath = path.join(UPLOAD_DIR, destName);
      await fs.copyFile(tmpPath, destPath);

      // store metadata
      await fs.mkdir(path.dirname(UPLOAD_META), { recursive: true });
      let meta: any = {};
      try {
        const raw = await fs.readFile(UPLOAD_META, 'utf8');
        meta = raw ? JSON.parse(raw) : {};
      } catch {}

      const entry = {
        id: destName,
        owner: session.user.email,
        originalName,
        path: destPath,
        mimeType,
        parsedText,
        aiSuggestions,
        createdAt: new Date().toISOString(),
      };

      meta[entry.id] = entry;
      await fs.writeFile(UPLOAD_META, JSON.stringify(meta, null, 2), 'utf8');

      res.status(200).json({ parsedText, aiSuggestions, meta: entry });
    } catch (e: any) {
      res.status(500).json({ error: e?.message || String(e) });
    }
  });
}
