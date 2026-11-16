import maplibregl from 'maplibre-gl';

/*
  userLocation — show the visitor's own live location on a map
  (owner's direction, 2026-11-13). Asks the browser for the current
  position once; on success the map flies there and drops the
  familiar pulsing blue "You are here" dot. On denial, timeout or an
  unsupported browser it does nothing at all — the map simply keeps
  its default view (Islamabad), so the page never breaks or nags.
*/

function userDotElement(): HTMLDivElement {
  const el = document.createElement('div');
  el.className = 'ct-user-dot';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML =
    '<span class="ct-user-ping"></span><span class="ct-user-core"></span>';
  return el;
}

export function locateUserOnMap(
  map: maplibregl.Map,
  options: {
    zoom?: number;
    onLocated?: () => void;
    /** Also receives the coordinates, for callers that need them. */
    onLocatedCoords?: (lngLat: [number, number]) => void;
  } = {},
): void {
  if (!('geolocation' in navigator)) return;

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const lngLat: [number, number] = [
        position.coords.longitude,
        position.coords.latitude,
      ];
      options.onLocated?.();
      options.onLocatedCoords?.(lngLat);
      new maplibregl.Marker({ element: userDotElement() })
        .setLngLat(lngLat)
        .setPopup(
          new maplibregl.Popup({ offset: 22, closeButton: false }).setText(
            'You are here',
          ),
        )
        .addTo(map);
      map.flyTo({
        center: lngLat,
        zoom: Math.max(map.getZoom(), options.zoom ?? 14.5),
        speed: 0.9,
        curve: 1.4,
        essential: true,
      });
    },
    () => {
      // Denied or unavailable — keep the default view, silently.
    },
    { timeout: 10000, maximumAge: 60000 },
  );
}
