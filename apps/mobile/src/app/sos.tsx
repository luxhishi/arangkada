// Emergency (SOS): alerts everyone in your circle with your location, and nobody else
// (no emergency services, no outside contacts). Hold 3 s, let go, then 5 s to cancel.
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, Text, Vibration, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { lookupPlace } from '@/features/location/placeLabel';
import { crewAlertService, type CrewAlertResult } from '@/services/crewAlert/CrewAlertService';
import type { LatLng } from '@/services/directions';
import { radii, spacing, touchTarget } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme/theme';
import { type } from '@/theme/typography';

const HOLD_MS = 3000;
const COUNTDOWN_S = 5;

type Stage = 'ready' | 'countdown' | 'sent' | 'cancelled';

export default function Sos() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [readiness] = useState(() => crewAlertService.readiness());

  const [stage, setStage] = useState<Stage>('ready');
  const [count, setCount] = useState(COUNTDOWN_S);
  const [here, setHere] = useState<(LatLng & { accuracy: number | null }) | null>(null);
  const [place, setPlace] = useState<string | null>(null);
  const [result, setResult] = useState<CrewAlertResult | null>(null);
  const [hold] = useState(() => new Animated.Value(0));
  // Latest location for code that runs later (end of the countdown), so it never sends a stale one.
  const latest = useRef<{ here: LatLng | null; place: string | null }>({ here: null, place: null });
  useEffect(() => {
    latest.current.here = here;
    latest.current.place = place;
  }, [here, place]);
  const holding = useRef<Animated.CompositeAnimation | null>(null);
  // The countdown calls the newest fire(), set after each render.
  const fireRef = useRef<() => void>(() => undefined);

  // Get the most accurate fix we can as soon as the screen opens.
  useEffect(() => {
    let alive = true;
    (async () => {
      const last = await Location.getLastKnownPositionAsync().catch(() => null);
      if (alive && last)
        setHere({ lat: last.coords.latitude, lng: last.coords.longitude, accuracy: last.coords.accuracy });
      const now = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }).catch(
        () => null,
      );
      if (!alive || !now) return;
      const p = { lat: now.coords.latitude, lng: now.coords.longitude, accuracy: now.coords.accuracy };
      setHere(p);
      const label = await lookupPlace(p.lat, p.lng);
      if (alive) setPlace(label);
    })();
    return () => {
      alive = false;
    };
  }, []);

  // 5-second countdown before anything is sent.
  useEffect(() => {
    if (stage !== 'countdown') return;
    let left = COUNTDOWN_S;
    const t = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        clearInterval(t);
        fireRef.current();
        return;
      }
      Vibration.vibrate(60);
      setCount(left);
    }, 1000);
    return () => clearInterval(t);
  }, [stage]);

  const fire = () => {
    Vibration.vibrate([0, 400, 150, 400]);
    setStage('sent');
    crewAlertService
      .sendSos({ kind: 'sos', at: latest.current.here, place: latest.current.place, sentAt: Date.now() })
      .then(setResult)
      .catch(() => setResult({ status: 'unavailable', reason: 'Could not reach your circle.' }));
  };

  useEffect(() => {
    fireRef.current = fire;
  });

  // Nothing on screen may change while a finger is still down: React Native loses track of a
  // press whose screen re-renders under it, and then ignores every later tap (Cancel included).
  // So a completed hold only buzzes; the countdown starts when you let go.
  const holdDone = useRef(false);

  const startHold = () => {
    if (stage === 'countdown' || stage === 'sent') return;
    holdDone.current = false;
    Vibration.vibrate(30);
    holding.current = Animated.timing(hold, {
      toValue: 1,
      duration: HOLD_MS,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    holding.current.start(({ finished }) => {
      if (!finished) return;
      holdDone.current = true;
      Vibration.vibrate(150);
    });
  };

  const endHold = () => {
    holding.current?.stop();
    if (holdDone.current) {
      holdDone.current = false;
      setCount(COUNTDOWN_S);
      setStage('countdown');
      return;
    }
    Animated.timing(hold, { toValue: 0, duration: 200, useNativeDriver: true }).start();
  };

  const cancelCountdown = () => {
    hold.setValue(0);
    setStage('cancelled');
  };

  const imOk = () => {
    crewAlertService.cancelSos().catch(() => undefined);
    router.back();
  };

  const sent = result?.status === 'sent';

  return (
    <View
      style={[
        styles.screen,
        { paddingTop: insets.top + spacing.sm, paddingBottom: insets.bottom + spacing.md },
      ]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={() => router.back()}
          style={styles.iconBtn}>
          <Icon name="close" size={22} />
        </Pressable>
        <Text style={styles.title}>Emergency</Text>
      </View>

      {stage !== 'sent' ? (
        <View style={styles.body}>
          {stage === 'cancelled' ? <Text style={styles.cancelled}>Cancelled. Nothing was sent.</Text> : null}
          {stage === 'countdown' ? <Text style={styles.countLabel}>Alerting your circle in</Text> : null}
          {/* The hold button stays mounted through the countdown: if it disappeared under a
              finger that's still pressing, Android would drop the next taps (Cancel included). */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              stage === 'countdown'
                ? `Alerting your circle in ${count}`
                : 'Hold for 3 seconds, then let go, to alert your circle'
            }
            onPressIn={startHold}
            onPressOut={endHold}
            style={styles.sosButton}>
            <Animated.View style={[styles.sosFill, { transform: [{ scale: hold }] }]} />
            {stage === 'countdown' ? (
              <Text style={styles.count}>{count}</Text>
            ) : (
              <>
                <Icon name="sos" size={56} color={colors.onPrimary} />
                <Text style={styles.sosLabel}>Hold 3 seconds</Text>
              </>
            )}
          </Pressable>
          {stage === 'countdown' ? (
            <Pressable accessibilityRole="button" onPress={cancelCountdown} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          ) : (
            <>
              <Text style={styles.help}>
                {"Hold until it buzzes, then let go. You'll get 5 seconds to cancel."}
              </Text>
              <View style={styles.card}>
                <Text style={styles.label}>Who gets your SOS</Text>
                <View style={styles.row}>
                  <Icon name="groups" size={22} color={colors.text} />
                  <Text style={styles.rowText}>
                    Everyone in your circle, with your live location. Nobody outside it.
                  </Text>
                </View>
                {!readiness.available ? (
                  <View style={styles.row}>
                    <Icon name="info" size={22} color={colors.statusWarning} />
                    <Text style={[styles.rowText, { color: colors.statusWarning }]}>{readiness.reason}</Text>
                  </View>
                ) : (
                  <View style={styles.row}>
                    <Icon name="check_circle" size={22} color={colors.statusLive} />
                    <Text style={styles.rowText}>
                      {readiness.crewCount} {readiness.crewCount === 1 ? 'person' : 'people'} will be alerted.
                    </Text>
                  </View>
                )}
              </View>
            </>
          )}
        </View>
      ) : (
        <View style={styles.body}>
          <View style={[styles.sentBadge, !sent && result && styles.sentBadgeMuted]}>
            <Icon name="sos" size={40} color={colors.onPrimary} />
          </View>
          <Text style={[styles.sentTitle, !sent && result && { color: colors.text }]}>
            {result == null ? 'Alerting your circle…' : sent ? 'Your circle is alerted' : 'Not sent'}
          </Text>
          <Text style={styles.help}>
            {result == null
              ? ' '
              : sent
                ? `${result.recipients} ${result.recipients === 1 ? 'person has' : 'people have'} your SOS and live location.`
                : result.reason}
          </Text>
          <View style={styles.card}>
            <Text style={styles.label}>Your location</Text>
            <View style={styles.row}>
              <Icon name="location_on" size={22} color={colors.statusDanger} />
              <Text style={styles.rowText}>
                {here
                  ? `${place ?? 'Location found'}${here.accuracy ? ` · within ${Math.round(here.accuracy)} m` : ''}`
                  : 'Finding your location…'}
              </Text>
            </View>
          </View>
          <Pressable accessibilityRole="button" onPress={imOk} style={styles.okBtn}>
            <Icon name="check_circle" size={22} color={colors.statusLive} />
            <Text style={styles.okText}>{sent ? "I'm OK, cancel the alert" : 'Close'}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.background, paddingHorizontal: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  iconBtn: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { ...type.display, color: colors.text },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  cancelled: { ...type.label, color: colors.textMuted },
  sosButton: {
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: colors.statusDanger,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 6,
    borderColor: 'rgba(255,84,73,0.35)',
  },
  sosFill: {
    position: 'absolute',
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  sosLabel: { ...type.headline, color: colors.onPrimary, marginTop: spacing.xs },
  help: { ...type.body, color: colors.textMuted, textAlign: 'center' },
  card: {
    alignSelf: 'stretch',
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.outlineSubtle,
    gap: spacing.sm,
  },
  label: { ...type.label, color: colors.textMuted },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  rowText: { ...type.body, color: colors.text, flex: 1 },
  countLabel: { ...type.headline, color: colors.textMuted },
  count: { fontFamily: 'BarlowCondensed_700Bold', fontSize: 120, lineHeight: 130, color: colors.onPrimary },
  cancelBtn: {
    alignSelf: 'stretch',
    minHeight: 64,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 2,
    borderColor: colors.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: { ...type.display, color: colors.text },
  sentBadge: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.statusDanger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sentBadgeMuted: { backgroundColor: colors.surfaceMuted },
  sentTitle: { ...type.display, color: colors.statusDanger },
  okBtn: {
    alignSelf: 'stretch',
    minHeight: 52,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.statusLive,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  okText: { ...type.headline, color: colors.text },
}));
