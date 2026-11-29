// Emergency (SOS). Hold 3 s, then 5 s to cancel, then: text your emergency contacts
// your location, call 911, share your location. Crew push switches on with the backend.
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Linking, Pressable, Share, Text, Vibration, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { lookupPlace } from '@/features/location/placeLabel';
import { firstNameOf, useProfile } from '@/features/profile/profileStore';
import { EMERGENCY_NUMBER, mapsLink, smsUrl, sosText } from '@/features/sos/sosMessage';
import { useSos } from '@/features/sos/sosStore';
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
  const profile = useProfile((s) => s.profile);
  const contacts = useSos((s) => s.contacts);

  const [stage, setStage] = useState<Stage>('ready');
  const [count, setCount] = useState(COUNTDOWN_S);
  const [here, setHere] = useState<(LatLng & { accuracy: number | null }) | null>(null);
  const [place, setPlace] = useState<string | null>(null);
  const [crew, setCrew] = useState<CrewAlertResult | null>(null);
  const [hold] = useState(() => new Animated.Value(0));
  // Latest location for code that runs later (countdown end, SMS), so it never sends a stale one.
  const latest = useRef<{ here: typeof here; place: string | null; sentAt: Date | null }>({
    here: null,
    place: null,
    sentAt: null,
  });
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

  const message = () => {
    const l = latest.current;
    return sosText({
      name: firstNameOf(profile.displayName),
      at: l.here,
      place: l.place,
      time: l.sentAt ?? new Date(),
    });
  };

  const textContacts = () => {
    if (contacts.length === 0) return;
    Linking.openURL(smsUrl(contacts, message())).catch(() => undefined);
  };

  const fire = () => {
    Vibration.vibrate([0, 400, 150, 400]);
    const now = new Date();
    latest.current.sentAt = now;
    setStage('sent');
    crewAlertService
      .sendSos({ kind: 'sos', at: latest.current.here, place: latest.current.place, sentAt: Date.now() })
      .then(setCrew)
      .catch(() => setCrew({ status: 'unavailable', reason: 'Could not reach your crew.' }));
    // Open the SMS app straight away: every second counts.
    setTimeout(textContacts, 300);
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
    if (contacts.length > 0 && stage === 'sent') {
      const who = firstNameOf(profile.displayName) || 'I';
      const body = `${who === 'I' ? "I'm" : `${who} here, I'm`} OK now. Please ignore my SOS.`;
      Linking.openURL(smsUrl(contacts, body)).catch(() => undefined);
    }
    router.back();
  };

  const names = contacts.map((c) => c.name).join(', ');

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
          {stage === 'countdown' ? <Text style={styles.countLabel}>Sending SOS in</Text> : null}
          {/* The hold button stays mounted through the countdown: if it disappeared under a
              finger that's still pressing, Android would drop the next taps (Cancel included). */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              stage === 'countdown'
                ? `Sending SOS in ${count}`
                : 'Hold for 3 seconds, then let go, to send an SOS'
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
                <Text style={styles.label}>When you send an SOS</Text>
                <Row
                  icon="sms"
                  text={
                    contacts.length
                      ? `Text ${names} your location`
                      : 'Text your emergency contacts (none added yet)'
                  }
                  warn={contacts.length === 0}
                />
                <Row icon="call" text={`Call ${EMERGENCY_NUMBER} in one tap`} />
                <Row icon="groups" text="Alert your crew (once your circle is set up)" muted />
              </View>
              {contacts.length === 0 ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.navigate('/garage')}
                  style={styles.secondary}>
                  <Icon name="person_add" size={20} />
                  <Text style={styles.secondaryText}>Add emergency contacts in Garage</Text>
                </Pressable>
              ) : null}
            </>
          )}
        </View>
      ) : null}

      {stage === 'sent' ? (
        <View style={styles.body}>
          <View style={styles.sentBadge}>
            <Icon name="sos" size={40} color={colors.onPrimary} />
          </View>
          <Text style={styles.sentTitle}>SOS active</Text>
          <Text style={styles.help}>
            {here
              ? `${place ?? 'Location found'}${here.accuracy ? ` · within ${Math.round(here.accuracy)} m` : ''}`
              : 'Finding your location…'}
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: contacts.length === 0 }}
            disabled={contacts.length === 0}
            onPress={textContacts}
            style={[styles.action, styles.actionDanger, contacts.length === 0 && styles.actionOff]}>
            <Icon name="sms" size={22} color={contacts.length ? colors.onPrimary : colors.textMuted} />
            <Text
              style={[styles.actionText, { color: contacts.length ? colors.onPrimary : colors.textMuted }]}>
              {contacts.length
                ? `Text ${contacts.length === 1 ? names : `${contacts.length} contacts`}`
                : 'No emergency contacts'}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => Linking.openURL(`tel:${EMERGENCY_NUMBER}`).catch(() => undefined)}
            style={styles.action}>
            <Icon name="call" size={22} color={colors.statusDanger} />
            <Text style={styles.actionText}>Call {EMERGENCY_NUMBER}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={!here}
            onPress={() => here && Share.share({ message: message() }).catch(() => undefined)}
            style={[styles.action, !here && styles.actionOff]}>
            <Icon name="share" size={22} />
            <Text style={styles.actionText}>Share location</Text>
          </Pressable>

          <View style={styles.crewRow}>
            <Icon name="groups" size={20} color={colors.textMuted} />
            <Text style={styles.muted}>
              {crew == null
                ? 'Alerting your crew…'
                : crew.status === 'sent'
                  ? `Crew alerted: ${crew.recipients} notified`
                  : crew.reason}
            </Text>
          </View>
          {here ? <Text style={styles.link}>{mapsLink(here)}</Text> : null}

          <Pressable accessibilityRole="button" onPress={imOk} style={styles.okBtn}>
            <Icon name="check_circle" size={22} color={colors.statusLive} />
            <Text style={styles.actionText}>{"I'm OK"}</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

function Row({
  icon,
  text,
  warn,
  muted,
}: {
  icon: 'sms' | 'call' | 'groups';
  text: string;
  warn?: boolean;
  muted?: boolean;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <Icon
        name={icon}
        size={20}
        color={warn ? colors.statusWarning : muted ? colors.textMuted : colors.text}
      />
      <Text style={[styles.rowText, muted && { color: colors.textMuted }]}>{text}</Text>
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
  secondary: {
    alignSelf: 'stretch',
    minHeight: touchTarget + 4,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.outline,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  secondaryText: { ...type.label, fontSize: 15, color: colors.text },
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
  sentTitle: { ...type.display, color: colors.statusDanger },
  action: {
    alignSelf: 'stretch',
    minHeight: 56,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.outline,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  actionDanger: { backgroundColor: colors.statusDanger, borderColor: colors.statusDanger },
  actionOff: { backgroundColor: colors.surfaceMuted, borderColor: colors.outline },
  actionText: { ...type.headline, color: colors.text },
  crewRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, alignSelf: 'stretch' },
  muted: { ...type.body, color: colors.textMuted, flex: 1 },
  link: { ...type.label, color: colors.textMuted, textTransform: 'none' },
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
}));
