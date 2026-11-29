import type { Palette } from './tokens';

/** Paint colors a user can pick for their car (profiles.paint_color). */
export type PaintColor = 'blue' | 'purple' | 'green' | 'yellow' | 'white';

/** The paint colors for the current palette (light mode uses deeper shades). */
export function paintsFor(c: Palette): Record<PaintColor, string> {
  return { blue: c.carBlue, purple: c.carPurple, green: c.carGreen, yellow: c.carYellow, white: c.carWhite };
}
