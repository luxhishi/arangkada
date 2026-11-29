// Life360-style place line: "On Lacson Street", "Near Mandalagan", "In Bacolod".
// Uses the phone's own geocoder (no API key). Later, each phone will send its label
// along with its position, so others don't have to geocode it.
import * as Location from 'expo-location';

export type Place = { label: string; lat: number; lng: number; at: number };

type Address = Location.LocationGeocodedAddress;

/** Street names that are really just a plus code or a number aren't useful to people. */
export function isUsefulName(s: string | null | undefined): s is string {
  return !!s && s.trim().length > 1 && !/^[\d\s+-]+$/.test(s) && !/^[23456789CFGHJMPQRVWX]{4,}\+/.test(s);
}

export function formatPlace(a: Address): string | null {
  if (isUsefulName(a.street)) return `On ${a.street}`;
  if (isUsefulName(a.district)) return `Near ${a.district}`;
  if (isUsefulName(a.city)) return `In ${a.city}`;
  if (isUsefulName(a.subregion)) return `In ${a.subregion}`;
  return null;
}

export async function lookupPlace(lat: number, lng: number): Promise<string | null> {
  try {
    const results = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
    for (const r of results) {
      const label = formatPlace(r);
      if (label) return label;
    }
    return null;
  } catch {
    // No geocoder on this device, or offline: the row falls back to coordinates-free text.
    return null;
  }
}

/** Metres between two points (haversine). */
export function distanceMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Only look the place up again after moving this far or this long, to spare the geocoder. */
export const PLACE_REFRESH = { meters: 75, ms: 120_000 };

export function needsNewPlace(prev: Place | null, pos: { lat: number; lng: number }, now: number): boolean {
  if (!prev) return true;
  return distanceMeters(prev, pos) > PLACE_REFRESH.meters || now - prev.at > PLACE_REFRESH.ms;
}
