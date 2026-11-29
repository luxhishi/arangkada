// The current run and the last finished one, kept on the phone so a run survives the app closing.
// Solo for now; crew members join once circles exist.
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { useCrew } from '@/features/circles/crewStore';
import { fileStorage } from '@/features/storage/fileStorage';
import type { LatLng, Route } from '@/services/directions';

import { addStep, hasArrived, hasTimedOut, type EndReason, type Fix } from './runLogic';

export type Destination = LatLng & { name: string; detail: string };

export type Run = {
  id: string;
  name: string;
  destination: Destination;
  startedAt: number;
  endedAt: number | null;
  endReason: EndReason | null;
  route: Route | null;
  /** Where and when the current route was fetched from. */
  routeFrom: LatLng | null;
  routeAt: number;
  lastPos: LatLng | null;
  distanceDriven: number;
  topSpeedKmh: number;
};

type RunState = {
  active: Run | null;
  /** Most recently finished run: shown on Run complete and offered as a quick pick. */
  last: Run | null;
  hydrated: boolean;
  start(destination: Destination, route: Route | null, from: LatLng | null): void;
  setRoute(route: Route, from: LatLng): void;
  /** Feeds a GPS fix. Ends the run itself on arrival or timeout and returns the reason. */
  record(fix: Fix): EndReason | null;
  end(reason: EndReason): void;
};

export const useRun = create<RunState>()(
  persist(
    (set, get) => ({
      active: null,
      last: null,
      hydrated: false,

      start(destination, route, from) {
        const now = Date.now();
        set({
          active: {
            id: `run-${now}`,
            name: `Run to ${destination.name}`,
            destination,
            startedAt: now,
            endedAt: null,
            endReason: null,
            route,
            routeFrom: from,
            routeAt: now,
            lastPos: from,
            distanceDriven: 0,
            topSpeedKmh: 0,
          },
        });
      },

      setRoute(route, from) {
        const a = get().active;
        if (a) set({ active: { ...a, route, routeFrom: from, routeAt: Date.now() } });
      },

      record(fix) {
        const a = get().active;
        if (!a) return null;
        const { total, counted } = addStep(a.distanceDriven, a.lastPos, fix);
        const speedKmh = fix.speed != null && fix.speed > 0 ? fix.speed * 3.6 : 0;
        const next: Run = {
          ...a,
          distanceDriven: total,
          lastPos: counted ? { lat: fix.lat, lng: fix.lng } : a.lastPos,
          topSpeedKmh: Math.max(a.topSpeedKmh, speedKmh),
        };
        set({ active: next });
        if (hasArrived(fix, a.destination)) {
          get().end('arrived');
          return 'arrived';
        }
        if (hasTimedOut(a.startedAt, fix.at)) {
          get().end('timeout');
          return 'timeout';
        }
        return null;
      },

      end(reason) {
        const a = get().active;
        if (!a) return;
        set({ active: null, last: { ...a, endedAt: Date.now(), endReason: reason } });
        useCrew.getState().clearRun(a.id); // invites to a finished run are void
      },
    }),
    {
      name: 'run',
      storage: createJSONStorage(() => fileStorage),
      partialize: (s) => ({ active: s.active, last: s.last }),
      onRehydrateStorage: () => () => {
        useRun.setState({ hydrated: true });
        // A run left open for more than 6 hours ends itself.
        const a = useRun.getState().active;
        if (a && hasTimedOut(a.startedAt, Date.now())) useRun.getState().end('timeout');
      },
    },
  ),
);
