// "Pit Wall" design tokens (docs/BRIEF.md §6). Match these exactly.
export const colors = {
  background: '#0B0D10',
  surface: '#15181D',
  surfaceElevated: '#1E222A',
  surfaceMuted: '#252A34',
  text: '#F2F2F0',
  textMuted: '#B8BCC4',
  outline: '#2D323D',
  outlineSubtle: '#21252D',
  primary: '#FF6A13',
  onPrimary: '#0B0D10',
  carBlue: '#4DA3FF',
  carPurple: '#B78CFF',
  carGreen: '#5BD6A4',
  carYellow: '#F7D154',
  carWhite: '#F2F2F0',
  statusLive: '#5BD6A4',
  statusWarning: '#F7D154',
  statusDanger: '#FF5449',
} as const;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;

export const radii = { sm: 8, md: 12, lg: 16, xl: 20, full: 9999 } as const;

export const touchTarget = 48;
