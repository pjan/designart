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
    expect(params.structure.gridSize).toBe(96);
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
    params.residue.radiation = 'Orbit';

    const restored = deserializeKeepsakesParams(serializeKeepsakesParams(params));
    expect(restored.toJSON()).toEqual(params.toJSON());
  });

  it('roundtrips expert-only residue radiation values', () => {
    for (const radiation of ['Orbit', 'Corona', 'Flare', 'Halo', 'Fallout', 'Radial'] as const) {
      const params = createKeepsakesParams();
      params.residue.radiation = radiation;

      const restored = deserializeKeepsakesParams(serializeKeepsakesParams(params));

      expect(restored.residue.radiation).toBe(radiation);
    }
  });

  it('falls back to defaults on invalid payloads', () => {
    const restored = deserializeKeepsakesParams('not-a-real-payload');
    expect(restored.structure.gridSize).toBe(96);
    expect(restored.palette.activePaletteName).toBe('Serenity');
  });

  it('sanitizes invalid nested payload values while preserving valid ones', () => {
    const serialized = LZString.compressToEncodedURIComponent(JSON.stringify({
      v: 1,
      p: {
        structure: {
          seed: 99,
          shape: 'Missing',
          gridSize: 9_999,
          cellSize: -5,
          cameraRotateX: Number.POSITIVE_INFINITY,
          cameraRotateY: 42,
          cameraRotateZ: -999,
          drawFromZPlane: 'yes',
        },
        condition: {
          seed: 12,
          mode: 'Brittle',
          erosionThreshold: 3,
          excavationCount: -2,
        },
        essence: {
          seed: 13,
          style: 'Warped',
          distribution: 'Unknown',
          layerScale: -1,
          noiseAmount: 5_000,
          normalJitter: 2,
        },
        palette: {
          seed: 14,
          activePaletteName: 'Not a palette',
          reverseAccents: true,
        },
        residue: {
          seed: 15,
          density: 'High',
          intensity: 'Low',
          radiation: 'Erratic',
          enabled: false,
        },
        material: {
          seed: 16,
          strokeBlend: 5,
          strokeWeightMin: 4,
          strokeWeightMax: 1,
          surfaceGrain: -1,
        },
        canvas: {
          width: -10,
          height: 20_000,
          border: -50,
          pixelDensity: 10,
        },
        exploreSeed: Number.NaN,
      },
    }));

    const restored = deserializeKeepsakesParams(serialized);

    expect(restored.structure.seed).toBe(99);
    expect(restored.structure.shape).toBe('Block');
    expect(restored.structure.gridSize).toBe(128);
    expect(restored.structure.cellSize).toBe(1);
    expect(restored.structure.cameraRotateX).toBe(30);
    expect(restored.structure.cameraRotateY).toBe(42);
    expect(restored.structure.cameraRotateZ).toBe(-360);
    expect(restored.structure.drawFromZPlane).toBe(false);
    expect(restored.condition.mode).toBe('Brittle');
    expect(restored.condition.erosionThreshold).toBe(1);
    expect(restored.condition.excavationCount).toBe(0);
    expect(restored.essence.style).toBe('Warped');
    expect(restored.essence.distribution).toBe('Layered');
    expect(restored.essence.layerScale).toBe(0.05);
    expect(restored.essence.noiseAmount).toBe(1_000);
    expect(restored.essence.normalJitter).toBe(1);
    expect(restored.palette.activePaletteName).toBe('Serenity');
    expect(restored.palette.reverseAccents).toBe(true);
    expect(restored.residue.density).toBe('High');
    expect(restored.residue.intensity).toBe('High');
    expect(restored.residue.radiation).toBe('Erratic');
    expect(restored.residue.enabled).toBe(false);
    expect(restored.material.strokeBlend).toBe(1);
    expect(restored.material.strokeWeightMin).toBe(4);
    expect(restored.material.strokeWeightMax).toBe(4);
    expect(restored.material.surfaceGrain).toBe(0);
    expect(restored.canvas.width).toBe(1);
    expect(restored.canvas.height).toBe(8_000);
    expect(restored.canvas.border).toBe(0);
    expect(restored.canvas.pixelDensity).toBe(4);
    expect(restored.exploreSeed).toBeNull();
  });
});
