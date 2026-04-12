import type { Component } from 'svelte';
import type { Algorithm } from '$algorithms/types.ts';
import { registerAlgorithm } from '$algorithms/index.ts';
import {
  type FidenzaParams,
  createFidenzaParams,
  serializeFidenzaParams,
  deserializeFidenzaParams,
} from './params.ts';
import { createSketch } from './engine.ts';
import { fidenzaExploreSpec } from './explore-spec.ts';
import Panel from './Panel.svelte';
import Icon from './Icon.svelte';

export const fidenzaAlgorithm: Algorithm<FidenzaParams> = {
  id: 'fidenza',
  name: 'Fidenza',
  icon: Icon as Component,
  createParamStore: createFidenzaParams,
  serializeParams: serializeFidenzaParams,
  deserializeParams: deserializeFidenzaParams,
  Panel: Panel as Component<{ store: FidenzaParams; onRegenerate: () => void; onSwitchToExplore?(): void }>,
  createSketch,
  exploreSpec: fidenzaExploreSpec,
};

// Self-register on import — side-effect intentional.
// Triggered by +layout.svelte importing this file.
registerAlgorithm(fidenzaAlgorithm);
