import { describe, expect, it } from 'vitest';
import LZString from 'lz-string';
import {
  createMonumentParams,
  deserializeMonumentParams,
  serializeMonumentParams,
  setAllMonumentSeeds,
} from '../../../src/lib/algorithms/monument/params.ts';

function decodePayload(serialized: string): Record<string, unknown> {
  const decompressed = LZString.decompressFromEncodedURIComponent(serialized);
  expect(decompressed).not.toBeNull();
  return JSON.parse(decompressed ?? '{}') as Record<string, unknown>;
}

describe('createMonumentParams', () => {
  it('returns all required nested domains without Drawing metadata', () => {
    const params = createMonumentParams();
    expect(params.structure.orientation).toBe('Vertical');
    expect(params.process.mode).toBe('Endcaps');
    expect(params.palette.tributeTitle).toBe('Fidenza');
    expect(params.colorPlacement.mode).toBe('By size');
    expect(params.outline.mode).toBe('Full');
    expect(params.surface.surface).toBe('Source');
    expect(JSON.stringify(params.toJSON())).not.toContain('Claimed');
  });

  it('keeps domain seeds aligned when randomized together', () => {
    const params = createMonumentParams();
    setAllMonumentSeeds(params, 424242);
    expect(params.structure.seed).toBe(424242);
    expect(params.process.seed).toBe(424242);
    expect(params.palette.seed).toBe(424242);
    expect(params.colorPlacement.seed).toBe(424242);
    expect(params.outline.seed).toBe(424242);
    expect(params.surface.seed).toBe(424242);
    expect(params.exploreSeed).toBeNull();
  });
});

describe('serializeMonumentParams / deserializeMonumentParams', () => {
  it('serializes a versioned payload', () => {
    const params = createMonumentParams();
    const payload = decodePayload(serializeMonumentParams(params));
    expect(payload['v']).toBe(1);
    expect(typeof payload['p']).toBe('object');
  });

  it('roundtrips modified params', () => {
    const params = createMonumentParams();
    params.structure.seed = 12345;
    params.structure.orientation = 'Horizontal';
    params.palette.tributeTitle = 'Ringers';
    params.outline.mode = 'Partial';

    const restored = deserializeMonumentParams(serializeMonumentParams(params));
    expect(restored.toJSON()).toEqual(params.toJSON());
  });

  it('falls back to defaults on invalid payloads', () => {
    const restored = deserializeMonumentParams('not-a-real-payload');
    expect(restored.structure.orientation).toBe('Vertical');
    expect(restored.palette.tributeTitle).toBe('Fidenza');
  });
});
