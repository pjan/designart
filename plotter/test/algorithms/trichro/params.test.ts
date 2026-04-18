import { describe, expect, it } from 'vitest';
import LZString from 'lz-string';
import {
  createTrichroParams,
  deserializeTrichroParams,
  serializeTrichroParams,
  setAllTrichroSeeds,
  TRICHRO_PALETTES,
} from '../../../src/lib/algorithms/trichro/params.ts';

function decodePayload(serialized: string): Record<string, unknown> {
  const decompressed = LZString.decompressFromEncodedURIComponent(serialized);
  expect(decompressed).not.toBeNull();
  return JSON.parse(decompressed ?? '{}') as Record<string, unknown>;
}

describe('createTrichroParams', () => {
  it('returns all required nested domains', () => {
    const params = createTrichroParams();
    expect(typeof params.structure.seed).toBe('number');
    expect(typeof params.palette.activePaletteName).toBe('string');
    expect(typeof params.line.shadingStrength).toBe('number');
    expect(typeof params.displacement.enableWarpLayer).toBe('boolean');
    expect(typeof params.overlay.drawGrid).toBe('boolean');
    expect(params.exploreSeed).toBeNull();
  });

  it('defaults to a known authored palette', () => {
    const params = createTrichroParams();
    const names = TRICHRO_PALETTES.map((palette) => palette.name);
    expect(names).toContain(params.palette.activePaletteName);
  });

  it('keeps all domain seeds aligned when randomized together', () => {
    const params = createTrichroParams();
    setAllTrichroSeeds(params, 424242);
    expect(params.structure.seed).toBe(424242);
    expect(params.palette.seed).toBe(424242);
    expect(params.line.seed).toBe(424242);
    expect(params.displacement.seed).toBe(424242);
    expect(params.overlay.seed).toBe(424242);
  });
});

describe('serializeTrichroParams / deserializeTrichroParams', () => {
  it('serializes a versioned payload', () => {
    const params = createTrichroParams();
    const payload = decodePayload(serializeTrichroParams(params));
    expect(payload['v']).toBe(1);
    expect(typeof payload['p']).toBe('object');
  });

  it('roundtrips modified params', () => {
    const params = createTrichroParams();
    params.structure.seed = 12345;
    params.structure.setupProfile = 'complexWarped';
    params.palette.activePaletteName = 'Aged';
    params.palette.paletteMode = 'generative';
    params.line.lineThickness = 1.2;
    params.overlay.drawGrid = false;

    const restored = deserializeTrichroParams(serializeTrichroParams(params));
    expect(restored.toJSON()).toEqual(params.toJSON());
  });

  it('falls back to defaults on invalid payloads', () => {
    const restored = deserializeTrichroParams('not-a-real-payload');
    expect(restored.palette.activePaletteName).toBe('Chalks');
    expect(restored.structure.setupProfile).toBe('graphic');
  });
});
