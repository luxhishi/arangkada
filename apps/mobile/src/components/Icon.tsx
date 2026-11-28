import { SymbolView, type AndroidSymbol, type SFSymbol } from 'expo-symbols';
import type { ColorValue } from 'react-native';

import { colors } from '@/theme/tokens';

type Props = {
  /** Material Symbols name (Android). */
  name: AndroidSymbol;
  /** SF Symbol for the iOS phase; Android ignores it. */
  ios?: SFSymbol;
  size?: number;
  color?: ColorValue;
};

/** Material Symbols Outlined (brief §6). One place to swap icon sets later. */
export function Icon({ name, ios, size = 24, color = colors.text }: Props) {
  return (
    <SymbolView
      name={{ android: name, ios: ios ?? 'circle' }}
      size={size}
      tintColor={color}
      accessible={false}
    />
  );
}
