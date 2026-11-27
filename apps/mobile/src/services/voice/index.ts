import { LiveKitVoiceService } from './LiveKitVoiceService';
import type { TokenProvider, VoiceService } from './VoiceService';

// M0: tokens come from tools/token-server.mjs on the dev PC (same Wi-Fi as the phones).
const localTokenProvider: TokenProvider = async (channel, identity) => {
  const base = process.env.EXPO_PUBLIC_TOKEN_SERVER_URL;
  if (!base) throw new Error('EXPO_PUBLIC_TOKEN_SERVER_URL is not set in apps/mobile/.env');
  const res = await fetch(
    `${base}/token?room=${encodeURIComponent(channel)}&identity=${encodeURIComponent(identity)}`,
  );
  if (!res.ok) throw new Error(`Token server returned ${res.status}`);
  return (await res.json()) as { token: string; url: string };
};

export const voiceService: VoiceService = new LiveKitVoiceService(localTokenProvider);
export type { VoiceService, VoiceState } from './VoiceService';
