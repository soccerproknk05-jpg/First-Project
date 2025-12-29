import React, { useState } from 'react';
import { Header } from '../../components/Header';

export default function ImportOpps() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/opportunities/import', { method: 'POST', body: fd });
    const data = await res.json();
    setResult(data);
    setLoading(false);
  }

  return (
    <div>
      <Header />
      <main style={{ padding: 20 }}>
        <h2>Import Opportunities (CSV)</h2>
        <p>CSV columns: id,title,type,description,minAge,maxAge,location,skills,remote</p>
        <form onSubmit={handleSubmit}>
          <input type="file" accept=".csv" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          <div style={{ marginTop: 12 }}>
            <button disabled={!file || loading}>{loading ? 'Importing...' : 'Import CSV'}</button>
          </div>
        </form>

        {result && (
          <section style={{ marginTop: 20 }}>
            <h3>Result</h3>
            <pre style={{ whiteSpace: 'pre-wrap' }}>{JSON.stringify(result, null, 2)}</pre>
          </section>
        )}
      </main>
    </div>
  );
}
