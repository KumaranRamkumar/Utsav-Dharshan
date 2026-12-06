import Link from 'next/link';
import { formatRange, timing } from '../lib/dates';

export function Badges({ ev }) {
  const t = timing(ev);
  return (
    <div className="flex flex-wrap gap-2 text-sm">
      {t === 'ongoing' && <span className="rounded-full bg-leaf px-3 py-0.5 font-semibold text-white">Happening now</span>}
      {t === 'upcoming' && <span className="rounded-full bg-turmeric-soft px-3 py-0.5 font-semibold text-ink">Upcoming</span>}
      {ev.event_state === 'cancelled' && <span className="rounded-full bg-kumkum px-3 py-0.5 font-semibold text-white">Cancelled</span>}
      {ev.event_state === 'rescheduled' && <span className="rounded-full bg-kumkum/15 px-3 py-0.5 font-semibold text-kumkum">Rescheduled</span>}
      {ev.verified && <span className="rounded-full bg-leaf/15 px-3 py-0.5 font-semibold text-leaf">Verified</span>}
      <span className="rounded-full bg-ink/10 px-3 py-0.5">{ev.category}</span>
    </div>
  );
}

export default function EventCard({ ev, showCity = false }) {
  return (
    <Link href={`/events/${ev.id}`} className="panel flex gap-4 transition-shadow hover:shadow-md">
      {ev.poster_url && (
        <img src={ev.poster_url} alt="" loading="lazy" width="96" height="96" className="h-24 w-24 flex-none rounded-lg object-cover" />
      )}
      <div className="min-w-0 space-y-1">
        <Badges ev={ev} />
        <h3 className="text-xl leading-snug">{ev.title}</h3>
        <p className="text-ink/70">
          {formatRange(ev.start_date, ev.end_date)}
          {showCity && ` · ${ev.city}`}
          {ev.venue_name && ` · ${ev.venue_name}`}
        </p>
      </div>
    </Link>
  );
}
