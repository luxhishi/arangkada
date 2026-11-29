import { router } from 'expo-router';
import { Pressable, Text } from 'react-native';

import { radii, spacing, touchTarget } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme/theme';
import { type } from '@/theme/typography';

import { Icon } from './Icon';

/**
 * Floating SOS pill (lifebuoy + "SOS"), Life360-style. Sits over the map just above
 * the bottom sheet; opens the emergency screen, where the hold-to-send happens.
 */
export function SosButton() {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Emergency SOS"
      accessibilityHint="Opens the emergency screen"
      onPress={() => router.push('/sos')}
      android_ripple={{ color: colors.surfaceMuted, borderless: false }}
      style={({ pressed }) => [styles.pill, pressed && styles.pressed]}>
      <Icon name="support" size={22} color={colors.statusDanger} />
      <Text style={styles.label}>SOS</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  pill: {
    minHeight: touchTarget,
    paddingLeft: spacing.md - 2,
    paddingRight: spacing.md + 2,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.outline,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    // Lift it off the map like the other floating controls.
    shadowColor: '#000000',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
    overflow: 'hidden',
  },
  pressed: { backgroundColor: colors.surfaceElevated },
  label: { ...type.headline, fontSize: 17, lineHeight: 20, color: colors.text },
}));
