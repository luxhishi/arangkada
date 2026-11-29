import type { LatLng } from '@/services/directions';

export type CrewAlert = { kind: 'sos'; at: LatLng | null; place: string | null; sentAt: number };

export type CrewAlertResult =
  /** Pushed to this many crew members. */
  | { status: 'sent'; recipients: number }
  /** No circle or no backend yet: nothing was sent. */
  | { status: 'unavailable'; reason: string };

/**
 * Pushes an emergency to everyone in your circle. The real implementation is a
 * Supabase Edge Function fanning out FCM notifications (brief §5 notify()); until
 * the backend exists this reports 'unavailable' so the SOS screen can say so.
 */
export interface CrewAlertService {
  sendSos(alert: CrewAlert): Promise<CrewAlertResult>;
  cancelSos(): Promise<void>;
}

export class LocalCrewAlertService implements CrewAlertService {
  async sendSos(): Promise<CrewAlertResult> {
    return { status: 'unavailable', reason: 'Crew alerts switch on once your circle is set up.' };
  }
  async cancelSos(): Promise<void> {}
}

export const crewAlertService: CrewAlertService = new LocalCrewAlertService();
