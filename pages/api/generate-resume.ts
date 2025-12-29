import type { NextApiRequest, NextApiResponse } from 'next';
import { getServerSession } from 'next-auth/next';
import { authOptions } from './auth/[...nextauth]';
import { callOpenAIForResume } from '../../lib/generateResume';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const session = await getServerSession(req, res, authOptions as any);
  if (!session?.user?.email) return res.status(401).json({ error: 'Not authenticated' });

  try {
    const { name, age, skills, parsedText } = req.body || {};

    const prompt = `You are an assistant that creates clean, teen-friendly resume JSON for ages 12-17.\n\nInput:\nname: ${name || ''}\nage: ${age || ''}\nskills: ${Array.isArray(skills) ? skills.join(', ') : skills || ''}\nexisting resume text: ${parsedText || ''}\n\nReturn a single JSON object with the fields: name, headline, summary (1-3 sentences), experience (array of {title, company, dateRange, bullets}), education (array), skills (array). Keep language simple and positive; prefer achievements or projects a teen might have.\n\nRespond ONLY with valid JSON.`;

    const content = await callOpenAIForResume(prompt);
    let parsed = null;
    try {
      parsed = content ? JSON.parse(content) : null;
    } catch (e) {
      parsed = { raw: content };
    }

    res.status(200).json({ resume: parsed });
  } catch (e: any) {
    res.status(500).json({ error: e?.message || String(e) });
  }
}
