import { describe, it, expect } from 'vitest';
import LZString from 'lz-string';
import {
  createFidenzaParams,
  createDefaultLayer,
  createDefaultFidenzaLayer,
  serializeFidenzaParams,
  deserializeFidenzaParams,
  setAllFidenzaSeeds,
  FIDENZA_PARAM_SCHEMA,
  FIELD_TYPE_SCHEMA,
  FIELD_TYPES,
} from '../../../src/lib/algorithms/fidenza/params.ts';
import { getAllPalettes } from '../../../src/lib/core/palettes.ts';

function decodeSerializedPayload(serialized: string): Record<string, unknown> {
  const decompressed = LZString.decompressFromEncodedURIComponent(serialized);
  expect(decompressed).not.toBeNull();
  return JSON.parse(decompressed ?? '{}') as Record<string, unknown>;
}

function getSchemaValue(p: ReturnType<typeof createFidenzaParams>, key: keyof typeof FIDENZA_PARAM_SCHEMA): number | undefined {
  switch (key) {
    case 'seed':
      return p.shape.seed;
    case 'canvasWidth':
      return p.shape.canvasWidth;
    case 'canvasHeight':
      return p.shape.canvasHeight;
    case 'borderWidth':
      return p.shape.borderWidth;
    case 'stepLength':
      return p.shape.stepLength;
    case 'maxSteps':
      return p.shape.maxSteps;
    case 'minCurveLength':
      return p.shape.minCurveLength;
    case 'maxSpawnAttempts':
      return p.shape.maxSpawnAttempts;
    case 'minWidth':
      return p.shape.minWidth;
    case 'maxWidth':
      return p.shape.maxWidth;
    case 'widthSkew':
      return p.shape.widthSkew;
    case 'collisionMargin':
      return p.shape.collisionMargin;
    case 'edgeStrokeWeight':
      return p.rendering.edgeStrokeWeight;
    case 'edgeStrokeOpacity':
      return p.rendering.edgeStrokeOpacity;
    case 'boilAmount':
      return p.rendering.boilAmount;
    case 'marginInset':
      return p.shape.marginInset;
    case 'edgeBleed':
      return p.shape.edgeBleed;
    case 'brushDensity':
      return p.rendering.brushDensity;
    case 'brushNoise':
      return p.rendering.brushNoise;
    case 'brushOpacity':
      return p.rendering.brushOpacity;
    case 'angleDivisor':
      return p.rendering.angleDivisor;
    case 'uniformWidthValue':
      return p.shape.uniformWidthValue;
    case 'segmentCountPerSide':
      return p.segmentation.segmentCountPerSide;
    case 'segmentSpan':
      return p.segmentation.segmentSpan;
    case 'segmentSpanVariance':
      return p.segmentation.segmentSpanVariance;
    case 'centerBodyBias':
      return p.segmentation.centerBodyBias;
    case 'segmentSymmetry':
      return p.segmentation.segmentSymmetry;
    case 'chunkMinScale':
      return p.segmentation.chunkMinScale;
    case 'chunkMaxScale':
      return p.segmentation.chunkMaxScale;
    case 'chunkSkew':
      return p.segmentation.chunkSkew;
    case 'brushSpanJitter':
      return p.rendering.brushSpanJitter;
    case 'brushBoil':
      return p.rendering.brushBoil;
  }
}

// ─── createFidenzaParams ────────────────────────────────────────────────────

describe('createFidenzaParams', () => {
  it('returns an object with all required nested domains', () => {
    const p = createFidenzaParams();
    expect(typeof p.shape.seed).toBe('number');
    expect(typeof p.shape.canvasWidth).toBe('number');
    expect(typeof p.shape.canvasHeight).toBe('number');
    expect(typeof p.shape.stepLength).toBe('number');
    expect(typeof p.shape.maxWidth).toBe('number');
    expect(typeof p.shape.collisionMargin).toBe('number');
    expect(typeof p.rendering.renderMode).toBe('string');
    expect(typeof p.appearance.texture).toBe('string');
    expect(Array.isArray(p.shape.fieldLayers)).toBe(true);
  });

  it('default seed is a non-negative integer', () => {
    const p = createFidenzaParams();
    expect(Number.isInteger(p.shape.seed)).toBe(true);
    expect(p.shape.seed).toBeGreaterThanOrEqual(0);
  });

  it('default fieldLayers has exactly one layer with type "perlin"', () => {
    const p = createFidenzaParams();
    expect(p.shape.fieldLayers.length).toBe(1);
    expect(p.shape.fieldLayers[0]?.type).toBe('perlin');
  });

  it('default paletteKey exists in the palette registry', () => {
    const p = createFidenzaParams();
    const keys = getAllPalettes().map((pl) => pl.key);
    expect(keys).toContain(p.appearance.paletteKey);
  });

  it('default canvasWidth and canvasHeight are positive', () => {
    const p = createFidenzaParams();
    expect(p.shape.canvasWidth).toBeGreaterThan(0);
    expect(p.shape.canvasHeight).toBeGreaterThan(0);
  });

  it('matches the original Fidenza canvas aspect and baseline appearance defaults', () => {
    const p = createFidenzaParams();
    expect(p.shape.canvasWidth).toBe(1500);
    expect(p.shape.canvasHeight).toBe(1800);
    expect(p.appearance.texture).toBe('none');
  });

  it('default minWidth < maxWidth', () => {
    const p = createFidenzaParams();
    expect(p.shape.minWidth).toBeLessThan(p.shape.maxWidth);
  });

  it('uses the medium scale baseline widths from the original mapping', () => {
    const p = createFidenzaParams();
    expect(p.shape.scalePreset).toBe('medium');
    expect(p.shape.minWidth).toBe(5);
    expect(p.shape.maxWidth).toBe(55);
    expect(p.shape.widthSkew).toBe(-0.2);
    expect(p.shape.widthBucketValue).toBe(30);
  });

  it('has new explore-mode fields with correct defaults', () => {
    const p = createFidenzaParams();
    expect(p.shape.uniformWidth).toBe(false);
    expect(p.shape.uniformWidthValue).toBe(30);
    expect(p.shape.edgeBleed).toBe(0);
    expect(p.segmentation.segmentMode).toBe('standard');
    expect(p.segmentation.chunkMinScale).toBe(1);
    expect(p.segmentation.chunkMaxScale).toBe(5);
    expect(p.segmentation.chunkSkew).toBe(0);
    expect(p.shape.collisionMode).toBe('noOverlap');
    expect(p.exploreSeed).toBeNull();
  });

  it('exposes nested domain state with current defaults', () => {
    const p = createFidenzaParams();
    expect(p.shape.scalePreset).toBe('medium');
    expect(p.segmentation.segmentMode).toBe('standard');
    expect(p.rendering.renderMode).toBe('solid');
    expect(p.appearance.paletteKey).toBe('luxe');
    p.rendering.angleDivisor = 5;
    expect(p.rendering.angleDivisor).toBe(5);
    p.segmentation.segmentMode = 'superBlocks';
    expect(p.segmentation.segmentMode).toBe('superBlocks');
  });

  it('setAllFidenzaSeeds keeps all domain seeds aligned', () => {
    const p = createFidenzaParams();
    setAllFidenzaSeeds(p, 424242);
    expect(p.shape.seed).toBe(424242);
    expect(p.segmentation.seed).toBe(424242);
    expect(p.rendering.seed).toBe(424242);
    expect(p.appearance.seed).toBe(424242);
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
      const val = getSchemaValue(p, key as keyof typeof FIDENZA_PARAM_SCHEMA);
      if (typeof val === 'number') {
        expect(val, `${key}: ${val} >= ${meta.min}`).toBeGreaterThanOrEqual(meta.min);
        expect(val, `${key}: ${val} <= ${meta.max}`).toBeLessThanOrEqual(meta.max);
      }
    }
  });

  it('seed max accommodates 32-bit explore seeds (V0)', () => {
    expect(FIDENZA_PARAM_SCHEMA.seed.max).toBe(1073741823);
  });

  it('maxSpawnAttempts max accommodates highAF density', () => {
    expect(FIDENZA_PARAM_SCHEMA.maxSpawnAttempts.max).toBeGreaterThanOrEqual(25000);
  });

  it('maxWidth max accommodates jumboXL scale', () => {
    expect(FIDENZA_PARAM_SCHEMA.maxWidth.max).toBeGreaterThanOrEqual(400);
  });

  it('has uniformWidthValue schema entry', () => {
    expect(FIDENZA_PARAM_SCHEMA).toHaveProperty('uniformWidthValue');
    expect(FIDENZA_PARAM_SCHEMA.uniformWidthValue.min).toBeLessThan(FIDENZA_PARAM_SCHEMA.uniformWidthValue.max);
  });

  it('has chunked block schema entries', () => {
    expect(FIDENZA_PARAM_SCHEMA).toHaveProperty('chunkMinScale');
    expect(FIDENZA_PARAM_SCHEMA).toHaveProperty('chunkMaxScale');
    expect(FIDENZA_PARAM_SCHEMA).toHaveProperty('chunkSkew');
  });

  it('has edgeBleed schema entry', () => {
    expect(FIDENZA_PARAM_SCHEMA).toHaveProperty('edgeBleed');
    expect(FIDENZA_PARAM_SCHEMA.edgeBleed.min).toBeLessThan(FIDENZA_PARAM_SCHEMA.edgeBleed.max);
  });

  it('maxGenerationTime is not in schema (safety valve, not user-facing)', () => {
    expect(FIDENZA_PARAM_SCHEMA).not.toHaveProperty('maxGenerationTime');
  });
});

// ─── FIELD_TYPE_SCHEMA ──────────────────────────────────────────────────────

describe('FIELD_TYPE_SCHEMA', () => {
  it('covers all 14 supported field types', () => {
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
    expect(typeof layer.angle).toBe('number');
    expect(typeof layer.spiralRamp).toBe('number');
    expect(typeof layer.frequency).toBe('number');
    expect(typeof layer.phaseOffset).toBe('number');
  });

  it('creates a constant layer with angle within schema range', () => {
    const layer = createDefaultLayer('constant');
    expect(layer.type).toBe('constant');
    const schema = FIELD_TYPE_SCHEMA.constant;
    if (schema.angle) {
      expect(layer.angle).toBeGreaterThanOrEqual(schema.angle.min);
      expect(layer.angle).toBeLessThanOrEqual(schema.angle.max);
    }
  });

  it('creates a spiral layer with spiralRamp within schema range', () => {
    const layer = createDefaultLayer('spiral');
    expect(layer.type).toBe('spiral');
    const schema = FIELD_TYPE_SCHEMA.spiral;
    if (schema.spiralRamp) {
      expect(layer.spiralRamp).toBeGreaterThanOrEqual(schema.spiralRamp.min);
      expect(layer.spiralRamp).toBeLessThanOrEqual(schema.spiralRamp.max);
    }
  });

  it('creates a sinusoidal layer with frequency and phaseOffset within schema range', () => {
    const layer = createDefaultLayer('sinusoidal');
    expect(layer.type).toBe('sinusoidal');
    const schema = FIELD_TYPE_SCHEMA.sinusoidal;
    if (schema.frequency) {
      expect(layer.frequency).toBeGreaterThanOrEqual(schema.frequency.min);
      expect(layer.frequency).toBeLessThanOrEqual(schema.frequency.max);
    }
    if (schema.phaseOffset) {
      expect(layer.phaseOffset).toBeGreaterThanOrEqual(schema.phaseOffset.min);
      expect(layer.phaseOffset).toBeLessThanOrEqual(schema.phaseOffset.max);
    }
  });

  it('creates Fidenza-specific perlin defaults matching the original medium turbulence baseline', () => {
    const layer = createDefaultFidenzaLayer('perlin');
    expect(layer.type).toBe('perlin');
    expect(layer.noiseScale).toBe(0.0006);
    expect(layer.angleMultiplier).toBe(2);
  });
});

// ─── compact URL codec ───────────────────────────────────────────────────────

describe('compact URL codec', () => {
  it('returns a non-empty string', () => {
    const result = serializeFidenzaParams(createFidenzaParams());
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
  });

  it('writes a compact full payload by default', () => {
    const payload = decodeSerializedPayload(serializeFidenzaParams(createFidenzaParams())) as {
      v: number;
      m: 'f' | 'd';
      p: Record<string, unknown>;
    };
    expect(payload.v).toBe(1);
    expect(payload.m).toBe('f');
    expect(payload.p).toHaveProperty('s');
    expect(payload.p).toHaveProperty('g');
    expect(payload.p).toHaveProperty('r');
    expect(payload.p).toHaveProperty('a');
    expect(payload.p).toHaveProperty('e');
    expect(payload.p).not.toHaveProperty('shape');
    expect(payload.p).not.toHaveProperty('renderMode');
  });

  it('roundtrips current nested state', () => {
    const original = createFidenzaParams();
    original.shape.seed = 12345;
    original.shape.stepLength = 7;
    const serialized = serializeFidenzaParams(original);
    const restored = deserializeFidenzaParams(serialized);
    expect(restored.shape.seed).toBe(12345);
    expect(restored.shape.stepLength).toBe(7);
  });

  it('roundtrips semantic explore fields', () => {
    const p = createFidenzaParams();
    p.shape.uniformWidth = true;
    p.shape.uniformWidthValue = 28;
    p.segmentation.segmentMode = 'superBlocks';
    p.shape.collisionMode = 'relaxed';
    p.exploreSeed = 987654321;
    const restored = deserializeFidenzaParams(serializeFidenzaParams(p));
    expect(restored.shape.uniformWidth).toBe(true);
    expect(restored.shape.uniformWidthValue).toBe(28);
    expect(restored.segmentation.segmentMode).toBe('superBlocks');
    expect(restored.shape.collisionMode).toBe('relaxed');
    expect(restored.exploreSeed).toBe(987654321);
  });

  it('roundtrips field layers', () => {
    const p = createFidenzaParams();
    p.shape.fieldLayers = [
      createDefaultLayer('curl'),
      createDefaultLayer('vortex'),
    ];
    const restored = deserializeFidenzaParams(serializeFidenzaParams(p));
    expect(restored.shape.fieldLayers.length).toBe(2);
    expect(restored.shape.fieldLayers[0]?.type).toBe('curl');
    expect(restored.shape.fieldLayers[1]?.type).toBe('vortex');
  });

  it('uses delta payloads when an explore-seed baseline is shorter', () => {
    const p = createFidenzaParams();
    p.exploreSeed = 725092354;
    p.shape.seed = 725092354;
    p.segmentation.seed = 846320673;
    p.rendering.seed = 977548512;
    p.appearance.seed = 931756011;
    p.shape.scalePreset = 'large';
    p.shape.canvasHeight = 1800;
    p.shape.borderWidth = 75;
    p.appearance.texture = 'none';

    const serialized = serializeFidenzaParams(p);
    const payload = decodeSerializedPayload(serialized) as { v: number; m: 'f' | 'd'; e?: number };
    expect(payload.v).toBe(1);
    expect(payload.m).toBe('d');
    expect(payload.e).toBe(725092354);

    const restored = deserializeFidenzaParams(serialized);
    expect(restored.toJSON()).toEqual(p.toJSON());
  });

  it.each([
    ['empty string', ''],
    ['garbage input', '!!!not-valid-lz-string!!!'],
    ['version mismatch', LZString.compressToEncodedURIComponent(JSON.stringify({ v: 99, m: 'f', p: {} }))],
    [
      'invalid compact payload',
      LZString.compressToEncodedURIComponent(
        JSON.stringify({
          v: 1,
          m: 'f',
          p: {
            seed: 2468,
            fieldLayers: [createDefaultLayer('perlin')],
          },
        }),
      ),
    ],
  ])('falls back to defaults for %s', (_label, raw) => {
    const restored = deserializeFidenzaParams(raw);
    expect(restored.shape).toBeDefined();
    expect(restored.segmentation).toBeDefined();
    expect(restored.rendering).toBeDefined();
    expect(restored.appearance).toBeDefined();
    expect(restored.shape.fieldLayers.length).toBe(1);
  });
});
