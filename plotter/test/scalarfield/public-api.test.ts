import { describe, expect, it } from 'vitest';
import {
  computeScalarFieldStats,
  createPerlinNoise,
  createScalarField,
  rasterizeScalarField,
  sampleField,
  samplerFromConfig,
  warpPoint,
} from '../../src/lib/scalarfield/index.ts';

describe('scalarfield public API', () => {
  it('exports field creation, sampling, analysis, and warp helpers', () => {
    expect(typeof createPerlinNoise).toBe('function');
    expect(typeof createScalarField).toBe('function');
    expect(typeof samplerFromConfig).toBe('function');
    expect(typeof sampleField).toBe('function');
    expect(typeof rasterizeScalarField).toBe('function');
    expect(typeof computeScalarFieldStats).toBe('function');
    expect(typeof warpPoint).toBe('function');
  });
});
