import { LAYOUT_SCENE_MODES, RECT_PLACEMENT_MODES } from './constants.ts';
import type { LayoutRecipe } from './types.ts';

export type { LayoutRecipe };

export const DEFAULT_LAYOUT_RECIPE: LayoutRecipe = {
  kind: 'layout',
  frame: {
    bounds: { x: 0, y: 0, width: 1024, height: 1024 },
    columns: 16,
    rows: 12,
    mode: 'stretchToCellCount',
  },
  placement: {
    sizes: [{ columns: 2, rows: 2 }],
    count: 12,
    mode: 'scan',
  },
};

export { LAYOUT_SCENE_MODES, RECT_PLACEMENT_MODES };
