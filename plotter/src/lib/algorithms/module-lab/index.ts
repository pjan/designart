import type { Algorithm } from '$algorithms/types.ts';
import { registerAlgorithm } from '$algorithms/index.ts';
import {
  createModuleLabParams,
  deserializeModuleLabParams,
  serializeModuleLabParams,
  type ModuleLabParams,
} from './params.ts';
import { createSketch } from './engine.ts';
import ExpertPanel from './ExpertPanel.svelte';
import Icon from './Icon.svelte';

export const moduleLabAlgorithm: Algorithm<ModuleLabParams> = {
  id: 'module-lab',
  name: 'Module Lab',
  icon: Icon,
  createParamStore: createModuleLabParams,
  serializeParams: serializeModuleLabParams,
  deserializeParams: deserializeModuleLabParams,
  ExpertPanel,
  createSketch,
  getExportBasename: (params) => `module-lab-${params.scene}-${params.seed}`,
};

registerAlgorithm(moduleLabAlgorithm);
