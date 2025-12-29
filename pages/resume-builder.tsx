import React, { useState } from 'react';
import { Header } from '../components/Header';

export default function ResumeBuilder() {
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [skills, setSkills] = useState('');
  const [parsedText, setParsedText] = useState('');
  const [loading, setLoading] = useState(false);
  const [resume, setResume] = useState<any>(null);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await fetch('/api/generate-resume', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, age, skills: skills.split(',').map(s => s.trim()), parsedText }),
    });
    const data = await res.json();
    setResume(data.resume || null);
    setLoading(false);
  }

  async function handleSave() {
    if (!resume) return;
    const res = await fetch('/api/save-resume', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ resume }) });
    if (res.ok) alert('Saved');
  }

  return (
    <div>
      <Header />
      <main style={{ padding: 20 }}>
        <h2>AI Resume Builder</h2>
        <form onSubmit={handleGenerate}>
          <div>
            <label>Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label>Age</label>
            <input value={age} onChange={(e) => setAge(e.target.value)} />
          </div>
          <div>
            <label>Skills (comma separated)</label>
            <input value={skills} onChange={(e) => setSkills(e.target.value)} />
          </div>
          <div>
            <label>Paste existing resume text (optional)</label>
            <textarea value={parsedText} onChange={(e) => setParsedText(e.target.value)} rows={6} />
          </div>
          <div style={{ marginTop: 12 }}>
            <button type="submit" disabled={loading}>{loading ? 'Generating...' : 'Generate Resume'}</button>
          </div>
        </form>

        {resume && (
          <section style={{ marginTop: 20 }}>
            <h3>Generated Resume (editable)</h3>
            <div>
              <label>Headline</label>
              <input value={resume.headline || ''} onChange={(e) => setResume({ ...resume, headline: e.target.value })} />
            </div>
            <div>
              <label>Summary</label>
              <textarea value={resume.summary || ''} onChange={(e) => setResume({ ...resume, summary: e.target.value })} rows={4} />
            </div>
            <div>
              <label>Skills</label>
              <input value={(resume.skills || []).join(', ')} onChange={(e) => setResume({ ...resume, skills: e.target.value.split(',').map((s:any)=>s.trim()) })} />
            </div>
            <div style={{ marginTop: 12 }}>
              <button onClick={handleSave}>Save Resume</button>
            </div>
            <pre style={{ whiteSpace: 'pre-wrap', marginTop: 12 }}>{JSON.stringify(resume, null, 2)}</pre>
          </section>
        )}
      </main>
    </div>
  );
}
