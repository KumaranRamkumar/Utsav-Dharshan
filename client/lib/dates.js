export const pad = (n) => String(n).padStart(2, '0');
export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const today = () => toISO(new Date());

const fmt = (s, opts) => parse(s).toLocaleDateString('en-IN', opts);

export function formatRange(start, end) {
  if (start === end) return fmt(start, { day: 'numeric', month: 'short', year: 'numeric' });
  const sameMonth = start.slice(0, 7) === end.slice(0, 7);
  return sameMonth
    ? `${parse(start).getDate()} - ${fmt(end, { day: 'numeric', month: 'short', year: 'numeric' })}`
    : `${fmt(start, { day: 'numeric', month: 'short' })} - ${fmt(end, { day: 'numeric', month: 'short', year: 'numeric' })}`;
}

export function timing(ev) {
  const t = today();
  if (ev.start_date <= t && ev.end_date >= t) return 'ongoing';
  if (ev.start_date > t) return 'upcoming';
  return 'past';
}
