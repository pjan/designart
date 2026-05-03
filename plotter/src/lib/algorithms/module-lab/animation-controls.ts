import type {
  ModuleLabPackingAnimationOrder,
  ModuleLabParams,
  ModuleLabSimulationMode,
} from './params.ts';

export type ModuleLabAnimationKind = 'packing' | 'simulation';

export const packingAnimationOrderOptions: Array<{
  value: ModuleLabPackingAnimationOrder;
  label: string;
  description?: string;
}> = [
  {
    value: 'attempt',
    label: 'Accepted order',
    description: 'Reveal generated circles in the order accepted by the packing loop',
  },
  {
    value: 'radiusDesc',
    label: 'Largest first',
    description: 'Reveal larger circles before smaller circles',
  },
  {
    value: 'clearanceDesc',
    label: 'Most clearance',
    description: 'Reveal circles with the most fitted clearance first',
  },
];

export function moduleLabAnimationKind(params: Readonly<ModuleLabParams>): ModuleLabAnimationKind | null {
  if (params.scene === 'simulation') return 'simulation';
  if (params.scene === 'packing' && params.packing.mode !== 'siblings') return 'packing';
  return null;
}

export function moduleLabCanAnimate(params: Readonly<ModuleLabParams>): boolean {
  return moduleLabAnimationKind(params) !== null;
}

export function simulationSupportsTrails(mode: ModuleLabSimulationMode): boolean {
  return ['particles', 'forces', 'field', 'boids', 'particleLife'].includes(mode);
}

export function simulationStepsPerFrameRange(mode: ModuleLabSimulationMode): {
  min: number;
  max: number;
  step: number;
} {
  if (mode === 'attractors') return { min: 64, max: 5000, step: 1 };
  if (['cellular', 'elementaryCa', 'dla', 'reactionDiffusion'].includes(mode)) {
    return { min: 1, max: 64, step: 1 };
  }
  if (['differentialGrowth', 'spaceColonization'].includes(mode)) {
    return { min: 1, max: 32, step: 1 };
  }
  return { min: 1, max: 16, step: 1 };
}

export function simulationStepsPerFrameLabel(mode: ModuleLabSimulationMode): string {
  if (mode === 'elementaryCa') return 'Rows per frame';
  if (mode === 'attractors') return 'Samples per frame';
  return 'Steps per frame';
}
