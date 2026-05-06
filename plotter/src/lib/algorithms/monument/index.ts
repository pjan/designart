import type { Algorithm } from '$algorithms/types.ts';
import { registerAlgorithm } from '$algorithms/index.ts';
import {
  createMonumentParams,
  deserializeMonumentParams,
  serializeMonumentParams,
  type MonumentParams,
} from './params.ts';
import { createSketch } from './engine.ts';
import { monumentExploreSpec, type MonumentTraits } from './explore-spec.ts';
import ExpertPanel from './ExpertPanel.svelte';
import ExplorePanel from './ExplorePanel.svelte';
import Icon from './Icon.svelte';

export const monumentAlgorithm: Algorithm<MonumentParams, MonumentTraits> = {
  id: 'monument',
  name: 'Monument',
  icon: Icon,
  createParamStore: createMonumentParams,
  serializeParams: serializeMonumentParams,
  deserializeParams: deserializeMonumentParams,
  ExpertPanel,
  ExplorePanel,
  createSketch,
  exploreSpec: monumentExploreSpec,
  getExportBasename: (params) => `monument-${params.palette.tributeTitle}-${params.structure.seed}`,
};

registerAlgorithm(monumentAlgorithm);
