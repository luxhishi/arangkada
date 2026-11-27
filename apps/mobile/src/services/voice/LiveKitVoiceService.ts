import { AndroidAudioTypePresets, AudioSession } from '@livekit/react-native';
import { ConnectionState, Room, RoomEvent } from 'livekit-client';

import { ForegroundAudio } from '@modules/foreground-audio';

import type { TokenProvider, VoiceService, VoiceState } from './VoiceService';

const INITIAL: VoiceState = { connection: 'disconnected', talking: false, speakers: [], participants: [] };

function mapConnection(state: ConnectionState): VoiceState['connection'] {
  switch (state) {
    case ConnectionState.Connected:
      return 'connected';
    case ConnectionState.Connecting:
      return 'connecting';
    case ConnectionState.Reconnecting:
    case ConnectionState.SignalReconnecting:
      return 'reconnecting';
    default:
      return 'disconnected';
  }
}

export class LiveKitVoiceService implements VoiceService {
  private room: Room | null = null;
  private state: VoiceState = INITIAL;
  private listeners = new Set<(s: VoiceState) => void>();

  constructor(private readonly getToken: TokenProvider) {}

  async join(channel: string, identity: string): Promise<void> {
    if (this.room) await this.leave();
    this.update({ connection: 'connecting' });

    const { token, url } = await this.getToken(channel, identity);

    await AudioSession.configureAudio({
      android: {
        // Radio plays through the loudspeaker (phone sits in a mount), not the earpiece.
        preferredOutputList: ['bluetooth', 'headset', 'speaker'],
        audioTypeOptions: AndroidAudioTypePresets.communication,
      },
    });
    await AudioSession.startAudioSession();

    const room = new Room({ adaptiveStream: false, dynacast: false });
    this.room = room;
    room
      .on(RoomEvent.ConnectionStateChanged, (s: ConnectionState) =>
        this.update({ connection: mapConnection(s) }),
      )
      .on(RoomEvent.ActiveSpeakersChanged, (speakers) =>
        this.update({ speakers: speakers.map((p) => p.identity) }),
      )
      .on(RoomEvent.ParticipantConnected, () => this.refreshParticipants())
      .on(RoomEvent.ParticipantDisconnected, () => this.refreshParticipants())
      .on(RoomEvent.Disconnected, () =>
        this.update({ connection: 'disconnected', talking: false, speakers: [] }),
      );

    try {
      await room.connect(url, token, { autoSubscribe: true });
      // Keeps the process (and audio) alive with the screen locked. Must start while the app is in the foreground.
      await ForegroundAudio.start('Radio on', `Team radio · ${channel}`);
      this.refreshParticipants();
    } catch (e) {
      await this.leave();
      throw e;
    }
  }

  async leave(): Promise<void> {
    const room = this.room;
    this.room = null;
    if (room) await room.disconnect();
    await AudioSession.stopAudioSession();
    await ForegroundAudio.stop();
    this.update({ ...INITIAL });
  }

  async setTalking(talking: boolean): Promise<void> {
    if (!this.room || this.state.connection !== 'connected') return;
    await this.room.localParticipant.setMicrophoneEnabled(talking);
    this.update({ talking });
  }

  getState(): VoiceState {
    return this.state;
  }

  subscribe(listener: (state: VoiceState) => void): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  private refreshParticipants() {
    const participants = this.room ? [...this.room.remoteParticipants.values()].map((p) => p.identity) : [];
    this.update({ participants });
  }

  private update(patch: Partial<VoiceState>) {
    this.state = { ...this.state, ...patch };
    for (const l of this.listeners) l(this.state);
  }
}
