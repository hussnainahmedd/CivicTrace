import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import { locateUserOnMap } from './userLocation';

/*
  HeroMap — the landing page's centrepiece: a real, interactive 3D
  map of Islamabad (MapLibre + OpenFreeMap vector tiles, building
  extrusions). It slowly rotates like a digital twin until the visitor
  first grabs it, then hands over control. The three coloured pins
  are EXAMPLE pins for demonstration — the caption says so on the map
  itself, per the project's data-integrity rule.
  Container sizing uses h-full w-full — see MapPanel for why an
  absolute inset-0 container collapses under MapLibre's stylesheet.
*/

const ISLAMABAD_CENTER: [number, number] = [73.0479, 33.6844]; // Jinnah Avenue

const EXAMPLE_PINS: { at: [number, number]; color: string; label: string }[] = [
  { at: [73.0542, 33.7294], color: '#087e78', label: 'Blue Area' },
  { at: [73.0322, 33.6866], color: '#a96516', label: 'F-8' },
  { at: [73.0578, 33.6647], color: '#183747', label: 'H-9' },
];

function dotElement(color: string): HTMLDivElement {
  const el = document.createElement('div');
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText = `width:16px;height:16px;border-radius:9999px;background:${color};border:2.5px solid #ffffff;box-shadow:0 4px 10px rgb(23 43 58 / 0.4)`;
  return el;
}

export default function HeroMap() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    let map: maplibregl.Map | null = null;
    let cancelled = false;
    let interacted = false;
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: 'https://tiles.openfreemap.org/styles/liberty',
        center: ISLAMABAD_CENTER,
        zoom: 13.1,
        pitch: 55,
        bearing: -16,
        attributionControl: { compact: true },
      });

      map.addControl(
        new maplibregl.NavigationControl({ visualizePitch: true }),
        'top-right',
      );

      const stopSpin = () => {
        interacted = true;
      };
      map.on('mousedown', stopSpin);
      map.on('touchstart', stopSpin);
      map.on('wheel', stopSpin);

      map.on('load', () => {
        if (!map || cancelled) return;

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
              id: 'civictrace-hero-3d-buildings',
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

        for (const pin of EXAMPLE_PINS) {
          new maplibregl.Marker({ element: dotElement(pin.color) })
            .setLngLat(pin.at)
            .setPopup(
              new maplibregl.Popup({ offset: 18, closeButton: false }).setText(
                `${pin.label} — example pin (simulated)`,
              ),
            )
            .addTo(map);
        }

        // Open on the visitor's own location when they allow it
        // (owner's direction) — locating also stops the rotation.
        locateUserOnMap(map, {
          onLocated: () => {
            interacted = true;
          },
        });

        if (!reduceMotion) {
          const spin = () => {
            if (!map || cancelled || interacted) return;
            map.easeTo({
              bearing: map.getBearing() + 10,
              duration: 2600,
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
      <div ref={containerRef} className="h-full w-full" />
      <div className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-ink/85 px-3 py-1.5 text-[11px] font-medium text-white/90 backdrop-blur-sm">
        Example pins are simulated — real reports appear after sign-in
      </div>
    </div>
  );
}
