/**
 * Contrast overlay computation: APCA Lc values for each palette cell.
 */

import { apcaContrast } from '../color/apca.js';
import type { GeneratedPalette } from '../types.js';

export type OverlayReference = 'level-0' | 'level-1000' | 'selected' | 'white' | 'black';
export type OverlayRole = 'foreground' | 'background';

export interface OverlayConfig {
  active: boolean;
  reference: OverlayReference;
  role: OverlayRole;
}

export interface OverlayCell {
  text: string;
  color: string;
}

/**
 * Compute overlay data for the palette grid.
 *
 * @param palette - The generated palette
 * @param selectedHue - Selected hue row index
 * @param selectedLevel - Selected level index
 * @param config - Overlay configuration
 * @returns 2D overlay data or null when inactive
 */
export function computeOverlayData(
  palette: GeneratedPalette | null | undefined,
  selectedHue: number,
  selectedLevel: number,
  config: OverlayConfig,
): OverlayCell[][] | null {
  if (!config.active || !palette) return null;

  const { reference, role } = config;

  let refSrgb: [number, number, number];
  switch (reference) {
    case 'level-0':
      refSrgb = palette.bgLight.srgb;
      break;
    case 'level-1000':
      refSrgb = palette.bgDark.srgb;
      break;
    case 'selected':
      refSrgb = palette.rows[selectedHue]?.colors[selectedLevel]?.srgb ?? [1, 1, 1];
      break;
    case 'white':
      refSrgb = [1, 1, 1];
      break;
    case 'black':
      refSrgb = [0, 0, 0];
      break;
    default:
      refSrgb = [1, 1, 1];
  }

  return palette.rows.map((row) =>
    row.colors.map((color) => {
      let lc: number;
      if (role === 'foreground') {
        lc = apcaContrast(refSrgb, color.srgb);
      } else {
        lc = apcaContrast(color.srgb, refSrgb);
      }

      const lcWhite = Math.abs(apcaContrast([1, 1, 1], color.srgb));
      const lcBlack = Math.abs(apcaContrast([0, 0, 0], color.srgb));
      const textColor = lcBlack >= lcWhite ? '#000000' : '#ffffff';

      return {
        text: Math.abs(lc).toFixed(0),
        color: textColor,
      };
    }),
  );
}
