import { Text, View } from 'react-native';

import type { PaintColor } from '@/theme/paint';
import { radii, spacing } from '@/theme/tokens';
import { makeStyles, useTheme } from '@/theme/theme';
import { type } from '@/theme/typography';

import { Avatar } from './Avatar';
import { Icon } from './Icon';

type Props = {
  initials: string;
  paint: PaintColor;
  /** Shown under the avatar: the person's first name, or "You". */
  label: string;
  photoUrl?: string | null;
  ghost?: boolean;
  /** Direction of travel in degrees (0 = north). Shown as an arrow during a cruise. */
  heading?: number | null;
};

/** Map marker: avatar, small pointer, and a name tag underneath. */
export function MemberMarker({ initials, paint, label, photoUrl, ghost = false, heading }: Props) {
  const styles = useStyles();
  const { paint: paints } = useTheme();
  const showHeading = heading != null && heading >= 0 && !ghost;
  return (
    <View style={styles.wrap} pointerEvents="none">
      <View>
        <Avatar initials={initials} paint={paint} photoUrl={photoUrl} size={48} dimmed={ghost} />
        {showHeading ? (
          <View style={[styles.headingRing, { transform: [{ rotate: `${heading}deg` }] }]}>
            <Icon name="navigation" size={16} color={paints[paint]} />
          </View>
        ) : null}
      </View>
      <View style={[styles.pointer, { borderTopColor: paints[paint], opacity: ghost ? 0.5 : 1 }]} />
      <View style={styles.tag}>
        <Text style={styles.tagText} numberOfLines={1}>
          {ghost ? 'Ghost Mode' : label}
        </Text>
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  wrap: { alignItems: 'center', paddingTop: 14 },
  // A box the size of the avatar, rotated so the arrow sits on the rim pointing the way you're heading.
  headingRing: {
    position: 'absolute',
    left: 0,
    top: -14,
    width: 48,
    height: 76,
    alignItems: 'center',
  },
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
}));
