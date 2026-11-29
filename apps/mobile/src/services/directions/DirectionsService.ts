export type LatLng = { lat: number; lng: number };

export type Route = {
  /** Road geometry from start to destination. */
  points: LatLng[];
  distanceMeters: number;
  durationSeconds: number;
};

/**
 * Vendor-neutral driving directions. OSRM's public demo server is the first
 * implementation (dev only); Mapbox Directions or a self-hosted OSRM can replace it.
 */
export interface DirectionsService {
  route(from: LatLng, to: LatLng, signal?: AbortSignal): Promise<Route>;
}
