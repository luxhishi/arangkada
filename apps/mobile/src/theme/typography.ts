// Brief §6: Barlow Condensed Bold (uppercase) for headings, names, positions and labels;
// Barlow 500 for body. Max four sizes. Numbers use tabular figures.
import { BarlowCondensed_700Bold, BarlowCondensed_700Bold_Italic } from '@expo-google-fonts/barlow-condensed';
import { Barlow_500Medium, Barlow_600SemiBold } from '@expo-google-fonts/barlow';
import type { TextStyle } from 'react-native';

/** Passed to useFonts() in the root layout. */
export const fontAssets = {
  BarlowCondensed_700Bold,
  BarlowCondensed_700Bold_Italic,
  Barlow_500Medium,
  Barlow_600SemiBold,
};

export const fonts = {
  display: 'BarlowCondensed_700Bold',
  displayItalic: 'BarlowCondensed_700Bold_Italic',
  body: 'Barlow_500Medium',
  bodyStrong: 'Barlow_600SemiBold',
} as const;

export const type = {
  display: { fontFamily: fonts.display, fontSize: 28, lineHeight: 32, textTransform: 'uppercase' },
  headline: { fontFamily: fonts.display, fontSize: 20, lineHeight: 24, textTransform: 'uppercase' },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22 },
  label: {
    fontFamily: fonts.display,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
} satisfies Record<string, TextStyle>;
