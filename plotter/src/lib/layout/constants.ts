import type { GridDirection4, GridDirection8, LayoutSceneMode, RectPlacementMode } from './types.ts';

export const GRID_DIRECTIONS_4: readonly GridDirection4[] = ['up', 'right', 'down', 'left'];

export const GRID_DIRECTIONS_8: readonly GridDirection8[] = [
  'up',
  'upRight',
  'right',
  'downRight',
  'down',
  'downLeft',
  'left',
  'upLeft',
];

export const RECT_PLACEMENT_MODES: readonly RectPlacementMode[] = [
  'scan',
  'shuffledScan',
  'random',
  'bestCandidate',
  'skyline',
];

export const LAYOUT_SCENE_MODES: readonly LayoutSceneMode[] = [
  'frame',
  'subdivision',
  'strip',
  'occupancy',
  'frontier',
  'adjacency',
  'placement',
  'outlines',
  'walk',
  'components',
  'distance',
  'regions',
];
