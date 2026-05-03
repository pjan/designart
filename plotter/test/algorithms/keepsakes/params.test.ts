import { describe, expect, it } from 'vitest';
import LZString from 'lz-string';
import {
  createKeepsakesParams,
  deserializeKeepsakesParams,
  serializeKeepsakesParams,
  setAllKeepsakesSeeds,
} from '../../../src/lib/algorithms/keepsakes/params.ts';

function decodePayload(serialized: string): Record<string, unknown> {
  const decompressed = LZString.decompressFromEncodedURIComponent(serialized);
  expect(decompressed).not.toBeNull();
  return JSON.parse(decompressed ?? '{}') as Record<string, unknown>;
}

describe('createKeepsakesParams', () => {
  it('returns all required nested domains', () => {
    const params = createKeepsakesParams();
    expect(typeof params.structure.seed).toBe('number');
    expect(params.structure.gridSize).toBe(95);
    expect(typeof params.condition.mode).toBe('string');
    expect(typeof params.essence.style).toBe('string');
    expect(typeof params.palette.activePaletteName).toBe('string');
    expect(typeof params.residue.radiation).toBe('string');
    expect(typeof params.material.strokeBlend).toBe('number');
    expect(params.exploreSeed).toBeNull();
  });

  it('keeps all domain seeds aligned when randomized together', () => {
    const params = createKeepsakesParams();
    setAllKeepsakesSeeds(params, 424242);
    expect(params.structure.seed).toBe(424242);
    expect(params.condition.seed).toBe(424242);
    expect(params.essence.seed).toBe(424242);
    expect(params.palette.seed).toBe(424242);
    expect(params.residue.seed).toBe(424242);
    expect(params.material.seed).toBe(424242);
  });
});

describe('serializeKeepsakesParams / deserializeKeepsakesParams', () => {
  it('serializes a versioned payload', () => {
    const params = createKeepsakesParams();
    const payload = decodePayload(serializeKeepsakesParams(params));
    expect(payload['v']).toBe(1);
    expect(typeof payload['p']).toBe('object');
  });

  it('roundtrips modified params', () => {
    const params = createKeepsakesParams();
    params.structure.seed = 12345;
    params.structure.shape = 'Sculpted';
    params.structure.gridSize = 64;
    params.palette.activePaletteName = 'Arrakis';
    params.condition.mode = 'Brittle';

    const restored = deserializeKeepsakesParams(serializeKeepsakesParams(params));
    expect(restored.toJSON()).toEqual(params.toJSON());
  });

  it('falls back to defaults on invalid payloads', () => {
    const restored = deserializeKeepsakesParams('not-a-real-payload');
    expect(restored.structure.gridSize).toBe(95);
    expect(restored.palette.activePaletteName).toBe('Serenity');
  });
});
