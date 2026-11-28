import { Pressable, StyleSheet, Text } from 'react-native';

import { EmptyState } from '@/components/EmptyState';
import { Icon } from '@/components/Icon';
import { colors, radii, spacing, touchTarget } from '@/theme/tokens';
import { type } from '@/theme/typography';

// Placeholder until the Start a cruise / Active cruise screens are built.
export default function CruiseTab() {
  return (
    <EmptyState
      eyebrow="Cruise"
      title="No cruise running"
      icon="sports_score"
      heading="One pin. Everyone rolls."
      body="Start a cruise to send your circle one destination, with live ETAs for every car on the Timing Tower.">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: true }}
        accessibilityHint="Available once you are in a circle"
        disabled
        style={styles.cta}>
        <Icon name="flag" size={22} color={colors.textMuted} />
        <Text style={styles.ctaText}>Start a cruise</Text>
      </Pressable>
      <Text style={styles.hint}>Join or create a circle first.</Text>
    </EmptyState>
  );
}

const styles = StyleSheet.create({
  cta: {
    minHeight: touchTarget + 8,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceMuted,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  ctaText: { ...type.headline, color: colors.textMuted },
  hint: { ...type.label, color: colors.textMuted },
});
