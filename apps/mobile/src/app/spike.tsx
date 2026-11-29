// M0 risk-spike test screen. Throwaway UI: proves background location + locked-screen radio.
import { ForegroundAudio } from '@modules/foreground-audio';
import * as Sharing from 'expo-sharing';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  PermissionsAndroid,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MockCrewPanel } from '@/components/dev/MockCrewPanel';
import { locationService } from '@/services/location/ExpoLocationService';
import { voiceService, type VoiceState } from '@/services/voice';
import { deviceLabel } from '@/spike/deviceId';
import { clearLog, logEvent, logUri, readLog, type LoggedFix } from '@/spike/fixLog';
import { colors, radii, spacing, touchTarget } from '@/theme/tokens';

const CHANNEL = 'm0-radio';
type Mode = 'cruise' | 'stress' | 'running' | null;

async function requestAndroidPermission(
  permission: (typeof PermissionsAndroid.PERMISSIONS)[keyof typeof PermissionsAndroid.PERMISSIONS],
) {
  if (Platform.OS !== 'android') return true;
  const result = await PermissionsAndroid.request(permission);
  return result === PermissionsAndroid.RESULTS.GRANTED;
}

function ageLabel(ms: number | null) {
  if (ms === null) return '—';
  const s = Math.round(ms / 1000);
  return s < 120 ? `${s}s ago` : `${Math.round(s / 60)}m ago`;
}

export default function SpikeScreen() {
  const [mode, setMode] = useState<Mode>(null);
  const [fixCount, setFixCount] = useState(0);
  const [lastFix, setLastFix] = useState<LoggedFix | null>(null);
  const [maxGap, setMaxGap] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [batteryExempt, setBatteryExempt] = useState(true);
  const [voice, setVoice] = useState<VoiceState>(voiceService.getState());
  const [busy, setBusy] = useState(false);
  const talkingRef = useRef(false);

  const applyLog = useCallback((lines: Awaited<ReturnType<typeof readLog>>) => {
    const fixes = lines.filter((l): l is LoggedFix => l.kind === 'fix');
    setFixCount(fixes.length);
    setLastFix(fixes.at(-1) ?? null);
    let gap = 0;
    for (let i = 1; i < fixes.length; i++) {
      const prev = fixes[i - 1];
      const cur = fixes[i];
      if (prev && cur) gap = Math.max(gap, cur.t - prev.t);
    }
    setMaxGap(gap);
    setBatteryExempt(ForegroundAudio.isIgnoringBatteryOptimizations());
    setNow(Date.now());
  }, []);

  const refresh = useCallback(() => readLog().then(applyLog), [applyLog]);

  useEffect(() => {
    // Tracking survives JS reloads; reflect that instead of showing "Stopped".
    locationService.isRunning().then((running) => setMode((m) => (running ? (m ?? 'running') : null)));
    readLog().then(applyLog);
    const timer = setInterval(refresh, 5000);
    const unsubVoice = voiceService.subscribe(setVoice);
    const sub = AppState.addEventListener('change', (s) => {
      logEvent(deviceLabel, 'appState', s);
      if (s === 'active') refresh();
    });
    return () => {
      clearInterval(timer);
      unsubVoice();
      sub.remove();
    };
  }, [refresh, applyLog]);

  const startTracking = async (next: 'cruise' | 'stress') => {
    setBusy(true);
    try {
      await requestAndroidPermission(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
      const ok = await locationService.requestPermissions();
      if (!ok) {
        Alert.alert(
          'Location needed',
          'In the settings screen, tap Permissions → Location → "Allow all the time", then come back and try again.',
        );
        return;
      }
      await locationService.start('cruise', next === 'stress' ? { distanceIntervalM: 0 } : undefined);
      await logEvent(deviceLabel, 'trackingStart', next);
      setMode(next);
    } catch (e) {
      Alert.alert('Could not start tracking', String(e));
    } finally {
      setBusy(false);
    }
  };

  const stopTracking = async () => {
    await locationService.stop();
    await logEvent(deviceLabel, 'trackingStop');
    setMode(null);
    refresh();
  };

  const shareLog = async () => {
    if (!(await Sharing.isAvailableAsync())) return Alert.alert('Sharing is not available');
    await Sharing.shareAsync(logUri(), { mimeType: 'application/json', dialogTitle: 'M0 location log' });
  };

  const confirmClear = () =>
    Alert.alert('Clear the log?', 'This deletes every fix recorded on this phone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: () => {
          clearLog();
          refresh();
        },
      },
    ]);

  const joinRadio = async () => {
    setBusy(true);
    try {
      const mic = await requestAndroidPermission(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
      if (!mic) return Alert.alert('Microphone needed', 'Allow the microphone to use the radio.');
      await requestAndroidPermission(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
      await voiceService.join(CHANNEL, deviceLabel);
      await logEvent(deviceLabel, 'radioJoin');
    } catch (e) {
      Alert.alert('Could not join the radio', String(e));
    } finally {
      setBusy(false);
    }
  };

  const leaveRadio = async () => {
    await voiceService.leave();
    await logEvent(deviceLabel, 'radioLeave');
  };

  const setTalking = (talking: boolean) => {
    if (talkingRef.current === talking) return;
    talkingRef.current = talking;
    voiceService.setTalking(talking).catch((e: unknown) => Alert.alert('Mic error', String(e)));
  };

  const inRadio = voice.connection !== 'disconnected';
  const lastAge = lastFix ? now - lastFix.rx : null;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>
          ARANG<Text style={{ color: colors.primary }}>KADA</Text> · M0 SPIKE
        </Text>
        <Text style={styles.muted}>{deviceLabel}</Text>

        <MockCrewPanel />

        <View style={styles.card}>
          <Text style={styles.label}>BATTERY OPTIMIZATION</Text>
          <Text style={[styles.body, { color: batteryExempt ? colors.statusLive : colors.statusWarning }]}>
            {batteryExempt ? 'Exempt (unrestricted)' : 'Optimized: Android may stop tracking'}
          </Text>
          <Button label="Open battery settings" onPress={ForegroundAudio.openBatteryOptimizationSettings} />
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>LOCATION</Text>
          <Text style={styles.body}>
            {mode === null
              ? 'Stopped'
              : mode === 'cruise'
                ? 'Cruise · 4 s / 20 m'
                : mode === 'stress'
                  ? 'Stress · 4 s / 0 m'
                  : 'Running'}
          </Text>
          <Stat label="Fixes logged" value={String(fixCount)} />
          <Stat label="Last fix" value={ageLabel(lastAge)} />
          <Stat label="Longest gap" value={`${Math.round(maxGap / 1000)} s`} />
          <Stat label="Accuracy" value={lastFix?.acc != null ? `${Math.round(lastFix.acc)} m` : '—'} />
          <Stat label="Battery" value={lastFix?.batt != null ? `${Math.round(lastFix.batt * 100)}%` : '—'} />
          <View style={styles.row}>
            <Button label="Cruise" primary onPress={() => startTracking('cruise')} disabled={busy} />
            <Button label="Stress" onPress={() => startTracking('stress')} disabled={busy} />
            <Button label="Stop" onPress={stopTracking} disabled={mode === null} />
          </View>
          <View style={styles.row}>
            <Button label="Share log" onPress={shareLog} />
            <Button label="Clear log" onPress={confirmClear} />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>TEAM RADIO · {CHANNEL.toUpperCase()}</Text>
          <Text style={styles.body}>{voice.connection}</Text>
          <Stat label="In channel" value={voice.participants.join(', ') || '—'} />
          <Stat label="Talking now" value={voice.speakers.join(', ') || '—'} />
          <View style={styles.row}>
            {inRadio ? (
              <Button label="Leave radio" onPress={leaveRadio} />
            ) : (
              <Button label="Join radio" primary onPress={joinRadio} disabled={busy} />
            )}
          </View>
        </View>
      </ScrollView>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Hold to talk"
        disabled={voice.connection !== 'connected'}
        onPressIn={() => setTalking(true)}
        onPressOut={() => setTalking(false)}
        style={[
          styles.ptt,
          voice.talking && styles.pttActive,
          voice.connection !== 'connected' && styles.pttDisabled,
        ]}>
        <Text style={styles.pttText}>{voice.talking ? 'TALKING' : 'HOLD TO TALK'}</Text>
      </Pressable>
    </SafeAreaView>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.muted}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

function Button(props: { label: string; onPress: () => void; primary?: boolean; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={props.onPress}
      disabled={props.disabled}
      style={[styles.button, props.primary && styles.buttonPrimary, props.disabled && { opacity: 0.4 }]}>
      <Text style={[styles.buttonText, props.primary && { color: colors.onPrimary }]}>{props.label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: 160 },
  title: { color: colors.text, fontSize: 28, lineHeight: 32, fontWeight: '800', fontStyle: 'italic' },
  label: { color: colors.textMuted, fontSize: 12, lineHeight: 16, letterSpacing: 0.6, fontWeight: '700' },
  body: { color: colors.text, fontSize: 15, lineHeight: 22, fontWeight: '500' },
  muted: { color: colors.textMuted, fontSize: 15, lineHeight: 22 },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.outlineSubtle,
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  stat: { flexDirection: 'row', justifyContent: 'space-between' },
  statValue: {
    color: colors.text,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
    textAlign: 'right',
  },
  row: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap', marginTop: spacing.xs },
  button: {
    minHeight: touchTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.outline,
    backgroundColor: colors.surfaceElevated,
    justifyContent: 'center',
  },
  buttonPrimary: { backgroundColor: colors.primary, borderColor: colors.primary },
  buttonText: { color: colors.text, fontSize: 15, fontWeight: '700' },
  ptt: {
    position: 'absolute',
    bottom: spacing.xl,
    alignSelf: 'center',
    width: 120,
    height: 120,
    borderRadius: radii.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pttActive: { backgroundColor: colors.statusLive, transform: [{ scale: 1.08 }] },
  pttDisabled: { backgroundColor: colors.surfaceMuted },
  pttText: { color: colors.onPrimary, fontSize: 12, letterSpacing: 0.6, fontWeight: '800' },
});
