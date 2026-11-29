import type { LatLng } from '@/services/directions';

export type CrewAlert = { kind: 'sos'; at: LatLng | null; place: string | null; sentAt: number };

export type CrewAlertResult =
  /** Pushed to this many people in your circle. */
  | { status: 'sent'; recipients: number }
  /** No circle or no backend yet: nothing was sent. */
  | { status: 'unavailable'; reason: string };

export type CrewAlertReadiness =
  { available: true; crewCount: number } | { available: false; reason: string };

/**
 * Sends an emergency to everyone in your circle, and only them (no emergency services,
 * no outside contacts). The real implementation is a Supabase Edge Function fanning out
 * urgent FCM notifications (brief §5 notify()). Until circles and the backend exist,
 * the local version reports that nobody can be reached.
 */
export interface CrewAlertService {
  /** Whether an SOS would reach anyone right now, and why not. */
  readiness(): CrewAlertReadiness;
  sendSos(alert: CrewAlert): Promise<CrewAlertResult>;
  /** "I'm OK": tells the circle the SOS is over. */
  cancelSos(): Promise<void>;
}

const NOT_YET = "You're not in a circle yet, so nobody would be alerted.";

export class LocalCrewAlertService implements CrewAlertService {
  readiness(): CrewAlertReadiness {
    return { available: false, reason: NOT_YET };
  }
  async sendSos(): Promise<CrewAlertResult> {
    return { status: 'unavailable', reason: NOT_YET };
  }
  async cancelSos(): Promise<void> {}
}

export const crewAlertService: CrewAlertService = new LocalCrewAlertService();
