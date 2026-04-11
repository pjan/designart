import { describe, it, expect } from 'vitest';
import LZString from 'lz-string';
import {
  createFidenzaParams,
  createDefaultLayer,
  serializeFidenzaParams,
  deserializeFidenzaParams,
  FIDENZA_PARAM_SCHEMA,
  FIELD_TYPE_SCHEMA,
  FIELD_TYPES,
} from '../../../src/lib/algorithms/fidenza/params.ts';
import { getAllPalettes } from '../../../src/lib/core/palettes.ts';

// ─── createFidenzaParams ────────────────────────────────────────────────────

describe('createFidenzaParams', () => {
  it('returns an object with all required fields', () => {
    const p = createFidenzaParams();
    expect(typeof p.seed).toBe('number');
    expect(typeof p.canvasWidth).toBe('number');
    expect(typeof p.canvasHeight).toBe('number');
    expect(typeof p.stepLength).toBe('number');
    expect(typeof p.maxWidth).toBe('number');
    expect(typeof p.collisionMargin).toBe('number');
    expect(typeof p.renderMode).toBe('string');
    expect(typeof p.texture).toBe('string');
    expect(Array.isArray(p.fieldLayers)).toBe(true);
  });

  it('default seed is a non-negative integer', () => {
    const p = createFidenzaParams();
    expect(Number.isInteger(p.seed)).toBe(true);
    expect(p.seed).toBeGreaterThanOrEqual(0);
  });

  it('default fieldLayers has exactly one layer with type "perlin"', () => {
    const p = createFidenzaParams();
    expect(p.fieldLayers.length).toBe(1);
    expect(p.fieldLayers[0]?.type).toBe('perlin');
  });

  it('default paletteKey exists in the palette registry', () => {
    const p = createFidenzaParams();
    const keys = getAllPalettes().map((pl) => pl.key);
    expect(keys).toContain(p.paletteKey);
  });

  it('default canvasWidth and canvasHeight are positive', () => {
    const p = createFidenzaParams();
    expect(p.canvasWidth).toBeGreaterThan(0);
    expect(p.canvasHeight).toBeGreaterThan(0);
  });

  it('default minWidth < maxWidth', () => {
    const p = createFidenzaParams();
    expect(p.minWidth).toBeLessThan(p.maxWidth);
  });

  it('default chunkMinLen < chunkMaxLen', () => {
    const p = createFidenzaParams();
    expect(p.chunkMinLen).toBeLessThan(p.chunkMaxLen);
  });
});

// ─── FIDENZA_PARAM_SCHEMA ───────────────────────────────────────────────────

describe('FIDENZA_PARAM_SCHEMA', () => {
  it('all entries have min < max', () => {
    for (const [key, meta] of Object.entries(FIDENZA_PARAM_SCHEMA)) {
      expect(meta.min, `${key}: min must be < max`).toBeLessThan(meta.max);
    }
  });

  it('all entries have step > 0', () => {
    for (const [key, meta] of Object.entries(FIDENZA_PARAM_SCHEMA)) {
      expect(meta.step, `${key}: step must be > 0`).toBeGreaterThan(0);
    }
  });

  it('all entries have a non-empty label', () => {
    for (const [key, meta] of Object.entries(FIDENZA_PARAM_SCHEMA)) {
      expect(meta.label.length, `${key}: label must not be empty`).toBeGreaterThan(0);
    }
  });

  it('default params are within schema bounds', () => {
    const p = createFidenzaParams();
    for (const [key, meta] of Object.entries(FIDENZA_PARAM_SCHEMA)) {
      const val = p[key as keyof typeof p];
      if (typeof val === 'number') {
        expect(val, `${key}: ${val} >= ${meta.min}`).toBeGreaterThanOrEqual(meta.min);
        expect(val, `${key}: ${val} <= ${meta.max}`).toBeLessThanOrEqual(meta.max);
      }
    }
  });
});

// ─── FIELD_TYPE_SCHEMA ──────────────────────────────────────────────────────

describe('FIELD_TYPE_SCHEMA', () => {
  it('covers all 13 supported field types', () => {
    for (const type of FIELD_TYPES) {
      expect(FIELD_TYPE_SCHEMA, `missing schema for "${type}"`).toHaveProperty(type);
    }
  });

  it('all param entries have min < max', () => {
    for (const [type, schema] of Object.entries(FIELD_TYPE_SCHEMA)) {
      for (const [param, meta] of Object.entries(schema)) {
        expect(meta.min, `${type}.${param}: min must be < max`).toBeLessThan(meta.max);
      }
    }
  });

  it('all param entries have step > 0', () => {
    for (const [type, schema] of Object.entries(FIELD_TYPE_SCHEMA)) {
      for (const [param, meta] of Object.entries(schema)) {
        expect(meta.step, `${type}.${param}: step must be > 0`).toBeGreaterThan(0);
      }
    }
  });
});

// ─── createDefaultLayer ─────────────────────────────────────────────────────

describe('createDefaultLayer', () => {
  it('creates a perlin layer with noiseScale within schema range', () => {
    const layer = createDefaultLayer('perlin');
    expect(layer.type).toBe('perlin');
    const schema = FIELD_TYPE_SCHEMA.perlin;
    if (schema.noiseScale) {
      expect(layer.noiseScale).toBeGreaterThanOrEqual(schema.noiseScale.min);
      expect(layer.noiseScale).toBeLessThanOrEqual(schema.noiseScale.max);
    }
  });

  it('creates a vortex layer with centerX and centerY within schema range', () => {
    const layer = createDefaultLayer('vortex');
    expect(layer.type).toBe('vortex');
    const schema = FIELD_TYPE_SCHEMA.vortex;
    if (schema.centerX) {
      expect(layer.centerX).toBeGreaterThanOrEqual(schema.centerX.min);
      expect(layer.centerX).toBeLessThanOrEqual(schema.centerX.max);
    }
  });

  it('creates a custom layer with a non-empty default formula', () => {
    const layer = createDefaultLayer('custom');
    expect(layer.type).toBe('custom');
    expect(typeof layer.formula).toBe('string');
    expect(layer.formula.length).toBeGreaterThan(0);
  });

  it('returns a layer with weight = 1 by default', () => {
    for (const type of FIELD_TYPES) {
      const layer = createDefaultLayer(type);
      expect(layer.weight).toBe(1);
    }
  });

  it('all FieldLayer fields are numbers', () => {
    const layer = createDefaultLayer('perlin');
    expect(typeof layer.weight).toBe('number');
    expect(typeof layer.noiseScale).toBe('number');
    expect(typeof layer.angleMultiplier).toBe('number');
    expect(typeof layer.warpAmount).toBe('number');
    expect(typeof layer.obstacleRadius).toBe('number');
    expect(typeof layer.centerX).toBe('number');
    expect(typeof layer.centerY).toBe('number');
    expect(typeof layer.centerX2).toBe('number');
    expect(typeof layer.centerY2).toBe('number');
  });
});

// ─── serialize / deserialize ────────────────────────────────────────────────

describe('serializeFidenzaParams', () => {
  it('returns a non-empty string', () => {
    const result = serializeFidenzaParams(createFidenzaParams());
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
  });
});

describe('deserializeFidenzaParams', () => {
  it('roundtrips correctly', () => {
    const original = createFidenzaParams();
    original.seed = 12345;
    original.stepLength = 7;
    const serialized = serializeFidenzaParams(original);
    const restored = deserializeFidenzaParams(serialized);
    expect(restored.seed).toBe(12345);
    expect(restored.stepLength).toBe(7);
  });

  it('returns defaults for an empty string', () => {
    const result = deserializeFidenzaParams('');
    expect(result.seed).toBeGreaterThanOrEqual(0);
    expect(result.fieldLayers.length).toBe(1);
  });

  it('returns defaults for garbage input', () => {
    const result = deserializeFidenzaParams('!!!not-valid-lz-string!!!');
    expect(result.fieldLayers.length).toBe(1);
  });

  it('returns defaults when version mismatches', () => {
    const bad = LZString.compressToEncodedURIComponent(JSON.stringify({ v: 99, params: {} }));
    const result = deserializeFidenzaParams(bad);
    expect(result.fieldLayers.length).toBe(1);
  });

  it('roundtrips fieldLayers correctly', () => {
    const p = createFidenzaParams();
    p.fieldLayers = [
      createDefaultLayer('curl'),
      createDefaultLayer('vortex'),
    ];
    const restored = deserializeFidenzaParams(serializeFidenzaParams(p));
    expect(restored.fieldLayers.length).toBe(2);
    expect(restored.fieldLayers[0]?.type).toBe('curl');
    expect(restored.fieldLayers[1]?.type).toBe('vortex');
  });
});
