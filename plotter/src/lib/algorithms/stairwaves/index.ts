import type { Algorithm } from '$algorithms/types.ts';
import { registerAlgorithm } from '$algorithms/index.ts';
import {
  createStairwavesParams,
  deserializeStairwavesParams,
  serializeStairwavesParams,
  type StairwavesParams,
} from './params.ts';
import { createSketch } from './engine.ts';
import { stairwavesExploreSpec, type StairwavesTraits } from './explore-spec.ts';
import ExpertPanel from './ExpertPanel.svelte';
import ExplorePanel from './ExplorePanel.svelte';
import Icon from './Icon.svelte';

export const stairwavesAlgorithm: Algorithm<StairwavesParams, StairwavesTraits> = {
  id: 'stairwaves',
  name: 'Stairwaves',
  icon: Icon,
  createParamStore: createStairwavesParams,
  serializeParams: serializeStairwavesParams,
  deserializeParams: deserializeStairwavesParams,
  ExpertPanel,
  ExplorePanel,
  createSketch,
  exploreSpec: stairwavesExploreSpec,
  getExportBasename: (params) => `stairwaves-${params.structure.seed}`,
};

registerAlgorithm(stairwavesAlgorithm);
