// Destination search. Photon (OpenStreetMap search by Komoot) ranks places near you and is
// built for search-as-you-type; the phone's own geocoder is the fallback when Photon can't be reached.
import * as Location from 'expo-location';

import { distanceMeters, formatPlace, isUsefulName } from '@/features/location/placeLabel';
import type { LatLng } from '@/services/directions';
import { fetchJson } from '@/services/http';

export type PlaceResult = LatLng & { name: string; detail: string };

// Public Photon server: free, no key, fair use. Same "replace before release" note as OSRM (docs/BRIEF.md).
const PHOTON = 'https://photon.komoot.io/api/';
const MAX_RESULTS = 6;
/** Fallback geocoder hits further than this from you are almost always the wrong place. */
const FALLBACK_MAX_KM = 300;

type PhotonFeature = {
  geometry: { coordinates: [number, number] };
  properties: {
    name?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    locality?: string;
    city?: string;
    county?: string;
    state?: string;
    osm_value?: string;
  };
};

export async function searchPlaces(
  query: string,
  near?: LatLng | null,
  signal?: AbortSignal,
): Promise<PlaceResult[]> {
  const q = query.trim();
  if (q.length < 3) return [];
  try {
    const hits = await searchPhoton(q, near, signal);
    if (hits.length > 0) return hits;
  } catch (e) {
    if (signal?.aborted) throw e;
    // Offline or Photon down: fall through to the phone's geocoder.
  }
  return searchDevice(q, near);
}

async function searchPhoton(q: string, near?: LatLng | null, signal?: AbortSignal): Promise<PlaceResult[]> {
  const params = new URLSearchParams({ q, limit: String(MAX_RESULTS + 4), lang: 'en' });
  if (near) {
    params.set('lat', String(near.lat));
    params.set('lon', String(near.lng));
  }
  const body = await fetchJson<{ features?: PhotonFeature[] }>(`${PHOTON}?${params.toString()}`, signal);
  const seen = new Set<string>();
  const out: PlaceResult[] = [];
  for (const f of body.features ?? []) {
    const p = f.properties;
    const name = p.name ?? (p.street ? [p.street, p.housenumber].filter(Boolean).join(' ') : null);
    if (!name) continue;
    const where = [
      p.street && p.street !== name ? p.street : null,
      p.district ?? p.locality,
      p.city ?? p.county,
    ]
      .filter(Boolean)
      .join(', ');
    const kind =
      p.osm_value && !['yes', 'house', 'residential'].includes(p.osm_value) ? titleCase(p.osm_value) : null;
    const detail = [kind, where].filter(Boolean).join(' · ');
    const key = `${name}|${where}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const [lng, lat] = f.geometry.coordinates;
    out.push({ lat, lng, name, detail });
    if (out.length >= MAX_RESULTS) break;
  }
  return out;
}

async function searchDevice(q: string, near?: LatLng | null): Promise<PlaceResult[]> {
  const hits = await Location.geocodeAsync(q);
  const results: PlaceResult[] = [];
  for (const h of hits.slice(0, MAX_RESULTS)) {
    const point = { lat: h.latitude, lng: h.longitude };
    if (near && distanceMeters(near, point) > FALLBACK_MAX_KM * 1000) continue;
    let name = q;
    let detail = '';
    try {
      const [addr] = await Location.reverseGeocodeAsync({ latitude: h.latitude, longitude: h.longitude });
      if (addr) {
        // The geocoder often names a point by plus code ("MWCW+R99"); what you typed reads better.
        if (isUsefulName(addr.name) && addr.name !== addr.streetNumber) name = addr.name;
        const street = isUsefulName(addr.street) ? addr.street : null;
        detail = [street, addr.district, addr.city].filter(Boolean).join(', ');
      }
    } catch {
      // keep the typed text as the name
    }
    results.push({ ...point, name, detail });
  }
  if (near) results.sort((a, b) => distanceMeters(a, near) - distanceMeters(b, near));
  return results;
}

/** A readable label for a dropped pin. */
export async function labelFor(p: LatLng): Promise<{ name: string; detail: string }> {
  try {
    const [addr] = await Location.reverseGeocodeAsync({ latitude: p.lat, longitude: p.lng });
    if (addr) {
      const name = formatPlace(addr)?.replace(/^(On|Near|In) /, '') ?? 'Dropped pin';
      return { name, detail: [addr.district, addr.city].filter(Boolean).join(', ') };
    }
  } catch {
    // fall through
  }
  return { name: 'Dropped pin', detail: `${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}` };
}

const titleCase = (s: string) => s.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
