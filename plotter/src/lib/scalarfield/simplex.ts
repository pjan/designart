import { normalizeSeed } from '$lib/random';

// ─── OpenSimplex2-style 2D/3D noise ──────────────────────────────────────────
//
// Based on the OpenSimplex2 algorithm by KdotJPG.
// Deterministic from seed, bounded output in [-1, 1].

// ─── Shared constants and helpers ─────────────────────────────────────────────

const PSIZE = 2048;
const PMASK = 2047;

function intAt(values: Int16Array, index: number): number {
  return values[index] ?? 0;
}

function floatAt(values: Float64Array, index: number): number {
  return values[index] ?? 0;
}

function buildPermutation(seed: number): Int16Array {
  const perm = new Int16Array(PSIZE);
  const source = new Int16Array(PSIZE);
  for (let i = 0; i < PSIZE; i++) source[i] = i;

  // Seed-based shuffle using a simple LCG (32-bit)
  let s = seed >>> 0;
  for (let i = PSIZE - 1; i >= 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) | 0;
    s = s >>> 0;
    let r = (s + 31) % (i + 1);
    if (r < 0) r += i + 1;
    perm[i] = intAt(source, r);
    source[r] = intAt(source, i);
  }

  return perm;
}

// ─── 2D Simplex (OpenSimplex2-style) ──────────────────────────────────────────

// 2D gradients (8 directions on a unit circle approximation)
const GRAD2_X = new Float64Array([1, -1, 1, -1, Math.SQRT2 / 2, -Math.SQRT2 / 2, Math.SQRT2 / 2, -Math.SQRT2 / 2]);
const GRAD2_Y = new Float64Array([Math.SQRT2 / 2, Math.SQRT2 / 2, -Math.SQRT2 / 2, -Math.SQRT2 / 2, 1, 1, -1, -1]);
const N_GRAD2 = 8;

// Skew and unskew constants for 2D simplex
const F2 = (Math.sqrt(3) - 1) / 2;
const G2 = (3 - Math.sqrt(3)) / 6;

function grad2(perm: Int16Array, ix: number, iy: number, dx: number, dy: number): number {
  let attn = 0.5 - dx * dx - dy * dy;
  if (attn <= 0) return 0;
  const idx = intAt(perm, (intAt(perm, ix & PMASK) + iy) & PMASK) % N_GRAD2;
  attn *= attn;
  return attn * attn * (floatAt(GRAD2_X, idx) * dx + floatAt(GRAD2_Y, idx) * dy);
}

/**
 * Create a deterministic 2D simplex noise function.
 *
 * Returns values in approximately [-1, 1].
 * Uses OpenSimplex2-style algorithm with triangular simplex grid.
 */
export function createSimplexNoise2D(seed: string | number): (x: number, y: number) => number {
  const numSeed = typeof seed === 'string' ? normalizeSeed(seed) : seed >>> 0;
  const perm = buildPermutation(numSeed);

  return (x: number, y: number): number => {
    // Skew input space to determine which simplex cell we're in
    const s = (x + y) * F2;
    const i = Math.floor(x + s);
    const j = Math.floor(y + s);

    // Unskew back to (x,y) space
    const t = (i + j) * G2;
    const X0 = i - t;
    const Y0 = j - t;
    const x0 = x - X0;
    const y0 = y - Y0;

    // Determine which simplex we're in
    let i1: number, j1: number;
    if (x0 > y0) {
      i1 = 1; j1 = 0; // lower triangle
    } else {
      i1 = 0; j1 = 1; // upper triangle
    }

    const x1 = x0 - i1 + G2;
    const y1 = y0 - j1 + G2;
    const x2 = x0 - 1 + 2 * G2;
    const y2 = y0 - 1 + 2 * G2;

    let value = 0;
    value += grad2(perm, i, j, x0, y0);
    value += grad2(perm, i + i1, j + j1, x1, y1);
    value += grad2(perm, i + 1, j + 1, x2, y2);

    // Scale to approximately [-1, 1]
    return value * 70;
  };
}

// ─── 3D Simplex (OpenSimplex2-style) ──────────────────────────────────────────

// 3D gradients (12 directions)
const GRAD3 = [
  [1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0],
  [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1],
  [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1],
] as const;
const N_GRAD3 = 12;

// Skew and unskew constants for 3D simplex
const F3 = 1 / 3;
const G3 = 1 / 6;

function grad3(
  perm: Int16Array,
  ix: number,
  iy: number,
  iz: number,
  dx: number,
  dy: number,
  dz: number,
): number {
  let attn = 0.6 - dx * dx - dy * dy - dz * dz;
  if (attn <= 0) return 0;
  const idx = intAt(
    perm,
    (intAt(perm, (intAt(perm, ix & PMASK) + iy) & PMASK) + iz) & PMASK,
  ) % N_GRAD3;
  const g = GRAD3[idx] ?? [0, 0, 0];
  attn *= attn;
  return attn * attn * (g[0] * dx + g[1] * dy + g[2] * dz);
}

/**
 * Create a deterministic 3D simplex noise function.
 *
 * Returns values in approximately [-1, 1].
 * Uses OpenSimplex2-style algorithm with tetrahedral simplex grid.
 */
export function createSimplexNoise3D(seed: string | number): (x: number, y: number, z: number) => number {
  const numSeed = typeof seed === 'string' ? normalizeSeed(seed) : seed >>> 0;
  const perm = buildPermutation(numSeed);

  return (x: number, y: number, z: number): number => {
    // Skew the input space
    const s = (x + y + z) * F3;
    const i = Math.floor(x + s);
    const j = Math.floor(y + s);
    const k = Math.floor(z + s);

    // Unskew
    const t = (i + j + k) * G3;
    const X0 = i - t;
    const Y0 = j - t;
    const Z0 = k - t;
    const x0 = x - X0;
    const y0 = y - Y0;
    const z0 = z - Z0;

    // Determine which simplex we're in (6 possible tetrahedra)
    let i1: number, j1: number, k1: number;
    let i2: number, j2: number, k2: number;

    if (x0 >= y0) {
      if (y0 >= z0) {
        i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0;
      } else if (x0 >= z0) {
        i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1;
      } else {
        i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1;
      }
    } else {
      if (y0 < z0) {
        i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1;
      } else if (x0 < z0) {
        i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1;
      } else {
        i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0;
      }
    }

    const x1 = x0 - i1 + G3;
    const y1 = y0 - j1 + G3;
    const z1 = z0 - k1 + G3;
    const x2 = x0 - i2 + 2 * G3;
    const y2 = y0 - j2 + 2 * G3;
    const z2 = z0 - k2 + 2 * G3;
    const x3 = x0 - 1 + 3 * G3;
    const y3 = y0 - 1 + 3 * G3;
    const z3 = z0 - 1 + 3 * G3;

    let value = 0;
    value += grad3(perm, i, j, k, x0, y0, z0);
    value += grad3(perm, i + i1, j + j1, k + k1, x1, y1, z1);
    value += grad3(perm, i + i2, j + j2, k + k2, x2, y2, z2);
    value += grad3(perm, i + 1, j + 1, k + 1, x3, y3, z3);

    // Scale to approximately [-1, 1]
    return value * 32;
  };
}
