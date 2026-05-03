import type { GrayScottParams, LifeLikeRule, SimulationMode } from './types.ts';

export const SIMULATION_MODES: readonly SimulationMode[] = [
  'particles',
  'forces',
  'field',
  'boids',
  'particleLife',
  'cellular',
  'elementaryCa',
  'dla',
  'reactionDiffusion',
  'attractors',
  'physarum',
  'constraints',
  'differentialGrowth',
  'spaceColonization',
];

export const CONWAY_LIFE_RULE: LifeLikeRule = { birth: [3], survive: [2, 3] };

export const GRAY_SCOTT_PRESETS: Record<string, GrayScottParams> = {
  coral: { diffusionA: 1, diffusionB: 0.5, feed: 0.0545, kill: 0.062, dt: 1 },
  mitosis: { diffusionA: 1, diffusionB: 0.5, feed: 0.0367, kill: 0.0649, dt: 1 },
  worms: { diffusionA: 1, diffusionB: 0.5, feed: 0.078, kill: 0.061, dt: 1 },
};
