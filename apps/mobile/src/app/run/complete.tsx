// Run complete (design/stitch/7_cruise_ended), solo for now.
import { Redirect, router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { DestinationPin } from '@/components/DestinationPin';
import { Icon } from '@/components/Icon';
import { MapPin, RideMap, type RideMapHandle } from '@/components/map/RideMap';
import { initialsOf, useProfile } from '@/features/profile/profileStore';
import { formatDuration, formatKm } from '@/features/run/runLogic';
import { useRun } from '@/features/run/runStore';
import { radii, spacing } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme/theme';
import { type } from '@/theme/typography';

const HEADLINE = {
  arrived: 'You made it.',
  manual: 'Run ended.',
  timeout: 'Ended after 6 hours.',
} as const;

export default function RunComplete() {
  const styles = useStyles();
  const last = useRun((s) => s.last);
  const hydrated = useRun((s) => s.hydrated);
  if (!hydrated) return <View style={styles.screen} />;
  if (!last) return <Redirect href="/cruise" />;
  return <RunCompleteView />;
}

function RunCompleteView() {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const map = useRef<RideMapHandle>(null);
  const run = useRun((s) => s.last)!;
  const profile = useProfile((s) => s.profile);
  const arrived = run.endReason === 'arrived';

  useEffect(() => {
    map.current?.fitTo([run.destination, ...(run.lastPos ? [run.lastPos] : [])], {
      top: 200,
      right: 80,
      bottom: 360,
      left: 80,
    });
  }, [run]);

  const time = (run.endedAt ?? run.startedAt) - run.startedAt;

  return (
    <View style={styles.screen}>
      <RideMap
        initialCenter={run.destination}
        initialZoom={14}
        route={run.route?.points}
        ref={map}
        attributionBottomInset={360}>
        <MapPin id="dest" at={run.destination}>
          <DestinationPin label={run.destination.name.toUpperCase()} />
        </MapPin>
      </RideMap>

      <View style={[styles.banner, { top: insets.top + spacing.xl }]}>
        <Text style={styles.bannerText}>
          {arrived ? 'Run complete' : 'Run ended'} · {run.destination.name}
        </Text>
      </View>

      <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.md }]}>
        <View style={styles.handle} />
        <View style={styles.header}>
          <Text style={styles.title}>{HEADLINE[run.endReason ?? 'manual']}</Text>
          <Text style={[styles.meta, { color: arrived ? colors.statusLive : colors.textMuted }]}>
            {arrived ? '1 / 1 cars in' : 'Solo run'}
          </Text>
        </View>
        <View style={styles.stats}>
          <Stat value={formatKm(run.distanceDriven)} label="Distance" />
          <Stat value={formatDuration(time)} label="Time" />
          <Stat value={avgSpeed(run.distanceDriven, time)} label="Avg speed" />
        </View>
        <View style={styles.finishers}>
          <Avatar
            initials={initialsOf(profile.displayName)}
            paint={profile.paint}
            photoUrl={profile.photoUri}
            size={44}
          />
          <Text style={styles.muted}>Finishers</Text>
        </View>
        <View style={styles.note}>
          <Icon name="location_on" size={18} color={colors.statusLive} />
          <Text style={styles.muted}>Location sharing back to circle mode</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={() => router.replace('/')} style={styles.cta}>
          <Icon name="arrow_back" size={22} />
          <Text style={styles.ctaText}>Back to the map</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** Average speed over the run; needs at least half a minute and 100 m to mean anything. */
function avgSpeed(meters: number, ms: number): string {
  if (ms < 30_000 || meters < 100) return '—';
  return `${Math.round(meters / 1000 / (ms / 3_600_000))} km/h`;
}

function Stat({ value, label }: { value: string; label: string }) {
  const styles = useStyles();
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  banner: {
    position: 'absolute',
    alignSelf: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.primary,
  },
  bannerText: { ...type.headline, color: colors.onPrimary },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    borderTopWidth: 1,
    borderColor: colors.outlineSubtle,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    gap: spacing.md,
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.outline },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { ...type.display, color: colors.text },
  meta: { ...type.label },
  stats: { flexDirection: 'row', gap: spacing.sm },
  stat: { flex: 1, padding: spacing.sm + 4, borderRadius: radii.md, backgroundColor: colors.surfaceElevated },
  statValue: { ...type.headline, color: colors.text, fontVariant: ['tabular-nums'] },
  statLabel: { ...type.label, color: colors.textMuted },
  finishers: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  note: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  muted: { ...type.body, color: colors.textMuted },
  cta: {
    minHeight: 52,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.outline,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  ctaText: { ...type.headline, color: colors.text },
}));
