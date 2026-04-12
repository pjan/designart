import { describe, it, expect } from 'vitest';
import {
  encodeSeed,
  decodeSeed,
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
      scale: 'small', turbulence: 'low', angles: 'curved', rendering: 'standard',
      spiral: 'no', density: 'low', margin: 'no', collision: 'noOverlap', palette: 'luxe',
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
    expect(seed).toBeLessThanOrEqual(0xFFFFFFFF);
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

// ─── traitsToParams ──────────────────────────────────────────────────────────

describe('traitsToParams', () => {
  it('returns fixed explore-mode constants', () => {
    const params = traitsToParams({ ...baseTraits, entropy: 0 });
    expect(params.canvasWidth).toBe(1500);
    expect(params.canvasHeight).toBe(1800);
    expect(params.stepLength).toBe(5);
    expect(params.maxSteps).toBe(500);
    expect(params.marginInset).toBe(0);
    expect(params.collisionMargin).toBe(2);
    expect(params.sortByWidth).toBe(true);
    expect(params.edgeStrokeWeight).toBe(0);
    expect(params.softStrokeDensity).toBe(0.8);
    expect(params.softStrokeNoise).toBe(3);
    expect(params.softStrokeOpacity).toBe(50);
    expect(params.boilAmount).toBe(0);
    expect(params.texture).toBe('none');
  });

  it('maps scale correctly', () => {
    const small = traitsToParams({ ...baseTraits, scale: 'small', entropy: 0 });
    expect(small.uniformWidth).toBe(false);
    expect(small.minWidth).toBe(3);
    expect(small.maxWidth).toBe(22);

    const uniform = traitsToParams({ ...baseTraits, scale: 'uniform', entropy: 0 });
    expect(uniform.uniformWidth).toBe(true);
    expect(uniform.uniformWidthValue).toBe(28);

    const microUniform = traitsToParams({ ...baseTraits, scale: 'microUniform', entropy: 0 });
    expect(microUniform.uniformWidth).toBe(true);
    expect(microUniform.uniformWidthValue).toBe(4);

    const jumboXL = traitsToParams({ ...baseTraits, scale: 'jumboXL', entropy: 0 });
    expect(jumboXL.minWidth).toBe(40);
    expect(jumboXL.maxWidth).toBe(400);
  });

  it('maps turbulence to perlin field layers', () => {
    const low = traitsToParams({ ...baseTraits, turbulence: 'low', entropy: 0 });
    expect(low.fieldLayers![0]!.type).toBe('perlin');
    expect(low.fieldLayers![0]!.noiseScale).toBe(0.0002);

    const med = traitsToParams({ ...baseTraits, turbulence: 'med', entropy: 0 });
    expect(med.fieldLayers![0]!.noiseScale).toBe(0.0006);

    const high = traitsToParams({ ...baseTraits, turbulence: 'high', entropy: 0 });
    expect(high.fieldLayers![0]!.noiseScale).toBe(0.002);
  });

  it('maps turbulence none to constant field with direction', () => {
    const entropy = 5; // dirIdx = 5 & 0x7 = 5
    const params = traitsToParams({ ...baseTraits, turbulence: 'none', entropy });
    expect(params.fieldLayers![0]!.type).toBe('constant');
    expect(params.fieldLayers![0]!.angle).toBeCloseTo(Math.PI * 0.95);
  });

  it('maps spiral=yes to spiral field type', () => {
    const params = traitsToParams({ ...baseTraits, spiral: 'yes', entropy: 0 });
    expect(params.fieldLayers![0]!.type).toBe('spiral');
    expect(params.fieldLayers![0]!.spiralRamp).toBeCloseTo(Math.PI / (1.5 * 1500));
    expect(params.fieldLayers![0]!.centerY).toBe(0.4);
  });

  it('spiral overrides turbulence', () => {
    const params = traitsToParams({ ...baseTraits, turbulence: 'high', spiral: 'yes', entropy: 0 });
    expect(params.fieldLayers![0]!.type).toBe('spiral');
  });

  it('superBlocks forces angleDivisor to 5', () => {
    const params = traitsToParams({ ...baseTraits, rendering: 'superBlocks', angles: 'curved', entropy: 0 });
    expect(params.angleDivisor).toBe(5);
    expect(params.squareChunks).toBe(true);
  });

  it('standard rendering uses renderMode superBlocks without squareChunks', () => {
    const params = traitsToParams({ ...baseTraits, rendering: 'standard', entropy: 0 });
    expect(params.renderMode).toBe('superBlocks');
    expect(params.squareChunks).toBe(false);
  });

  it('outlined rendering uses renderMode outline', () => {
    const params = traitsToParams({ ...baseTraits, rendering: 'outlined', entropy: 0 });
    expect(params.renderMode).toBe('outline');
  });

  it('maps density correctly', () => {
    const low = traitsToParams({ ...baseTraits, density: 'low', entropy: 0 });
    expect(low.maxSpawnAttempts).toBe(1000);

    const highAF = traitsToParams({ ...baseTraits, density: 'highAF', entropy: 0 });
    expect(highAF.maxSpawnAttempts).toBe(20000);
  });

  it('maps margin=yes to borderWidth 75', () => {
    const params = traitsToParams({ ...baseTraits, margin: 'yes', entropy: 0 });
    expect(params.borderWidth).toBe(75);
  });

  it('maps collision mode', () => {
    const relaxed = traitsToParams({ ...baseTraits, collision: 'relaxed', entropy: 0 });
    expect(relaxed.collisionMode).toBe('relaxed');
  });

  it('sets seed to the encoded explore seed (round-trip)', () => {
    const entropy = 999;
    const traits = { ...baseTraits, scale: 'jumbo', turbulence: 'high' };
    const params = traitsToParams({ ...traits, entropy });
    const expectedSeed = encodeSeed(traits, entropy);
    expect(params.seed).toBe(expectedSeed);
  });
});

// ─── Round-trip seed preservation ────────────────────────────────────────────

describe('round-trip seed preservation', () => {
  it('traitsToParams(decodeSeed(N)).seed === N for encodeSeed-produced values', () => {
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
        expect(params.seed, `seed from ${JSON.stringify(traits)} entropy=${entropy}`).toBe(seed);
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
      const zeros = Object.entries(weights).filter(([, w]) => w === 0).map(([v]) => v);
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
  const TRAIT_KEYS = ['scale', 'turbulence', 'angles', 'rendering', 'spiral', 'density', 'margin', 'collision', 'palette'];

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
  const TRAIT_KEYS = ['scale', 'turbulence', 'angles', 'rendering', 'spiral', 'density', 'margin', 'collision', 'palette'];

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
      const expectedZeros = Object.entries(weights).filter(([, w]) => w === 0).map(([v]) => v);
      expect([...(meta.weightZero ?? [])].sort()).toEqual([...expectedZeros].sort());
    }
  });
});
