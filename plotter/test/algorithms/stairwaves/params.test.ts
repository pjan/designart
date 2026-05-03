import { describe, expect, it } from 'vitest';
import LZString from 'lz-string';
import {
  createStairwavesParams,
  deserializeStairwavesParams,
  serializeStairwavesParams,
  setAllStairwavesSeeds,
} from '../../../src/lib/algorithms/stairwaves/params.ts';

function decodePayload(serialized: string): Record<string, unknown> {
  const decompressed = LZString.decompressFromEncodedURIComponent(serialized);
  expect(decompressed).not.toBeNull();
  return JSON.parse(decompressed ?? '{}') as Record<string, unknown>;
}

describe('createStairwavesParams', () => {
  it('returns all required nested domains', () => {
    const params = createStairwavesParams();
    expect(typeof params.structure.seed).toBe('number');
    expect(params.structure.waveCount).toBe('Medium');
    expect(params.contour.turbulence).toBe('Medium');
    expect(params.palette.activePaletteName).toBe('Sand & Sea');
    expect(params.outline.enabled).toBe(true);
    expect(params.surface.unevenSurface).toBe('FALSE');
    expect(params.exploreSeed).toBeNull();
  });

  it('keeps all domain seeds aligned when randomized together', () => {
    const params = createStairwavesParams();
    setAllStairwavesSeeds(params, 424242);
    expect(params.structure.seed).toBe(424242);
    expect(params.contour.seed).toBe(424242);
    expect(params.palette.seed).toBe(424242);
    expect(params.outline.seed).toBe(424242);
    expect(params.surface.seed).toBe(424242);
    expect(params.material.seed).toBe(424242);
  });
});

describe('serializeStairwavesParams / deserializeStairwavesParams', () => {
  it('serializes a versioned payload', () => {
    const params = createStairwavesParams();
    const payload = decodePayload(serializeStairwavesParams(params));
    expect(payload['v']).toBe(1);
    expect(typeof payload['p']).toBe('object');
  });

  it('roundtrips modified params', () => {
    const params = createStairwavesParams();
    params.structure.seed = 12345;
    params.structure.waveCount = 'High';
    params.structure.targetWaveCount = 18;
    params.palette.activePaletteName = 'Rainbow';
    params.outline.enabled = false;

    const restored = deserializeStairwavesParams(serializeStairwavesParams(params));
    expect(restored.toJSON()).toEqual(params.toJSON());
  });

  it('falls back to defaults on invalid payloads', () => {
    const restored = deserializeStairwavesParams('not-a-real-payload');
    expect(restored.structure.waveCount).toBe('Medium');
    expect(restored.palette.activePaletteName).toBe('Sand & Sea');
  });
});
