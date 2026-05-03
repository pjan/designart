// ═══════════════════════════════════════════════════════════════════════
// FIDENZA — Faithful Re-implementation
// Based on reverse engineering of the original on-chain generator by Tyler Hobbs
// See FIDENZA_ALGORITHM.md for full documentation
// ═══════════════════════════════════════════════════════════════════════
//
// Usage: load this file instead of sketch.js.
// Set tokenData.hash to a 66-char hex string ("0x" + 64 hex chars) to reproduce
// a specific piece, or leave as null to use a numeric seed.
//
// Notable differences from the original preserved here intentionally:
//   - adjFlw2 bug (assignment vs comparison in turbulence radius) — preserved
//   - Nearest-neighbor field lookup (not bilinear) — preserved
//   - Forward-only curve growth — preserved
// ═══════════════════════════════════════════════════════════════════════

// --- Token input ---
// Set hash to reproduce a specific piece, or set numericSeed for easy exploration
const tokenData = {
  hash: null, // e.g. "0x55ac31f9c24900b80a8e6c3e87c7eb5b..." (66 chars)
  numericSeed: 135234, // used when hash is null
};

// ─────────────────────────────────────────────
// SECTION 1: PRNG — Custom MWC + MurmurHash2
// ─────────────────────────────────────────────

const _mwc = (() => {
  const eps = Math.pow(2, -32);
  const m = [32557, 19605, 62509, 22609];
  const a = [33103, 63335, 31614, 5125];
  const state = new Uint16Array(4);
  const dv = new DataView(state.buffer);
  let _nG = null; // Box-Muller cache

  function hash32(bytes, seed) {
    let h = seed ^ bytes.length;
    for (let i = 0; i < bytes.length; i++) {
      let k = bytes[i];
      k = Math.imul(k, 0x5bd1e995);
      k ^= k >>> 24;
      k = Math.imul(k, 0x5bd1e995);
      h = Math.imul(h, 0x5bd1e995);
      h ^= k;
    }
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995);
    h ^= h >>> 15;
    return h >>> 0;
  }

  function setSeed(hashStr) {
    _nG = null;
    const bytes = [];
    for (let i = 2; i < hashStr.length; i += 2)
      bytes.push(parseInt(hashStr.slice(i, i + 2), 16));
    dv.setUint32(0, hash32(bytes, 1690382925));
    dv.setUint32(4, hash32(bytes, 72970470));
  }

  function setSeedNumeric(n) {
    // Fallback: seed from a simple integer via two MurmurHash2 passes
    _nG = null;
    const bytes = [];
    let v = n >>> 0;
    for (let i = 0; i < 4; i++) {
      bytes.push(v & 0xff);
      v >>>= 8;
    }
    dv.setUint32(0, hash32(bytes, 1690382925));
    dv.setUint32(4, hash32(bytes, 72970470));
  }

  function rnd() {
    const [s0, s1, s2, s3] = [state[0], state[1], state[2], state[3]];
    const f = 0 | (a[0] + m[0] * s0);
    const g = 0 | (a[1] + m[0] * s1 + (m[1] * s0 + (f >>> 16)));
    const h = 0 | (a[2] + m[0] * s2 + m[1] * s1 + (m[2] * s0 + (g >>> 16)));
    state[0] = f;
    state[1] = g;
    state[2] = h;
    state[3] =
      a[3] + m[0] * s3 + (m[1] * s2 + m[2] * s1) + (m[3] * s0 + (h >>> 16));
    const i = (s3 << 21) + (((s3 >> 2) ^ s2) << 5) + (((s2 >> 2) ^ s1) >> 11);
    return eps * (((i >>> (s3 >> 11)) | (i << (31 & -(s3 >> 11)))) >>> 0);
  }

  const rng = (lo, hi) => lo + rnd() * (hi - lo);

  function wc(pairs) {
    let total = 0;
    for (let i = 1; i < pairs.length; i += 2) total += pairs[i];
    let r = rnd() * total;
    for (let i = 0; i < pairs.length; i += 2) {
      r -= pairs[i + 1];
      if (r <= 0) return pairs[i];
    }
    return pairs[pairs.length - 2];
  }

  function gssn(mean, std) {
    if (_nG !== null) {
      const v = _nG;
      _nG = null;
      return mean + v * std;
    }
    const u1 = rnd(),
      u2 = rnd();
    const mag = std * Math.sqrt(-2 * Math.log(u1));
    _nG = mag * Math.cos(2 * Math.PI * u2);
    return mean + mag * Math.sin(2 * Math.PI * u2);
  }

  const od = (p) => rnd() <= p;

  function shffl(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  return { setSeed, setSeedNumeric, rnd, rng, wc, gssn, od, shffl };
})();

// Expose helpers
const { rnd, rng, wc, gssn, od, shffl } = _mwc;

// ─────────────────────────────────────────────
// SECTION 2: Design Space
// ─────────────────────────────────────────────

// Design space: 2000 × 2400 (portrait 5:6)
const DW = 2000,
  DH = 2400;
const w = (f) => f * DW; // w(0.5) = 1000 design units
const h = (f) => f * DH; // h(0.5) = 1200 design units
const pi = (f) => f * Math.PI * 2; // pi(0.5) = π

let WR = 1; // render ratio (design units → screen pixels)

// ─────────────────────────────────────────────
// SECTION 3: Color Palettes (HSB arrays)
// ─────────────────────────────────────────────
// Colors stored as [H, S, B] (360/100/100 scale) for native HSB drawing
// Converted to JS arrays for use as reference-equal identities (palette anti-bg check)

const C = {
  wht: [40, 2, 98],
  dRed: [358, 64, 86],
  red: [358, 80, 82],
  orng: [25, 78, 90],
  pOrng: [25, 68, 93],
  pYllw: [43, 60, 99],
  yllw: [43, 90, 99],
  pnk: [11, 35, 97],
  pPnk: [12, 18, 97],
  xGrn: [125, 55, 55],
  grn: [170, 75, 65],
  pGrn: [170, 35, 80],
  ppGrn: [160, 15, 85],
  pppGrn: [160, 10, 90],
  ppYGrn: [125, 12, 90],
  ppBlue: [200, 15, 90],
  pBlue: [200, 35, 75],
  blue: [210, 65, 55],
  dBlue: [220, 65, 35],
  ddBlue: [225, 65, 20],
  bgDBlue: [225, 60, 25],
  paleInd: [220, 35, 75],
  lavndr: [260, 14, 88],
  pBrwn: [28, 42, 39],
  brwn: [25, 45, 33],
  dBrwn: [25, 45, 23],
  ddBrwn: [25, 45, 13],
  nwsprnt: [40, 12, 88],
  bgNws: [40, 8, 92],
  blk: [0, 0, 10],
};

// Palette functions: return a function() that picks a color using wc()
const PALETTE_FNS = {
  luxe: () =>
    wc([
      C.dRed,
      5,
      C.red,
      3,
      C.nwsprnt,
      12,
      C.orng,
      2,
      C.pYllw,
      6,
      C.yllw,
      6,
      C.pnk,
      3,
      C.grn,
      4,
      C.ppGrn,
      18,
      C.ddBlue,
      2,
      C.dBlue,
      5,
      C.blue,
      5,
      C.pBlue,
      3,
      C.brwn,
      17,
      C.dBrwn,
      9,
      C.ddBrwn,
      3,
    ]),
  gS: () =>
    wc([
      C.bgNws,
      41,
      [210, 72, 45],
      15,
      [210, 72, 30],
      5,
      [0, 40, 95],
      7,
      [6, 20, 95],
      5,
      [130, 50, 30],
      20,
      [32, 30, 99],
      4,
      [32, 30, 30],
      3,
    ]),
  rad: () =>
    wc([
      C.wht,
      60,
      C.dRed,
      5,
      C.red,
      2,
      C.nwsprnt,
      5,
      C.orng,
      5,
      C.pYllw,
      5,
      C.yllw,
      3,
      C.ppGrn,
      1,
      C.blue,
      1,
      C.pBlue,
      4,
      C.brwn,
      9,
    ]),
  bkd: () =>
    wc([C.wht, 20, C.pnk, 5, C.pPnk, 10, C.xGrn, 50, C.ppYGrn, 10, C.pBrwn, 5]),
  pltq: () => wc([C.wht, 58, C.dRed, 2, C.pYllw, 20, C.pnk, 15, C.blue, 5]),
  wM: () => C.wht,
  AM: () =>
    wc([
      [260, 20, 20],
      77,
      [240, 30, 35],
      3,
      [300, 10, 50],
      5,
      [180, 20, 30],
      6,
      [130, 20, 70],
      5,
      [5, 10, 80],
      2,
      [5, 40, 90],
      1,
      [40, 25, 90],
      1,
    ]),
  rose: () =>
    wc([
      [150, 8, 40],
      50,
      [160, 12, 25],
      5,
      [350, 60, 90],
      5,
      [350, 45, 80],
      5,
      [350, 80, 70],
      5,
      [6, 16, 100],
      20,
      [15, 26, 97],
      10,
    ]),
  blk: () => wc([C.bgNws, 15, C.blk, 85]),
  cool: () =>
    wc([
      C.nwsprnt,
      13,
      C.pYllw,
      1,
      C.lavndr,
      3,
      C.grn,
      10,
      C.pppGrn,
      4,
      C.ppGrn,
      4,
      C.ddBlue,
      11,
      C.dBlue,
      15,
      C.blue,
      25,
      C.pBlue,
      10,
      C.brwn,
      1,
      C.dBrwn,
      4,
      C.ddBrwn,
      2,
    ]),
  wOC: () => C.wht,
  pG: () => {
    const [h0] = [gssn(350, 30)];
    return [((h0 % 360) + 360) % 360, gssn(65, 8), gssn(85, 5)];
  },
  dL: () =>
    wc([
      [0, 0, 13],
      20,
      [0, 0, 16],
      48,
      [0, 0, 19],
      20,
      [0, 0, 22],
      10,
      [0, 0, 25],
      2,
    ]),
  lD: null, // dynamically built per-token (see makeLxD)
};

// Background color per palette, conditioned on V
function pickBackground(paletteKey, V) {
  if (paletteKey === "luxe" || paletteKey === "lD") {
    if (V >= V6)
      return wc([
        C.ddBlue,
        0.19,
        C.bgNws,
        0.3,
        C.ppGrn,
        0.15,
        C.pBlue,
        0.05,
        C.pnk,
        0.1,
        C.blue,
        0.1,
        C.grn,
        0.05,
        C.dRed,
        0.05,
        C.pYllw,
        0.01,
      ]);
    if (V >= V4)
      return wc([
        C.bgNws,
        0.6,
        C.pBlue,
        0.15,
        C.pppGrn,
        0.1,
        C.pPnk,
        0.1,
        C.bgDBlue,
        0.05,
      ]);
    return wc([C.bgNws, 0.9, C.bgDBlue, 0.07, C.pppGrn, 0.03]);
  }
  if (paletteKey === "gS") return [130, 20, 50];
  if (paletteKey === "rad") return C.nwsprnt;
  if (paletteKey === "bkd") return C.nwsprnt;
  if (paletteKey === "pltq") return C.nwsprnt;
  if (paletteKey === "wM")
    return wc([
      C.dRed,
      10,
      C.red,
      10,
      C.nwsprnt,
      1,
      C.orng,
      10,
      C.pYllw,
      4,
      C.yllw,
      5,
      C.pnk,
      10,
      C.grn,
      10,
      C.ddBlue,
      10,
      C.dBlue,
      10,
      C.blue,
      10,
      C.dBrwn,
      2,
      C.ddBrwn,
      2,
      C.blk,
      9,
    ]);
  if (paletteKey === "AM") return [260, 30, 30];
  if (paletteKey === "rose") return [150, 8, 30];
  if (paletteKey === "blk") return C.blk;
  if (paletteKey === "cool") return C.nwsprnt;
  if (paletteKey === "wOC") return C.bgNws;
  if (paletteKey === "pG") return [225, 70, 20];
  if (paletteKey === "dL") return [0, 0, 10];
  return C.bgNws;
}

// LuxeD: dynamically built palette emphasising 2 anchor colors from Luxe
function makeLxD() {
  const pcLx = PALETTE_FNS.luxe;
  const c1 = pcLx();
  let c2;
  do {
    c2 = pcLx();
  } while (c2 === c1);
  const colors = [c1, 0.6, c2, 0.12];
  for (let i = 2; i < 15; i++) {
    const w = [
      0.1, 0.05, 0.03, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01, 0.01,
      0.01,
    ][i - 2];
    colors.push(pcLx(), w);
  }
  return () => wc(colors);
}

// ─────────────────────────────────────────────
// SECTION 4: V Levels (Scale / Density)
// ─────────────────────────────────────────────

const V1 = 1,
  V2 = 2,
  V3 = 3,
  V4 = 4,
  V5 = 5,
  V6 = 6,
  V7 = 7;
const Z = [2, 5, 10, 20, 40, 80, 160, 320]; // z0..z7 in design units

function widthFn(V) {
  switch (V) {
    case V1:
      return Z[1];
    case V2:
      return wc([Z[0], 0.15, Z[1], 0.25, Z[2], 0.35, Z[3], 0.2, Z[4], 0.05]);
    case V3:
      return wc([
        Z[1],
        0.1,
        Z[2],
        0.2,
        Z[3],
        0.2,
        Z[4],
        0.3,
        Z[5],
        0.12,
        Z[6],
        0.08,
      ]);
    case V4:
      return Z[4];
    case V5:
      return wc([
        Z[1],
        0.01,
        Z[2],
        0.03,
        Z[3],
        0.07,
        Z[4],
        0.24,
        Z[5],
        0.33,
        Z[6],
        0.25,
        Z[7],
        0.07,
      ]);
    case V6:
      return wc([Z[3], 0.05, Z[4], 0.2, Z[5], 0.35, Z[6], 0.3, Z[7], 0.1]);
    case V7:
      return wc([Z[5], 0.2, Z[6], 0.5, Z[7], 0.3]);
    default:
      return Z[4];
  }
}

// Gaussian curve count, clamped to min 5
function curveCount(V) {
  let l;
  switch (V) {
    case V1:
      l = gssn(10, 10);
      break;
    case V2:
      l = gssn(40, 30);
      break;
    case V3:
      l = gssn(90, 50);
      break;
    case V4:
      l = 150;
      break;
    case V5:
      l = gssn(150, 50);
      break;
    case V6:
      l = gssn(200, 50);
      break;
    case V7:
      l = gssn(200, 50);
      break;
    default:
      l = 100;
  }
  return Math.max(5, Math.round(Math.abs(l)));
}

// Display half-width (slightly narrower than collision margin)
function displayHW(margin) {
  // Approximated from original: display slightly narrower than margin
  return margin * 0.47 - 0.2;
}

// ─────────────────────────────────────────────
// SECTION 5: Flow Field
// ─────────────────────────────────────────────

// Grid parameters
const FLD_SPC = 10; // design units per cell
const FLD_LX = -500,
  FLD_RX = 2500;
const FLD_TY = -600,
  FLD_BY = 3000;
const FLD_COLS = (FLD_RX - FLD_LX) / FLD_SPC; // 300
const FLD_ROWS = (FLD_BY - FLD_TY) / FLD_SPC; // 360

let field; // field[col][row] = angle in radians

function initField(baseAngle) {
  field = new Array(FLD_COLS);
  for (let c = 0; c < FLD_COLS; c++) {
    field[c] = new Float32Array(FLD_ROWS).fill(baseAngle);
  }
}

function initFieldSpiral() {
  field = new Array(FLD_COLS);
  const cx = w(0.5),
    cy = h(0.4);
  for (let c = 0; c < FLD_COLS; c++) {
    field[c] = new Float32Array(FLD_ROWS);
    for (let r = 0; r < FLD_ROWS; r++) {
      const x = FLD_LX + c * FLD_SPC;
      const y = FLD_TY + r * FLD_SPC;
      const a = Math.atan2(cy - y, cx - x) - Math.PI / 2;
      const d = Math.hypot(x - cx, y - cy);
      const remap = (d / w(1.5)) * Math.PI;
      field[c][r] = a + remap;
    }
  }
}

// Type A: radial falloff blob
function adjFlw(cx, cy, delta, radius) {
  const c0 = Math.max(0, Math.floor((cx - radius - FLD_LX) / FLD_SPC));
  const c1 = Math.min(
    FLD_COLS - 1,
    Math.ceil((cx + radius - FLD_LX) / FLD_SPC),
  );
  const r0 = Math.max(0, Math.floor((cy - radius - FLD_TY) / FLD_SPC));
  const r1 = Math.min(
    FLD_ROWS - 1,
    Math.ceil((cy + radius - FLD_TY) / FLD_SPC),
  );
  for (let c = c0; c <= c1; c++) {
    for (let r = r0; r <= r1; r++) {
      const x = FLD_LX + c * FLD_SPC;
      const y = FLD_TY + r * FLD_SPC;
      const d = Math.hypot(x - cx, y - cy);
      if (d < radius) {
        field[c][r] += delta * (1 - d / radius);
      }
    }
  }
}

// Type B: swirl turbulence
function adjFlw2(cx, cy, clockwise, maxDist) {
  const sign = clockwise ? pi(0.025) : -pi(0.025);
  const c0 = Math.max(0, Math.floor((cx - maxDist - FLD_LX) / FLD_SPC));
  const c1 = Math.min(
    FLD_COLS - 1,
    Math.ceil((cx + maxDist - FLD_LX) / FLD_SPC),
  );
  const r0 = Math.max(0, Math.floor((cy - maxDist - FLD_TY) / FLD_SPC));
  const r1 = Math.min(
    FLD_ROWS - 1,
    Math.ceil((cy + maxDist - FLD_TY) / FLD_SPC),
  );
  for (let c = c0; c <= c1; c++) {
    for (let r = r0; r <= r1; r++) {
      const x = FLD_LX + c * FLD_SPC;
      const y = FLD_TY + r * FLD_SPC;
      const d = Math.hypot(x - cx, y - cy);
      if (d < maxDist) {
        field[c][r] += sign * Math.sqrt(d / maxDist);
      }
    }
  }
}

function applyTurbulence(turbulence) {
  let count, sigma;
  switch (turbulence) {
    case "none":
      return;
    case "low":
      count = 15;
      sigma = pi(0.1);
      break;
    case "med":
      count = 28;
      sigma = pi(0.25);
      break;
    case "high":
      count = 45;
      sigma = pi(0.45);
      break;
    default:
      return;
  }

  for (let i = 0; i < count; i++) {
    const cx = rng(-w(0.1), w(1.1));
    const cy = rng(-h(0.1), h(1.1));

    if (od(0.7)) {
      // Type A: radial falloff
      const delta = gssn(0, sigma);
      const radius = Math.max(w(0.1), Math.abs(gssn(w(0.35), w(0.15))));
      adjFlw(cx, cy, delta, radius);
    } else {
      // Type B: swirl (preserving original bug: "med" and "high" use same radius)
      const clockwise = od(0.5);
      const maxDist = turbulence === "low" ? w(0.25) : w(0.18); // bug preserved
      adjFlw2(cx, cy, clockwise, maxDist);
    }
  }
}

function fieldAngle(x, y) {
  const col = Math.max(
    0,
    Math.min(FLD_COLS - 1, Math.floor((x - FLD_LX) / FLD_SPC)),
  );
  const row = Math.max(
    0,
    Math.min(FLD_ROWS - 1, Math.floor((y - FLD_TY) / FLD_SPC)),
  );
  return field[col][row];
}

// ─────────────────────────────────────────────
// SECTION 6: Collision Detection
// ─────────────────────────────────────────────

// Spatial sector grid: 10×10 sectors over 0..2000, 0..2400
const SECT_COLS = 10,
  SECT_ROWS = 10;
const SECT_W = DW / SECT_COLS; // 200
const SECT_H = DH / SECT_ROWS; // 240
let sectorGrid; // sectorGrid[c][r] = array of [x, y, margin, curveId]

function initSectorGrid() {
  sectorGrid = new Array(SECT_COLS);
  for (let c = 0; c < SECT_COLS; c++) {
    sectorGrid[c] = new Array(SECT_ROWS);
    for (let r = 0; r < SECT_ROWS; r++) sectorGrid[c][r] = [];
  }
}

function registerPoint(x, y, margin, curveId) {
  const sc = Math.max(0, Math.min(SECT_COLS - 1, Math.floor(x / SECT_W)));
  const sr = Math.max(0, Math.min(SECT_ROWS - 1, Math.floor(y / SECT_H)));
  // Also register in adjacent sectors if near boundary
  const reach = margin;
  const c0 = Math.max(0, Math.floor((x - reach) / SECT_W));
  const c1 = Math.min(SECT_COLS - 1, Math.floor((x + reach) / SECT_W));
  const r0 = Math.max(0, Math.floor((y - reach) / SECT_H));
  const r1 = Math.min(SECT_ROWS - 1, Math.floor((y + reach) / SECT_H));
  const pt = [x, y, margin, curveId];
  for (let c = c0; c <= c1; c++)
    for (let r = r0; r <= r1; r++) sectorGrid[c][r].push(pt);
}

function collides(x, y, margin, curveId, spiral) {
  // Spiral center exclusion
  if (spiral && Math.hypot(x - w(0.5), y - h(0.4)) <= 1.3 * margin) return true;

  const c0 = Math.max(0, Math.floor((x - margin) / SECT_W));
  const c1 = Math.min(SECT_COLS - 1, Math.floor((x + margin) / SECT_W));
  const r0 = Math.max(0, Math.floor((y - margin) / SECT_H));
  const r1 = Math.min(SECT_ROWS - 1, Math.floor((y + margin) / SECT_H));

  for (let c = c0; c <= c1; c++) {
    for (let r = r0; r <= r1; r++) {
      for (const [px, py, pm, pid] of sectorGrid[c][r]) {
        if (pid !== curveId && Math.hypot(x - px, y - py) <= margin + pm)
          return true;
      }
    }
  }
  return false;
}

// ─────────────────────────────────────────────
// SECTION 7: Curve Generation
// ─────────────────────────────────────────────

const STEP_SIZE = w(0.007); // = 14 design units (fixed)

function buildSpawnPoints(V, density, spiral) {
  const xStep =
    density === "low" ? w(0.02) : density === "highAF" ? w(0.007) : w(0.01);
  const n = h(0.017); // ≈ 40.8 design units base line spacing
  const ySpacing =
    density === "highAF"
      ? n * 0.5
      : density === "med"
        ? n * 2.5
        : density === "low"
          ? n * 5
          : n;
  const q = density === "low" ? w(0.07) : w(0.03); // y-jitter sigma

  const yLines = [];
  for (let y = h(-0.1); y <= h(1.101); y += ySpacing) yLines.push(y);
  shffl(yLines);

  const pts = [];
  for (const yLine of yLines) {
    for (let x = w(-0.2); x < w(1.2); x += xStep) {
      const px = gssn(x, w(0.005));
      const py = gssn(yLine, q);
      if (spiral && Math.hypot(px - w(0.5), py - h(0.4)) < w(0.07)) continue;
      pts.push([px, py]);
    }
  }
  return shffl(pts);
}

function tracePoints(startX, startY, numSteps, quantize) {
  const pts = [[startX, startY]];
  let x = startX,
    y = startY;
  for (let i = 0; i < numSteps; i++) {
    let a = fieldAngle(x, y);
    if (quantize) a = Math.round(a / pi(0.2)) * pi(0.2);
    x += STEP_SIZE * Math.cos(a);
    y += STEP_SIZE * Math.sin(a);
    pts.push([x, y]);
  }
  return pts;
}

function generateCurves(
  spawnPoints,
  V,
  density,
  spiral,
  softShapes,
  superBlockMode,
  curveLen,
  sortByWidth,
) {
  const curves = [];
  let curveId = 0;

  // Bounds — canvas extent in design units
  const inset = w(-0.1); // -200: allow curves slightly beyond canvas
  const xMin = inset,
    xMax = w(1) - inset;
  const yMin = inset,
    yMax = h(1) - inset - w(0.015);

  const inBounds = (x, y) => x >= xMin && x <= xMax && y >= yMin && y <= yMax;

  for (const [sx, sy] of spawnPoints) {
    const margin = widthFn(V);
    const numSteps = Math.max(
      2,
      Math.round(Math.abs(gssn(curveLen, 0.25 * curveLen))),
    );
    const traced = tracePoints(sx, sy, numSteps, superBlockMode);

    // Minimum lookahead length
    const minSteps = Math.max(2, Math.floor(margin / w(0.001)));

    let seg = [];
    let u = 0;

    while (u < traced.length) {
      const [x, y] = traced[u];

      if (
        inBounds(x, y) &&
        (softShapes || !collides(x, y, margin, curveId, spiral))
      ) {
        if (seg.length === 0) {
          // Lookahead check
          let ok = true;
          for (let j = 1; j <= minSteps && u + j < traced.length; j++) {
            const [lx, ly] = traced[u + j];
            if (
              !inBounds(lx, ly) ||
              (!softShapes && collides(lx, ly, margin, curveId, spiral))
            ) {
              ok = false;
              break;
            }
          }
          if (ok) {
            for (let j = 0; j <= minSteps && u < traced.length; j++, u++) {
              const [px, py] = traced[u];
              registerPoint(px, py, margin, curveId);
              seg.push([px, py]);
            }
          } else {
            u++;
          }
        } else {
          registerPoint(x, y, margin, curveId);
          seg.push([x, y]);
          u++;
        }
      } else {
        if (seg.length >= 2) {
          curves.push({ points: seg.slice(), margin, curveId });
        }
        seg = [];
        u++;
      }
    }
    if (seg.length >= 2) {
      curves.push({ points: seg, margin, curveId });
    }
    curveId++;
  }

  if (sortByWidth) {
    curves.sort((a, b) => b.margin - a.margin);
  }
  return curves;
}

// ─────────────────────────────────────────────
// SECTION 8: Arc-Length Utilities
// ─────────────────────────────────────────────

function arcLen(polyline) {
  let len = 0;
  for (let i = 0; i < polyline.length - 1; i++) {
    len += Math.hypot(
      polyline[i + 1][0] - polyline[i][0],
      polyline[i + 1][1] - polyline[i][1],
    );
  }
  return len;
}

// Arc-length parameterized interpolation: t in [0,1]
function lerpCrv(poly, t, total) {
  let target = t * total;
  let acc = 0;
  for (let i = 0; i < poly.length - 1; i++) {
    const dx = poly[i + 1][0] - poly[i][0],
      dy = poly[i + 1][1] - poly[i][1];
    const segL = Math.hypot(dx, dy);
    if (acc + segL >= target) {
      const frac = (target - acc) / (segL || 1);
      return [poly[i][0] + dx * frac, poly[i][1] + dy * frac];
    }
    acc += segL;
  }
  return poly[poly.length - 1];
}

// ─────────────────────────────────────────────
// SECTION 9: Edge Construction
// ─────────────────────────────────────────────

// Normalize atan2 to [0, 2π) — matches original exactly
function ang(x1, y1, x2, y2) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  return a < 0 ? a + 2 * Math.PI : a;
}

function buildEdge(pts, hw, side) {
  const sign = side === "top" ? 1 : -1; // top = left perpendicular
  const edge = [];
  const n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const a = ang(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
    const perp = a + (sign * Math.PI) / 2;
    edge.push([
      pts[i][0] + Math.cos(perp) * hw,
      pts[i][1] + Math.sin(perp) * hw,
    ]);
  }
  // Extrapolate last point using last segment angle
  const aLast = ang(pts[n - 2][0], pts[n - 2][1], pts[n - 1][0], pts[n - 1][1]);
  const pLast = aLast + (sign * Math.PI) / 2;
  edge.push([
    pts[n - 1][0] + Math.cos(pLast) * hw,
    pts[n - 1][1] + Math.sin(pLast) * hw,
  ]);
  return edge;
}

// ─────────────────────────────────────────────
// SECTION 10: Rendering
// ─────────────────────────────────────────────

// Draw a single color segment on a curve (arc-length parameterized)
function drawSeg(
  col,
  topEdge,
  botEdge,
  tStart,
  tEnd,
  topLen,
  botLen,
  outlined,
) {
  fill(col[0], col[1], col[2]);
  if (outlined) {
    stroke(0, 0, 10);
    strokeWeight(w(0.001) * WR);
  } else {
    stroke(col[0], col[1], col[2]);
    strokeWeight(w(5e-4) * WR);
  }

  beginShape();
  // Walk top edge forward
  for (let t = tStart; t <= tEnd + 0.005; t += 0.01) {
    const tt = Math.min(t, tEnd);
    const [x, y] = lerpCrv(topEdge, tt, topLen);
    vertex(x * WR, y * WR);
  }
  // Walk bottom edge backward
  for (let t = tEnd; t >= tStart - 0.005; t -= 0.01) {
    const tt = Math.max(t, tStart);
    const [x, y] = lerpCrv(botEdge, tt, botLen);
    vertex(x * WR, y * WR);
  }
  endShape(CLOSE);
}

// Segment length distribution
function segLen(V) {
  const base = wc([
    w(0.002),
    0.15,
    w(0.004),
    0.4,
    w(0.008),
    0.3,
    w(0.016),
    0.15,
  ]);
  const scale = { [V1]: 0.5, [V2]: 0.75, [V5]: 1.25, [V7]: 2.5 }[V] || 1.0;
  return base * scale;
}

// Number of segments
function numSegs(f, monoChunk) {
  if (monoChunk) return 16;
  const n = wc([0, 0.2, 1, 0.1, 2, 0.15, 4, 0.4, 8, 0.12, 16, 0.03]);
  return Math.min(n, Math.floor(1 / (f || 1)));
}

function drawCurve(
  curve,
  paletteFn,
  bgColor,
  V,
  softShapes,
  monoChunk,
  outlined,
  superBlockMode,
) {
  const { points, margin } = curve;
  if (points.length < 2) return;

  const hw = displayHW(margin);
  const topEdge = buildEdge(points, hw, "top");
  const botEdge = buildEdge(points, hw, "bot");
  const topLen = arcLen(topEdge);
  const botLen = arcLen(botEdge);

  // 1. Draw solid fat polygon (base color = bgColor)
  fill(bgColor[0], bgColor[1], bgColor[2]);
  noStroke();
  beginShape();
  for (const [x, y] of topEdge) vertex(x * WR, y * WR);
  for (let i = botEdge.length - 1; i >= 0; i--)
    vertex(botEdge[i][0] * WR, botEdge[i][1] * WR);
  endShape(CLOSE);

  if (softShapes) {
    // Soft shapes: thin parallel strokes
    drawSoftShapes(topEdge, botEdge, topLen, botLen, paletteFn, margin);
    return;
  }

  // 2. Color segments — two passes (forward from start, backward from end)
  const sl = monoChunk ? 2 * hw : segLen(V);
  const f = sl / (topLen || 1);
  const fSnap = Math.floor(f * 10000) / 10000;
  const N = numSegs(fSnap, monoChunk);

  // Anti-same-as-bg color picker
  const pickColor = () => {
    let c = paletteFn();
    if (margin >= w(0.015) && !outlined) {
      while (c === bgColor) c = paletteFn();
    }
    return c;
  };

  // Forward pass: 0 → N*f
  for (let a = 0; a < N * fSnap + 0.001 - fSnap; a += fSnap) {
    drawSeg(
      pickColor(),
      topEdge,
      botEdge,
      a,
      Math.min(a + fSnap, 1),
      topLen,
      botLen,
      outlined,
    );
  }
  // Backward pass: 1-N*f → 1
  for (let a = 1 - N * fSnap; a < 1 + fSnap; a += fSnap) {
    let end = a + fSnap;
    if (end > 0.99 && end < 1.0) end = 1.0001;
    drawSeg(
      pickColor(),
      topEdge,
      botEdge,
      Math.max(a, 0),
      Math.min(end, 1),
      topLen,
      botLen,
      outlined,
    );
  }
}

function drawSoftShapes(topEdge, botEdge, topLen, botLen, paletteFn, margin) {
  const hw = displayHW(margin);
  const numLines = Math.floor(hw / w(4e-4));
  const noiseOff = rng(0, 10000);
  const col = paletteFn();

  stroke(col[0], col[1], col[2]);
  noFill();
  strokeWeight(w(0.001) * WR);

  for (let i = 0; i < numLines; i++) {
    const t = i / numLines;
    const spread = 0.013 * (1 - topLen / w(1));
    const tStart = gssn(2 * spread, spread);
    const tEnd = gssn(1 - 2 * spread, spread);

    beginShape();
    for (let a = tStart; a < tEnd; a += 0.01) {
      const nv = noise(4 * (a * (topLen / w(0.25))) + noiseOff, 1.5 * t);
      const tCross = t + 0.15 * (0.5 - nv);
      const [x1, y1] = lerpCrv(topEdge, a, topLen);
      const [x2, y2] = lerpCrv(botEdge, a, botLen);
      vertex(lerp(x1, x2, tCross) * WR, lerp(y1, y2, tCross) * WR);
    }
    endShape();
  }
}

// ─────────────────────────────────────────────
// SECTION 11: p5.js Setup / Draw
// ─────────────────────────────────────────────

let _traits;

function setup() {
  // Compute canvas dimensions (portrait 5:6, fit window)
  let ww, wh;
  if (windowHeight >= 1.2 * windowWidth) {
    ww = windowWidth;
    wh = 1.2 * windowWidth;
  } else {
    wh = windowHeight;
    ww = windowHeight / 1.2;
  }
  WR = ww / DW;

  const cnv = createCanvas(ww, wh);
  cnv.parent("canvas-container");
  colorMode(HSB, 360, 100, 100, 100);
  noiseSeed(0); // p5 noise used only for soft shapes

  // Initialize PRNG
  if (tokenData.hash) {
    _mwc.setSeed(tokenData.hash);
  } else {
    _mwc.setSeedNumeric(tokenData.numericSeed);
  }

  _generate();
}

function _generate() {
  // ── Draw all traits sequentially (order matters for PRNG consumption) ──

  const V = wc([
    V1,
    0.03,
    V2,
    0.01,
    V3,
    0.04,
    V5,
    0.18,
    V6,
    0.5,
    V7,
    0.04,
    V4,
    0.2,
  ]);

  let turbulence = wc(["none", 0.15, "low", 0.2, "med", 0.45, "high", 0.2]);
  if (V === V7) turbulence = wc(["none", 0.4, "low", 0.3, "med", 0.3]);

  const baseAngle = wc([
    pi(0.5),
    0.1,
    pi(0),
    0.1,
    pi(0.25),
    0.2,
    pi(0.75),
    0.2,
    pi(0.05),
    0.1,
    pi(0.95),
    0.1,
    pi(0.45),
    0.1,
    pi(0.55),
    0.1,
  ]);

  const paletteKey = wc([
    "luxe",
    0.55,
    "gS",
    0.1,
    "rad",
    0.09,
    "bkd",
    0.05,
    "pltq",
    0.05,
    "wM",
    0.04,
    "AM",
    0.03,
    "rose",
    0.02,
    "blk",
    0.02,
    "cool",
    0.01,
    "wOC",
    0.01,
    "pG",
    0.01,
    "dL",
    0.01,
    "lD",
    0.01,
  ]);

  const sortByW = V !== V7 && od(0.6);
  const spiral = od(0.04);
  const softShapes = od(0.15) && V > V1;
  const monoChunk = !softShapes && od(0.3);
  const noOutlinePal = ["wM", "blk", "dL", "pG", "wOC"].includes(paletteKey);
  const outlined = od(0.025) && !noOutlinePal;
  const superBlockMode = !outlined && od(0.025) && !noOutlinePal;

  // Build palette
  let paletteFn;
  if (paletteKey === "lD") {
    paletteFn = makeLxD();
  } else {
    paletteFn = PALETTE_FNS[paletteKey] || PALETTE_FNS.luxe;
  }
  const bgColor = pickBackground(paletteKey, V);

  // Density string from V
  const density =
    V === V7 || V === V1
      ? "highAF"
      : V === V6
        ? "high"
        : V === V2
          ? wc(["high", 0.6, "med", 0.35, "low", 0.05])
          : wc(["med", 0.7, "high", 0.2, "low", 0.1]);

  // Curve count (Gaussian, min 5)
  const numCurves = curveCount(V);

  // ── Build flow field ──
  if (spiral) {
    initFieldSpiral();
  } else {
    initField(baseAngle);
    applyTurbulence(turbulence);
  }

  // ── Generate curves ──
  initSectorGrid();
  const spawnPoints = buildSpawnPoints(V, density, spiral);
  // Limit spawn points to curveCount to avoid over-generation
  const limitedSpawns = spawnPoints.slice(
    0,
    Math.min(spawnPoints.length, numCurves * 20),
  );
  const curves = generateCurves(
    limitedSpawns,
    V,
    density,
    spiral,
    softShapes,
    superBlockMode,
    numCurves,
    sortByW,
  );

  // ── Render ──
  background(bgColor[0], bgColor[1], bgColor[2]);

  for (const curve of curves) {
    drawCurve(
      curve,
      paletteFn,
      bgColor,
      V,
      softShapes,
      monoChunk,
      outlined,
      superBlockMode,
    );
  }

  noLoop();
}

function windowResized() {
  let ww, wh;
  if (windowHeight >= 1.2 * windowWidth) {
    ww = windowWidth;
    wh = 1.2 * windowWidth;
  } else {
    wh = windowHeight;
    ww = windowHeight / 1.2;
  }
  WR = ww / DW;
  resizeCanvas(ww, wh);
  redraw();
}
