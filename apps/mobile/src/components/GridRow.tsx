import { Pressable, Text, View } from 'react-native';

import type { PaintColor } from '@/theme/paint';
import { radii, spacing } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme/theme';
import { type } from '@/theme/typography';

import { Avatar } from './Avatar';

type Props = {
  initials: string;
  paint: PaintColor;
  name: string;
  /** Life360-style place line, e.g. "On Lacson Street". */
  place: string;
  distance: string;
  updated: string;
  photoUrl?: string | null;
  dimmed?: boolean;
  /** Tapping the row shows this person on the map. Omit when they have no position. */
  onPress?: () => void;
};

/** One person in The Grid. */
export function GridRow({
  initials,
  paint,
  name,
  place,
  distance,
  updated,
  photoUrl,
  dimmed,
  onPress,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${place}, ${distance}, ${updated}`}
      accessibilityHint={onPress ? 'Shows them on the map' : undefined}
      disabled={!onPress}
      onPress={onPress}
      android_ripple={{ color: colors.surfaceMuted }}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <Avatar initials={initials} paint={paint} photoUrl={photoUrl} size={48} dimmed={dimmed} />
      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={1}>
          {name}
        </Text>
        <Text style={styles.place} numberOfLines={1}>
          {place}
        </Text>
      </View>
      <View style={styles.meta}>
        <Text style={styles.metaStrong}>{distance}</Text>
        <Text style={styles.metaMuted}>{updated}</Text>
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 56,
    marginHorizontal: -spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.md,
  },
  pressed: { backgroundColor: colors.surfaceElevated },
  text: { flex: 1, minWidth: 0 },
  name: { ...type.body, fontFamily: 'Barlow_600SemiBold', color: colors.text },
  place: { ...type.body, color: colors.textMuted },
  meta: { alignItems: 'flex-end' },
  metaStrong: { ...type.label, color: colors.text, fontVariant: ['tabular-nums'] },
  metaMuted: { ...type.label, color: colors.textMuted, fontVariant: ['tabular-nums'] },
}));
