import { Image } from 'expo-image';
import { Text, View } from 'react-native';

import type { PaintColor } from '@/theme/paint';
import { makeStyles, useTheme } from '@/theme/theme';
import { fonts } from '@/theme/typography';

type Props = {
  initials: string;
  paint: PaintColor;
  photoUrl?: string | null;
  size?: number;
  dimmed?: boolean;
};

/** Circular photo inside a 2 dp ring in the car's paint color; initials on the paint color as fallback. */
export function Avatar({ initials, paint, photoUrl, size = 40, dimmed = false }: Props) {
  const styles = useStyles();
  const { paint: paints } = useTheme();
  const ring = paints[paint];
  return (
    <View
      style={[
        styles.ring,
        { width: size, height: size, borderRadius: size / 2, borderColor: ring, opacity: dimmed ? 0.5 : 1 },
      ]}>
      {photoUrl ? (
        <Image source={{ uri: photoUrl }} style={{ width: size - 6, height: size - 6, borderRadius: size }} />
      ) : (
        <View
          style={[
            styles.fallback,
            { width: size - 6, height: size - 6, backgroundColor: ring, borderRadius: size },
          ]}>
          <Text style={[styles.initials, { fontSize: size * 0.36 }]}>
            {initials.slice(0, 2).toUpperCase()}
          </Text>
        </View>
      )}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  ring: {
    borderWidth: 2,
    padding: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallback: { alignItems: 'center', justifyContent: 'center' },
  initials: { color: colors.onPrimary, fontFamily: fonts.display },
}));
