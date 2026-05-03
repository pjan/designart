import type { Rect } from '$lib/geometry';
import type { RngLike } from '$lib/random';
import type { ScalarField } from '$lib/scalarfield';
import { DEFAULT_DTEST_RATIO } from './policies.ts';
import type { StreamlinePlacementConfig } from './types.ts';

export interface PresetRuntime {
  bounds: Rect;
  rng: RngLike;
}

export type StreamlinePlacementPreset = Partial<StreamlinePlacementConfig>;

export function evenlySpacedStreamlinesPreset(dSep: number): StreamlinePlacementPreset {
  return {
    policy: { type: 'jobardLefer', dSep, dTest: dSep * DEFAULT_DTEST_RATIO },
    postProcess: { steps: ['trimShort'], trimShortMinLength: dSep },
  };
}

export function blueNoiseSeedsPreset(dSep: number): StreamlinePlacementPreset {
  return {
    policy: { type: 'randomReject', dSep, dTest: dSep * DEFAULT_DTEST_RATIO },
  };
}

export function fiberBundlePreset(
  runtime: PresetRuntime,
  options: { dSep: number; clusterSize?: number },
): StreamlinePlacementPreset {
  const { dSep, clusterSize = 4 } = options;
  return {
    generator: {
      type: 'clustered',
      bounds: runtime.bounds,
      spacing: dSep,
      clusterSize,
      clusterRadius: dSep * DEFAULT_DTEST_RATIO,
      rng: runtime.rng,
    },
    policy: {
      type: clusterSize === 1 ? 'jobardLefer' : 'randomReject',
      dSep,
      dTest: dSep * DEFAULT_DTEST_RATIO,
    },
  };
}

export function topographicContourPreset(
  runtime: PresetRuntime,
  options: { contourField: ScalarField; dSep?: number; contourValue?: number },
): StreamlinePlacementPreset {
  const dSep = options.dSep ?? 10;
  return {
    generator: {
      type: 'contour',
      bounds: runtime.bounds,
      contourScalarField: options.contourField,
      contourValue: options.contourValue ?? 0.5,
      rng: runtime.rng,
    },
    policy: { type: 'randomReject', dSep },
  };
}

export function denseParallelBandsPreset(
  runtime: PresetRuntime,
  options: { dSep: number },
): StreamlinePlacementPreset {
  const { dSep } = options;
  return {
    generator: {
      type: 'jitteredGrid',
      bounds: runtime.bounds,
      spacing: dSep,
      jitterSigma: dSep * 0.05,
      rng: runtime.rng,
    },
    policy: { type: 'jobardLefer', dSep, dTest: dSep * DEFAULT_DTEST_RATIO },
    postProcess: { steps: ['trimShort'], trimShortMinLength: dSep },
  };
}

export function hierarchicalPreset(dSep: number, levels = 3): StreamlinePlacementPreset {
  return {
    policy: {
      type: 'hierarchical',
      dSep,
      dTest: dSep * DEFAULT_DTEST_RATIO,
      hierarchyLevels: levels,
      hierarchyScaleFactor: 0.5,
    },
    postProcess: { steps: ['trimShort'], trimShortMinLength: dSep },
  };
}
