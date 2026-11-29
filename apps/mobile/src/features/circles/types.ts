// Circle shapes, matching the planned tables (brief §4): circles, circle_members, profiles,
// cruise_members. The mock crew and, later, Supabase both produce these.
import type { BodyStyle } from '@/features/profile/profileStore';
import type { LatLng } from '@/services/directions';
import type { PaintColor } from '@/theme/paint';

export type CircleMember = {
  id: string;
  displayName: string;
  photoUri: string | null;
  carModel: string;
  carYear: string;
  bodyStyle: BodyStyle;
  paint: PaintColor;
  role: 'owner' | 'member';
  /** false = Ghost Mode: the circle sees them, but not where they are. */
  sharing: boolean;
  /** Last known position (null when hidden or never shared). */
  position: (LatLng & { updatedAt: number }) | null;
  /** Life360-style place line, e.g. "On Lacson Street". */
  place: string | null;
};

export type Circle = {
  id: string;
  name: string;
  inviteCode: string;
  members: CircleMember[];
};

/** cruise_members.status, plus "declined" for an invite someone turned down. */
export type RunInviteStatus = 'invited' | 'joined' | 'declined' | 'arrived' | 'left';
