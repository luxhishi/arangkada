import { Text, View } from 'react-native';

import { radii, spacing } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme/theme';
import { type } from '@/theme/typography';

import { Icon } from './Icon';

/** The orange destination pin: a flag with the place (and ETA) above a ringed dot. */
export function DestinationPin({ label }: { label: string }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.wrap} pointerEvents="none">
      <View style={styles.flag}>
        <Icon name="sports_score" size={16} color={colors.onPrimary} />
        <Text style={styles.text} numberOfLines={1}>
          {label}
        </Text>
      </View>
      <View style={styles.stem} />
      <View style={styles.dotHalo}>
        <View style={styles.dot} />
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  wrap: { alignItems: 'center' },
  flag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
    borderRadius: radii.sm,
    backgroundColor: colors.primary,
    maxWidth: 220,
  },
  text: { ...type.label, color: colors.onPrimary, fontSize: 14 },
  stem: { width: 2, height: 8, backgroundColor: colors.primary },
  dotHalo: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,106,19,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 4,
    borderColor: colors.primary,
    backgroundColor: colors.background,
  },
}));
