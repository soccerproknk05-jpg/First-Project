import React, { useEffect, useState } from 'react';
import { Header } from '../../components/Header';

export default function ReviewFlags() {
  const [opps, setOpps] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch('/api/opportunities');
    const data = await res.json();
    setOpps((data || []).filter((o: any) => o.flagged));
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function handleAction(id: string, action: string) {
    await fetch('/api/opportunities/flag', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, action }) });
    load();
  }

  return (
    <div>
      <Header />
      <main style={{ padding: 20 }}>
        <h2>Flagged Opportunities</h2>
        {loading && <div>Loading...</div>}
        {!loading && opps.length === 0 && <div>No flagged opportunities.</div>}
        <ul>
          {opps.map((o) => (
            <li key={o.id} style={{ marginBottom: 12 }}>
              <strong>{o.title}</strong> — {o.type}
              <div>{o.description}</div>
              <div>Reasons: {(o.flagReasons || []).join(', ')}</div>
              <div style={{ marginTop: 6 }}>
                <button onClick={() => handleAction(o.id, 'clear')} style={{ marginRight: 8 }}>Clear Flag</button>
                <button onClick={() => handleAction(o.id, 'reject')}>Reject (delete)</button>
              </div>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
