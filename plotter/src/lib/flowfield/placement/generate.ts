import type { ComputedField } from '../evaluate.ts';
import {
  samplerFromComputedField,
  type FieldSampler,
  type Streamline,
} from '../streamline.ts';
import { buildImportanceMap } from './importance.ts';
import { applyPostProcess } from './post-process.ts';
import {
  DEFAULT_DTEST_RATIO,
  placeStreamlines,
} from './policies.ts';
import { createSeeds } from './seed-generators.ts';
import type { ImportanceResolution, StreamlinePlacementConfig } from './types.ts';

export const DEFAULT_IMPORTANCE_RESOLUTION = 48;

function resolveImportanceResolution(resolution?: ImportanceResolution): { cols: number; rows: number } {
  if (typeof resolution === 'number') {
    if (!Number.isFinite(resolution) || resolution <= 0) {
      throw new Error('importanceResolution must be a positive finite number');
    }
    const size = Math.max(1, Math.floor(resolution));
    return { cols: size, rows: size };
  }
  if (!resolution) {
    return { cols: DEFAULT_IMPORTANCE_RESOLUTION, rows: DEFAULT_IMPORTANCE_RESOLUTION };
  }
  if (
    !Number.isFinite(resolution.cols) ||
    !Number.isFinite(resolution.rows) ||
    resolution.cols <= 0 ||
    resolution.rows <= 0
  ) {
    throw new Error('importanceResolution cols and rows must be positive finite numbers');
  }
  return { cols: Math.max(1, Math.floor(resolution.cols)), rows: Math.max(1, Math.floor(resolution.rows)) };
}

export type NormalizedStreamlinePlacementConfig = StreamlinePlacementConfig & {
  importanceResolution: { cols: number; rows: number };
};

export function normalizeStreamlinePlacementConfig(
  config: StreamlinePlacementConfig,
): NormalizedStreamlinePlacementConfig {
  return {
    ...config,
    generator: {
      ...config.generator,
      rng: config.generator.rng ?? config.rng,
      count: config.maxCandidates ?? config.generator.count,
    },
    policy: {
      ...config.policy,
      dTest: config.policy.dTest ?? config.policy.dSep * DEFAULT_DTEST_RATIO,
      maxStreamlines: config.maxStreamlines ?? config.policy.maxStreamlines,
    },
    importanceResolution: resolveImportanceResolution(config.importanceResolution),
  };
}

function isComputedField(value: ComputedField | FieldSampler): value is ComputedField {
  return (
    typeof (value as ComputedField).angleCols === 'number' &&
    (value as ComputedField).angles instanceof Float32Array
  );
}

function asSampler(field: ComputedField | FieldSampler): FieldSampler {
  return isComputedField(field) ? samplerFromComputedField(field) : field;
}

export function generateStreamlines(
  field: ComputedField | FieldSampler,
  config: StreamlinePlacementConfig,
): Streamline[] {
  const sampler = asSampler(field);
  const normalized = normalizeStreamlinePlacementConfig(config);
  const importance = normalized.importance
    ? buildImportanceMap(
      normalized.importance,
      normalized.bounds,
      normalized.importanceResolution.cols,
      normalized.importanceResolution.rows,
    )
    : undefined;
  const seeds = createSeeds(
    normalized.generator,
    { importance },
  );
  const streamlines = placeStreamlines({
    sampler,
    seeds,
    traceConfig: { ...normalized.integration, bounds: normalized.bounds },
    policy: normalized.policy,
  });
  return normalized.postProcess
    ? applyPostProcess(
      streamlines,
      sampler,
      normalized.postProcess,
      { ...normalized.integration, bounds: normalized.bounds },
    )
    : streamlines;
}
