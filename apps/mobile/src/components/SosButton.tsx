import { router } from 'expo-router';
import { useState } from 'react';
import { Animated, Pressable, Text, Vibration } from 'react-native';

import { radii, spacing, touchTarget } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme/theme';
import { type } from '@/theme/typography';

import { Icon } from './Icon';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * Floating SOS pill (lifebuoy + "SOS"), Life360-style. Sits over the map just above
 * the bottom sheet; opens the emergency screen, where the hold-to-send happens.
 * Press feedback: a light haptic tick and a springy squeeze.
 */
export function SosButton() {
  const styles = useStyles();
  const { colors } = useTheme();
  const [scale] = useState(() => new Animated.Value(1));

  const pressIn = () => {
    Vibration.vibrate(12);
    Animated.spring(scale, { toValue: 0.92, speed: 40, bounciness: 0, useNativeDriver: true }).start();
  };

  const pressOut = () => {
    Animated.spring(scale, { toValue: 1, speed: 18, bounciness: 10, useNativeDriver: true }).start();
  };

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel="Emergency SOS"
      accessibilityHint="Opens the emergency screen"
      onPressIn={pressIn}
      onPressOut={pressOut}
      onPress={() => router.push('/sos')}
      android_ripple={{ color: colors.surfaceMuted, borderless: false }}
      style={[styles.pill, { transform: [{ scale }] }]}>
      <Icon name="support" size={22} color={colors.statusDanger} />
      <Text style={styles.label}>SOS</Text>
    </AnimatedPressable>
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
  label: { ...type.headline, fontSize: 17, lineHeight: 20, color: colors.text },
}));
