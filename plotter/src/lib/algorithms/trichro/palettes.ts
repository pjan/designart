import type { TrichroPaletteMode, TrichroPaletteDefinition } from './params.ts';
import { TRICHRO_PALETTES } from './params.ts';
import type { DualHashRandom } from './prng.ts';
import { grayscaleHex, hexToHsl, type HslColor } from './color-utils.ts';
import type { ResolvedPaletteStateConfig } from './config-resolver.ts';

const GENERATED_POOLS = [
  '#066278',
  '#e28a91',
  '#eac4c5',
  '#d94939',
  '#e9aa26',
  '#0b2732',
  '#065773',
  '#e7d4da',
  '#f4c1c4',
  '#2963a2',
  '#ecaa13',
  '#db4d2c',
  '#088969',
  '#d14434',
  '#dd924c',
  '#d6a146',
  '#1a4249',
  '#f0ede6',
  '#d8d2c4',
  '#22252a',
  '#2f3237',
  '#62646a',
  '#35695f',
  '#d9c8af',
  '#e4d4ca',
  '#894f65',
  '#677885',
  '#e7a33e',
] as const;

export interface ResolvedPaletteState {
  mode: TrichroPaletteMode;
  palette: TrichroPaletteDefinition;
  background: string;
  line: string;
  stroke: string;
  primaryVariant: string[];
  secondaryVariant: string[];
}

function weightedHslDistance(
  a: HslColor,
  b: HslColor,
  weights = { h: 1, s: 0.9, l: 0.7 },
): number {
  const hue = (a[0] - b[0]) * weights.h;
  const sat = (a[1] - b[1]) * weights.s;
  const light = (a[2] - b[2]) * weights.l;
  return Math.sqrt(hue * hue + sat * sat + light * light);
}

function nearestColors(
  pool: string[],
  target: string,
  count: number,
): string[] {
  const targetHsl = hexToHsl(target);
  return pool
    .map((color) => ({
      color,
      distance: weightedHslDistance(targetHsl, hexToHsl(color)),
    }))
    .sort((left, right) => left.distance - right.distance)
    .slice(0, count)
    .map((entry) => entry.color);
}

function uniqueColors(colors: string[]): string[] {
  return [...new Set(colors)];
}

function pickPaletteByName(name: string): TrichroPaletteDefinition {
  const palette = TRICHRO_PALETTES.find((candidate) => candidate.name === name) ?? TRICHRO_PALETTES[0];
  if (!palette) {
    throw new Error('Trichro palettes are not configured');
  }
  return palette;
}

function lightnessStdDev(colors: string[]): number {
  if (colors.length === 0) return 0;
  const lightnesses = colors.map((c) => hexToHsl(c)[2]);
  const mean = lightnesses.reduce((sum, l) => sum + l, 0) / lightnesses.length;
  const variance = lightnesses.reduce((sum, l) => sum + (l - mean) ** 2, 0) / lightnesses.length;
  return Math.sqrt(variance);
}

function brightestIndex(colors: string[]): number {
  return colors.reduce(
    (best, color, index) => (hexToHsl(color)[2] > hexToHsl(colors[best] ?? color)[2] ? index : best),
    0,
  );
}

function buildPaletteVariant(
  random: DualHashRandom,
  palette: TrichroPaletteDefinition,
  mode: TrichroPaletteMode,
  percent: number,
  retries = 0,
): string[] {
  const authoredPool = [...palette.base, ...palette.accent, palette.line];
  const generatedPool =
    mode === 'generative'
      ? uniqueColors(
          TRICHRO_PALETTES.filter((candidate) => candidate.name !== palette.name)
            .flatMap((candidate) => [...candidate.base, candidate.line, ...candidate.accent])
            .concat([...GENERATED_POOLS]),
        )
      : authoredPool;
  const sourcePool =
    mode === 'generative'
      ? uniqueColors(
          authoredPool.flatMap((color) => nearestColors(generatedPool, color, 4)),
        )
      : uniqueColors(authoredPool);

  const count = Math.max(3, Math.min(sourcePool.length, Math.round(sourcePool.length * (percent / 100))));

  // J33: pick brightest first, then sample without replacement
  const pool = sourcePool.slice();
  const picked: string[] = [];
  const firstIndex = brightestIndex(pool);
  const firstColor = pool.splice(firstIndex, 1)[0];
  if (firstColor) picked.push(firstColor);
  for (let i = picked.length; i < count && pool.length > 0; i++) {
    const idx = Math.floor(random.dec() * pool.length);
    const color = pool.splice(idx, 1)[0];
    if (color) picked.push(color);
  }

  // J33: retry if too few colors or insufficient lightness variance
  if (retries < 100 && (picked.length <= 3 || lightnessStdDev(picked) < 0.2)) {
    return buildPaletteVariant(random, palette, mode, percent, retries + 1);
  }

  return mode === 'bw' ? picked.map(grayscaleHex) : picked;
}

export function resolvePaletteState(
  config: Readonly<ResolvedPaletteStateConfig>,
  random: DualHashRandom,
): ResolvedPaletteState {
  const palette = pickPaletteByName(config.activePaletteName);
  const mode = config.paletteMode;

  // J34 — in generative mode, replace bg and line via nearest-neighbour from other palettes
  let background = mode === 'bw' ? grayscaleHex(palette.bg) : palette.bg;
  let line = mode === 'bw' ? grayscaleHex(palette.line) : palette.line;
  if (mode === 'generative') {
    const otherPalettes = TRICHRO_PALETTES.filter((c) => c.name !== palette.name);
    const bgPool = otherPalettes.map((c) => c.bg);
    const linePool = otherPalettes.map((c) => c.line);
    const bgCandidates = nearestColors(bgPool, palette.bg, 2);
    const lineCandidates = nearestColors(linePool, palette.line, 2);
    background = random.choice(bgCandidates.length > 0 ? bgCandidates : [palette.bg]);
    line = random.choice(lineCandidates.length > 0 ? lineCandidates : [palette.line]);
  }

  const stroke = mode === 'bw' ? grayscaleHex(palette.stroke) : palette.stroke;
  return {
    mode,
    palette,
    background,
    line,
    stroke,
    primaryVariant: buildPaletteVariant(
      random,
      palette,
      mode,
      config.paletteVariantPercentBase,
    ),
    secondaryVariant: buildPaletteVariant(
      random,
      palette,
      mode,
      config.paletteVariantPercentAlt,
    ),
  };
}
