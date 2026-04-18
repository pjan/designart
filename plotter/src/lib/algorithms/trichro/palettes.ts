import type { TrichroPaletteMode, TrichroPaletteDefinition, TrichroParams } from './params.ts';
import { TRICHRO_PALETTES } from './params.ts';
import type { DualHashRandom } from './prng.ts';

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

function hexToRgb(hex: string): [number, number, number] {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!match) return [0, 0, 0];
  const [, redHex = '00', greenHex = '00', blueHex = '00'] = match;
  return [
    parseInt(redHex, 16),
    parseInt(greenHex, 16),
    parseInt(blueHex, 16),
  ];
}

function rgbToHsl(hex: string): [number, number, number] {
  const [r, g, b] = hexToRgb(hex);
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  if (max === min) return [0, 0, lightness];

  const delta = max - min;
  const saturation =
    lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
  let hue =
    max === red
      ? (green - blue) / delta + (green < blue ? 6 : 0)
      : max === green
        ? (blue - red) / delta + 2
        : (red - green) / delta + 4;
  hue /= 6;
  return [hue, saturation, lightness];
}

function weightedHslDistance(
  a: [number, number, number],
  b: [number, number, number],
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
  const targetHsl = rgbToHsl(target);
  return pool
    .map((color) => ({
      color,
      distance: weightedHslDistance(targetHsl, rgbToHsl(color)),
    }))
    .sort((left, right) => left.distance - right.distance)
    .slice(0, count)
    .map((entry) => entry.color);
}

function grayscaleHex(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  const gray = Math.round(r * 0.299 + g * 0.587 + b * 0.114);
  const component = gray.toString(16).padStart(2, '0');
  return `#${component}${component}${component}`;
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
  const lightnesses = colors.map((c) => rgbToHsl(c)[2]);
  const mean = lightnesses.reduce((sum, l) => sum + l, 0) / lightnesses.length;
  const variance = lightnesses.reduce((sum, l) => sum + (l - mean) ** 2, 0) / lightnesses.length;
  return Math.sqrt(variance);
}

function brightestIndex(colors: string[]): number {
  return colors.reduce(
    (best, color, index) => (rgbToHsl(color)[2] > rgbToHsl(colors[best] ?? color)[2] ? index : best),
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
  params: Readonly<TrichroParams>,
  random: DualHashRandom,
): ResolvedPaletteState {
  const palette = pickPaletteByName(params.palette.activePaletteName);
  const mode = params.palette.paletteMode;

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
      params.palette.paletteVariantPercentBase,
    ),
    secondaryVariant: buildPaletteVariant(
      random,
      palette,
      mode,
      params.palette.paletteVariantPercentAlt,
    ),
  };
}
