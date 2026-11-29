// Pure rules for a run (brief §2.6). No React, no storage: easy to unit-test.
import { distanceMeters } from '@/features/location/placeLabel';
import type { LatLng, Route } from '@/services/directions';

/** You've arrived once you're this close to the pin. */
export const ARRIVE_METERS = 150;
/** Safety net for a run nobody ended. */
export const TIMEOUT_MS = 6 * 60 * 60 * 1000;
/** Ignore GPS jitter smaller than this, and fixes less accurate than MAX_ACCURACY. */
const MIN_STEP_METERS = 5;
const MAX_ACCURACY_METERS = 50;
/** Ask for a fresh route after moving this far or this long. */
export const REROUTE = { meters: 300, ms: 60_000 };

export type Fix = LatLng & { accuracy: number | null; speed: number | null; at: number };

export type EndReason = 'arrived' | 'manual' | 'timeout';

export function hasArrived(pos: LatLng, dest: LatLng): boolean {
  return distanceMeters(pos, dest) <= ARRIVE_METERS;
}

export function hasTimedOut(startedAt: number, now: number): boolean {
  return now - startedAt >= TIMEOUT_MS;
}

/** Adds the step from the last fix to the distance driven, skipping jitter and poor fixes. */
export function addStep(total: number, last: LatLng | null, fix: Fix): { total: number; counted: boolean } {
  if (!last) return { total, counted: true };
  if (fix.accuracy != null && fix.accuracy > MAX_ACCURACY_METERS) return { total, counted: false };
  const step = distanceMeters(last, fix);
  if (step < MIN_STEP_METERS) return { total, counted: false };
  return { total: total + step, counted: true };
}

export function needsReroute(routeFrom: LatLng | null, routeAt: number, pos: LatLng, now: number): boolean {
  if (!routeFrom) return true;
  return distanceMeters(routeFrom, pos) > REROUTE.meters || now - routeAt > REROUTE.ms;
}

/**
 * ETA in seconds. Uses the latest route; between reroutes it scales the route's
 * time by how much straight-line distance is left, so it keeps ticking down.
 */
export function etaSeconds(
  route: Route | null,
  routeFrom: LatLng | null,
  pos: LatLng,
  dest: LatLng,
): number | null {
  if (!route) return null;
  const startGap = routeFrom ? distanceMeters(routeFrom, dest) : 0;
  const nowGap = distanceMeters(pos, dest);
  if (startGap <= 0) return route.durationSeconds;
  return Math.max(0, route.durationSeconds * Math.min(1.2, nowGap / startGap));
}

export function formatEta(seconds: number | null): string {
  if (seconds == null) return '—';
  const m = Math.round(seconds / 60);
  if (m < 1) return '<1 min';
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${m % 60} min`;
}

export function formatKm(meters: number): string {
  return meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`;
}

export function formatDuration(ms: number): string {
  const m = Math.round(ms / 60000);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
}
