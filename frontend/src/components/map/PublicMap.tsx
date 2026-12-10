import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import type { PublicMapComplaint } from '../../services/api';
import { STATUS_PIN_COLORS } from '../../types/complaint';

export { STATUS_PIN_COLORS };

/*
  PublicMap — the Day 5 live map. Every complaint from the
  privacy-safe public feed (migration 006) as a pin on the real
  Islamabad map, coloured by lifecycle status. The container is
  sized h-full w-full inside a definite-size parent — never
  absolute inset-0 (maplibre-gl.css would collapse it; see
  AGENTS.md). Clicking a pin selects the complaint; the page
  shows its public details (area, category, status — never who
  reported it).
*/

const STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
const ISLAMABAD: [number, number] = [73.0479, 33.6844];

export default function PublicMap({
  complaints,
  selectedId,
  onSelect,
}: {
  complaints: PublicMapComplaint[];
  selectedId: string | null;
  onSelect: (complaint: PublicMapComplaint) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const complaintsRef = useRef(complaints);
  complaintsRef.current = complaints;
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  // The map starts centred on Islamabad at zoom 11.4 — but on a
  // phone that frame is only ~0.09° wide, so pins in E-11 (0.07°
  // west of centre) sit off-screen until the user pans. Once, on
  // the first data load, frame the view on the pins themselves so
  // the map opens showing reports at any screen width. After
  // that the user owns the camera (pan/zoom, pin selection flyTo).
  const fittedRef = useRef(false);
  const fitToPins = (map: maplibregl.Map, pins: PublicMapComplaint[]) => {
    if (fittedRef.current || pins.length === 0) return;
    fittedRef.current = true;
    const bounds = new maplibregl.LngLatBounds();
    pins.forEach((c) => bounds.extend([c.longitude, c.latitude]));
    map.fitBounds(bounds, { padding: 48, maxZoom: 13.5, duration: 0 });
  };

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: STYLE_URL,
      center: ISLAMABAD,
      zoom: 11.4,
      attributionControl: { compact: true },
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

    map.on('load', () => {
      map.addSource('complaints', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'complaint-pins',
        type: 'circle',
        source: 'complaints',
        paint: {
          'circle-radius': [
            'case',
            ['==', ['get', 'id'], selectedId ?? ''],
            10,
            7,
          ],
          'circle-color': ['get', 'color'],
          'circle-stroke-color': '#ffffff',
          'circle-stroke-width': 2,
        },
      });
      updateData(map, complaintsRef.current);
      fitToPins(map, complaintsRef.current);
    });

    map.on('click', 'complaint-pins', (event) => {
      const feature = event.features?.[0];
      const id = feature?.properties?.id as string | undefined;
      const complaint = complaintsRef.current.find((c) => c.id === id);
      if (complaint) onSelectRef.current(complaint);
    });
    map.on('mouseenter', 'complaint-pins', () => {
      map.getCanvas().style.cursor = 'pointer';
    });
    map.on('mouseleave', 'complaint-pins', () => {
      map.getCanvas().style.cursor = '';
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
    // The map is created once; data/selection effects below keep it current.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (map.getSource('complaints')) {
      updateData(map, complaints);
      fitToPins(map, complaints);
    }
  }, [complaints]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.getLayer('complaint-pins')) return;
    map.setPaintProperty('complaint-pins', 'circle-radius', [
      'case',
      ['==', ['get', 'id'], selectedId ?? ''],
      10,
      7,
    ]);
    const selected = complaints.find((c) => c.id === selectedId);
    if (selected) {
      map.flyTo({
        center: [selected.longitude, selected.latitude],
        zoom: Math.max(map.getZoom(), 13.5),
        essential: true,
      });
    }
  }, [selectedId, complaints]);

  return <div ref={containerRef} className="h-full w-full" />;
}

function updateData(map: maplibregl.Map, complaints: PublicMapComplaint[]) {
  const source = map.getSource('complaints') as maplibregl.GeoJSONSource | undefined;
  if (!source) return;
  source.setData({
    type: 'FeatureCollection',
    features: complaints.map((c) => ({
      type: 'Feature' as const,
      geometry: {
        type: 'Point' as const,
        coordinates: [c.longitude, c.latitude],
      },
      properties: {
        id: c.id,
        color: STATUS_PIN_COLORS[c.status] ?? '#5b7183',
      },
    })),
  });
}
