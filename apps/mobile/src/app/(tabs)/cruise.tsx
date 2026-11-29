import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { EmptyState } from '@/components/EmptyState';
import { Icon } from '@/components/Icon';
import { formatDuration, formatKm } from '@/features/run/runLogic';
import { useRun } from '@/features/run/runStore';
import { radii, spacing, touchTarget } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme/theme';
import { type } from '@/theme/typography';

export default function CruiseTab() {
  const styles = useStyles();
  const { colors } = useTheme();
  const active = useRun((s) => s.active);
  const last = useRun((s) => s.last);

  if (active) {
    return (
      <EmptyState
        eyebrow="Cruise"
        title="Run in progress"
        icon="sports_score"
        heading={active.name}
        body="Your run is live. Jump back in to see your ETA and the Timing Tower.">
        <Pressable accessibilityRole="button" onPress={() => router.push('/run/active')} style={styles.cta}>
          <Icon name="navigation" size={22} color={colors.onPrimary} />
          <Text style={styles.ctaText}>Back to your run</Text>
        </Pressable>
      </EmptyState>
    );
  }

  return (
    <EmptyState
      eyebrow="Cruise"
      title="No cruise running"
      icon="sports_score"
      heading="One pin. Everyone rolls."
      body="Pick a destination and roll out. It's a solo run for now; your crew joins once you're in a circle.">
      <Pressable accessibilityRole="button" onPress={() => router.push('/run/new')} style={styles.cta}>
        <Icon name="flag" size={22} color={colors.onPrimary} />
        <Text style={styles.ctaText}>Start a cruise</Text>
      </Pressable>
      {last ? (
        <View style={styles.lastRun}>
          <Text style={styles.label}>Last run</Text>
          <Text style={styles.lastName} numberOfLines={1}>
            {last.destination.name}
          </Text>
          <Text style={styles.muted}>
            {formatKm(last.distanceDriven)} ·{' '}
            {formatDuration((last.endedAt ?? last.startedAt) - last.startedAt)}
            {last.endReason === 'arrived' ? ' · arrived' : ''}
          </Text>
        </View>
      ) : null}
    </EmptyState>
  );
}

const useStyles = makeStyles((colors) => ({
  cta: {
    minHeight: touchTarget + 8,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  ctaText: { ...type.headline, color: colors.onPrimary },
  lastRun: {
    alignSelf: 'stretch',
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.outlineSubtle,
    gap: 2,
  },
  label: { ...type.label, color: colors.textMuted },
  lastName: { ...type.headline, color: colors.text },
  muted: { ...type.body, color: colors.textMuted },
}));
