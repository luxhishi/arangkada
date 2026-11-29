import type { DirectionsService, LatLng, Route } from './DirectionsService';

// The public OSRM demo server: free, no key, meant for development and light use only.
// Replace before release (self-hosted OSRM or Mapbox Directions) — see docs/BRIEF.md decisions.
const BASE = 'https://router.project-osrm.org/route/v1/driving';

type OsrmResponse = {
  code: string;
  message?: string;
  routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[];
};

export class OsrmDirectionsService implements DirectionsService {
  async route(from: LatLng, to: LatLng, signal?: AbortSignal): Promise<Route> {
    const url = `${BASE}/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(`Routing failed (${res.status})`);
    const body = (await res.json()) as OsrmResponse;
    const r = body.routes?.[0];
    if (body.code !== 'Ok' || !r) throw new Error(body.message ?? 'No route found');
    return {
      points: r.geometry.coordinates.map(([lng, lat]) => ({ lat, lng })),
      distanceMeters: r.distance,
      durationSeconds: r.duration,
    };
  }
}
