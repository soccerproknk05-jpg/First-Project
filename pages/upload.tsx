import React, { useState, useEffect } from 'react';
import { Header } from '../components/Header';

type AiSuggestions = any;

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [parsed, setParsed] = useState<string | null>(null);
  const [ai, setAi] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setLoading(true);

    const fd = new FormData();
    fd.append('file', file);

    const res = await fetch('/api/upload', { method: 'POST', body: fd });
    const data = await res.json();
    setParsed(data.parsedText || null);
    setAi(data.aiSuggestions || null);
    setLoading(false);
  }

  useEffect(() => {
    async function fetchRecommendations() {
      if (!ai) return;
      // try to extract skills array
      const skills = Array.isArray(ai?.suggestedSkills) ? ai.suggestedSkills : [];
      // fetch profile to get age
      const p = await fetch('/api/profile');
      const profile = p.ok ? await p.json() : null;
      const age = profile?.age;

      const r = await fetch('/api/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ skills, age }),
      });
      const recs = await r.json();
      setRecs(recs || []);
    }

    fetchRecommendations();
  }, [ai]);

  const [recs, setRecs] = useState<any[]>([]);

  return (
    <div>
      <Header />
      <main style={{ padding: 20 }}>
        <h2>Upload Resume</h2>
        <form onSubmit={handleSubmit}>
          <input type="file" accept=".pdf,.doc,.docx,.txt" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          <div style={{ marginTop: 12 }}>
            <button type="submit" disabled={!file || loading}>{loading ? 'Uploading...' : 'Upload & Analyze'}</button>
          </div>
        </form>

        {parsed && (
          <section style={{ marginTop: 20 }}>
            <h3>Parsed Text</h3>
            <pre style={{ whiteSpace: 'pre-wrap' }}>{parsed}</pre>
          </section>
        )}

        {ai && (
          <section style={{ marginTop: 20 }}>
            <h3>AI Suggestions</h3>
            <div style={{ whiteSpace: 'pre-wrap' }}>{ai}</div>
          </section>
        )}

        {recs.length > 0 && (
          <section style={{ marginTop: 20 }}>
            <h3>Recommended Opportunities</h3>
            <ul>
              {recs.map((r) => (
                <li key={r.id}>
                  <strong>{r.title}</strong> — {r.type} — Score: {r.score}
                  <div>{r.description}</div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
