import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef, useState } from 'react';
import type { School } from '../lib/types';

type Point = { lat: number; lng: number };

/** Optional extra: every failure stays inside this component, the school list does not depend on it. */
export default function SchoolMap({ home, schools, selectedId, onPick }: { home: Point; schools: School[]; selectedId: number | null; onPick: (p: Point) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const pick = useRef(onPick);
  pick.current = onPick;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    try {
      const m = L.map(box.current!, { center: [home.lat, home.lng], zoom: 13 });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(m);
      m.on('click', (e: L.LeafletMouseEvent) => pick.current({ lat: e.latlng.lat, lng: e.latlng.lng }));
      layer.current = L.layerGroup().addTo(m);
      map.current = m;
    } catch {
      setFailed(true);
    }
    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const group = layer.current;
    if (!group) return;
    try {
      group.clearLayers();
      const icon = (cls: string, text: string) => L.divIcon({ html: `<div class="pin ${cls}">${text}</div>`, iconSize: [40, 40], iconAnchor: [20, 20] });
      L.marker([home.lat, home.lng], { icon: icon('pin-home', 'بيتي'), interactive: false }).addTo(group);
      schools.forEach((s) => {
        const full = s.available_seats === 0;
        const label = document.createElement('span');
        label.textContent = full ? `${s.name}: ممتلئة` : `${s.name}: ${s.available_seats} شاغر`;
        L.marker([s.lat, s.lng], { icon: icon(full ? 'pin-full' : s.id === selectedId ? 'pin-selected' : '', String(s.available_seats)), title: label.textContent })
          .bindTooltip(label, { permanent: true, direction: 'bottom', offset: [0, 18] })
          .addTo(group);
      });
    } catch {
      setFailed(true);
    }
  }, [home.lat, home.lng, schools, selectedId]);

  if (failed) return <p className="muted">تعذر تحميل الخريطة، اختر المدرسة من القائمة.</p>;
  return <div ref={box} className="map" role="group" aria-label="خريطة المدارس حول السكن" />;
}
