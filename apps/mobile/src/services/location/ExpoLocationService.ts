import * as Battery from 'expo-battery';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { AppState } from 'react-native';

import { appendLines, type LoggedFix } from '@/spike/fixLog';
import { deviceLabel } from '@/spike/deviceId';

import { TRACKING_PROFILES, type LocationService, type TrackingMode } from './LocationService';

export const LOCATION_TASK = 'ridealong-location';

type LocationTaskData = { locations: Location.LocationObject[] };

// Must run at module scope (imported from the root layout), not inside a component.
TaskManager.defineTask<LocationTaskData>(LOCATION_TASK, async ({ data, error }) => {
  if (error) {
    console.warn('[location] task error', error.message);
    return;
  }
  if (!data?.locations?.length) return;

  const rx = Date.now();
  let batt: number | null = null;
  try {
    const level = await Battery.getBatteryLevelAsync();
    batt = level >= 0 ? level : null;
  } catch {
    batt = null;
  }

  // M0: write to the on-device log. M2/M3 will publish to the realtime channel instead.
  const lines: LoggedFix[] = data.locations.map((loc) => ({
    kind: 'fix',
    device: deviceLabel,
    t: loc.timestamp,
    rx,
    lat: loc.coords.latitude,
    lng: loc.coords.longitude,
    acc: loc.coords.accuracy,
    spd: loc.coords.speed,
    hdg: loc.coords.heading,
    batt,
    // Null when the task runs headless (no activity), which is itself useful to see in the log.
    appState: AppState.currentState ?? 'headless',
    batch: data.locations.length,
  }));
  await appendLines(lines);
});

export class ExpoLocationService implements LocationService {
  async requestPermissions(): Promise<boolean> {
    const fg = await Location.requestForegroundPermissionsAsync();
    if (!fg.granted) return false;
    // Android 11+: this opens system settings; the user must pick "Allow all the time".
    const bg = await Location.requestBackgroundPermissionsAsync();
    return bg.granted;
  }

  async start(mode: TrackingMode, overrides?: { distanceIntervalM?: number }): Promise<void> {
    const profile = TRACKING_PROFILES[mode];
    if (await this.isRunning()) await this.stop();
    await Location.startLocationUpdatesAsync(LOCATION_TASK, {
      accuracy: mode === 'cruise' ? Location.Accuracy.BestForNavigation : Location.Accuracy.Balanced,
      timeInterval: profile.timeIntervalMs,
      distanceInterval: overrides?.distanceIntervalM ?? profile.distanceIntervalM,
      foregroundService: profile.foregroundService
        ? {
            notificationTitle: 'Cruise active',
            notificationBody: 'Sharing your location with your crew',
            notificationColor: '#FF6A13',
            killServiceOnDestroy: false,
          }
        : undefined,
    });
  }

  async stop(): Promise<void> {
    if (await this.isRunning()) await Location.stopLocationUpdatesAsync(LOCATION_TASK);
  }

  isRunning(): Promise<boolean> {
    return Location.hasStartedLocationUpdatesAsync(LOCATION_TASK);
  }
}

export const locationService: LocationService = new ExpoLocationService();
