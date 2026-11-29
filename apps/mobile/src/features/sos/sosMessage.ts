// What an SOS says, and the links it opens. Pure functions: easy to test.
import { Platform } from 'react-native';

import type { LatLng } from '@/services/directions';

import type { EmergencyContact } from './sosStore';

/** Nationwide emergency hotline in the Philippines. */
export const EMERGENCY_NUMBER = '911';

export function mapsLink(p: LatLng): string {
  return `https://maps.google.com/?q=${p.lat.toFixed(6)},${p.lng.toFixed(6)}`;
}

export function sosText(opts: { name: string; at: LatLng | null; place: string | null; time: Date }): string {
  const who = opts.name.trim() || 'Your friend';
  const time = opts.time.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const lines = [`SOS from ${who} (Arangkada): I need help.`];
  if (opts.at) {
    lines.push(`My location: ${mapsLink(opts.at)}`);
    if (opts.place) lines.push(`Near: ${opts.place.replace(/^(On|Near|In) /, '')}`);
  } else {
    lines.push('My location is unavailable right now.');
  }
  lines.push(`Sent ${time}.`);
  return lines.join('\n');
}

/** Opens the SMS app with every contact and the message filled in (you tap Send). */
export function smsUrl(contacts: EmergencyContact[], body: string): string {
  // Android messaging apps take ';' between recipients; iOS takes ','.
  const sep = Platform.OS === 'android' ? ';' : ',';
  const to = contacts.map((c) => c.phone).join(sep);
  const q = Platform.OS === 'ios' ? '&' : '?';
  return `sms:${to}${q}body=${encodeURIComponent(body)}`;
}
