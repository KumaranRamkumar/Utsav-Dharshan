'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { toISO, parse, today } from '../lib/dates';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function startOfWeek(d) { const x = new Date(d); x.setDate(x.getDate() - x.getDay()); return x; }

// Shows a month grid or a week list. Tells the parent which date range it needs via onRange(from, to).
export default function CalendarView({ events, onRange }) {
  const [mode, setMode] = useState('month');
  const [anchor, setAnchor] = useState(() => new Date());
  const [selected, setSelected] = useState(today());

  const { days, from, to } = useMemo(() => {
    let start, end;
    if (mode === 'month') {
      const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
      start = startOfWeek(first);
      end = new Date(start); end.setDate(start.getDate() + 41); // 6 rows
    } else {
      start = startOfWeek(anchor);
      end = new Date(start); end.setDate(start.getDate() + 6);
    }
    const list = [];
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) list.push(toISO(d));
    return { days: list, from: list[0], to: list[list.length - 1] };
  }, [mode, anchor]);

  useEffect(() => { onRange(from, to); }, [from, to]); // eslint-disable-line react-hooks/exhaustive-deps

  const on = (iso) => events.filter((e) => e.start_date <= iso && e.end_date >= iso);
  const step = (dir) => {
    const d = new Date(anchor);
    if (mode === 'month') d.setMonth(d.getMonth() + dir); else d.setDate(d.getDate() + 7 * dir);
    setAnchor(d);
  };
  const title = mode === 'month'
    ? anchor.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
    : `Week of ${parse(days[0]).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`;

  const EventLinks = ({ iso }) => {
    const list = on(iso);
    if (!list.length) return <p className="text-ink/60">No events on this day.</p>;
    return (
      <ul className="space-y-1">
        {list.map((e) => (
          <li key={e.id}><Link className="font-semibold underline decoration-turmeric decoration-2 underline-offset-2" href={`/events/${e.id}`}>{e.title}</Link></li>
        ))}
      </ul>
    );
  };

  return (
    <section aria-label="Event calendar" className="panel">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button className="btn btn-ghost !px-3" onClick={() => step(-1)} aria-label="Previous">‹</button>
          <h2 className="min-w-[10rem] text-center text-xl">{title}</h2>
          <button className="btn btn-ghost !px-3" onClick={() => step(1)} aria-label="Next">›</button>
        </div>
        <div className="flex gap-1" role="group" aria-label="Calendar view">
          {['month', 'week'].map((m) => (
            <button key={m} onClick={() => setMode(m)} aria-pressed={mode === m}
              className={`btn !min-h-[40px] !py-1 capitalize ${mode === m ? 'btn-primary' : 'btn-ghost'}`}>{m}</button>
          ))}
        </div>
      </div>

      {mode === 'month' ? (
        <>
          <div className="grid grid-cols-7 gap-1 text-center text-sm font-semibold text-ink/60">
            {DAYS.map((d) => <div key={d}>{d}</div>)}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {days.map((iso) => {
              const n = on(iso).length;
              const inMonth = parse(iso).getMonth() === anchor.getMonth();
              const isSel = iso === selected;
              return (
                <button key={iso} onClick={() => setSelected(iso)} aria-label={`${iso}, ${n} events`}
                  className={`flex aspect-square flex-col items-center justify-start rounded-lg border-2 p-1 text-sm
                    ${isSel ? 'border-ink' : 'border-transparent'} ${inMonth ? 'bg-chalk' : 'opacity-40'}
                    ${iso === today() ? 'ring-2 ring-turmeric' : ''}`}>
                  <span>{parse(iso).getDate()}</span>
                  {n > 0 && <span className="mt-auto rounded-full bg-kumkum px-1.5 text-xs font-bold text-white">{n}</span>}
                </button>
              );
            })}
          </div>
          <div className="mt-4 border-t border-ink/10 pt-3">
            <h3 className="mb-1 text-lg">{parse(selected).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
            <EventLinks iso={selected} />
          </div>
        </>
      ) : (
        <ul className="divide-y divide-ink/10">
          {days.map((iso) => (
            <li key={iso} className="flex gap-4 py-3">
              <div className={`w-16 flex-none text-center ${iso === today() ? 'font-bold text-kumkum' : ''}`}>
                <div className="text-sm">{DAYS[parse(iso).getDay()]}</div>
                <div className="font-display text-2xl">{parse(iso).getDate()}</div>
              </div>
              <div className="min-w-0 flex-1"><EventLinks iso={iso} /></div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
