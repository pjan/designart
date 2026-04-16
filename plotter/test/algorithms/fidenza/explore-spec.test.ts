import { describe, it, expect } from 'vitest';
import {
  createFidenzaParams,
  serializeFidenzaParams,
  deserializeFidenzaParams,
} from '../../../src/lib/algorithms/fidenza/params.ts';
import {
  encodeSeed,
  decodeSeed,
  extractEntropy,
  normalizeTraits,
  replaceEntropy,
  traitsToParams,
  randomTraits,
  EXPLORE_WEIGHTS,
  EXPLORE_TRAIT_META,
  type FidenzaTraits,
} from '../../../src/lib/algorithms/fidenza/explore-spec.ts';

// ─── Helper ──────────────────────────────────────────────────────────────────

const baseTraits: FidenzaTraits = {
  scale: 'medium',
  turbulence: 'low',
  angles: 'curved',
  rendering: 'standard',
  spiral: 'no',
  density: 'medium',
  margin: 'no',
  collision: 'noOverlap',
  palette: 'luxe',
};

function withoutSeed<T extends { seed: number }>(
  value: T | undefined,
): Omit<T, 'seed'> | undefined {
  if (!value) return value;
  const { seed: _seed, ...rest } = value;
  return rest;
}

// ─── encodeSeed / decodeSeed ─────────────────────────────────────────────────

describe('encodeSeed / decodeSeed', () => {
  it('roundtrips all trait values', () => {
    const entropy = 1234;
    const seed = encodeSeed(baseTraits, entropy);
    const decoded = decodeSeed(seed);
    expect(decoded.scale).toBe('medium');
    expect(decoded.turbulence).toBe('low');
    expect(decoded.angles).toBe('curved');
    expect(decoded.rendering).toBe('standard');
    expect(decoded.spiral).toBe('no');
    expect(decoded.density).toBe('medium');
    expect(decoded.margin).toBe('no');
    expect(decoded.collision).toBe('noOverlap');
    expect(decoded.palette).toBe('luxe');
    expect(decoded.entropy).toBe(1234);
    expect(decoded.version).toBe(0);
  });

  it('roundtrips all extreme trait values', () => {
    const traits: FidenzaTraits = {
      scale: 'microUniform',
      turbulence: 'none',
      angles: 'sharp',
      rendering: 'outlined',
      spiral: 'yes',
      density: 'highAF',
      margin: 'yes',
      collision: 'anywhereGoes',
      palette: 'darkLifestyle',
    };
    const entropy = 2047;
    const seed = encodeSeed(traits, entropy);
    const decoded = decodeSeed(seed);
    expect(decoded.scale).toBe('microUniform');
    expect(decoded.turbulence).toBe('none');
    expect(decoded.angles).toBe('sharp');
    expect(decoded.rendering).toBe('outlined');
    expect(decoded.spiral).toBe('yes');
    expect(decoded.density).toBe('highAF');
    expect(decoded.margin).toBe('yes');
    expect(decoded.collision).toBe('anywhereGoes');
    expect(decoded.palette).toBe('darkLifestyle');
    expect(decoded.entropy).toBe(2047);
    expect(decoded.version).toBe(0);
  });

  it('produces a known bit pattern for specific traits', () => {
    // scale=small(000), turbulence=low(00), angles=curved(0), rendering=standard(00),
    // spiral=no(0), density=low(00), margin=no(0), collision=noOverlap(00),
    // palette=luxe(00000), entropy=0
    const traits: FidenzaTraits = {
      scale: 'small',
      turbulence: 'low',
      angles: 'curved',
      rendering: 'standard',
      spiral: 'no',
      density: 'low',
      margin: 'no',
      collision: 'noOverlap',
      palette: 'luxe',
    };
    expect(encodeSeed(traits, 0)).toBe(0);
  });

  it('encodes entropy correctly in bits 19-29', () => {
    const seed = encodeSeed(baseTraits, 0b10101010101); // 1365
    const decoded = decodeSeed(seed);
    expect(decoded.entropy).toBe(1365);
  });

  it('version bits are 00 (V0)', () => {
    const seed = encodeSeed(baseTraits, 0);
    expect((seed >>> 30) & 0x3).toBe(0);
  });

  it('returns unsigned 32-bit integer', () => {
    const seed = encodeSeed(baseTraits, 2047);
    expect(seed).toBeGreaterThanOrEqual(0);
    expect(seed).toBeLessThanOrEqual(0xffffffff);
  });
});

describe('entropy helpers', () => {
  it('extractEntropy reads bits 19-29 from the explore seed', () => {
    const seed = encodeSeed(baseTraits, 1365);
    expect(extractEntropy(seed)).toBe(1365);
  });

  it('replaceEntropy preserves trait bits and version bits', () => {
    const original = encodeSeed(baseTraits, 123);
    const replaced = replaceEntropy(original, 2047);

    expect(decodeSeed(replaced)).toMatchObject({
      ...decodeSeed(original),
      entropy: 2047,
    });
    expect((replaced >>> 30) & 0x3).toBe((original >>> 30) & 0x3);
  });

  it('replaceEntropy changes only entropy bits', () => {
    const original = encodeSeed(baseTraits, 0);
    const replaced = replaceEntropy(original, 1);
    const traitMask = ((1 << 19) - 1) | (0x3 << 30);

    expect(replaced & traitMask).toBe(original & traitMask);
    expect(extractEntropy(replaced)).toBe(1);
  });
});

// ─── Edge cases ──────────────────────────────────────────────────────────────

describe('decodeSeed edge cases', () => {
  it('palette slots 14-31 decode as luxe', () => {
    // Manually set palette bits 18-14 to 14 (01110)
    const seed = 14 << 14; // all other bits 0 = scale:small, turb:low, etc.
    const decoded = decodeSeed(seed);
    expect(decoded.palette).toBe('luxe');
  });

  it('collision bit pattern 11 decodes as noOverlap', () => {
    // Set collision bits 13-12 to 11 (=3)
    const seed = 3 << 12;
    const decoded = decodeSeed(seed);
    expect(decoded.collision).toBe('noOverlap');
  });

  it('scale bit pattern 111 decodes as medium (alias)', () => {
    // Set scale bits 2-0 to 111 (=7)
    const seed = 7;
    const decoded = decodeSeed(seed);
    expect(decoded.scale).toBe('medium');
  });
});

describe('normalizeTraits', () => {
  it('forces sharp angles for superBlocks', () => {
    expect(
      normalizeTraits({
        ...baseTraits,
        rendering: 'superBlocks',
        angles: 'curved',
        entropy: 321,
        version: 0,
      }),
    ).toMatchObject({
      rendering: 'superBlocks',
      angles: 'sharp',
      entropy: 321,
      version: 0,
    });
  });
});

// ─── traitsToParams ──────────────────────────────────────────────────────────

describe('traitsToParams', () => {
  it('returns nested domain state only', () => {
    const params = traitsToParams({ ...baseTraits, entropy: 0 });
    expect(params.shape?.canvasWidth).toBe(1500);
    expect(params.shape?.canvasHeight).toBe(1800);
    expect(params.shape?.stepLength).toBe(5);
    expect(params.shape?.maxSteps).toBe(500);
    expect(params.shape?.marginInset).toBe(0);
    expect(params.shape?.collisionMargin).toBe(2);
    expect(params.segmentation?.sortByWidth).toBe(true);
    expect(params.rendering?.edgeStrokeWeight).toBe(0);
    expect(params.rendering?.brushDensity).toBe(0.8);
    expect(params.rendering?.brushNoise).toBe(3);
    expect(params.rendering?.brushOpacity).toBe(50);
    expect(params.rendering?.boilAmount).toBe(0);
    expect(params.appearance?.texture).toBe('none');
    expect(params.segmentation?.segmentCountPerSide).toBe(3);
    expect(params.segmentation?.segmentSpan).toBeCloseTo(0.18);
    expect(params.segmentation?.centerBodyBias).toBeCloseTo(0.72);
    expect(params.appearance?.paletteKey).toBe('luxe');
  });

  it('maps scale correctly', () => {
    const small = traitsToParams({ ...baseTraits, scale: 'small', entropy: 0 });
    expect(small.shape?.scalePreset).toBe('small');
    expect(small.shape?.uniformWidth).toBe(false);
    expect(small.shape?.minWidth).toBe(3);
    expect(small.shape?.maxWidth).toBe(22);

    const uniform = traitsToParams({ ...baseTraits, scale: 'uniform', entropy: 0 });
    expect(uniform.shape?.uniformWidth).toBe(true);
    expect(uniform.shape?.uniformWidthValue).toBe(28);
    expect(uniform.shape?.widthBucketValue).toBe(28);

    const microUniform = traitsToParams({ ...baseTraits, scale: 'microUniform', entropy: 0 });
    expect(microUniform.shape?.uniformWidth).toBe(true);
    expect(microUniform.shape?.uniformWidthValue).toBe(4);

    const jumboXL = traitsToParams({ ...baseTraits, scale: 'jumboXL', entropy: 0 });
    expect(jumboXL.shape?.minWidth).toBe(40);
    expect(jumboXL.shape?.maxWidth).toBe(400);
  });

  it('maps turbulence to perlin field layers', () => {
    const low = traitsToParams({ ...baseTraits, turbulence: 'low', entropy: 0 });
    expect(low.shape?.fieldLayers[0]!.type).toBe('perlin');
    expect(low.shape?.fieldLayers[0]!.noiseScale).toBe(0.0002);
    expect(low.shape?.turbulence).toBe('low');

    const med = traitsToParams({ ...baseTraits, turbulence: 'med', entropy: 0 });
    expect(med.shape?.fieldLayers[0]!.noiseScale).toBe(0.0006);

    const high = traitsToParams({ ...baseTraits, turbulence: 'high', entropy: 0 });
    expect(high.shape?.fieldLayers[0]!.noiseScale).toBe(0.002);
  });

  it('maps turbulence none to constant field with direction', () => {
    const entropy = 5; // dirIdx = 5 & 0x7 = 5
    const params = traitsToParams({ ...baseTraits, turbulence: 'none', entropy });
    expect(params.shape?.fieldLayers[0]!.type).toBe('constant');
    expect(params.shape?.fieldLayers[0]!.angle).toBeCloseTo(Math.PI * 0.95);
  });

  it('maps spiral=yes to spiral field type', () => {
    const params = traitsToParams({ ...baseTraits, spiral: 'yes', entropy: 0 });
    expect(params.shape?.fieldLayers[0]!.type).toBe('spiral');
    expect(params.shape?.fieldLayers[0]!.spiralRamp).toBeCloseTo(Math.PI / (1.5 * 1500));
    expect(params.shape?.fieldLayers[0]!.centerY).toBe(0.4);
    expect(params.shape?.spiral).toBe(true);
  });

  it('spiral overrides turbulence', () => {
    const params = traitsToParams({ ...baseTraits, turbulence: 'high', spiral: 'yes', entropy: 0 });
    expect(params.shape?.fieldLayers[0]!.type).toBe('spiral');
  });

  it('superBlocks forces sharp angles and super-block segmentation', () => {
    const params = traitsToParams({
      ...baseTraits,
      rendering: 'superBlocks',
      angles: 'curved',
      entropy: 0,
    });
    expect(params.rendering?.angleDivisor).toBe(5);
    expect(params.shape?.shapeAngles).toBe('sharp');
    expect(params.segmentation?.segmentMode).toBe('superBlocks');
    expect(params.segmentation?.segmentCountPerSide).toBe(2);
    expect(params.segmentation?.centerBodyBias).toBeCloseTo(0.8);
    expect(params.segmentation?.segmentSymmetry).toBeCloseTo(0.85);
  });

  it('standard rendering uses solid render mode with standard segmentation', () => {
    const params = traitsToParams({ ...baseTraits, rendering: 'standard', entropy: 0 });
    expect(params.rendering?.renderMode).toBe('solid');
    expect(params.segmentation?.segmentMode).toBe('standard');
  });

  it('outlined rendering uses renderMode outline', () => {
    const params = traitsToParams({ ...baseTraits, rendering: 'outlined', entropy: 0 });
    expect(params.rendering?.renderMode).toBe('outline');
  });

  it('softShapes maps to the new brush mode with feathering defaults', () => {
    const params = traitsToParams({ ...baseTraits, rendering: 'softShapes', entropy: 0 });
    expect(params.rendering?.renderMode).toBe('brush');
    expect(params.segmentation?.segmentMode).toBe('singleBody');
    expect(params.rendering?.brushDensity).toBeCloseTo(2.0);
    expect(params.rendering?.brushNoise).toBe(4);
    expect(params.rendering?.brushOpacity).toBe(90);
    expect(params.rendering?.brushSpanJitter).toBeCloseTo(0.04);
    expect(params.rendering?.brushBoil).toBeCloseTo(0.2);
  });

  it('maps density correctly', () => {
    const low = traitsToParams({ ...baseTraits, density: 'low', entropy: 0 });
    expect(low.shape?.maxSpawnAttempts).toBe(1000);

    const highAF = traitsToParams({ ...baseTraits, density: 'highAF', entropy: 0 });
    expect(highAF.shape?.maxSpawnAttempts).toBe(20000);
  });

  it('maps margin=yes to borderWidth 75', () => {
    const params = traitsToParams({ ...baseTraits, margin: 'yes', entropy: 0 });
    expect(params.shape?.borderWidth).toBe(75);
    expect(params.shape?.margin).toBe(true);
  });

  it('maps collision mode', () => {
    const relaxed = traitsToParams({ ...baseTraits, collision: 'relaxed', entropy: 0 });
    expect(relaxed.shape?.collisionMode).toBe('relaxed');
  });

  it('sets domain seeds and exploreSeed to the encoded explore seed', () => {
    const entropy = 999;
    const traits = { ...baseTraits, scale: 'jumbo', turbulence: 'high' };
    const params = traitsToParams({ ...traits, entropy });
    const expectedSeed = encodeSeed(traits, entropy);
    expect(typeof params.shape?.seed).toBe('number');
    expect(typeof params.segmentation?.seed).toBe('number');
    expect(typeof params.rendering?.seed).toBe('number');
    expect(typeof params.appearance?.seed).toBe('number');
    expect(params.exploreSeed).toBe(expectedSeed);
  });

  it('changing palette only changes the appearance domain', () => {
    const a = traitsToParams({ ...baseTraits, palette: 'luxe', entropy: 0 });
    const b = traitsToParams({ ...baseTraits, palette: 'rad', entropy: 0 });
    expect(a.shape).toEqual(b.shape);
    expect(withoutSeed(a.segmentation)).toEqual(withoutSeed(b.segmentation));
    expect(withoutSeed(a.rendering)).toEqual(withoutSeed(b.rendering));
    expect(a.appearance?.paletteKey).toBe('luxe');
    expect(b.appearance?.paletteKey).toBe('rad');
    expect(a.exploreSeed).not.toBe(b.exploreSeed);
  });

  it('changing angles only changes shapeAngles and angleDivisor', () => {
    const curved = traitsToParams({ ...baseTraits, angles: 'curved', entropy: 0 });
    const sharp = traitsToParams({ ...baseTraits, angles: 'sharp', entropy: 0 });
    expect(curved.shape?.shapeAngles).toBe('curved');
    expect(sharp.shape?.shapeAngles).toBe('sharp');
    expect(curved.rendering?.angleDivisor).toBe(0);
    expect(sharp.rendering?.angleDivisor).toBe(5);
    expect(withoutSeed(curved.segmentation)).toEqual(withoutSeed(sharp.segmentation));
    expect(withoutSeed(curved.appearance)).toEqual(withoutSeed(sharp.appearance));
    expect(curved.shape?.fieldLayers).toEqual(sharp.shape?.fieldLayers);
  });

  it('returns current nested explore patches without projected flat aliases', () => {
    const params = traitsToParams({
      ...baseTraits,
      rendering: 'softShapes',
      margin: 'yes',
      entropy: 0,
    });
    expect(params.shape?.borderWidth).toBe(75);
    expect(params.rendering?.brushNoise).toBe(4);
    expect(params.rendering?.brushDensity).toBeCloseTo(2.0);
    expect(params.rendering?.brushOpacity).toBe(90);
    expect(params.appearance?.paletteKey).toBe('luxe');
    expect(params).not.toHaveProperty('renderMode');
    expect(params).not.toHaveProperty('squareChunks');
    expect(params).not.toHaveProperty('softStrokeNoise');
    expect(params).not.toHaveProperty('softStrokeDensity');
    expect(params).not.toHaveProperty('softStrokeOpacity');
  });

  it('roundtrips explore-derived params through expert serialization', () => {
    const store = createFidenzaParams();
    const patch = traitsToParams({
      ...baseTraits,
      scale: 'large',
      rendering: 'standard',
      spiral: 'yes',
      density: 'high',
      margin: 'yes',
      palette: 'rad',
      entropy: 0,
    });
    Object.assign(store, patch);
    store.exploreSeed = encodeSeed(
      {
        ...baseTraits,
        scale: 'large',
        rendering: 'standard',
        spiral: 'yes',
        density: 'high',
        margin: 'yes',
        palette: 'rad',
      },
      0,
    );

    const restored = deserializeFidenzaParams(serializeFidenzaParams(store));

    expect(restored.toJSON()).toEqual(store.toJSON());
  });
});

// ─── Round-trip seed preservation ────────────────────────────────────────────

describe('round-trip seed preservation', () => {
  it('traitsToParams(decodeSeed(N)).exploreSeed === N for encodeSeed-produced values', () => {
    // Only seeds produced by encodeSeed are round-trippable.
    // Arbitrary integers may have alias bit patterns (e.g. collision=11)
    // that decode correctly but re-encode to a different bit pattern.
    const testTraits: FidenzaTraits[] = [
      baseTraits,
      { ...baseTraits, scale: 'jumbo', turbulence: 'high', palette: 'partyTime' },
      { ...baseTraits, rendering: 'superBlocks', collision: 'relaxed', margin: 'yes' },
      { ...baseTraits, scale: 'uniform', density: 'highAF', spiral: 'yes' },
    ];
    const testEntropies = [0, 1, 1024, 2047];
    for (const traits of testTraits) {
      for (const entropy of testEntropies) {
        const seed = encodeSeed(traits, entropy);
        const decoded = decodeSeed(seed);
        const params = traitsToParams(decoded);
        expect(params.exploreSeed, `seed from ${JSON.stringify(traits)} entropy=${entropy}`).toBe(
          seed,
        );
      }
    }
  });
});

// ─── randomTraits ────────────────────────────────────────────────────────────

describe('randomTraits', () => {
  it('preserves locked traits', () => {
    const locked = new Set(['scale', 'palette']);
    for (let i = 0; i < 50; i++) {
      const result = randomTraits(locked, baseTraits);
      expect(result.scale).toBe('medium');
      expect(result.palette).toBe('luxe');
    }
  });

  it('may change unlocked traits', () => {
    const locked = new Set<string>();
    const results = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const result = randomTraits(locked, baseTraits);
      results.add(result.scale);
    }
    expect(results.size).toBeGreaterThan(1);
  });

  it('never produces weight-0 values for unlocked traits', () => {
    const locked = new Set<string>();
    const weightZeroValues: Record<string, string[]> = {};
    for (const [key, weights] of Object.entries(EXPLORE_WEIGHTS)) {
      const zeros = Object.entries(weights)
        .filter(([, w]) => w === 0)
        .map(([v]) => v);
      if (zeros.length > 0) weightZeroValues[key] = zeros;
    }

    for (let i = 0; i < 1000; i++) {
      const result = randomTraits(locked, baseTraits);
      for (const [key, zeros] of Object.entries(weightZeroValues)) {
        expect(zeros, `${key} produced weight-0 value`).not.toContain(
          (result as unknown as Record<string, string>)[key],
        );
      }
    }
  });
});

// ─── EXPLORE_WEIGHTS ─────────────────────────────────────────────────────────

describe('EXPLORE_WEIGHTS', () => {
  const TRAIT_KEYS = [
    'scale',
    'turbulence',
    'angles',
    'rendering',
    'spiral',
    'density',
    'margin',
    'collision',
    'palette',
  ];

  it('has all 9 trait keys', () => {
    for (const key of TRAIT_KEYS) {
      expect(EXPLORE_WEIGHTS).toHaveProperty(key);
    }
  });

  it('all weights are non-negative integers', () => {
    for (const [key, weights] of Object.entries(EXPLORE_WEIGHTS)) {
      for (const [value, weight] of Object.entries(weights)) {
        expect(weight, `${key}.${value}`).toBeGreaterThanOrEqual(0);
        expect(Number.isInteger(weight), `${key}.${value} is integer`).toBe(true);
      }
    }
  });

  it('each trait has at least one positive weight', () => {
    for (const [key, weights] of Object.entries(EXPLORE_WEIGHTS)) {
      const total = Object.values(weights).reduce((s, w) => s + w, 0);
      expect(total, `${key} has positive total weight`).toBeGreaterThan(0);
    }
  });
});

// ─── EXPLORE_TRAIT_META ──────────────────────────────────────────────────────

describe('EXPLORE_TRAIT_META', () => {
  const TRAIT_KEYS = [
    'scale',
    'turbulence',
    'angles',
    'rendering',
    'spiral',
    'density',
    'margin',
    'collision',
    'palette',
  ];

  it('has all 9 trait keys', () => {
    for (const key of TRAIT_KEYS) {
      expect(EXPLORE_TRAIT_META).toHaveProperty(key);
    }
  });

  it('values arrays match weight keys', () => {
    for (const key of TRAIT_KEYS) {
      const meta = EXPLORE_TRAIT_META[key as keyof typeof EXPLORE_TRAIT_META];
      const weightKeys = Object.keys(EXPLORE_WEIGHTS[key as keyof typeof EXPLORE_WEIGHTS]);
      expect([...meta.values].sort()).toEqual([...weightKeys].sort());
    }
  });

  it('weightZero arrays match weight-0 entries', () => {
    for (const key of TRAIT_KEYS) {
      const meta = EXPLORE_TRAIT_META[key as keyof typeof EXPLORE_TRAIT_META];
      const weights = EXPLORE_WEIGHTS[key as keyof typeof EXPLORE_WEIGHTS];
      const expectedZeros = Object.entries(weights)
        .filter(([, w]) => w === 0)
        .map(([v]) => v);
      expect([...(meta.weightZero ?? [])].sort()).toEqual([...expectedZeros].sort());
    }
  });
});
