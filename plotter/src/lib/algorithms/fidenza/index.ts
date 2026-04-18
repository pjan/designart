import type { Algorithm } from '$algorithms/types.ts';
import { registerAlgorithm } from '$algorithms/index.ts';
import {
  type FidenzaParams,
  createFidenzaParams,
  serializeFidenzaParams,
  deserializeFidenzaParams,
} from './params.ts';
import { createSketch } from './engine.ts';
import { fidenzaExploreSpec, type FidenzaTraits } from './explore-spec.ts';
import ExpertPanel from './ExpertPanel.svelte';
import ExplorePanel from './ExplorePanel.svelte';
import Icon from './Icon.svelte';

export const fidenzaAlgorithm: Algorithm<FidenzaParams, FidenzaTraits> = {
  id: 'fidenza',
  name: 'Fidenza',
  icon: Icon,
  createParamStore: createFidenzaParams,
  serializeParams: serializeFidenzaParams,
  deserializeParams: deserializeFidenzaParams,
  ExpertPanel,
  ExplorePanel,
  createSketch,
  exploreSpec: fidenzaExploreSpec,
  getExportBasename: (params) => `fidenza-${params.shape.seed}`,
};

// Self-register on import — side-effect intentional.
// Triggered by +layout.svelte importing this file.
registerAlgorithm(fidenzaAlgorithm);
