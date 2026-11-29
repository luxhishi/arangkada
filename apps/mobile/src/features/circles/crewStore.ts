// Your circle and run invites. For now it's the mock crew (dev builds), whose invites
// accept themselves; later the same API is backed by Supabase (join_circle, start_cruise,
// cruise_members). Not saved to the phone: the mock is rebuilt each launch.
import { create } from 'zustand';

import { MOCK_ACCEPT_FIRST_MS, MOCK_ACCEPT_STEP_MS, MOCK_CREW_ENABLED, makeMockCircle } from './mockCrew';
import type { Circle, CircleMember, RunInviteStatus } from './types';

type CrewState = {
  circle: Circle | null;
  /** Per run: each invited member's status. */
  invites: Record<string, Record<string, RunInviteStatus>>;
  /** Invite members to a run. Mock crew: each one accepts a moment later. */
  inviteToRun(runId: string, memberIds: string[]): void;
  setInviteStatus(runId: string, memberId: string, status: RunInviteStatus): void;
  /** Drop a run's invites (run ended or cancelled); pending auto-accepts are stopped. */
  clearRun(runId: string): void;
};

// Pending mock auto-accepts, per run, so clearing a run stops them.
const pending = new Map<string, ReturnType<typeof setTimeout>[]>();

export const useCrew = create<CrewState>()((set, get) => ({
  circle: MOCK_CREW_ENABLED ? makeMockCircle() : null,
  invites: {},

  inviteToRun(runId, memberIds) {
    const known = new Set(get().circle?.members.map((m) => m.id));
    const ids = memberIds.filter((id) => known.has(id));
    set((s) => ({
      invites: {
        ...s.invites,
        [runId]: { ...s.invites[runId], ...Object.fromEntries(ids.map((id) => [id, 'invited' as const])) },
      },
    }));
    if (!MOCK_CREW_ENABLED) return; // the real backend sends pushes; members answer on their phones
    const timers = ids.map((id, i) =>
      setTimeout(
        () => {
          if (get().invites[runId]?.[id] === 'invited') get().setInviteStatus(runId, id, 'joined');
        },
        MOCK_ACCEPT_FIRST_MS + i * MOCK_ACCEPT_STEP_MS,
      ),
    );
    pending.set(runId, [...(pending.get(runId) ?? []), ...timers]);
  },

  setInviteStatus(runId, memberId, status) {
    set((s) => ({ invites: { ...s.invites, [runId]: { ...s.invites[runId], [memberId]: status } } }));
  },

  clearRun(runId) {
    pending.get(runId)?.forEach(clearTimeout);
    pending.delete(runId);
    set((s) => {
      const { [runId]: _gone, ...rest } = s.invites;
      return { invites: rest };
    });
  },
}));

/** Everyone in your circle except you. */
export function useCrewMembers(): CircleMember[] {
  return useCrew((s) => s.circle?.members) ?? NO_MEMBERS;
}
const NO_MEMBERS: CircleMember[] = [];
