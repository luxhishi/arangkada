// "Pit Wall" design tokens (docs/BRIEF.md §6). Dark values match the brief exactly;
// the light palette is the same system on white (decision logged 2026-11-29).

export const darkColors = {
  background: '#0B0D10',
  surface: '#15181D',
  surfaceElevated: '#1E222A',
  surfaceMuted: '#252A34',
  text: '#F2F2F0',
  textMuted: '#B8BCC4',
  outline: '#2D323D',
  outlineSubtle: '#21252D',
  primary: '#FF6A13',
  /** Orange used for text (labels, P1): same as primary on dark. */
  primaryText: '#FF6A13',
  onPrimary: '#0B0D10',
  carBlue: '#4DA3FF',
  carPurple: '#B78CFF',
  carGreen: '#5BD6A4',
  carYellow: '#F7D154',
  carWhite: '#F2F2F0',
  statusLive: '#5BD6A4',
  statusWarning: '#F7D154',
  statusDanger: '#FF5449',
  /** Text on top of the map, needs a halo to stay readable. */
  mapHalo: '#0B0D10',
};

export type Palette = typeof darkColors;

export const lightColors: Palette = {
  background: '#F4F5F7',
  surface: '#FFFFFF',
  surfaceElevated: '#F0F2F5',
  surfaceMuted: '#E3E6EB',
  text: '#0F1216',
  textMuted: '#5B6270',
  outline: '#D3D8DF',
  outlineSubtle: '#E5E8EC',
  primary: '#FF6A13',
  // Darker orange so small orange text stays readable on white.
  primaryText: '#C2410C',
  onPrimary: '#0B0D10',
  // Deeper car paints so yellow and white cars stay visible on white.
  carBlue: '#2F7FE0',
  carPurple: '#8B5CF6',
  carGreen: '#17A673',
  carYellow: '#D9A300',
  carWhite: '#AEB4BD',
  statusLive: '#17A673',
  statusWarning: '#B98900',
  statusDanger: '#E5372B',
  mapHalo: '#FFFFFF',
};

/** The dark palette, for code that hasn't moved to the theme hook (the M0 test screen). */
export const colors = darkColors;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;

export const radii = { sm: 8, md: 12, lg: 16, xl: 20, full: 9999 } as const;

export const touchTarget = 48;
