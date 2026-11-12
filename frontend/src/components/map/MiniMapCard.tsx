import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';

/*
  MiniMapCard — a small, living 3D map of Islamabad inside the sign-in
  column. Same real data as the big panel (MapLibre + OpenFreeMap
  vector tiles, building extrusions), presented as an ambient poster:
  non-interactive, slowly rotating around Jinnah Avenue with a pulsing
  brand pin. It exists to make the form side feel alive — the working
  map lives on the full panel and the Live Map page.
  If tiles or WebGL are unavailable, the sector-grid fallback stays
  visible underneath so the card never renders blank.
*/

const ISLAMABAD_CENTER: [number, number] = [73.0479, 33.6844]; // Jinnah Avenue

function pinElement(): HTMLDivElement {
  const el = document.createElement('div');
  el.className = 'ct-pin';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `
    <span class="ct-pin-ring"></span>
    <svg width="30" height="30" viewBox="0 0 24 24">
      <path fill="#087e78" stroke="#ffffff" stroke-width="1.1"
        d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7z"/>
      <circle cx="12" cy="9" r="2.6" fill="#ffffff"/>
    </svg>`;
  return el;
}

export default function MiniMapCard() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    let map: maplibregl.Map | null = null;
    let cancelled = false;
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: 'https://tiles.openfreemap.org/styles/liberty',
        center: ISLAMABAD_CENTER,
        zoom: 13.6,
        pitch: 62,
        bearing: -24,
        interactive: false,
        attributionControl: false,
        fadeDuration: 0,
      });

      map.on('load', () => {
        if (!map || cancelled) return;

        // Lift building footprints into 3D extrusions (same recipe as
        // the full-size panel).
        try {
          const layers = map.getStyle().layers ?? [];
          const labelLayer = layers.find(
            (layer) =>
              layer.type === 'symbol' &&
              (layer.layout as { 'text-field'?: unknown } | undefined)?.[
                'text-field'
              ],
          );
          map.addLayer(
            {
              id: 'civictrace-mini-3d-buildings',
              source: 'openmaptiles',
              'source-layer': 'building',
              type: 'fill-extrusion',
              minzoom: 13,
              paint: {
                'fill-extrusion-color': '#cfe0da',
                'fill-extrusion-height': [
                  'coalesce',
                  ['get', 'render_height'],
                  8,
                ],
                'fill-extrusion-base': [
                  'coalesce',
                  ['get', 'render_min_height'],
                  0,
                ],
                'fill-extrusion-opacity': 0.85,
              },
            },
            labelLayer?.id,
          );
        } catch {
          // 3D buildings are an enhancement — the flat map still works.
        }

        new maplibregl.Marker({ element: pinElement(), anchor: 'bottom' })
          .setLngLat(ISLAMABAD_CENTER)
          .addTo(map);

        // Slow cinematic rotation — a chained easeTo loop, stopped on
        // unmount and skipped entirely for reduced-motion users.
        if (!reduceMotion) {
          const spin = () => {
            if (!map || cancelled) return;
            map.easeTo({
              bearing: map.getBearing() + 14,
              duration: 3400,
              easing: (t) => t,
            });
          };
          map.on('moveend', spin);
          spin();
        }
      });
    } catch {
      map = null; // Fallback grid underneath remains visible.
    }

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, []);

  return (
    <div className="relative h-44 w-full overflow-hidden rounded-2xl border border-line bg-navy shadow-[0_18px_38px_-20px_rgb(23_43_58/0.45)] sm:h-48">
      {/* Fallback sector-grid art (also the loading state) */}
      <div
        aria-hidden
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            'linear-gradient(#ffffff14 1px, transparent 1px), linear-gradient(90deg, #ffffff14 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />
      <div ref={containerRef} className="absolute inset-0" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-ink/35 to-transparent" />
      <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-ink/85 py-1.5 pl-2.5 pr-3 text-white backdrop-blur-sm">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-brand" />
        </span>
        <p className="eyebrow text-white/90">Live map · Islamabad</p>
      </div>
      <div className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-ink/70 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-white/85 backdrop-blur-sm">
        3D · OpenStreetMap
      </div>
    </div>
  );
}
