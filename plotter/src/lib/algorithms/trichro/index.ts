import type { Algorithm } from '$algorithms/types.ts';
import { registerAlgorithm } from '$algorithms/index.ts';
import {
  createTrichroParams,
  deserializeTrichroParams,
  serializeTrichroParams,
  type TrichroParams,
} from './params.ts';
import { createSketch } from './engine.ts';
import { trichroExploreSpec, type TrichroTraits } from './explore-spec.ts';
import ExpertPanel from './ExpertPanel.svelte';
import ExplorePanel from './ExplorePanel.svelte';
import Icon from './Icon.svelte';

export const trichroAlgorithm: Algorithm<TrichroParams, TrichroTraits> = {
  id: 'trichro',
  name: 'Trichro',
  icon: Icon,
  createParamStore: createTrichroParams,
  serializeParams: serializeTrichroParams,
  deserializeParams: deserializeTrichroParams,
  ExpertPanel,
  ExplorePanel,
  createSketch,
  exploreSpec: trichroExploreSpec,
  getExportBasename: (params) => `trichro-${params.structure.seed}`,
};

registerAlgorithm(trichroAlgorithm);
