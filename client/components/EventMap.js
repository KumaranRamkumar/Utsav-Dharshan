'use client';
import { useEffect, useRef } from 'react';

// Light-weight map: plain Leaflet + OpenStreetMap tiles, circle markers (no image assets needed).
export default function EventMap({ events, height = 320 }) {
  const ref = useRef(null);

  useEffect(() => {
    const pts = events.filter((e) => e.lat != null && e.lng != null);
    if (!pts.length || !ref.current) return;
    let map;
    let cancelled = false;
    import('leaflet').then((L) => {
      if (cancelled || !ref.current) return;
      map = L.map(ref.current, { scrollWheelZoom: false });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18, attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map);
      const group = pts.map((e) =>
        L.circleMarker([e.lat, e.lng], { radius: 10, color: '#1B2140', weight: 2, fillColor: '#E8A317', fillOpacity: 0.95 })
          .addTo(map)
          .bindPopup(`<a href="/events/${e.id}"><strong>${String(e.title).replace(/</g, '&lt;')}</strong></a>`)
      );
      if (pts.length === 1) map.setView([pts[0].lat, pts[0].lng], 15);
      else map.fitBounds(L.featureGroup(group).getBounds().pad(0.2));
    });
    return () => { cancelled = true; if (map) map.remove(); };
  }, [events]);

  if (!events.some((e) => e.lat != null && e.lng != null)) return null;
  return <div ref={ref} style={{ height }} className="z-0 w-full overflow-hidden rounded-xl border border-ink/10" role="region" aria-label="Map of event venues" />;
}
