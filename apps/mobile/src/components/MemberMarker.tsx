import { StyleSheet, Text, View } from 'react-native';

import type { PaintColor } from '@/theme/paint';
import { paintColors } from '@/theme/paint';
import { colors, radii, spacing } from '@/theme/tokens';
import { type } from '@/theme/typography';

import { Avatar } from './Avatar';

type Props = {
  initials: string;
  paint: PaintColor;
  /** Shown under the avatar: the person's first name, or "You". */
  label: string;
  photoUrl?: string | null;
  ghost?: boolean;
};

/** Map marker: avatar, small pointer, and a name tag underneath. */
export function MemberMarker({ initials, paint, label, photoUrl, ghost = false }: Props) {
  return (
    <View style={styles.wrap} pointerEvents="none">
      <Avatar initials={initials} paint={paint} photoUrl={photoUrl} size={48} dimmed={ghost} />
      <View style={[styles.pointer, { borderTopColor: paintColors[paint], opacity: ghost ? 0.5 : 1 }]} />
      <View style={styles.tag}>
        <Text style={styles.tagText} numberOfLines={1}>
          {ghost ? 'Ghost Mode' : label}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  pointer: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 7,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    marginTop: -1,
  },
  tag: {
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.outline,
  },
  tagText: { ...type.label, color: colors.text },
});
