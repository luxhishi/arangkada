// Destination search using the phone's own geocoder (no API key, no extra service).
import * as Location from 'expo-location';

import { formatPlace, isUsefulName } from '@/features/location/placeLabel';
import type { LatLng } from '@/services/directions';

export type PlaceResult = LatLng & { name: string; detail: string };

export async function searchPlaces(query: string, near?: LatLng | null): Promise<PlaceResult[]> {
  const q = query.trim();
  if (q.length < 3) return [];
  // Bias toward where you are by adding nothing fancy: the device geocoder already prefers local matches.
  const hits = await Location.geocodeAsync(q);
  const results: PlaceResult[] = [];
  for (const h of hits.slice(0, 5)) {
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
    results.push({ lat: h.latitude, lng: h.longitude, name, detail });
  }
  if (near) results.sort((a, b) => dist(a, near) - dist(b, near));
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

const dist = (a: LatLng, b: LatLng) => (a.lat - b.lat) ** 2 + (a.lng - b.lng) ** 2;
