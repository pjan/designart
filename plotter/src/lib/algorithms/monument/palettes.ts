import {
  hsvToSrgb,
  rgb01ToHex,
  type HexColor,
} from '$lib/color';
import { createRandomStream, type RandomStream } from '$lib/random';
import { createOriginalTributes } from './original-palettes.ts';

export interface HsbColor {
  h: number;
  s: number;
  b: number;
}

export interface MonumentTribute {
  id: number;
  title: MonumentTributeTitle;
}

export const MONUMENT_TRIBUTE_TITLES = [
  'Chromie Squiggle',
  'Genesis',
  'Construction Token',
  'Dynamic Slices',
  'Cryptoblots',
  'Elevated Deconstructions',
  'Singularity',
  'Ignition',
  'NimBuds',
  'HyperHash',
  'Unigrids',
  'Ringers',
  'Spectron',
  '27-Bit Digital',
  'Archetype',
  '720 Minutes',
  'Apparitions',
  'Inspirals',
  'Aerial View',
  'Synapses',
  'Algobots',
  'Elementals',
  'Subscapes',
  'Watercolor Dreams',
  'Bubble Blobby',
  'AlgoRhythms',
  'Frammenti',
  'The Blocks of Art',
  'Fidenza',
  'Dreams',
  'CENTURY',
  'glitch crystal monsters',
  'Endless Nameless',
  'Pigments',
  'Scribbled Boundaries',
  'phase',
  'Geometry Runners',
  'Trossets',
  'Fragments of an Infinite Field',
  'Skulptuur',
  'Edifice',
  'Asemica',
  'Autology',
  'Bent',
  'Gazers',
  'Vortex',
  'Jiometory No Compute',
  'Chimera',
  'Cosmic Reef',
  'Screens',
  'Para Bellum',
  'entretiempos',
  'Memories of Qilin',
  'Ancient Courses of Fictional Rivers',
  'Flux',
  'Anticyclone',
  'Colorspace',
  'montreal friend scale',
  'Sudfah',
  'Running Moon',
  'Alan Ki Aankhen',
  'FAKE IT TILL YOU MAKE IT',
  'Polychrome Music',
  'RASTER',
  'Act of Emotion',
  'Fontana',
  'Primitives',
  'Tide Predictor',
  'ORI',
  'Pre-Process',
  'Dipolar',
  'The Field',
  'The Harvest',
  'WaVyScApE',
  'Cerebellum',
  'Calian',
  'Ceramics',
  'Cargo',
  'Solar Transits',
  'Still Moving',
  'Memories of Digital Data',
  'Human Unreadable',
  'Neural Sediments',
  'Dopamine Machines',
  'Gumbo',
  'Spaghetti Bones',
  'Torrent',
  'This Is Not A Rock',
  'because unless until',
  'Trichro-matic',
  'Naïve',
  'Blind Spots',
  'Cytographia',
  'Växt',
  'Proscenium',
  'Melancholic Magical Maiden',
  'Bokeh',
  'INK',
  'while true',
  'Box Light Studies',
  'BUSY',
  'Gas Wars',
  'Quine',
] as const;

export type MonumentTributeTitle = (typeof MONUMENT_TRIBUTE_TITLES)[number];

export const MONUMENT_TRIBUTES: readonly MonumentTribute[] = MONUMENT_TRIBUTE_TITLES.map(
  (title, id) => ({ id, title }),
);

export const MONUMENT_PAPER_HSB: HsbColor = { h: 32, s: 5, b: 97 };
export const MONUMENT_PENCIL_HSB: HsbColor = { h: 0, s: 0, b: 75 };
export const MONUMENT_CRAYON_HSB: HsbColor = { h: 0, s: 0, b: 26 };

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function wrapHue(hue: number): number {
  return ((hue % 360) + 360) % 360;
}

function cloneHsb(color: HsbColor): HsbColor {
  return { h: wrapHue(color.h), s: clamp(color.s, 0, 100), b: clamp(color.b, 0, 100) };
}

export function hsbToHex({ h, s, b }: HsbColor): HexColor {
  return rgb01ToHex(hsvToSrgb({ h, s, v: b }));
}

interface OriginalTribute {
  id: number;
  title: string;
  colors(): Array<[number, number, number]>;
}

interface OriginalRandomAdapter {
  random_dec(): number;
  random_num(min: number, max: number): number;
  random_int(min: number, max: number): number;
  random_bool(probability: number): boolean;
  random_choice<T>(values: readonly T[]): T;
}

function randomAdapter(rng: RandomStream): OriginalRandomAdapter {
  return {
    random_dec: () => rng.next(),
    random_num: (min, max) => rng.float(min, max),
    random_int: (min, max) => rng.int(min, max),
    random_bool: (probability) => rng.bool(probability),
    random_choice: <T>(values: readonly T[]) => rng.choice(values),
  };
}

function originalScramble<T>(rng: OriginalRandomAdapter, array: T[]): T[] {
  const shuffled = array;
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = rng.random_int(0, index);
    const current = shuffled[index];
    const swap = shuffled[swapIndex];
    if (current === undefined || swap === undefined) continue;
    shuffled[index] = swap;
    shuffled[swapIndex] = current;
  }
  return shuffled;
}

function originalTributes(rng: RandomStream): OriginalTribute[] {
  const R = randomAdapter(rng);
  return createOriginalTributes({
    R,
    betterLerpHSB: betterLerpHsbTuple,
    scramble: <T>(array: T[]) => originalScramble(R, array),
    hsbToRgb: (h: number, s: number, b: number) => hsbTupleToRgb([h, s, b]),
    lerp: (a: number, b: number, t: number) => a + (b - a) * t,
  }) as OriginalTribute[];
}

function rgbToLab255(rgb: [number, number, number]): [number, number, number] {
  let [r, g, b] = rgb.map((value) => value / 255) as [number, number, number];
  r = r > 0.04045 ? ((r + 0.055) / 1.055) ** 2.4 : r / 12.92;
  g = g > 0.04045 ? ((g + 0.055) / 1.055) ** 2.4 : g / 12.92;
  b = b > 0.04045 ? ((b + 0.055) / 1.055) ** 2.4 : b / 12.92;
  let x = (r * 0.4124 + g * 0.3576 + b * 0.1805) * 100;
  let y = (r * 0.2126 + g * 0.7152 + b * 0.0722) * 100;
  let z = (r * 0.0193 + g * 0.1192 + b * 0.9505) * 100;
  x /= 95.047;
  y /= 100;
  z /= 108.883;
  x = x > 0.008856 ? x ** (1 / 3) : 7.787 * x + 16 / 116;
  y = y > 0.008856 ? y ** (1 / 3) : 7.787 * y + 16 / 116;
  z = z > 0.008856 ? z ** (1 / 3) : 7.787 * z + 16 / 116;
  return [(116 * y) - 16, 500 * (x - y), 200 * (y - z)];
}

function labToRgb255(lab: [number, number, number]): [number, number, number] {
  const [cl, ca, cb] = lab;
  let y = (cl + 16) / 116;
  let x = ca / 500 + y;
  let z = y - cb / 200;
  y = y ** 3 > 0.008856 ? y ** 3 : (y - 16 / 116) / 7.787;
  x = x ** 3 > 0.008856 ? x ** 3 : (x - 16 / 116) / 7.787;
  z = z ** 3 > 0.008856 ? z ** 3 : (z - 16 / 116) / 7.787;
  x *= 95.047;
  y *= 100;
  z *= 108.883;
  let r = (x * 3.2406 + y * -1.5372 + z * -0.4986) / 100;
  let g = (x * -0.9689 + y * 1.8758 + z * 0.0415) / 100;
  let b = (x * 0.0557 + y * -0.204 + z * 1.057) / 100;
  r = r > 0.0031308 ? 1.055 * r ** (1 / 2.4) - 0.055 : 12.92 * r;
  g = g > 0.0031308 ? 1.055 * g ** (1 / 2.4) - 0.055 : 12.92 * g;
  b = b > 0.0031308 ? 1.055 * b ** (1 / 2.4) - 0.055 : 12.92 * b;
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

function hsbTupleToRgb([h, s, b]: [number, number, number]): [number, number, number] {
  const hue = h / 360;
  const sat = s / 100;
  const bri = b / 100;
  const index = Math.floor(hue * 6);
  const f = hue * 6 - index;
  const p = bri * (1 - sat);
  const q = bri * (1 - f * sat);
  const t = bri * (1 - (1 - f) * sat);
  const mod = index % 6;
  if (mod === 0) return [Math.round(bri * 255), Math.round(t * 255), Math.round(p * 255)];
  if (mod === 1) return [Math.round(q * 255), Math.round(bri * 255), Math.round(p * 255)];
  if (mod === 2) return [Math.round(p * 255), Math.round(bri * 255), Math.round(t * 255)];
  if (mod === 3) return [Math.round(p * 255), Math.round(q * 255), Math.round(bri * 255)];
  if (mod === 4) return [Math.round(t * 255), Math.round(p * 255), Math.round(bri * 255)];
  return [Math.round(bri * 255), Math.round(p * 255), Math.round(q * 255)];
}

function rgbToHsbTuple(r: number, g: number, b: number): [number, number, number] {
  const rr = r / 255;
  const gg = g / 255;
  const bb = b / 255;
  const max = Math.max(rr, gg, bb);
  const min = Math.min(rr, gg, bb);
  const delta = max - min;
  const saturation = max === 0 ? 0 : delta / max;
  let hue = 0;
  if (max !== min) {
    if (max === rr) hue = (gg < bb ? (gg - bb) / delta + 6 : (gg - bb) / delta) / 6;
    else if (max === gg) hue = ((bb - rr) / delta + 2) / 6;
    else hue = ((rr - gg) / delta + 4) / 6;
  }
  return [Math.round(hue * 360), Math.round(saturation * 100), Math.round(max * 100)];
}

function betterLerpRgb(col1: [number, number, number], col2: [number, number, number], amount: number): [number, number, number] {
  const lab1 = rgbToLab255(col1);
  const lab2 = rgbToLab255(col2);
  return labToRgb255([
    lab1[0] + amount * (lab2[0] - lab1[0]),
    lab1[1] + amount * (lab2[1] - lab1[1]),
    lab1[2] + amount * (lab2[2] - lab1[2]),
  ]);
}

function betterLerpHsbTuple(a: [number, number, number], b: [number, number, number], amount: number): [number, number, number] {
  const rgb = betterLerpRgb(hsbTupleToRgb(a), hsbTupleToRgb(b), amount);
  return rgbToHsbTuple(rgb[0], rgb[1], rgb[2]);
}

export function betterLerpHsb(a: HsbColor, b: HsbColor, amount: number): HsbColor {
  const [h, s, brightness] = betterLerpHsbTuple(
    [a.h, a.s, a.b],
    [b.h, b.s, b.b],
    clamp(amount, 0, 1),
  );
  return { h: wrapHue(h), s: clamp(s, 0, 100), b: clamp(brightness, 0, 100) };
}

export function paintColor(input: HsbColor, strength = 1): HsbColor {
  const pigments: readonly HsbColor[] = [
    { h: 5, s: 89, b: 84 },
    { h: 9, s: 82, b: 93 },
    { h: 25, s: 95, b: 100 },
    { h: 33, s: 100, b: 100 },
    { h: 56, s: 100, b: 100 },
    { h: 70, s: 80, b: 86 },
    { h: 138, s: 78, b: 77 },
    { h: 175, s: 99, b: 71 },
    { h: 187, s: 100, b: 77 },
    { h: 195, s: 70, b: 90 },
    { h: 219, s: 97, b: 78 },
    { h: 325, s: 85, b: 72 },
    { h: 354, s: 92, b: 74 },
  ];
  const white = { h: 40, s: 1, b: 99 };
  const black = { h: 240, s: 3, b: 13 };
  const h = wrapHue(input.h);
  let left: HsbColor = pigments[pigments.length - 1] ?? { h: 354, s: 92, b: 74 };
  let right: HsbColor = pigments[0] ?? { h: 5, s: 89, b: 84 };
  let spanStart = left.h - 360;
  let spanEnd = right.h;
  for (let index = 0; index < pigments.length - 1; index += 1) {
    const a = pigments[index];
    const b = pigments[index + 1];
    if (!a || !b) continue;
    if (h >= a.h && h <= b.h) {
      left = a;
      right = b;
      spanStart = a.h;
      spanEnd = b.h;
      break;
    }
  }
  if (h >= (pigments[pigments.length - 1]?.h ?? 360)) {
    spanStart = pigments[pigments.length - 1]?.h ?? 354;
    spanEnd = 360 + (pigments[0]?.h ?? 5);
  }

  const pigment = betterLerpHsb(left, right, (h - spanStart) / (spanEnd - spanStart || 1));
  const f = (input.s / 100) * (input.b / 100);
  const s1 = white.s + (input.s / 100) * (100 - white.s);
  const b1 = black.b + (input.b / 100) * (white.b - black.b);
  const s2 = white.s + (input.s / 100) * (pigment.s - white.s);
  const b2 = black.b + (input.b / 100) * (pigment.b - black.b);
  const mapped = {
    h,
    s: s1 + f * (s2 - s1),
    b: b1 + f * (b2 - b1),
  };
  return betterLerpHsb(input, mapped, clamp(strength, 0, 1));
}

export function generateTributePalette(
  title: string,
  rng: RandomStream,
): HsbColor[] {
  const tribute = originalTributes(rng).find((candidate) => candidate.title === title)
    ?? originalTributes(rng)[0];
  return (tribute?.colors() ?? []).map((color) => cloneHsb({
    h: color[0] ?? 0,
    s: color[1] ?? 0,
    b: color[2] ?? 0,
  }));
}

export function tributeByTitle(title: string): MonumentTribute {
  return MONUMENT_TRIBUTES.find((tribute) => tribute.title === title) ?? { id: 0, title: 'Chromie Squiggle' };
}

export function tributeSwatches(title: string): readonly HexColor[] {
  return generateTributePalette(title, createRandomStream(1, `monument-tribute-preview.${title}`))
    .slice(0, 5)
    .map((color) => hsbToHex(paintColor(color)));
}
