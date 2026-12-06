'use client';
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api } from '../../../lib/api';
import EventCard from '../../../components/EventCard';
import CalendarView from '../../../components/CalendarView';
import EventMap from '../../../components/EventMap';

export default function CityPage() {
  const { slug } = useParams();
  const [view, setView] = useState('list');
  const [events, setEvents] = useState([]);
  const [cats, setCats] = useState([]);
  const [city, setCity] = useState(null);
  const [category, setCategory] = useState('');
  const [q, setQ] = useState('');
  const [when, setWhen] = useState('');
  const [range, setRange] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api('/categories').then(setCats).catch(() => {});
    api('/cities').then((l) => setCity(l.find((c) => c.slug === slug) || false)).catch(() => {});
  }, [slug]);

  useEffect(() => {
    const p = new URLSearchParams({ city: slug });
    if (category) p.set('category', category);
    if (q.trim()) p.set('q', q.trim());
    if (view === 'list' && when) p.set('when', when);
    if (view === 'calendar' && range) { p.set('from', range.from); p.set('to', range.to); }
    if (view === 'calendar' && !range) return;
    setLoading(true);
    const t = setTimeout(() => api(`/events?${p}`).then(setEvents).finally(() => setLoading(false)), 200);
    return () => clearTimeout(t);
  }, [slug, view, category, q, when, range]);

  const onRange = useCallback((from, to) => setRange((r) => (r && r.from === from && r.to === to ? r : { from, to })), []);

  if (city === false) return <p>We could not find this city.</p>;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-4xl">{city ? city.name : '...'}</h1>
        {city && <p className="text-ink/70">{city.state}</p>}
      </header>

      <div className="panel grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="q">Search</label>
          <input id="q" className="field" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Festival name" />
        </div>
        <div>
          <label className="label" htmlFor="cat">Type</label>
          <select id="cat" className="field" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All types</option>
            {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        {view === 'list' && (
          <div>
            <label className="label" htmlFor="when">When</label>
            <select id="when" className="field" value={when} onChange={(e) => setWhen(e.target.value)}>
              <option value="">Ongoing and upcoming</option>
              <option value="ongoing">Happening now</option>
              <option value="upcoming">Starting later</option>
            </select>
          </div>
        )}
      </div>

      <div className="flex gap-2" role="group" aria-label="Choose view">
        {[['list', 'List'], ['calendar', 'Calendar'], ['map', 'Map']].map(([k, label]) => (
          <button key={k} aria-pressed={view === k} onClick={() => setView(k)} className={`btn ${view === k ? 'btn-primary' : 'btn-ghost'}`}>{label}</button>
        ))}
      </div>

      {view === 'calendar' && <CalendarView events={events} onRange={onRange} />}
      {view === 'map' && <EventMap events={events} height={420} />}
      {view === 'map' && !events.some((e) => e.lat != null) && !loading && <p className="text-ink/60">No venues with map locations yet.</p>}

      {view === 'list' && (
        <div className="space-y-3">
          {loading && <p className="text-ink/60">Loading events...</p>}
          {!loading && events.length === 0 && (
            <div className="panel">
              <p className="font-semibold">No events found here yet.</p>
              <p className="text-ink/70">Know of a festival or fair? Add it so others can find it.</p>
            </div>
          )}
          {events.map((ev) => <EventCard key={ev.id} ev={ev} />)}
        </div>
      )}
    </div>
  );
}
