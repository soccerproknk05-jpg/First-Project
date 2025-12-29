import React, { useState } from 'react';
import { useRouter } from 'next/router';
import { Header } from '../components/Header';

export default function Onboarding() {
  const [age, setAge] = useState('');
  const [location, setLocation] = useState('');
  const [availability, setAvailability] = useState('');
  const [skills, setSkills] = useState('');
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const body = { age, location, availability, skills };
    const res = await fetch('/api/profile', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (res.ok) router.push('/upload');
  }

  return (
    <div>
      <Header />
      <main style={{ padding: 20 }}>
        <h2>Onboarding — Tell us about yourself</h2>
        <form onSubmit={handleSubmit}>
          <div>
            <label>Age</label>
            <input value={age} onChange={(e) => setAge(e.target.value)} placeholder="12" />
          </div>
          <div>
            <label>Location (city, state)</label>
            <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City, State" />
          </div>
          <div>
            <label>Availability (hours/week)</label>
            <input value={availability} onChange={(e) => setAvailability(e.target.value)} placeholder="5-10" />
          </div>
          <div>
            <label>Skills / Interests</label>
            <input value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="e.g., art, coding" />
          </div>
          <div style={{ marginTop: 12 }}>
            <button type="submit">Save & Continue</button>
          </div>
        </form>
      </main>
    </div>
  );
}
