'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { api } from '../../lib/api';
import { useUser } from '../../lib/useUser';
import { formatRange } from '../../lib/dates';

const tone = { pending: 'bg-turmeric-soft', approved: 'bg-leaf/15 text-leaf', rejected: 'bg-kumkum/15 text-kumkum' };
const label = { pending: 'Under review', approved: 'Published', rejected: 'Needs changes' };

function Dash() {
  const [user] = useUser();
  const [mine, setMine] = useState(null);
  const [saved, setSaved] = useState([]);
  const submitted = useSearchParams().get('submitted');

  useEffect(() => {
    if (!user) return;
    api('/events/mine').then(setMine);
    api('/events/saved').then(setSaved);
  }, [user]);

  if (user === undefined) return <p>Loading...</p>;
  if (!user) return <div className="panel"><Link className="btn btn-primary" href="/login">Log in to see your events</Link></div>;

  return (
    <div className="space-y-8">
      <h1 className="text-3xl">Hello, {user.name}</h1>
      {submitted && <p role="status" className="panel border-leaf bg-leaf/10 font-semibold">Your event is under review. We will publish it once an admin has checked it.</p>}
      <section>
        <div className="mb-3 flex items-center justify-between"><h2 className="text-2xl">My submissions</h2><Link className="btn btn-primary" href="/submit">Add an event</Link></div>
        {mine && mine.length === 0 && <p className="text-ink/70">You have not added any events yet.</p>}
        <div className="space-y-3">
          {(mine || []).map((e) => (
            <div key={e.id} className="panel space-y-1">
              <span className={`rounded-full px-3 py-0.5 text-sm font-semibold ${tone[e.status]}`}>{label[e.status]}</span>
              <h3 className="text-xl"><Link href={`/events/${e.id}`}>{e.title}</Link></h3>
              <p className="text-ink/70">{e.city} · {formatRange(e.start_date, e.end_date)}</p>
              {e.reject_reason && <p className="text-kumkum"><strong>Admin note:</strong> {e.reject_reason}</p>}
              {e.status !== 'approved' && <Link className="btn btn-ghost mt-2" href={`/submit?edit=${e.id}`}>Edit and resubmit</Link>}
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2 className="mb-3 text-2xl">Saved events</h2>
        {saved.length === 0 && <p className="text-ink/70">Events you save will show up here.</p>}
        <ul className="space-y-2">{saved.map((e) => <li key={e.id}><Link className="underline" href={`/events/${e.id}`}>{e.title}</Link> · {formatRange(e.start_date, e.end_date)}</li>)}</ul>
      </section>
    </div>
  );
}

export default function Dashboard() { return <Suspense fallback={<p>Loading...</p>}><Dash /></Suspense>; }
