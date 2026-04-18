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
    };
    const seed = encodeSeed(traits, 2047);
    expect(decodeSeed(seed)).toMatchObject({
      ...traits,
      entropy: 2047,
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

describe('randomTraits / meta', () => {
  it('trait metadata exposes values for every public trait', () => {
    expect(Object.keys(EXPLORE_TRAIT_META)).toHaveLength(13);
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
