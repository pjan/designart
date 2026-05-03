import type { Algorithm } from '$algorithms/types.ts';
import { registerAlgorithm } from '$algorithms/index.ts';
import {
  createKeepsakesParams,
  deserializeKeepsakesParams,
  serializeKeepsakesParams,
  type KeepsakesParams,
} from './params.ts';
import { createSketch } from './engine.ts';
import { keepsakesExploreSpec, type KeepsakesTraits } from './explore-spec.ts';
import ExpertPanel from './ExpertPanel.svelte';
import ExplorePanel from './ExplorePanel.svelte';
import Icon from './Icon.svelte';

export const keepsakesAlgorithm: Algorithm<KeepsakesParams, KeepsakesTraits> = {
  id: 'keepsakes',
  name: 'Keepsakes',
  icon: Icon,
  createParamStore: createKeepsakesParams,
  serializeParams: serializeKeepsakesParams,
  deserializeParams: deserializeKeepsakesParams,
  ExpertPanel,
  ExplorePanel,
  createSketch,
  exploreSpec: keepsakesExploreSpec,
  getExportBasename: (params) => `keepsakes-${params.structure.seed}`,
};

registerAlgorithm(keepsakesAlgorithm);
