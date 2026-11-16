import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import { locateUserOnMap } from './userLocation';

/*
  PinPickerMap — the report form's location picker. A real MapLibre
  Islamabad map the citizen taps (or drags the pin) to say exactly
  where the problem is. On open it asks for the visitor's location
  once: the map flies there, the "You are here" dot appears, and —
  if no pin exists yet — the complaint pin starts at their position,
  ready to be dragged to the exact spot. Denial simply keeps the
  Islamabad view. The container is sized h-full w-full inside a
  fixed-height parent (the 2026-11-12 zero-height lesson: never
  absolute inset-0 on a MapLibre container).
*/

export interface Pin {
  lat: number;
  lng: number;
}

const ISLAMABAD_CENTER: [number, number] = [73.0479, 33.6844];

function pinElement(): HTMLDivElement {
  const el = document.createElement('div');
  el.className = 'ct-pin';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `
    <span class="ct-pin-ring"></span>
    <svg width="34" height="34" viewBox="0 0 24 24">
      <path fill="#087e78" stroke="#ffffff" stroke-width="1.1"
        d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7z"/>
      <circle cx="12" cy="9" r="2.6" fill="#ffffff"/>
    </svg>`;
  return el;
}

export default function PinPickerMap({
  value,
  onChange,
}: {
  value: Pin | null;
  onChange: (pin: Pin) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const valueRef = useRef<Pin | null>(value);
  const onChangeRef = useRef(onChange);
  valueRef.current = value;
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!containerRef.current) return;

    let map: maplibregl.Map | null = null;
    let cancelled = false;

    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: 'https://tiles.openfreemap.org/styles/liberty',
        center: ISLAMABAD_CENTER,
        zoom: 12.8,
        pitch: 40,
        attributionControl: { compact: true },
      });
      mapRef.current = map;
      map.addControl(new maplibregl.NavigationControl(), 'top-right');

      map.on('click', (event) => {
        onChangeRef.current({
          lat: event.lngLat.lat,
          lng: event.lngLat.lng,
        });
      });

      map.on('load', () => {
        if (!map || cancelled) return;
        // Fly to the citizen and start the pin there — most reports
        // are about the street they are standing on. They can drag
        // or tap to correct it.
        locateUserOnMap(map, {
          zoom: 15.5,
          onLocatedCoords: (lngLat) => {
            if (!valueRef.current) {
              onChangeRef.current({ lat: lngLat[1], lng: lngLat[0] });
            }
          },
        });
      });
    } catch {
      map = null; // The form still works — the pin hint explains the tap.
    }

    return () => {
      cancelled = true;
      markerRef.current?.remove();
      markerRef.current = null;
      map?.remove();
      mapRef.current = null;
    };
  }, []);

  // Keep the marker in sync with the pin state.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!value) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }

    if (!markerRef.current) {
      const marker = new maplibregl.Marker({
        element: pinElement(),
        anchor: 'bottom',
        draggable: true,
      })
        .setLngLat([value.lng, value.lat])
        .addTo(map);
      marker.on('dragend', () => {
        const lngLat = marker.getLngLat();
        onChangeRef.current({ lat: lngLat.lat, lng: lngLat.lng });
      });
      markerRef.current = marker;
    } else {
      const current = markerRef.current.getLngLat();
      if (current.lat !== value.lat || current.lng !== value.lng) {
        markerRef.current.setLngLat([value.lng, value.lat]);
      }
    }
  }, [value]);

  return (
    <div className="relative h-72 w-full overflow-hidden rounded-2xl border border-line bg-navy sm:h-80">
      <div
        aria-hidden
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            'linear-gradient(#ffffff14 1px, transparent 1px), linear-gradient(90deg, #ffffff14 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />
      <div ref={containerRef} className="h-full w-full" />
      <div className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-ink/85 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-sm">
        {value
          ? 'Drag the pin to the exact spot'
          : 'Tap the map to drop the pin'}
      </div>
    </div>
  );
}
