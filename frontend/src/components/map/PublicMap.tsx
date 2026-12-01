import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import type { PublicMapComplaint } from '../../services/api';
import type { ComplaintStatus } from '../../types/complaint';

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

export const STATUS_PIN_COLORS: Record<ComplaintStatus, string> = {
  submitted: '#8f5510',
  ai_analysed: '#8f5510',
  reviewed: '#8f5510',
  assigned: '#087e78',
  in_progress: '#087e78',
  resolved: '#1f7a4d',
  verified: '#183747',
  rejected: '#8a9aa8',
  reopened: '#a03a37',
  duplicate: '#8a9aa8',
  under_review: '#8f5510',
};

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
    if (map.getSource('complaints')) updateData(map, complaints);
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
