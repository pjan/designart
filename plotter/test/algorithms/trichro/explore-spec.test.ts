import { describe, expect, it } from 'vitest';
import {
  decodeSeed,
  encodeSeed,
  EXPLORE_TRAIT_META,
  normalizeTraits,
  randomTraits,
  traitsToParams,
  type TrichroTraits,
} from '../../../src/lib/algorithms/trichro/explore-spec.ts';

const baseTraits: TrichroTraits = {
  palette: 'Generative',
  lineWork: 'No',
  baseScale: 'Medium',
  genomeBase: 'Graphic',
  packerBias: 'Filtered',
  displacement: 'Fluids',
  paletteRange: 'Full',
  shadingDepth: 'High',
  directionality: 'Medium',
  genPaletteBias: 'Calm',
  allowedCurvature: 'Single Axis',
  colourUniformity: 'Medium',
  colourIntersectionRange: '1 to 1',
  edgeMode: 'Avoid',
  borderMode: 'Soft',
};

describe('encodeSeed / decodeSeed', () => {
  it('roundtrips the full trait set', () => {
    const seed = encodeSeed(baseTraits, 321);
    expect(decodeSeed(seed)).toMatchObject({
      ...baseTraits,
      entropy: 321,
      version: 0,
    });
  });

  it('roundtrips extreme values', () => {
    const traits: TrichroTraits = {
      palette: 'Toddler',
      lineWork: 'Yes',
      baseScale: 'Huge',
      genomeBase: 'Complex & Warped',
      packerBias: 'Sample & Hold',
      displacement: 'No Limits',
      paletteRange: 'Tiny',
      shadingDepth: 'Screenprint',
      directionality: 'Forced',
      genPaletteBias: 'N/A',
      allowedCurvature: 'Oroborous',
      colourUniformity: 'None',
      colourIntersectionRange: 'High',
      edgeMode: 'Seek',
      borderMode: 'Hard',
    };
    const seed = encodeSeed(traits, 2047);
    expect(decodeSeed(seed)).toMatchObject({
      ...traits,
      entropy: 2047,
      version: 0,
    });
  });

  it('roundtrips all 15 traits', () => {
    const traits: TrichroTraits = {
      palette: 'Beach',
      lineWork: 'Yes',
      baseScale: 'Small',
      genomeBase: 'Illustrative',
      packerBias: 'Echo',
      displacement: 'Advections',
      paletteRange: 'Very High',
      shadingDepth: 'Low',
      directionality: 'Tight',
      genPaletteBias: 'N/A',
      allowedCurvature: 'Rigid',
      colourUniformity: 'High',
      colourIntersectionRange: 'Medium',
      edgeMode: 'Allow',
      borderMode: 'None',
    };
    const seed = encodeSeed(traits, 512);
    expect(decodeSeed(seed)).toMatchObject({
      ...traits,
      entropy: 512,
      version: 0,
    });
  });
});

describe('normalizeTraits', () => {
  it('forces N/A gen palette bias for non-generative palette traits', () => {
    expect(
      normalizeTraits({
        ...baseTraits,
        palette: 'Chalks',
        genPaletteBias: 'Rich',
        entropy: 12,
        version: 0,
      }),
    ).toMatchObject({
      palette: 'Chalks',
      genPaletteBias: 'N/A',
      entropy: 12,
      version: 0,
    });
  });
});

describe('traitsToParams', () => {
  it('maps exact palette traits to canonical palette state', () => {
    const bw = traitsToParams({ ...baseTraits, palette: 'B&W', entropy: 0 });
    expect(bw.palette?.paletteMode).toBe('bw');

    const generative = traitsToParams({ ...baseTraits, palette: 'Generative', entropy: 0 });
    expect(generative.palette?.paletteMode).toBe('generative');

    const authored = traitsToParams({ ...baseTraits, palette: 'Aged', entropy: 0 });
    expect(authored.palette?.paletteMode).toBe('authored');
    expect(authored.palette?.activePaletteName).toBe('Aged');
  });

  it('maps exact genome base values to setup profiles', () => {
    expect(traitsToParams({ ...baseTraits, genomeBase: 'Simplify', entropy: 0 }).structure?.setupProfile).toBe('simplify');
    expect(traitsToParams({ ...baseTraits, genomeBase: 'Illustrative', entropy: 0 }).structure?.setupProfile).toBe('illustrative');
    expect(traitsToParams({ ...baseTraits, genomeBase: 'Graphic', entropy: 0 }).structure?.setupProfile).toBe('graphic');
    expect(
      traitsToParams({ ...baseTraits, genomeBase: 'Complex & Warped', entropy: 0 }).structure
        ?.setupProfile,
    ).toBe('complexWarped');
  });

  it('maps exact line work and palette range rules', () => {
    const noLines = traitsToParams({ ...baseTraits, lineWork: 'No', paletteRange: 'Tiny', entropy: 0 });
    expect(noLines.line?.lineThickness).toBe(0);
    expect(noLines.palette?.paletteVariantPercentBase).toBe(40);

    const yesLines = traitsToParams({
      ...baseTraits,
      lineWork: 'Yes',
      paletteRange: 'Very High',
      entropy: 0,
    });
    expect(yesLines.line?.lineThickness).toBeGreaterThan(0);
    expect(yesLines.palette?.paletteVariantPercentBase).toBe(70);
  });

  it('maps Screenprint to single-palette shading behavior', () => {
    const params = traitsToParams({ ...baseTraits, shadingDepth: 'Screenprint', entropy: 0 });
    expect(params.line?.shadingStrength).toBe(0.1);
    expect(params.palette?.singlePaletteMode).toBe(true);
    expect(params.palette?.paletteLightnessJitter).toBe(0);
  });
});

describe('profile defaults', () => {
  it('Profile A (Simplify) sets maxShapeWidthCells=2 instead of static default 3', () => {
    const params = traitsToParams({ ...baseTraits, genomeBase: 'Simplify', entropy: 0 });
    expect(params.structure?.maxShapeWidthCells).toBe(2);
  });

  it('Profile C (Graphic) sets maxShapeHeightCells=8 for Medium scale instead of static default 6', () => {
    // baseScale=Medium → cellSize=74 → Profile C: cellSize > 90 ? 6 : 8 → 8; static default: 6
    const params = traitsToParams({ ...baseTraits, genomeBase: 'Graphic', entropy: 0 });
    expect(params.structure?.maxShapeHeightCells).toBe(8);
  });

  it('Profile D (Complex & Warped) sets widthNoiseScale in [150, 250] instead of static default 10', () => {
    const params = traitsToParams({ ...baseTraits, genomeBase: 'Complex & Warped', entropy: 0 });
    expect(params.structure?.widthNoiseScale).toBeGreaterThanOrEqual(150);
    expect(params.structure?.widthNoiseScale).toBeLessThanOrEqual(250);
  });

  it('profile defaults are deterministic for the same traits and entropy', () => {
    const a = traitsToParams({ ...baseTraits, genomeBase: 'Complex & Warped', entropy: 42 });
    const b = traitsToParams({ ...baseTraits, genomeBase: 'Complex & Warped', entropy: 42 });
    expect(a.structure?.widthNoiseScale).toBe(b.structure?.widthNoiseScale);
    expect(a.displacement?.uvWarpScale).toBe(b.displacement?.uvWarpScale);
  });

  it('different entropy produces different profile-derived values', () => {
    const a = traitsToParams({ ...baseTraits, genomeBase: 'Complex & Warped', entropy: 0 });
    const b = traitsToParams({ ...baseTraits, genomeBase: 'Complex & Warped', entropy: 999 });
    // Statistically near-certain to differ across the many drawn params
    const aSum = (a.structure?.widthNoiseScale ?? 0) + (a.structure?.heightNoiseScale ?? 0);
    const bSum = (b.structure?.widthNoiseScale ?? 0) + (b.structure?.heightNoiseScale ?? 0);
    expect(aSum).not.toBe(bSum);
  });
});

describe('trait overrides win over profile defaults', () => {
  it('packerBias=Destructured overrides Profile C echoCopyChance to 10', () => {
    // Profile C sets echoCopyChance in [90, 100]; trait override forces it to 10
    const params = traitsToParams({
      ...baseTraits,
      genomeBase: 'Graphic',
      packerBias: 'Destructured',
      entropy: 0,
    });
    expect(params.structure?.echoCopyChance).toBe(10);
  });
});

describe('edge mode', () => {
  it('Allow disables frame rejection entirely', () => {
    const params = traitsToParams({ ...baseTraits, edgeMode: 'Allow', entropy: 0 });
    expect(params.structure?.rejectNearFrame).toBe(false);
    expect(params.structure?.frameThresholdPx).toBe(0);
  });

  it('Seek inverts the frame threshold (negative)', () => {
    const params = traitsToParams({ ...baseTraits, edgeMode: 'Seek', entropy: 0 });
    expect(params.structure?.rejectNearFrame).toBe(true);
    expect(params.structure?.frameThresholdPx).toBeLessThan(0);
  });

  it('Avoid preserves a positive frame threshold', () => {
    const params = traitsToParams({ ...baseTraits, edgeMode: 'Avoid', entropy: 0 });
    expect(params.structure?.rejectNearFrame).toBe(true);
    expect(params.structure?.frameThresholdPx).toBeGreaterThan(0);
  });
});

describe('border mode', () => {
  it('None sets frameThresholdWarp=0', () => {
    const params = traitsToParams({ ...baseTraits, borderMode: 'None', entropy: 0 });
    expect(params.structure?.frameThresholdWarp).toBe(0);
  });

  it('Soft sets frameThresholdWarp=1', () => {
    const params = traitsToParams({ ...baseTraits, borderMode: 'Soft', entropy: 0 });
    expect(params.structure?.frameThresholdWarp).toBe(1);
  });

  it('Hard sets frameThresholdWarp=4', () => {
    const params = traitsToParams({ ...baseTraits, borderMode: 'Hard', entropy: 0 });
    expect(params.structure?.frameThresholdWarp).toBe(4);
  });
});

describe('randomTraits / meta', () => {
  it('trait metadata exposes values for every public trait', () => {
    expect(Object.keys(EXPLORE_TRAIT_META)).toHaveLength(15);
    expect(EXPLORE_TRAIT_META.palette.values).toContain('Generative');
    expect(EXPLORE_TRAIT_META.genomeBase.values).toContain('Graphic');
  });

  it('preserves locked traits when randomizing', () => {
    const locked = new Set<string>(['palette', 'genomeBase']);
    const next = randomTraits(locked, baseTraits);
    expect(next.palette).toBe(baseTraits.palette);
    expect(next.genomeBase).toBe(baseTraits.genomeBase);
  });
});
