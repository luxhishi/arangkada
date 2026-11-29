// Light / dark theme. The setting (System, Light, Dark) is saved on the phone;
// "System" follows the phone's own dark mode setting.
import { StyleSheet, useColorScheme } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { fileStorage } from '@/features/storage/fileStorage';

import { paintsFor, type PaintColor } from './paint';
import { darkColors, lightColors, type Palette } from './tokens';

export type Appearance = 'system' | 'light' | 'dark';
export type Scheme = 'light' | 'dark';

export const useAppearance = create<{ appearance: Appearance; setAppearance(a: Appearance): void }>()(
  persist(
    (set) => ({
      appearance: 'system',
      setAppearance: (appearance) => set({ appearance }),
    }),
    { name: 'appearance', storage: createJSONStorage(() => fileStorage) },
  ),
);

/** Free vector tiles (OpenStreetMap via OpenFreeMap): a dark style and a light one. */
const MAP_STYLES: Record<Scheme, string> = {
  dark: 'https://tiles.openfreemap.org/styles/dark',
  light: 'https://tiles.openfreemap.org/styles/positron',
};

const PAINTS: Record<Scheme, Record<PaintColor, string>> = {
  dark: paintsFor(darkColors),
  light: paintsFor(lightColors),
};

export type Theme = {
  scheme: Scheme;
  colors: Palette;
  paint: Record<PaintColor, string>;
  mapStyle: string;
};

const THEMES: Record<Scheme, Theme> = {
  dark: { scheme: 'dark', colors: darkColors, paint: PAINTS.dark, mapStyle: MAP_STYLES.dark },
  light: { scheme: 'light', colors: lightColors, paint: PAINTS.light, mapStyle: MAP_STYLES.light },
};

export function useTheme(): Theme {
  const system = useColorScheme();
  const appearance = useAppearance((s) => s.appearance);
  const scheme: Scheme = appearance === 'system' ? (system === 'light' ? 'light' : 'dark') : appearance;
  return THEMES[scheme];
}

/**
 * Themed styles: `const useStyles = makeStyles((c) => ({ ... }))`, then `const styles = useStyles()`
 * inside the component. Each palette's StyleSheet is built once.
 */
// Same generic shape as StyleSheet.create, so style values keep their exact types ('row', not string).
type StyleSheetInput = Parameters<typeof StyleSheet.create>[0];

export function makeStyles<S extends StyleSheetInput>(factory: (c: Palette) => S & StyleSheetInput) {
  const cache: Partial<Record<Scheme, Readonly<S>>> = {};
  return function useStyles(): Readonly<S> {
    const { scheme, colors } = useTheme();
    return (cache[scheme] ??= StyleSheet.create(factory(colors)));
  };
}
