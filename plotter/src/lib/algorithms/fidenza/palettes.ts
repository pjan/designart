// Fidenza palette definitions — source-faithful port from fidenza-original.js.
//
// The original uses p5 colorMode(HSB, 360, 100, 100). All colours are stored
// here as HSL [h, s, l] in 0..1 range (matching the Trichro/Fichro convention)
// via an exact, lossless HSB→HSL conversion. No hex intermediate — no rounding
// errors from double-conversion.
//
// Background colours may depend on scale (see pickBackground). The anti-same-
// as-bg guard (original: `while (c === bgColor) c = paletteFn()`) is applied
// in pickPaletteColor when the curve is wide enough (>= ~22 canvas px).

import type { FidenzaScalePreset } from './params.ts';

// ─── Colour type ──────────────────────────────────────────────────────────────

/** HSL colour in 0..1 range for all three components. */
export type FidenzaHslColor = [number, number, number];

// ─── HSB → HSL conversion ─────────────────────────────────────────────────────
// Exact, lossless: L = V*(2-S)/2, S_L = V*S/(1-|2L-1|)

function hsb(hDeg: number, sPct: number, bPct: number): FidenzaHslColor {
  const sv = sPct / 100;
  const v  = bPct / 100;
  const l  = v * (2 - sv) / 2;
  const sl = (l === 0 || l === 1) ? 0 : v * sv / (1 - Math.abs(2 * l - 1));
  return [hDeg / 360, sl, l];
}

// ─── Named colour constants (C in original) ───────────────────────────────────

const C = {
  wht:      hsb( 40,  2, 98),
  dRed:     hsb(358, 64, 86),
  red:      hsb(358, 80, 82),
  orng:     hsb( 25, 78, 90),
  pOrng:    hsb( 25, 68, 93),
  pYllw:    hsb( 43, 60, 99),
  yllw:     hsb( 43, 90, 99),
  pnk:      hsb( 11, 35, 97),
  pPnk:     hsb( 12, 18, 97),
  xGrn:     hsb(125, 55, 55),
  grn:      hsb(170, 75, 65),
  pGrn:     hsb(170, 35, 80),
  ppGrn:    hsb(160, 15, 85),
  pppGrn:   hsb(160, 10, 90),
  ppYGrn:   hsb(125, 12, 90),
  ppBlue:   hsb(200, 15, 90),
  pBlue:    hsb(200, 35, 75),
  blue:     hsb(210, 65, 55),
  dBlue:    hsb(220, 65, 35),
  ddBlue:   hsb(225, 65, 20),
  bgDBlue:  hsb(225, 60, 25),
  paleInd:  hsb(220, 35, 75),
  lavndr:   hsb(260, 14, 88),
  pBrwn:    hsb( 28, 42, 39),
  brwn:     hsb( 25, 45, 33),
  dBrwn:    hsb( 25, 45, 23),
  ddBrwn:   hsb( 25, 45, 13),
  nwsprnt:  hsb( 40, 12, 88),
  bgNws:    hsb( 40,  8, 92),
  blk:      hsb(  0,  0, 10),
} as const;

// ─── Palette types ────────────────────────────────────────────────────────────

export interface FidenzaPaletteEntry {
  hsl: FidenzaHslColor;
  weight: number;
}

export interface FidenzaPalette {
  readonly key: string;
  readonly name: string;
  readonly colors: readonly FidenzaPaletteEntry[];
  /** Pick the background colour, optionally scale-aware. */
  pickBackground(scale: FidenzaScalePreset, rnd: () => number): FidenzaHslColor;
  /** Override for fully generative palettes (e.g. partyTime). */
  pickColorFn?: (rnd: () => number) => FidenzaHslColor;
}

// ─── Weighted random pick helper ──────────────────────────────────────────────

function wc(entries: readonly FidenzaPaletteEntry[], rnd: () => number): FidenzaHslColor {
  let total = 0;
  for (const e of entries) total += e.weight;
  let r = rnd() * total;
  for (const e of entries) {
    r -= e.weight;
    if (r <= 0) return e.hsl;
  }
  return entries[entries.length - 1]?.hsl ?? [0, 0, 0];
}

function entry(hsl: FidenzaHslColor, weight: number): FidenzaPaletteEntry {
  return { hsl, weight };
}

// ─── Public colour picker (with anti-same-as-bg guard) ───────────────────────
//
// Original: `while (c === bgColor) c = paletteFn()` for curves >= w(0.015)
// w(0.015) = 0.015 * 2000 design units * (1500px / 2000du) ≈ 22.5 canvas px.
// We compare HSL values numerically with a small tolerance.

const ANTI_BG_WIDTH_PX = 22.5;
const ANTI_BG_TOLERANCE = 0.012; // slight tolerance for floating-point

function hslNear(a: FidenzaHslColor, b: FidenzaHslColor): boolean {
  return (
    Math.abs(a[0] - b[0]) < ANTI_BG_TOLERANCE &&
    Math.abs(a[1] - b[1]) < ANTI_BG_TOLERANCE &&
    Math.abs(a[2] - b[2]) < ANTI_BG_TOLERANCE
  );
}

export function pickPaletteColor(
  palette: FidenzaPalette,
  rnd: () => number,
  bg: FidenzaHslColor | null,
  curveWidthPx: number,
  outlined = false,
): FidenzaHslColor {
  const pick = (): FidenzaHslColor =>
    palette.pickColorFn
      ? palette.pickColorFn(rnd)
      : wc(palette.colors, rnd);

  let color = pick();
  if (bg && curveWidthPx >= ANTI_BG_WIDTH_PX && !outlined) {
    // Retry up to 20 times (matches original spirit; practical limit for safety)
    for (let i = 0; i < 20 && hslNear(color, bg); i++) {
      color = pick();
    }
  }
  return color;
}

/** Convert FidenzaHslColor to a CSS `hsl(...)` string for use in p5. */
export function hslToCss([h, s, l]: FidenzaHslColor): string {
  return `hsl(${(h * 360).toFixed(2)}, ${(s * 100).toFixed(2)}%, ${(l * 100).toFixed(2)}%)`;
}

// ─── Gaussian helper (matches gssn in original) ───────────────────────────────

function gssn(rnd: () => number, mean: number, std: number): number {
  const u1 = Math.max(1e-10, rnd());
  const u2 = rnd();
  const mag = std * Math.sqrt(-2 * Math.log(u1));
  return mean + mag * Math.sin(2 * Math.PI * u2);
}

// ─── Scale → V-level helper ───────────────────────────────────────────────────
// Original pickBackground uses V >= V6 / V >= V4 / else branches.

function isJumboScale(scale: FidenzaScalePreset): boolean {
  return scale === 'jumbo' || scale === 'jumboXL';
}

function isMidScale(scale: FidenzaScalePreset): boolean {
  return scale === 'uniform' || scale === 'large';
}

// ─── Palette definitions ──────────────────────────────────────────────────────

export const FIDENZA_PALETTES: Record<string, FidenzaPalette> = {

  luxe: {
    key: 'luxe', name: 'Luxe',
    colors: [
      entry(C.dRed,   5), entry(C.red,    3), entry(C.nwsprnt,12),
      entry(C.orng,   2), entry(C.pYllw,  6), entry(C.yllw,   6),
      entry(C.pnk,    3), entry(C.grn,    4), entry(C.ppGrn, 18),
      entry(C.ddBlue, 2), entry(C.dBlue,  5), entry(C.blue,   5),
      entry(C.pBlue,  3), entry(C.brwn,  17), entry(C.dBrwn,  9),
      entry(C.ddBrwn, 3),
    ],
    pickBackground(scale, rnd) {
      if (isJumboScale(scale)) {
        return wc([
          entry(C.ddBlue,  19), entry(C.bgNws,   30), entry(C.ppGrn,  15),
          entry(C.pBlue,    5), entry(C.pnk,     10), entry(C.blue,   10),
          entry(C.grn,      5), entry(C.dRed,     5), entry(C.pYllw,   1),
        ], rnd);
      }
      if (isMidScale(scale)) {
        return wc([
          entry(C.bgNws,  60), entry(C.pBlue,  15), entry(C.pppGrn, 10),
          entry(C.pPnk,   10), entry(C.bgDBlue, 5),
        ], rnd);
      }
      return wc([entry(C.bgNws, 90), entry(C.bgDBlue, 7), entry(C.pppGrn, 3)], rnd);
    },
  },

  golfSocks: {
    key: 'golfSocks', name: 'Golf Socks',
    colors: [
      entry(C.bgNws,           41),
      entry(hsb(210, 72, 45),  15),
      entry(hsb(210, 72, 30),   5),
      entry(hsb(  0, 40, 95),   7),
      entry(hsb(  6, 20, 95),   5),
      entry(hsb(130, 50, 30),  20),
      entry(hsb( 32, 30, 99),   4),
      entry(hsb( 32, 30, 30),   3),
    ],
    pickBackground(_scale, _rnd) { return hsb(130, 20, 50); },
  },

  rad: {
    key: 'rad', name: 'Rad',
    colors: [
      entry(C.wht,    60), entry(C.dRed,  5), entry(C.red,   2),
      entry(C.nwsprnt, 5), entry(C.orng,  5), entry(C.pYllw, 5),
      entry(C.yllw,    3), entry(C.ppGrn, 1), entry(C.blue,  1),
      entry(C.pBlue,   4), entry(C.brwn,  9),
    ],
    pickBackground(_scale, _rnd) { return C.nwsprnt; },
  },

  baked: {
    key: 'baked', name: 'Baked',
    colors: [
      entry(C.wht,   20), entry(C.pnk,   5), entry(C.pPnk, 10),
      entry(C.xGrn,  50), entry(C.ppYGrn,10), entry(C.pBrwn, 5),
    ],
    pickBackground(_scale, _rnd) { return C.nwsprnt; },
  },

  politique: {
    key: 'politique', name: 'Politique',
    colors: [
      entry(C.wht,   58), entry(C.dRed,  2), entry(C.pYllw, 20),
      entry(C.pnk,   15), entry(C.blue,  5),
    ],
    pickBackground(_scale, _rnd) { return C.nwsprnt; },
  },

  whiteMono: {
    key: 'whiteMono', name: 'White Mono',
    colors: [entry(C.wht, 1)],
    pickBackground(_scale, rnd) {
      // Random background from a broad set of luxe colours
      return wc([
        entry(C.dRed,   10), entry(C.red,   10), entry(C.nwsprnt, 1),
        entry(C.orng,   10), entry(C.pYllw,  4), entry(C.yllw,    5),
        entry(C.pnk,    10), entry(C.grn,   10), entry(C.ddBlue, 10),
        entry(C.dBlue,  10), entry(C.blue,  10), entry(C.dBrwn,   2),
        entry(C.ddBrwn,  2), entry(C.blk,   9),
      ], rnd);
    },
  },

  am: {
    key: 'am', name: 'AM',
    colors: [
      entry(hsb(260, 20, 20), 77),
      entry(hsb(240, 30, 35),  3),
      entry(hsb(300, 10, 50),  5),
      entry(hsb(180, 20, 30),  6),
      entry(hsb(130, 20, 70),  5),
      entry(hsb(  5, 10, 80),  2),
      entry(hsb(  5, 40, 90),  1),
      entry(hsb( 40, 25, 90),  1),
    ],
    pickBackground(_scale, _rnd) { return hsb(260, 30, 30); },
  },

  rose: {
    key: 'rose', name: 'Rose',
    colors: [
      entry(hsb(150,  8, 40), 50),
      entry(hsb(160, 12, 25),  5),
      entry(hsb(350, 60, 90),  5),
      entry(hsb(350, 45, 80),  5),
      entry(hsb(350, 80, 70),  5),
      entry(hsb(  6, 16,100), 20),
      entry(hsb( 15, 26, 97), 10),
    ],
    pickBackground(_scale, _rnd) { return hsb(150, 8, 30); },
  },

  black: {
    key: 'black', name: 'Black',
    colors: [entry(C.bgNws, 15), entry(C.blk, 85)],
    pickBackground(_scale, _rnd) { return C.blk; },
  },

  cool: {
    key: 'cool', name: 'Cool',
    colors: [
      entry(C.nwsprnt, 13), entry(C.pYllw,  1), entry(C.lavndr,  3),
      entry(C.grn,     10), entry(C.pppGrn, 4), entry(C.ppGrn,   4),
      entry(C.ddBlue,  11), entry(C.dBlue, 15), entry(C.blue,   25),
      entry(C.pBlue,   10), entry(C.brwn,   1), entry(C.dBrwn,   4),
      entry(C.ddBrwn,   2),
    ],
    pickBackground(_scale, _rnd) { return C.nwsprnt; },
  },

  whiteOnCream: {
    key: 'whiteOnCream', name: 'White on Cream',
    colors: [entry(C.wht, 1)],
    pickBackground(_scale, _rnd) { return C.bgNws; },
  },

  partyTime: {
    key: 'partyTime', name: 'Party Time',
    colors: [], // unused — all color picked via pickColorFn
    pickColorFn(rnd) {
      // Original pG: Gaussian around H=350°, S=65%, B=85% in HSB → HSL
      const hDeg = ((gssn(rnd, 350, 30) % 360) + 360) % 360;
      const sPct = Math.max(40, Math.min(95, gssn(rnd, 65, 8)));
      const bPct = Math.max(60, Math.min(100, gssn(rnd, 85, 5)));
      return hsb(hDeg, sPct, bPct);
    },
    pickBackground(_scale, _rnd) { return hsb(225, 70, 20); },
  },

  darkLifestyle: {
    key: 'darkLifestyle', name: 'Dark Lifestyle',
    colors: [
      entry(hsb(0, 0, 13), 20), entry(hsb(0, 0, 16), 48),
      entry(hsb(0, 0, 19), 20), entry(hsb(0, 0, 22), 10),
      entry(hsb(0, 0, 25),  2),
    ],
    pickBackground(_scale, _rnd) { return C.blk; },
  },

  luxeDerived: {
    key: 'luxeDerived', name: 'Luxe-Derived',
    // Palette is dynamically built — see buildLuxeDerivedPalette().
    // This entry is a placeholder; the engine calls buildLuxeDerivedPalette()
    // when paletteKey === 'luxeDerived'.
    colors: [],
    pickBackground(scale, rnd) {
      const luxe = FIDENZA_PALETTES['luxe'];
      return luxe ? luxe.pickBackground(scale, rnd) : [0, 0, 0.1];
    },
  },
};

// ─── Luxe-derived dynamic palette ────────────────────────────────────────────
//
// Original makeLxD(): picks 2 distinct anchor colours from the luxe palette,
// then builds a weighted list dominated by those 2 with trace amounts of others.

export function buildLuxeDerivedPalette(rnd: () => number): FidenzaPalette {
  const luxe = FIDENZA_PALETTES['luxe'] ?? FIDENZA_PALETTES['rad'];
  if (!luxe) throw new Error('Fidenza luxe palette not initialised');
  const c1 = wc(luxe.colors, rnd);
  let c2 = wc(luxe.colors, rnd);
  for (let i = 0; i < 20 && hslNear(c1, c2); i++) c2 = wc(luxe.colors, rnd);

  const colors: FidenzaPaletteEntry[] = [
    entry(c1, 60), entry(c2, 12),
  ];
  const trailWeights = [0.1, 0.05, 0.03, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01];
  for (const w of trailWeights) {
    colors.push(entry(wc(luxe.colors, rnd), Math.round(w * 100)));
  }

  return {
    key: 'luxeDerived',
    name: 'Luxe-Derived',
    colors,
    pickBackground: luxe.pickBackground.bind(luxe),
  };
}

// ─── Palette lookup ───────────────────────────────────────────────────────────

/** Map from engine paletteKey strings to FidenzaPalette. */
const KEY_MAP: Record<string, string> = {
  luxe: 'luxe', rad: 'rad', golfSocks: 'golfSocks',
  politique: 'politique', am: 'am', rose: 'rose',
  baked: 'baked', whiteMono: 'whiteMono', black: 'black',
  partyTime: 'partyTime', cool: 'cool', whiteOnCream: 'whiteOnCream',
  luxeDerived: 'luxeDerived', darkLifestyle: 'darkLifestyle',
  // legacy core/palettes.ts keys that may appear in serialised params
  gS: 'golfSocks', bkd: 'baked', pltq: 'politique',
  wM: 'whiteMono', AM: 'am', blk: 'black',
  wOC: 'whiteOnCream', pG: 'partyTime', dL: 'darkLifestyle',
};

export function getFidenzaPalette(key: string): FidenzaPalette {
  const mapped = KEY_MAP[key] ?? key;
  const found = FIDENZA_PALETTES[mapped] ?? FIDENZA_PALETTES['luxe'];
  if (!found) throw new Error(`Fidenza palette not found: ${key}`);
  return found;
}
