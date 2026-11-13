import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import { locateUserOnMap } from './userLocation';

/*
  MapPanel — the real Islamabad map on the login screen.
  MapLibre GL with free OpenStreetMap vector tiles (OpenFreeMap, no API
  key), tilted into a 3D view with building extrusions — the "digital
  twin" feel from the design decision, on real geographic data.
  If the tiles or WebGL are unavailable, a quiet sector-grid placeholder
  stays visible underneath so the layout never breaks.
*/

const ISLAMABAD_CENTER: [number, number] = [73.0479, 33.6844]; // Jinnah Avenue

export default function MapPanel() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    let map: maplibregl.Map | null = null;
    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: 'https://tiles.openfreemap.org/styles/liberty',
        center: ISLAMABAD_CENTER,
        zoom: 12.5,
        pitch: 58,
        bearing: -18,
        attributionControl: { compact: true },
      });

      map.addControl(
        new maplibregl.NavigationControl({ visualizePitch: true }),
        'top-right',
      );

      map.on('load', () => {
        if (!map) return;
        // Lift the flat building footprints into 3D extrusions.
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
              id: 'civictrace-3d-buildings',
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

        new maplibregl.Marker({ color: '#087e78' })
          .setLngLat(ISLAMABAD_CENTER)
          .setPopup(
            new maplibregl.Popup({ offset: 24 }).setText(
              'Islamabad — report, track and verify civic issues here.',
            ),
          )
          .addTo(map);

        // Open on the visitor's own location when they allow it
        // (owner's direction); otherwise the Islamabad view stays.
        locateUserOnMap(map);
      });
    } catch {
      map = null; // Placeholder underneath remains visible.
    }

    return () => {
      map?.remove();
    };
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden bg-navy">
      {/* Fallback sector-grid art (also the loading state) */}
      <div
        aria-hidden
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            'linear-gradient(#ffffff14 1px, transparent 1px), linear-gradient(90deg, #ffffff14 1px, transparent 1px)',
          backgroundSize: '44px 44px',
        }}
      />
      {/* The map container sizes with h-full, never absolute inset-0:
          MapLibre's own stylesheet sets .maplibregl-map to
          position:relative (it imports after Tailwind), which defeats
          inset-0 and collapses the container to zero height — the bug
          that left both login maps blank until 2026-11-12. */}
      <div ref={containerRef} className="h-full w-full" />
      <div className="pointer-events-none absolute bottom-4 left-4 rounded-lg bg-ink/85 px-3.5 py-2.5 text-white backdrop-blur-sm">
        <p className="eyebrow text-white/70">Live map · Islamabad</p>
        <p className="mt-0.5 text-xs text-white/85">
          Real geographic data · OpenStreetMap contributors
        </p>
      </div>
    </div>
  );
}
