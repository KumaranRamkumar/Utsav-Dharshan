'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '../lib/api';
import EventCard from '../components/EventCard';

export default function Home() {
  const [cities, setCities] = useState([]);
  const [now, setNow] = useState([]);
  const [q, setQ] = useState('');
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/cities').then(setCities).catch((e) => setError(e.message));
    api('/events?when=ongoing&limit=6').then(setNow).catch(() => {});
  }, []);

  useEffect(() => {
    if (q.trim().length < 2) { setResults(null); return; }
    const t = setTimeout(() => api(`/events?q=${encodeURIComponent(q.trim())}&limit=10`).then(setResults).catch(() => {}), 300);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <div className="space-y-10">
      <section className="pt-4">
        <h1 className="max-w-2xl text-4xl leading-tight sm:text-5xl">What is being celebrated in your city this month?</h1>
        <p className="mt-3 max-w-xl text-ink/70">Temple festivals, melas, yatras and cultural programmes, listed by people who live there.</p>
        <label className="label mt-6" htmlFor="search">Search by festival or city</label>
        <input id="search" className="field max-w-xl" value={q} onChange={(e) => setQ(e.target.value)} placeholder="For example: Chithirai, Madurai" />
        {results && (
          <div className="mt-4 space-y-3">
            {results.length === 0 && <p>No events match "{q}". Try a city name, or <Link className="underline" href="/submit">add the event</Link>.</p>}
            {results.map((ev) => <EventCard key={ev.id} ev={ev} showCity />)}
          </div>
        )}
      </section>

      {error && <p className="panel border-kumkum text-kumkum" role="alert">{error} Is the API server running?</p>}

      {now.length > 0 && (
        <section>
          <h2 className="mb-3 text-2xl">Happening now</h2>
          <div className="grid gap-3 sm:grid-cols-2">{now.map((ev) => <EventCard key={ev.id} ev={ev} showCity />)}</div>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-2xl">Choose a city</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {cities.map((c) => (
            <Link key={c.id} href={`/city/${c.slug}`} className="panel border-l-4 !border-l-turmeric transition-shadow hover:shadow-md">
              <div className="font-display text-xl">{c.name}</div>
              <div className="text-sm text-ink/60">{c.state}</div>
              <div className="mt-1 text-sm font-semibold">{c.upcoming_count} coming up</div>
            </Link>
          ))}
        </div>
        {cities.length === 0 && !error && <p className="text-ink/60">No cities yet. An admin can add one.</p>}
      </section>
    </div>
  );
}
