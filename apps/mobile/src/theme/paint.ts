import { colors } from './tokens';

/** Paint colors a user can pick for their car (profiles.paint_color). */
export type PaintColor = 'blue' | 'purple' | 'green' | 'yellow' | 'white';

export const paintColors: Record<PaintColor, string> = {
  blue: colors.carBlue,
  purple: colors.carPurple,
  green: colors.carGreen,
  yellow: colors.carYellow,
  white: colors.carWhite,
};
