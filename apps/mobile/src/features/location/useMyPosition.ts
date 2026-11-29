import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';

import { lookupPlace, needsNewPlace, type Place } from './placeLabel';

export type MyPosition = {
  lat: number;
  lng: number;
  accuracy: number | null;
  heading: number | null;
  /** Metres per second, or null if unknown. */
  speed: number | null;
  updatedAt: number;
};

export type LocationPermission = 'unknown' | 'granted' | 'denied';

/**
 * Foreground position for the map while the screen is open.
 * Background sharing (circle/cruise mode) lives in LocationService, not here.
 */
/** 'cruise' updates every ~2 s / 5 m at navigation accuracy, for an active run. */
export type WatchMode = 'circle' | 'cruise';

const WATCH: Record<WatchMode, Location.LocationOptions> = {
  circle: { accuracy: Location.Accuracy.Balanced, timeInterval: 5000, distanceInterval: 10 },
  cruise: { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 2000, distanceInterval: 5 },
};

export function useMyPosition(mode: WatchMode = 'circle') {
  const [permission, setPermission] = useState<LocationPermission>('unknown');
  const [position, setPosition] = useState<MyPosition | null>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const watch = useRef<Location.LocationSubscription | null>(null);
  const placeRef = useRef<Place | null>(null);
  const lookingUp = useRef(false);

  // Refresh "On X Road" when you've moved far enough or it's gone stale.
  useEffect(() => {
    if (!position || lookingUp.current) return;
    const now = Date.now();
    if (!needsNewPlace(placeRef.current, position, now)) return;
    lookingUp.current = true;
    lookupPlace(position.lat, position.lng)
      .then((label) => {
        if (!label) return;
        const next = { label, lat: position.lat, lng: position.lng, at: now };
        placeRef.current = next;
        setPlace(next);
      })
      .finally(() => {
        lookingUp.current = false;
      });
  }, [position]);

  const startWatching = useCallback(async () => {
    watch.current?.remove();
    const last = await Location.getLastKnownPositionAsync();
    if (last) setPosition(toPosition(last));
    watch.current = await Location.watchPositionAsync(WATCH[mode], (loc) => setPosition(toPosition(loc)));
  }, [mode]);

  useEffect(() => {
    let cancelled = false;
    Location.getForegroundPermissionsAsync().then((res) => {
      if (cancelled) return;
      setPermission(res.granted ? 'granted' : res.canAskAgain ? 'unknown' : 'denied');
      if (res.granted) startWatching();
    });
    return () => {
      cancelled = true;
      watch.current?.remove();
      watch.current = null;
    };
  }, [startWatching]);

  /** Shows the system prompt. Returns true if granted. */
  const requestPermission = useCallback(async () => {
    const res = await Location.requestForegroundPermissionsAsync();
    setPermission(res.granted ? 'granted' : 'denied');
    if (res.granted) await startWatching();
    return res.granted;
  }, [startWatching]);

  return { permission, position, place: place?.label ?? null, requestPermission };
}

function toPosition(loc: Location.LocationObject): MyPosition {
  return {
    lat: loc.coords.latitude,
    lng: loc.coords.longitude,
    accuracy: loc.coords.accuracy,
    heading: loc.coords.heading,
    speed: loc.coords.speed,
    updatedAt: loc.timestamp,
  };
}
