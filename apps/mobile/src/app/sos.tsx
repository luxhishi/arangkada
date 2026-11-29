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
// Brief §6 motion: one standard curve, short durations.
const EASE = Easing.bezier(0.2, 0, 0, 1);
const SWAP_MS = 260;

type Stage = 'ready' | 'countdown' | 'sent' | 'cancelled';

const native = { useNativeDriver: true } as const;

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

  // All motion runs on the native driver, so it never re-renders anything under a finger.
  const [anim] = useState(() => ({
    hold: new Animated.Value(0), // dark fill: grows while held, drains during the countdown
    phase: new Animated.Value(0), // 0 = hold to send, 1 = counting down
    armed: new Animated.Value(0), // 1 once the hold is complete ("Let go")
    squeeze: new Animated.Value(1), // the big button presses in under your thumb
    pop: new Animated.Value(1), // the number kicks on each second
    sentIn: new Animated.Value(0), // the result view rising in
    cancelNote: new Animated.Value(0), // "Cancelled. Nothing was sent."
  }));
  const { hold, phase, armed, squeeze, pop, sentIn, cancelNote } = anim;

  // Latest location for code that runs later (end of the countdown), so it never sends a stale one.
  const latest = useRef<{ here: LatLng | null; place: string | null }>({ here: null, place: null });
  useEffect(() => {
    latest.current.here = here;
    latest.current.place = place;
  }, [here, place]);
  const holding = useRef<Animated.CompositeAnimation | null>(null);
  const draining = useRef<Animated.CompositeAnimation | null>(null);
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

  // 5-second countdown before anything is sent. Each second buzzes and kicks the number.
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
      pop.setValue(1.18);
      Animated.spring(pop, { toValue: 1, speed: 20, bounciness: 8, ...native }).start();
    }, 1000);
    return () => clearInterval(t);
  }, [stage, pop]);

  // The result view eases up into place once it has mounted.
  useEffect(() => {
    if (stage !== 'sent') return;
    sentIn.setValue(0);
    Animated.timing(sentIn, { toValue: 1, duration: 320, easing: EASE, ...native }).start();
  }, [stage, sentIn]);

  const fire = () => {
    draining.current?.stop();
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
  // So a completed hold only buzzes and animates; the countdown starts when you let go.
  const holdDone = useRef(false);

  const startHold = () => {
    if (stage === 'countdown' || stage === 'sent') return;
    holdDone.current = false;
    Vibration.vibrate(30);
    Animated.spring(squeeze, { toValue: 0.95, speed: 30, bounciness: 0, ...native }).start();
    Animated.timing(cancelNote, { toValue: 0, duration: 160, easing: EASE, ...native }).start();
    holding.current = Animated.timing(hold, {
      toValue: 1,
      duration: HOLD_MS,
      easing: Easing.linear,
      ...native,
    });
    holding.current.start(({ finished }) => {
      if (!finished) return;
      holdDone.current = true;
      Vibration.vibrate(150);
      // "Ready": the button bounces back up and the label flips to "Let go".
      Animated.parallel([
        Animated.spring(squeeze, { toValue: 1, speed: 16, bounciness: 12, ...native }),
        Animated.timing(armed, { toValue: 1, duration: 180, easing: EASE, ...native }),
      ]).start();
    });
  };

  const endHold = () => {
    if (stage === 'countdown' || stage === 'sent') return;
    holding.current?.stop();
    if (!holdDone.current) {
      Animated.parallel([
        Animated.spring(squeeze, { toValue: 1, speed: 20, bounciness: 6, ...native }),
        Animated.timing(hold, { toValue: 0, duration: 220, easing: EASE, ...native }),
      ]).start();
      return;
    }
    holdDone.current = false;
    setCount(COUNTDOWN_S);
    setStage('countdown');
    // Cross-fade the hold prompt into the big number, and the info into Cancel, while the
    // fill starts draining: it empties exactly as the countdown reaches zero.
    pop.setValue(1);
    Animated.parallel([
      Animated.timing(phase, { toValue: 1, duration: SWAP_MS, easing: EASE, ...native }),
      Animated.timing(armed, { toValue: 0, duration: SWAP_MS, easing: EASE, ...native }),
      Animated.spring(squeeze, { toValue: 1, speed: 16, bounciness: 6, ...native }),
    ]).start();
    draining.current = Animated.timing(hold, {
      toValue: 0,
      duration: COUNTDOWN_S * 1000,
      easing: Easing.linear,
      ...native,
    });
    draining.current.start();
  };

  const cancelCountdown = () => {
    draining.current?.stop();
    Vibration.vibrate(20);
    setStage('cancelled');
    Animated.parallel([
      Animated.timing(phase, { toValue: 0, duration: SWAP_MS, easing: EASE, ...native }),
      Animated.timing(hold, { toValue: 0, duration: SWAP_MS, easing: EASE, ...native }),
      Animated.timing(cancelNote, { toValue: 1, duration: SWAP_MS, easing: EASE, ...native }),
    ]).start();
  };

  const imOk = () => {
    crewAlertService.cancelSos().catch(() => undefined);
    router.back();
  };

  const sent = result?.status === 'sent';
  const counting = stage === 'countdown';
  const fadeOut = phase.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const a11y = (visible: boolean) => (visible ? ('auto' as const) : ('no-hide-descendants' as const));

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
        // Every piece below stays mounted and keeps its size; the two states cross-fade in
        // place, so nothing jumps when the countdown starts or is cancelled.
        <View style={styles.body}>
          <View style={styles.labelSlot}>
            <Animated.Text
              importantForAccessibility={a11y(counting)}
              style={[styles.countLabel, { opacity: phase }]}>
              Alerting your circle in
            </Animated.Text>
            <Animated.Text
              importantForAccessibility={a11y(stage === 'cancelled')}
              style={[styles.countLabel, styles.cancelled, { opacity: cancelNote }]}>
              Cancelled. Nothing was sent.
            </Animated.Text>
          </View>

          {/* The hold button stays mounted through the countdown: if it disappeared under a
              finger that's still pressing, Android would drop the next taps (Cancel included). */}
          <Animated.View style={{ transform: [{ scale: squeeze }] }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                counting
                  ? `Alerting your circle in ${count}`
                  : 'Hold for 3 seconds, then let go, to alert your circle'
              }
              onPressIn={startHold}
              onPressOut={endHold}
              style={styles.sosButton}>
              <Animated.View style={[styles.sosFill, { transform: [{ scale: hold }] }]} />
              <Animated.View
                style={[
                  styles.layer,
                  {
                    opacity: fadeOut,
                    transform: [{ scale: phase.interpolate({ inputRange: [0, 1], outputRange: [1, 0.7] }) }],
                  },
                ]}>
                <Icon name="sos" size={56} color={colors.onPrimary} />
                <View style={styles.sosLabelSlot}>
                  <Animated.Text
                    style={[
                      styles.sosLabel,
                      { opacity: armed.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) },
                    ]}>
                    Hold 3 seconds
                  </Animated.Text>
                  <Animated.Text style={[styles.sosLabel, { opacity: armed }]}>Let go</Animated.Text>
                </View>
              </Animated.View>
              <Animated.View
                style={[
                  styles.layer,
                  {
                    opacity: phase,
                    transform: [
                      {
                        scale: Animated.multiply(
                          phase.interpolate({ inputRange: [0, 1], outputRange: [1.4, 1] }),
                          pop,
                        ),
                      },
                    ],
                  },
                ]}>
                <Text style={styles.count}>{count}</Text>
              </Animated.View>
            </Pressable>
          </Animated.View>

          <View style={styles.bottom}>
            <Animated.View
              pointerEvents={counting ? 'none' : 'auto'}
              importantForAccessibility={a11y(!counting)}
              style={[
                styles.info,
                {
                  opacity: fadeOut,
                  transform: [
                    { translateY: phase.interpolate({ inputRange: [0, 1], outputRange: [0, 12] }) },
                  ],
                },
              ]}>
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
            </Animated.View>
            <Animated.View
              pointerEvents={counting ? 'auto' : 'none'}
              importantForAccessibility={a11y(counting)}
              style={[
                styles.cancelSlot,
                {
                  opacity: phase,
                  transform: [
                    { translateY: phase.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) },
                  ],
                },
              ]}>
              <Pressable accessibilityRole="button" onPress={cancelCountdown} style={styles.cancelBtn}>
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
            </Animated.View>
          </View>
        </View>
      ) : (
        <Animated.View
          style={[
            styles.body,
            {
              opacity: sentIn,
              transform: [{ translateY: sentIn.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }],
            },
          ]}>
          <Animated.View
            style={[
              styles.sentBadge,
              !sent && result && styles.sentBadgeMuted,
              { transform: [{ scale: sentIn.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] },
            ]}>
            <Icon name="sos" size={40} color={colors.onPrimary} />
          </Animated.View>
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
        </Animated.View>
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
  labelSlot: { alignSelf: 'stretch', height: 24, alignItems: 'center', justifyContent: 'center' },
  countLabel: { ...type.headline, color: colors.textMuted, position: 'absolute', textAlign: 'center' },
  cancelled: { color: colors.textMuted },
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
  layer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosLabelSlot: {
    width: 180,
    height: 24,
    marginTop: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosLabel: { ...type.headline, color: colors.onPrimary, position: 'absolute', textAlign: 'center' },
  help: { ...type.body, color: colors.textMuted, textAlign: 'center' },
  bottom: { alignSelf: 'stretch' },
  info: { alignSelf: 'stretch', alignItems: 'center', gap: spacing.md },
  cancelSlot: { position: 'absolute', top: 0, left: 0, right: 0 },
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
