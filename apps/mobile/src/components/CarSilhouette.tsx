import Svg, { Circle, Path } from 'react-native-svg';

import type { BodyStyle } from '@/features/profile/profileStore';
import { useTheme } from '@/theme/theme';

// Side profiles, facing left, in a 120 x 52 box. Generic on purpose (brief §2.7).
const BODY: Record<BodyStyle, { body: string; window: string; wheels: [number, number] }> = {
  hatchback: {
    body: 'M12 40 L12 32 Q14 27 24 26 L38 25 L50 14 Q53 12 60 12 L90 12 Q95 12 98 17 L106 28 Q108 31 108 34 L108 40 Z',
    window: 'M41 25 L52 16 Q54 15 60 15 L88 15 Q92 15 94 18 L100 25 Z',
    wheels: [30, 90],
  },
  coupe: {
    body: 'M6 40 L6 32 Q8 27 18 26 L44 24 L58 15 Q62 13 70 13 L80 14 Q90 16 100 26 L110 28 Q114 30 114 36 L114 40 Z',
    window: 'M48 24 L60 17 Q63 16 70 16 L79 17 Q87 18 94 24 Z',
    wheels: [28, 94],
  },
  sedan: {
    body: 'M6 40 L6 32 Q8 27 18 26 L36 25 L48 15 Q51 13 58 13 L78 13 Q84 13 88 18 L94 25 L106 26 Q114 28 114 34 L114 40 Z',
    window: 'M40 25 L50 17 Q52 16 58 16 L78 16 Q82 16 85 19 L90 25 Z',
    wheels: [28, 94],
  },
  wagon: {
    body: 'M6 40 L6 32 Q8 27 18 26 L36 25 L48 14 Q51 12 58 12 L104 12 Q108 12 110 16 L113 26 Q114 30 114 34 L114 40 Z',
    window: 'M40 25 L50 16 Q52 15 58 15 L104 15 Q107 15 108 18 L110 25 Z',
    wheels: [28, 94],
  },
  suv: {
    body: 'M6 40 L6 28 Q8 22 18 21 L32 20 L42 8 Q45 6 52 6 L104 6 Q108 6 110 10 L113 22 Q114 26 114 30 L114 40 Z',
    window: 'M35 20 L44 10 Q46 9 52 9 L104 9 Q107 9 108 12 L110 20 Z',
    wheels: [28, 94],
  },
  pickup: {
    body: 'M6 40 L6 28 Q8 22 18 21 L34 20 L44 8 Q47 6 54 6 L70 6 Q74 6 74 10 L74 22 L114 22 L114 40 Z',
    window: 'M37 20 L46 10 Q48 9 54 9 L69 9 Q71 9 71 11 L71 20 Z',
    wheels: [28, 96],
  },
};

type Props = { style: BodyStyle; color: string; width?: number; dimmed?: boolean };

export function CarSilhouette({ style, color, width = 96, dimmed = false }: Props) {
  const { colors } = useTheme();
  const b = BODY[style];
  return (
    <Svg width={width} height={(width * 52) / 120} viewBox="0 0 120 52" opacity={dimmed ? 0.45 : 1}>
      <Path d={b.body} fill={color} />
      <Path d={b.window} fill={colors.background} opacity={0.75} />
      {b.wheels.map((x) => (
        <Circle key={x} cx={x} cy={41} r={8.5} fill={colors.background} stroke={color} strokeWidth={2} />
      ))}
      {b.wheels.map((x) => (
        <Circle key={`hub-${x}`} cx={x} cy={41} r={3} fill={colors.surfaceMuted} />
      ))}
    </Svg>
  );
}
