export type VoiceState = {
  connection: 'disconnected' | 'connecting' | 'connected' | 'reconnecting';
  /** True while the local mic is published (talk button held). */
  talking: boolean;
  /** Identities currently speaking, loudest first. */
  speakers: string[];
  /** Other people in the channel. */
  participants: string[];
};

/**
 * Vendor-neutral push-to-talk radio. LiveKit is the first implementation;
 * iOS can later add an Apple PushToTalk-backed one without touching features.
 */
export interface VoiceService {
  join(channel: string, identity: string): Promise<void>;
  leave(): Promise<void>;
  setTalking(talking: boolean): Promise<void>;
  getState(): VoiceState;
  subscribe(listener: (state: VoiceState) => void): () => void;
}

/** Fetches a join token. M0: the local tools/token-server.mjs. Later: the livekit-token Edge Function. */
export type TokenProvider = (channel: string, identity: string) => Promise<{ token: string; url: string }>;
