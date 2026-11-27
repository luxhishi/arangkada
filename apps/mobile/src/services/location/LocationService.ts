export type TrackingMode = 'circle' | 'cruise';

export type Fix = {
  /** Fix time from the GPS (ms since epoch). */
  t: number;
  lat: number;
  lng: number;
  accuracy: number | null;
  speed: number | null;
  heading: number | null;
};

/**
 * Vendor-neutral location tracking. The Expo implementation is the first one;
 * a react-native-background-geolocation or iOS-specific one can replace it without touching features.
 */
export interface LocationService {
  /** Asks for foreground, then background location. Resolves true only if both are granted. */
  requestPermissions(): Promise<boolean>;
  /** `distanceIntervalM` overrides the profile; M0 uses 0 to test time-based delivery while parked. */
  start(mode: TrackingMode, overrides?: { distanceIntervalM?: number }): Promise<void>;
  stop(): Promise<void>;
  isRunning(): Promise<boolean>;
}

export const TRACKING_PROFILES: Record<
  TrackingMode,
  { timeIntervalMs: number; distanceIntervalM: number; foregroundService: boolean }
> = {
  // Brief §4: circle mode about every 2–5 min or ~250 m, no foreground service.
  circle: { timeIntervalMs: 180_000, distanceIntervalM: 250, foregroundService: false },
  // Cruise mode about every 3–5 s or ~20 m, foreground service on.
  cruise: { timeIntervalMs: 4_000, distanceIntervalM: 20, foregroundService: true },
};
