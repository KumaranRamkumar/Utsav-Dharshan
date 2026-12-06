'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '../../../lib/api';
import { useUser } from '../../../lib/useUser';
import { formatRange } from '../../../lib/dates';
import { Badges } from '../../../components/EventCard';
import EventMap from '../../../components/EventMap';

export default function EventPage() {
  const { id } = useParams();
  const [ev, setEv] = useState(null);
  const [error, setError] = useState('');
  const [user] = useUser();
  const [msg, setMsg] = useState('');
  const [reporting, setReporting] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => { api(`/events/${id}`).then(setEv).catch((e) => setError(e.message)); }, [id]);

  if (error) return <p className="panel" role="alert">{error}</p>;
  if (!ev) return <p>Loading...</p>;

  const shareText = `${ev.title} in ${ev.city}, ${formatRange(ev.start_date, ev.end_date)}`;
  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';

  async function save() {
    if (!user) { setMsg('Log in to save events.'); return; }
    const r = await api(`/events/${id}/save`, { method: 'POST' });
    setMsg(r.saved ? 'Saved to your list.' : 'Removed from your list.');
  }
  async function report(e) {
    e.preventDefault();
    try { await api(`/events/${id}/report`, { method: 'POST', body: { note } }); setMsg('Thanks. An admin will review this.'); setReporting(false); setNote(''); }
    catch (err) { setMsg(err.message); }
  }

  return (
    <article className="space-y-6">
      <Link href={`/city/${ev.city_slug}`} className="underline">← {ev.city} calendar</Link>
      {ev.status !== 'approved' && <p className="panel border-turmeric bg-turmeric-soft">This event is <strong>{ev.status}</strong> and not visible to the public yet.{ev.reject_reason && ` Reason: ${ev.reject_reason}`}</p>}
      {ev.poster_url && <img src={ev.poster_url} alt={`Poster for ${ev.title}`} className="max-h-96 w-full rounded-xl object-cover" />}
      <header className="space-y-2">
        <Badges ev={ev} />
        <h1 className="text-4xl leading-tight">{ev.title}</h1>
        <p className="text-lg">{formatRange(ev.start_date, ev.end_date)}</p>
        <p className="text-ink/70">{[ev.venue_name, ev.address, ev.city, ev.state].filter(Boolean).join(', ')}</p>
      </header>

      <section><h2 className="mb-1 text-2xl">About</h2><p className="max-w-prose whitespace-pre-line">{ev.description}</p></section>
      {ev.cultural_significance && <section><h2 className="mb-1 text-2xl">Why it matters</h2><p className="max-w-prose whitespace-pre-line">{ev.cultural_significance}</p></section>}
      <EventMap events={[ev]} height={280} />

      <div className="flex flex-wrap gap-3">
        <a className="btn btn-primary" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`}>Share on WhatsApp</a>
        <button className="btn btn-ghost" onClick={save}>Save</button>
        <button className="btn btn-ghost" onClick={() => setReporting((r) => !r)}>Report wrong information</button>
      </div>
      {reporting && (
        <form onSubmit={report} className="panel space-y-3">
          <label className="label" htmlFor="note">What is wrong?</label>
          <textarea id="note" className="field" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="For example: the dates have changed to 12-15 March" />
          <button className="btn btn-primary">Send report</button>
        </form>
      )}
      {msg && <p role="status" className="font-semibold">{msg}</p>}
      <p className="text-sm text-ink/60">Last updated {new Date(ev.updated_at).toLocaleDateString('en-IN')}. Confirm timings with the organisers before travelling.</p>
    </article>
  );
}
