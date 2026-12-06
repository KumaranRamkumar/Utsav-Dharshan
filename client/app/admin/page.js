'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '../../lib/api';
import { useUser } from '../../lib/useUser';
import { formatRange } from '../../lib/dates';

const TABS = [['pending', 'Waiting for review'], ['approved', 'Published'], ['rejected', 'Rejected'], ['reports', 'Reports'], ['setup', 'Cities and types'], ['stats', 'Overview']];

export default function Admin() {
  const [user] = useUser();
  const [tab, setTab] = useState('pending');
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [note, setNote] = useState('');
  const [city, setCity] = useState({ name: '', state: '' });
  const [cat, setCat] = useState('');

  const load = useCallback(async () => {
    if (['pending', 'approved', 'rejected'].includes(tab)) setItems(await api(`/admin/events?status=${tab}`));
    else if (tab === 'reports') setItems(await api('/admin/reports'));
    else if (tab === 'stats') setStats(await api('/admin/stats'));
  }, [tab]);
  useEffect(() => { if (user?.role === 'admin') load().catch((e) => setNote(e.message)); }, [user, load]);

  if (user === undefined) return <p>Loading...</p>;
  if (!user || user.role !== 'admin') return <p className="panel">Admin access only. <Link className="underline" href="/login">Log in</Link> with an admin account.</p>;

  const act = async (fn, okMsg) => { try { await fn(); setNote(okMsg); await load(); } catch (e) { setNote(e.message); } };
  const reject = (id) => { const reason = window.prompt('Why is this being rejected? The contributor will see this.'); if (reason) act(() => api(`/admin/events/${id}/reject`, { method: 'PATCH', body: { reason } }), 'Rejected.'); };

  return (
    <div className="space-y-5">
      <h1 className="text-3xl">Admin</h1>
      <div className="flex flex-wrap gap-2" role="tablist">
        {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setNote(''); }} className={`btn !min-h-[44px] ${tab === k ? 'btn-primary' : 'btn-ghost'}`}>{l}</button>)}
      </div>
      {note && <p role="status" className="font-semibold">{note}</p>}

      {['pending', 'approved', 'rejected'].includes(tab) && (
        <div className="space-y-3">
          {items.length === 0 && <p className="text-ink/70">Nothing here.</p>}
          {items.map((e) => (
            <div key={e.id} className="panel space-y-2">
              <h3 className="text-xl"><Link href={`/events/${e.id}`}>{e.title}</Link></h3>
              <p className="text-ink/70">{e.city} · {e.category} · {formatRange(e.start_date, e.end_date)}</p>
              <p className="text-sm">Submitted by {e.submitted_by_name || 'unknown'}{e.submitter_contact && ` (${e.submitter_contact})`}</p>
              <p className="line-clamp-3">{e.description}</p>
              <div className="flex flex-wrap items-center gap-2">
                {e.status !== 'approved' && <button className="btn btn-primary" onClick={() => act(() => api(`/admin/events/${e.id}/approve`, { method: 'PATCH' }), 'Published.')}>Approve</button>}
                {e.status !== 'rejected' && <button className="btn btn-danger" onClick={() => reject(e.id)}>Reject</button>}
                <button className="btn btn-ghost" onClick={() => act(() => api(`/admin/events/${e.id}/flags`, { method: 'PATCH', body: { verified: !e.verified } }), e.verified ? 'Verified badge removed.' : 'Marked as verified.')}>{e.verified ? 'Remove verified' : 'Mark verified'}</button>
                <select aria-label="Event state" className="field !w-auto" value={e.event_state} onChange={(ev) => act(() => api(`/admin/events/${e.id}/flags`, { method: 'PATCH', body: { event_state: ev.target.value } }), 'Updated.')}>
                  <option value="scheduled">Scheduled</option><option value="rescheduled">Rescheduled</option><option value="cancelled">Cancelled</option>
                </select>
                <button className="btn btn-ghost" onClick={() => window.confirm('Delete this event permanently?') && act(() => api(`/admin/events/${e.id}`, { method: 'DELETE' }), 'Deleted.')}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'reports' && (
        <div className="space-y-3">
          {items.length === 0 && <p className="text-ink/70">No reports.</p>}
          {items.map((r) => (
            <div key={r.id} className="panel">
              <p><Link className="font-semibold underline" href={`/events/${r.event_id}`}>{r.title}</Link> · {r.status}</p>
              <p className="my-1">{r.note}</p>
              {r.status === 'open' && <button className="btn btn-ghost" onClick={() => act(() => api(`/admin/reports/${r.id}`, { method: 'PATCH' }), 'Marked resolved.')}>Mark resolved</button>}
            </div>
          ))}
        </div>
      )}

      {tab === 'setup' && (
        <div className="grid gap-5 sm:grid-cols-2">
          <form className="panel space-y-3" onSubmit={(e) => { e.preventDefault(); act(() => api('/admin/cities', { method: 'POST', body: city }), 'City added.').then(() => setCity({ name: '', state: '' })); }}>
            <h2 className="text-xl">Add a city</h2>
            <input className="field" required placeholder="City" aria-label="City" value={city.name} onChange={(e) => setCity({ ...city, name: e.target.value })} />
            <input className="field" required placeholder="State" aria-label="State" value={city.state} onChange={(e) => setCity({ ...city, state: e.target.value })} />
            <button className="btn btn-primary">Add city</button>
          </form>
          <form className="panel space-y-3" onSubmit={(e) => { e.preventDefault(); act(() => api('/admin/categories', { method: 'POST', body: { name: cat } }), 'Type added.').then(() => setCat('')); }}>
            <h2 className="text-xl">Add an event type</h2>
            <input className="field" required placeholder="For example: Boat race" aria-label="Event type" value={cat} onChange={(e) => setCat(e.target.value)} />
            <button className="btn btn-primary">Add type</button>
          </form>
        </div>
      )}

      {tab === 'stats' && stats && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[['Waiting', stats.pending], ['Published', stats.approved], ['Users', stats.users], ['Open reports', stats.open_reports], ['Saves', stats.saves]].map(([k, v]) => (
              <div key={k} className="panel"><div className="font-display text-3xl">{v}</div><div className="text-sm text-ink/70">{k}</div></div>
            ))}
          </div>
          <div className="panel"><h2 className="mb-2 text-xl">Published events per city</h2>
            <ul>{stats.per_city.map((c) => <li key={c.name} className="flex justify-between border-b border-ink/10 py-1"><span>{c.name}</span><strong>{c.events}</strong></li>)}</ul></div>
          <div className="panel"><h2 className="mb-2 text-xl">Recent activity</h2>
            <ul className="text-sm">{stats.activity.map((a, i) => <li key={i} className="py-0.5">{a.name || 'System'}: {a.action.replace(/_/g, ' ')} #{a.entity_id} · {new Date(a.created_at).toLocaleString('en-IN')}</li>)}</ul></div>
        </div>
      )}
    </div>
  );
}
