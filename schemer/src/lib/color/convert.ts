// Color space conversions: HSL, HSV, CIE Lab/LCH, and OKLCH format bridging.
// sRGB values are always [0,1] arrays unless noted otherwise.

// ============================================================================
// OKLCH format bridging (array ↔ object)
// ============================================================================

export interface OklchObj {
  l: number;
  c: number;
  h: number;
}
export interface HslObj {
  h: number;
  s: number;
  l: number;
}
export interface HsvObj {
  h: number;
  s: number;
  v: number;
}
export interface LabObj {
  L: number;
  a: number;
  b: number;
}
export interface LchObj {
  L: number;
  C: number;
  H: number;
}

/**
 * Convert OKLCH array [L, C, H] (as used by oklch.ts) to object {l, c, h}
 * (as used by ColorInput internal representation).
 */
export function oklchArrayToObj(arr: [number, number, number]): OklchObj {
  return { l: arr[0], c: arr[1], h: arr[2] };
}

/**
 * Convert OKLCH object {l, c, h} to array [L, C, H].
 */
export function oklchObjToArray(obj: OklchObj): [number, number, number] {
  return [obj.l, obj.c, obj.h];
}

// ============================================================================
// sRGB ↔ HSL
// ============================================================================

/**
 * Convert sRGB [0,1] to HSL.
 * Returns { h: 0-360, s: 0-100, l: 0-100 }
 */
export function srgbToHsl(rgb: [number, number, number]): HslObj {
  const [r, g, b] = rgb;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0,
    s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }

  return { h: h * 360, s: s * 100, l: l * 100 };
}

/**
 * Convert HSL { h: 0-360, s: 0-100, l: 0-100 } to sRGB [0,1].
 */
export function hslToSrgb({ h, s, l }: HslObj): [number, number, number] {
  h = h / 360;
  s = s / 100;
  l = l / 100;

  if (s === 0) return [l, l, l];

  const hue2rgb = (p: number, q: number, t: number): number => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;

  return [hue2rgb(p, q, h + 1 / 3), hue2rgb(p, q, h), hue2rgb(p, q, h - 1 / 3)];
}

// ============================================================================
// sRGB ↔ HSV
// ============================================================================

/**
 * Convert sRGB [0,1] to HSV.
 * Returns { h: 0-360, s: 0-100, v: 0-100 }
 */
export function srgbToHsv(rgb: [number, number, number]): HsvObj {
  const [r, g, b] = rgb;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  const s = max === 0 ? 0 : (d / max) * 100;
  const v = max * 100;

  if (d !== 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }

  return { h: h * 360, s, v };
}

/**
 * Convert HSV { h: 0-360, s: 0-100, v: 0-100 } to sRGB [0,1].
 */
export function hsvToSrgb({ h, s, v }: HsvObj): [number, number, number] {
  h = (h / 360) % 1;
  s = s / 100;
  v = v / 100;

  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);

  let r: number, g: number, b: number;
  switch (i % 6) {
    case 0:
      r = v;
      g = t;
      b = p;
      break;
    case 1:
      r = q;
      g = v;
      b = p;
      break;
    case 2:
      r = p;
      g = v;
      b = t;
      break;
    case 3:
      r = p;
      g = q;
      b = v;
      break;
    case 4:
      r = t;
      g = p;
      b = v;
      break;
    default:
      r = v;
      g = p;
      b = q;
      break;
  }

  return [r!, g!, b!];
}

// ============================================================================
// sRGB ↔ CIE XYZ (D65)
// ============================================================================

import { srgbToLinear, linearToSrgb, oklchToSrgb, srgbToHex, hexToOklch } from './oklch.js';
import { isInSrgbGamut } from './gamut.js';

const D65_X = 0.95047;
const D65_Y = 1.0;
const D65_Z = 1.08883;

/**
 * Linear sRGB to CIE XYZ (D65).
 */
export function linearRgbToXyz(lrgb: [number, number, number]): [number, number, number] {
  const [r, g, b] = lrgb;
  return [
    0.4124564 * r + 0.3575761 * g + 0.1804375 * b,
    0.2126729 * r + 0.7151522 * g + 0.072175 * b,
    0.0193339 * r + 0.119192 * g + 0.9503041 * b,
  ];
}

/**
 * CIE XYZ (D65) to linear sRGB.
 */
export function xyzToLinearRgb(xyz: [number, number, number]): [number, number, number] {
  const [x, y, z] = xyz;
  return [
    3.2404542 * x - 1.5371385 * y - 0.4985314 * z,
    -0.969266 * x + 1.8760108 * y + 0.041556 * z,
    0.0556434 * x - 0.2040259 * y + 1.0572252 * z,
  ];
}

// ============================================================================
// CIE XYZ ↔ CIE Lab
// ============================================================================

function labF(t: number): number {
  const delta = 6 / 29;
  return t > delta * delta * delta ? Math.cbrt(t) : t / (3 * delta * delta) + 4 / 29;
}

function labFInv(t: number): number {
  const delta = 6 / 29;
  return t > delta ? t * t * t : 3 * delta * delta * (t - 4 / 29);
}

/**
 * CIE XYZ (D65) to CIE Lab.
 * Returns { L: 0-100, a, b }
 */
export function xyzToLab(xyz: [number, number, number]): LabObj {
  const fx = labF(xyz[0] / D65_X);
  const fy = labF(xyz[1] / D65_Y);
  const fz = labF(xyz[2] / D65_Z);
  return {
    L: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz),
  };
}

/**
 * CIE Lab to CIE XYZ (D65).
 */
export function labToXyz({ L, a, b }: LabObj): [number, number, number] {
  const fy = (L + 16) / 116;
  const fx = a / 500 + fy;
  const fz = fy - b / 200;
  return [D65_X * labFInv(fx), D65_Y * labFInv(fy), D65_Z * labFInv(fz)];
}

// ============================================================================
// CIE Lab ↔ CIE LCH
// ============================================================================

/**
 * CIE Lab to CIE LCH.
 * Returns { L: 0-100, C: >=0, H: 0-360 }
 */
export function labToLch({ L, a, b }: LabObj): LchObj {
  const C = Math.sqrt(a * a + b * b);
  let H = Math.atan2(b, a) * (180 / Math.PI);
  if (H < 0) H += 360;
  return { L, C, H };
}

/**
 * CIE LCH to CIE Lab.
 */
export function lchToLab({ L, C, H }: LchObj): LabObj {
  const hRad = H * (Math.PI / 180);
  return { L, a: C * Math.cos(hRad), b: C * Math.sin(hRad) };
}

// ============================================================================
// Composed: sRGB ↔ CIE Lab
// ============================================================================

/**
 * sRGB [0,1] to CIE Lab { L: 0-100, a: ~-128..128, b: ~-128..128 }
 */
export function srgbToLab(rgb: [number, number, number]): LabObj {
  const lrgb = rgb.map(srgbToLinear) as [number, number, number];
  const xyz = linearRgbToXyz(lrgb);
  return xyzToLab(xyz);
}

/**
 * CIE Lab { L, a, b } to sRGB [0,1]
 */
export function labToSrgb({ L, a, b }: LabObj): [number, number, number] {
  const xyz = labToXyz({ L, a, b });
  const lrgb = xyzToLinearRgb(xyz);
  return lrgb.map(linearToSrgb) as [number, number, number];
}

// ============================================================================
// Composed: sRGB ↔ CIE LCH
// ============================================================================

/**
 * sRGB [0,1] to CIE LCH { L: 0-100, C, H: 0-360 }
 */
export function srgbToLch(rgb: [number, number, number]): LchObj {
  const lrgb = rgb.map(srgbToLinear) as [number, number, number];
  const xyz = linearRgbToXyz(lrgb);
  const lab = xyzToLab(xyz);
  return labToLch(lab);
}

/**
 * CIE LCH { L, C, H } to sRGB [0,1]
 */
export function lchToSrgb({ L, C, H }: LchObj): [number, number, number] {
  const lab = lchToLab({ L, C, H });
  const xyz = labToXyz(lab);
  const lrgb = xyzToLinearRgb(xyz);
  return lrgb.map(linearToSrgb) as [number, number, number];
}

// ============================================================================
// Universal CSS color parser (browser-only)
// ============================================================================

let _parseCtx: CanvasRenderingContext2D | null = null;

function getParseCtx(): CanvasRenderingContext2D {
  if (!_parseCtx) {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    _parseCtx = canvas.getContext('2d', { willReadFrequently: true })!;
  }
  return _parseCtx;
}

/**
 * Parse any valid CSS color string to a hex value.
 * Uses an offscreen canvas to let the browser handle all CSS color formats.
 * Browser-only — will not work in Node.js.
 *
 * @param input - Any CSS color string (hex, rgb, hsl, oklch, named, etc.)
 * @returns Hex string like '#ff6600', or null if invalid
 */
export function parseColorToHex(input: string): string | null {
  if (!input || typeof input !== 'string') return null;

  const str = input.trim();
  if (!str) return null;

  if (/^[0-9a-fA-F]{3}$/.test(str)) {
    const r = str[0],
      g = str[1],
      b = str[2];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(str)) {
    return `#${str}`.toLowerCase();
  }
  if (/^#[0-9a-fA-F]{3}$/.test(str)) {
    const r = str[1],
      g = str[2],
      b = str[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  if (/^#[0-9a-fA-F]{6}$/.test(str)) {
    return str.toLowerCase();
  }

  const ctx = getParseCtx();
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillStyle = str;
  const parsed = ctx.fillStyle;

  if (parsed === 'rgba(0, 0, 0, 0)' && str !== 'transparent' && str !== 'rgba(0,0,0,0)') {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = str;
    ctx.fillRect(0, 0, 1, 1);
    const pixel = ctx.getImageData(0, 0, 1, 1).data;
    if (pixel[3] === 0) {
      ctx.fillStyle = '#ff0000';
      ctx.fillStyle = str;
      if (ctx.fillStyle === '#ff0000') return null;
    }
  }

  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = str;
  ctx.fillRect(0, 0, 1, 1);
  const { data } = ctx.getImageData(0, 0, 1, 1);
  const r = data[0]!,
    g = data[1]!,
    b = data[2]!;

  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
}

// ============================================================================
// ColorInput utilities (OKLCH ↔ internal object, gradients, formatting)
// ============================================================================

export function hexToInternal(hex: string): OklchObj {
  return oklchArrayToObj(hexToOklch(hex));
}

export function internalToHex(color: OklchObj): string {
  const srgb = oklchToSrgb(oklchObjToArray(color)).map((v) => Math.max(0, Math.min(1, v))) as [
    number,
    number,
    number,
  ];
  return srgbToHex(srgb);
}

export function internalToSrgb(color: OklchObj): [number, number, number] {
  return oklchToSrgb(oklchObjToArray(color)).map((v) => Math.max(0, Math.min(1, v))) as [
    number,
    number,
    number,
  ];
}

export function gradientOklch(channel: 'l' | 'c' | 'h', l: number, c: number, h: number): string {
  const stops: string[] = [];
  const n = channel === 'h' ? 36 : 20;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    let sl = l,
      sc = c,
      sh = h;
    if (channel === 'l') sl = t;
    else if (channel === 'c') sc = t * 0.4;
    else if (channel === 'h') sh = t * 360;
    stops.push(isInSrgbGamut([sl, sc, sh]) ? `oklch(${sl * 100}% ${sc} ${sh})` : '#d4d3cd');
  }
  return `linear-gradient(to right, ${stops.join(', ')})`;
}

export function gradientRgb(channel: 'r' | 'g' | 'b', r: number, g: number, b: number): string {
  const stops: string[] = [];
  for (let i = 0; i <= 10; i++) {
    const v = Math.round((i / 10) * 255);
    const cr = channel === 'r' ? v : r;
    const cg = channel === 'g' ? v : g;
    const cb = channel === 'b' ? v : b;
    stops.push(`rgb(${cr},${cg},${cb})`);
  }
  return `linear-gradient(to right, ${stops.join(', ')})`;
}

export function gradientHsl(channel: 'h' | 's' | 'l', hsl: HslObj): string {
  const stops: string[] = [];
  const n = channel === 'h' ? 36 : 10;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    let hv = hsl.h,
      s = hsl.s,
      l = hsl.l;
    if (channel === 'h') hv = t * 360;
    else if (channel === 's') s = t * 100;
    else if (channel === 'l') l = t * 100;
    stops.push(`hsl(${hv}, ${s}%, ${l}%)`);
  }
  return `linear-gradient(to right, ${stops.join(', ')})`;
}

export function gradientLch(channel: 'L' | 'C' | 'H', lch: LchObj): string {
  const stops: string[] = [];
  const n = channel === 'H' ? 36 : 20;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    let L = lch.L,
      C = lch.C,
      H = lch.H;
    if (channel === 'L') L = t * 100;
    else if (channel === 'C') C = t * 150;
    else if (channel === 'H') H = t * 360;
    const rgb = lchToSrgb({ L, C, H });
    const inGamut = rgb.every((v) => v >= -0.001 && v <= 1.001);
    if (inGamut) {
      stops.push(
        srgbToHex(rgb.map((v) => Math.max(0, Math.min(1, v))) as [number, number, number]),
      );
    } else {
      stops.push('#d4d3cd');
    }
  }
  return `linear-gradient(to right, ${stops.join(', ')})`;
}

export function gradientLab(channel: 'L' | 'a' | 'b', lab: LabObj): string {
  const stops: string[] = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    let L = lab.L,
      a = lab.a,
      b = lab.b;
    if (channel === 'L') L = t * 100;
    else if (channel === 'a') a = -128 + t * 256;
    else if (channel === 'b') b = -128 + t * 256;
    const rgb = labToSrgb({ L, a, b });
    const inGamut = rgb.every((v) => v >= -0.001 && v <= 1.001);
    if (inGamut) {
      stops.push(
        srgbToHex(rgb.map((v) => Math.max(0, Math.min(1, v))) as [number, number, number]),
      );
    } else {
      stops.push('#d4d3cd');
    }
  }
  return `linear-gradient(to right, ${stops.join(', ')})`;
}

export function gradientHueStrip(): string {
  const stops: string[] = [];
  for (let i = 0; i <= 36; i++) stops.push(`hsl(${(i / 36) * 360}, 100%, 50%)`);
  return `linear-gradient(to right, ${stops.join(', ')})`;
}

export type ColorFormat = 'HEX' | 'OKLCH' | 'RGB' | 'HSL' | 'LCH' | 'LAB';

export function formatFooterText(
  format: ColorFormat,
  color: OklchObj,
  srgb: [number, number, number],
): string {
  if (format === 'HEX') return internalToHex(color);
  if (format === 'OKLCH')
    return `oklch(${(color.l * 100).toFixed(2)}% ${color.c.toFixed(4)} ${color.h.toFixed(2)})`;
  if (format === 'RGB') {
    const [r, g, b] = srgb.map((v) => Math.round(v * 255));
    return `rgb(${r}, ${g}, ${b})`;
  }
  if (format === 'HSL') {
    const hsl = srgbToHsl(srgb);
    return `hsl(${hsl.h.toFixed(1)}, ${hsl.s.toFixed(1)}%, ${hsl.l.toFixed(1)}%)`;
  }
  if (format === 'LCH') {
    const lch = srgbToLch(srgb);
    return `lch(${lch.L.toFixed(1)}% ${lch.C.toFixed(1)} ${lch.H.toFixed(1)})`;
  }
  if (format === 'LAB') {
    const lab = srgbToLab(srgb);
    return `lab(${lab.L.toFixed(1)}% ${lab.a.toFixed(1)} ${lab.b.toFixed(1)})`;
  }
  return internalToHex(color);
}

export interface PopoverPosition {
  left: number;
  top: number;
}

export function computePopoverPosition(
  anchorRect: DOMRect,
  viewportWidth: number,
  viewportHeight: number,
): PopoverPosition {
  let left = anchorRect.right + 8;
  let top = anchorRect.top;
  if (left + 280 > viewportWidth - 16) left = anchorRect.left - 288;
  top = Math.max(8, Math.min(top, viewportHeight - 420));
  return { left, top };
}
