'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '../../lib/api';
import { useUser } from '../../lib/useUser';

const empty = { title: '', city_id: '', category_id: '', venue_name: '', address: '', lat: '', lng: '', start_date: '', end_date: '', description: '', cultural_significance: '' };

function Form() {
  const router = useRouter();
  const editId = useSearchParams().get('edit');
  const [user] = useUser();
  const [cities, setCities] = useState([]);
  const [cats, setCats] = useState([]);
  const [f, setF] = useState(empty);
  const [poster, setPoster] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  useEffect(() => {
    api('/cities').then(setCities);
    api('/categories').then(setCats);
  }, []);
  useEffect(() => {
    if (!editId) return;
    api(`/events/${editId}`).then((e) => setF({
      title: e.title, city_id: e.city_id, category_id: e.category_id, venue_name: e.venue_name || '', address: e.address || '',
      lat: e.lat ?? '', lng: e.lng ?? '', start_date: e.start_date, end_date: e.end_date, description: e.description, cultural_significance: e.cultural_significance || '',
    })).catch((e) => setError(e.message));
  }, [editId]);

  if (user === undefined) return <p>Loading...</p>;
  if (!user) return <div className="panel"><p className="mb-3">Please log in so we can tell you when your event is approved.</p><Link className="btn btn-primary" href="/login">Log in or sign up</Link></div>;

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (f.end_date < f.start_date) { setError('End date cannot be before the start date.'); return; }
    const form = new FormData();
    Object.entries(f).forEach(([k, v]) => form.append(k, v));
    if (poster) form.append('poster', poster);
    setBusy(true);
    try {
      await api(editId ? `/events/${editId}` : '/events', { method: editId ? 'PUT' : 'POST', form });
      router.push('/dashboard?submitted=1');
    } catch (err) { setError(err.message); setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-1 text-3xl">{editId ? 'Edit and resubmit event' : 'Add an event'}</h1>
      <p className="mb-5 text-ink/70">An admin checks every listing before it goes live.</p>
      <form onSubmit={submit} className="panel space-y-4">
        <div><label className="label" htmlFor="title">Event name</label><input id="title" required className="field" value={f.title} onChange={set('title')} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="city">City</label>
            <select id="city" required className="field" value={f.city_id} onChange={set('city_id')}>
              <option value="">Choose city</option>{cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select></div>
          <div><label className="label" htmlFor="cat">Type</label>
            <select id="cat" required className="field" value={f.category_id} onChange={set('category_id')}>
              <option value="">Choose type</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select></div>
          <div><label className="label" htmlFor="sd">Starts on</label><input id="sd" type="date" required className="field" value={f.start_date} onChange={set('start_date')} /></div>
          <div><label className="label" htmlFor="ed">Ends on</label><input id="ed" type="date" required className="field" min={f.start_date} value={f.end_date} onChange={set('end_date')} /></div>
        </div>
        <div><label className="label" htmlFor="venue">Venue</label><input id="venue" className="field" value={f.venue_name} onChange={set('venue_name')} placeholder="Temple, ground or hall name" /></div>
        <div><label className="label" htmlFor="addr">Address</label><input id="addr" className="field" value={f.address} onChange={set('address')} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="lat">Latitude (optional)</label><input id="lat" inputMode="decimal" className="field" value={f.lat} onChange={set('lat')} placeholder="11.0168" /></div>
          <div><label className="label" htmlFor="lng">Longitude (optional)</label><input id="lng" inputMode="decimal" className="field" value={f.lng} onChange={set('lng')} placeholder="76.9558" /></div>
        </div>
        <p className="-mt-2 text-sm text-ink/60">Tip: in Google Maps or OpenStreetMap, long-press the venue and copy the two numbers shown.</p>
        <div><label className="label" htmlFor="desc">What happens at this event?</label><textarea id="desc" required minLength={10} rows={4} className="field" value={f.description} onChange={set('description')} /></div>
        <div><label className="label" htmlFor="sig">Cultural significance (optional)</label><textarea id="sig" rows={3} className="field" value={f.cultural_significance} onChange={set('cultural_significance')} /></div>
        <div>
          <label className="label" htmlFor="poster">Poster or photo (optional, up to 2 MB)</label>
          <input id="poster" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setPoster(e.target.files[0] || null)} />
          {poster && <img src={URL.createObjectURL(poster)} alt="Poster preview" className="mt-2 h-32 rounded-lg" />}
        </div>
        {error && <p role="alert" className="font-semibold text-kumkum">{error}</p>}
        <button disabled={busy} className="btn btn-primary w-full">{busy ? 'Sending...' : editId ? 'Resubmit for review' : 'Send for review'}</button>
      </form>
    </div>
  );
}

export default function SubmitPage() { return <Suspense fallback={<p>Loading...</p>}><Form /></Suspense>; }
