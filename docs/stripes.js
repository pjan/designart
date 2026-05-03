// ═══════════════════════════════════════════════════════════════════════
// STRIPES
//
// Algorithm:
//   1. Build a Perlin-perturbed flow field.
//   2. Repeatedly pick random seed points; reject if too close to an
//      existing spine (prevents seed-point stacking, not body overlap).
//   3. From each seed, grow a spine in both directions following the
//      field. Each direction gets a random length share; growth stops at
//      max length or canvas exit, whichever comes first.
//   4. Width profile = bell envelope × divergence weight.
//      - Bell: rises from 0 at tip to peak at a random position along
//        the curve, then falls to 0 at the other tip — guaranteed single-
//        peak, no oscillation.
//      - Divergence: measured perpendicularly to the spine at each point;
//        heavily smoothed so the width responds to broad field dynamics,
//        not local noise jitter.
//   5. Render as filled polygon (left edge forward, right edge backward).
// ═══════════════════════════════════════════════════════════════════════

const tokenData = {
  hash: null, // "0x…" 66-char hex for a specific piece
  numericSeed: 42,
};

// ─────────────────────────────────────────────
// SECTION 1: PRNG — MWC + MurmurHash2
// ─────────────────────────────────────────────

const _mwc = (() => {
  const eps = Math.pow(2, -32);
  const m = [32557, 19605, 62509, 22609];
  const a = [33103, 63335, 31614, 5125];
  const state = new Uint16Array(4);
  const dv = new DataView(state.buffer);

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
    const bytes = [];
    for (let i = 2; i < hashStr.length; i += 2)
      bytes.push(parseInt(hashStr.slice(i, i + 2), 16));
    dv.setUint32(0, hash32(bytes, 1690382925));
    dv.setUint32(4, hash32(bytes, 72970470));
  }

  function setSeedNumeric(n) {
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
    const hh = 0 | (a[2] + m[0] * s2 + m[1] * s1 + (m[2] * s0 + (g >>> 16)));
    state[0] = f;
    state[1] = g;
    state[2] = hh;
    state[3] =
      a[3] + m[0] * s3 + (m[1] * s2 + m[2] * s1) + (m[3] * s0 + (hh >>> 16));
    const ix = (s3 << 21) + (((s3 >> 2) ^ s2) << 5) + (((s2 >> 2) ^ s1) >> 11);
    return eps * (((ix >>> (s3 >> 11)) | (ix << (31 & -(s3 >> 11)))) >>> 0);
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

  let _nG = null;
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

  return { setSeed, setSeedNumeric, rnd, rng, wc, gssn, od };
})();

const { rnd, rng, wc, gssn, od } = _mwc;

// ─────────────────────────────────────────────
// SECTION 2: Canvas constants
// ─────────────────────────────────────────────

const DW = 2000;
const DH = 2500;
let WR; // pixel scale: canvas_px / DW

// ─────────────────────────────────────────────
// SECTION 3: Flow field  (fidenza-style: flat base + blob/swirl turbulence)
// ─────────────────────────────────────────────

// Grid covers canvas + generous margin — same layout as fidenza field[col][row]
const FLD_SPC = 10;
const FLD_LX = -500,
  FLD_RX = DW + 500;
const FLD_TY = -600,
  FLD_BY = DH + 600;
const FLD_COLS = Math.round((FLD_RX - FLD_LX) / FLD_SPC);
const FLD_ROWS = Math.round((FLD_BY - FLD_TY) / FLD_SPC);
let field;

function buildFlowField(baseAngle, turbulence) {
  // 1. Flat base angle (fidenza initField)
  field = new Array(FLD_COLS);
  for (let c = 0; c < FLD_COLS; c++) {
    field[c] = new Float32Array(FLD_ROWS).fill(baseAngle);
  }

  // 2. Blob / swirl perturbations (fidenza applyTurbulence)
  let count, sigma;
  switch (turbulence) {
    case "low":
      count = 10;
      sigma = Math.PI * 0.02;
      break;
    case "med":
      count = 20;
      sigma = Math.PI * 0.1;
      break;
    case "high":
      count = 30;
      sigma = Math.PI * 0.2;
      break;
    default:
      return;
  }
  for (let i = 0; i < count; i++) {
    const cx = rng(-DW * 0.1, DW * 1.1);
    const cy = rng(-DH * 0.1, DH * 1.1);
    if (od(0.7)) {
      // Type A: radial angle delta (fidenza adjFlw)
      const delta = gssn(0, sigma);
      const radius = Math.max(DW * 0.1, Math.abs(gssn(DW * 0.35, DW * 0.15)));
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
          const x = FLD_LX + c * FLD_SPC,
            y = FLD_TY + r * FLD_SPC;
          const d = Math.hypot(x - cx, y - cy);
          if (d < radius) field[c][r] += delta * (1 - d / radius);
        }
      }
    } else {
      // Type B: swirl vortex (fidenza adjFlw2)
      const sign = od(0.5) ? Math.PI * 0.025 : -Math.PI * 0.025;
      const maxDist = turbulence === "low" ? DW * 0.25 : DW * 0.18;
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
          const x = FLD_LX + c * FLD_SPC,
            y = FLD_TY + r * FLD_SPC;
          const d = Math.hypot(x - cx, y - cy);
          if (d < maxDist) field[c][r] += sign * Math.sqrt(d / maxDist);
        }
      }
    }
  }
}

function fieldAngle(x, y) {
  // Bilinear interpolation (smoother than fidenza's nearest-neighbor)
  const fc = (x - FLD_LX) / FLD_SPC;
  const fr = (y - FLD_TY) / FLD_SPC;
  const c0 = Math.max(0, Math.min(FLD_COLS - 2, Math.floor(fc)));
  const r0 = Math.max(0, Math.min(FLD_ROWS - 2, Math.floor(fr)));
  const tc = fc - c0,
    tr = fr - r0;

  const a00 = field[c0][r0];
  const a10 = field[c0 + 1][r0];
  const a01 = field[c0][r0 + 1];
  const a11 = field[c0 + 1][r0 + 1];

  const cosA =
    (1 - tc) * (1 - tr) * Math.cos(a00) +
    tc * (1 - tr) * Math.cos(a10) +
    (1 - tc) * tr * Math.cos(a01) +
    tc * tr * Math.cos(a11);
  const sinA =
    (1 - tc) * (1 - tr) * Math.sin(a00) +
    tc * (1 - tr) * Math.sin(a10) +
    (1 - tc) * tr * Math.sin(a01) +
    tc * tr * Math.sin(a11);
  return Math.atan2(sinA, cosA);
}

// ─────────────────────────────────────────────
// SECTION 4: Spatial hash  (seed-point rejection only)
// ─────────────────────────────────────────────

class SpatialHash {
  constructor(cellSize) {
    this.cs = cellSize;
    this.cells = new Map();
  }
  _key(cx, cy) {
    return (cx & 0xffff) | ((cy & 0xffff) << 16);
  }
  insert(x, y) {
    const k = this._key(Math.floor(x / this.cs), Math.floor(y / this.cs));
    const bucket = this.cells.get(k);
    if (bucket) bucket.push(x, y);
    else this.cells.set(k, [x, y]);
  }
  hasNear(x, y, radius) {
    const r = Math.ceil(radius / this.cs);
    const cx0 = Math.floor(x / this.cs),
      cy0 = Math.floor(y / this.cs);
    const r2 = radius * radius;
    for (let dc = -r; dc <= r; dc++) {
      for (let dr = -r; dr <= r; dr++) {
        const bucket = this.cells.get(this._key(cx0 + dc, cy0 + dr));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i += 2) {
          const dx = bucket[i] - x,
            dy = bucket[i + 1] - y;
          if (dx * dx + dy * dy < r2) return true;
        }
      }
    }
    return false;
  }
}

// ─────────────────────────────────────────────
// SECTION 5: Spine integration
// ─────────────────────────────────────────────

const STEP = 5; // design units per integration step
const EXIT_MARGIN = DW * 0.25; // stop this far beyond canvas edge

function growHalf(sx, sy, angleOffset, maxLen) {
  // Integrates the field from (sx, sy) for up to maxLen design units.
  // angleOffset = 0 for forward, Math.PI for backward.
  const pts = [[sx, sy]];
  let x = sx,
    y = sy,
    traveled = 0;
  while (traveled < maxLen) {
    const a = fieldAngle(x, y) + angleOffset;
    x += STEP * Math.cos(a);
    y += STEP * Math.sin(a);
    pts.push([x, y]);
    traveled += STEP;
    if (
      x < -EXIT_MARGIN ||
      x > DW + EXIT_MARGIN ||
      y < -EXIT_MARGIN ||
      y > DH + EXIT_MARGIN
    )
      break;
  }
  return pts;
}

function buildSpine(sx, sy, fwdLen, bwdLen) {
  const fwd = growHalf(sx, sy, 0, fwdLen);
  const bwd = growHalf(sx, sy, Math.PI, bwdLen);
  // Assemble: bwd reversed (skip duplicate seed point) + fwd
  const spine = [];
  for (let i = bwd.length - 1; i >= 1; i--) spine.push(bwd[i]);
  for (const pt of fwd) spine.push(pt);
  return spine;
}

// ─────────────────────────────────────────────
// SECTION 6: Divergence  (how much the field fans out perpendicular to spine)
// ─────────────────────────────────────────────

const DIV_SAMPLE = 20; // perpendicular sampling distance in design units

function computeDivergence(spine) {
  const N = spine.length;
  const raw = new Float32Array(N);

  for (let i = 0; i < N; i++) {
    const [x, y] = spine[i];
    const i0 = Math.max(0, i - 1),
      i1 = Math.min(N - 1, i + 1);
    const tx = spine[i1][0] - spine[i0][0];
    const ty = spine[i1][1] - spine[i0][1];
    const tLen = Math.hypot(tx, ty) || 1;
    // Left-hand normal
    const nx = -ty / tLen,
      ny = tx / tLen;

    const θc = fieldAngle(x, y);
    const θl = fieldAngle(x + nx * DIV_SAMPLE, y + ny * DIV_SAMPLE);
    const θr = fieldAngle(x - nx * DIV_SAMPLE, y - ny * DIV_SAMPLE);

    // Positive = field fans outward on both sides (diverging → wider)
    raw[i] = Math.sin(θl - θc) + Math.sin(θc - θr);
  }

  // Heavy smoothing over ~15 % of curve length to eliminate oscillation
  const winHalf = Math.max(4, Math.floor(N * 0.12));
  const smoothed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    let sum = 0,
      cnt = 0;
    for (
      let j = Math.max(0, i - winHalf);
      j <= Math.min(N - 1, i + winHalf);
      j++
    ) {
      sum += raw[j];
      cnt++;
    }
    smoothed[i] = sum / cnt;
  }
  return smoothed;
}

// ─────────────────────────────────────────────
// SECTION 7: Width profile  (trapezoid envelope × divergence)
// ─────────────────────────────────────────────
//
// Envelope shape: monotone rise → optional plateau → monotone fall.
// Guaranteed single peak, never oscillates.
//
// Parameters (all in [0,1] fractions of curve length):
//   riseEnd     — where the rise finishes (= plateau start)
//   fallStart   — where the fall begins   (= plateau end)
//   riseEnd <= fallStart; if equal there is no plateau (pure triangle)
//
// tipExp = 1.0 → linear (constant rate, straight-edged taper)

function computeHalfWidths(spine, maxHW, riseEnd, fallStart, tipExp) {
  const N = spine.length;
  if (N < 2) return new Float32Array(N);

  // Divergence: compute a single scalar for the plateau region only,
  // so it scales maxHW once — never distorts the per-point taper edge.
  const div = computeDivergence(spine);
  const p0 = Math.floor(riseEnd * (N - 1));
  const p1 = Math.ceil(fallStart * (N - 1));
  let divSum = 0,
    divCnt = 0;
  for (let i = p0; i <= p1; i++) {
    divSum += div[i];
    divCnt++;
  }
  const divAvg = divCnt > 0 ? divSum / divCnt : 0;
  // Normalise across the full curve so the average plateau value maps to [0,1]
  let dMin = Infinity,
    dMax = -Infinity;
  for (let i = 0; i < N; i++) {
    if (div[i] < dMin) dMin = div[i];
    if (div[i] > dMax) dMax = div[i];
  }
  const dRange = dMax - dMin || 1;
  const divNorm = (divAvg - dMin) / dRange; // [0, 1]
  const divWeight = 0.35 + 0.65 * divNorm; // [0.35, 1.0]
  const peakHW = maxHW * divWeight; // single effective max width

  const riseIdx = riseEnd * (N - 1);
  const fallIdx = fallStart * (N - 1);
  const hw = new Float32Array(N);

  for (let i = 0; i < N; i++) {
    // Pure trapezoid — linear rise, plateau, linear fall. No per-point divergence.
    let envelope;
    if (i <= riseIdx) {
      envelope = riseIdx > 0 ? Math.pow(i / riseIdx, tipExp) : 1;
    } else if (i <= fallIdx) {
      envelope = 1;
    } else {
      const tail = N - 1 - fallIdx;
      envelope = tail > 0 ? Math.pow((N - 1 - i) / tail, tipExp) : 1;
    }
    hw[i] = peakHW * envelope;
  }
  return hw;
}

// ─────────────────────────────────────────────
// SECTION 8: Rendering
// ─────────────────────────────────────────────

function renderStripe(spine, halfWidths, h, s, b) {
  const N = spine.length;
  if (N < 3) return;

  const leftEdge = new Array(N);
  const rightEdge = new Array(N);

  for (let i = 0; i < N; i++) {
    const [x, y] = spine[i];
    const i0 = Math.max(0, i - 1),
      i1 = Math.min(N - 1, i + 1);
    const tx = spine[i1][0] - spine[i0][0];
    const ty = spine[i1][1] - spine[i0][1];
    const tLen = Math.hypot(tx, ty) || 1;
    const nx = -ty / tLen,
      ny = tx / tLen;
    const hw = halfWidths[i];
    leftEdge[i] = [x + nx * hw, y + ny * hw];
    rightEdge[i] = [x - nx * hw, y - ny * hw];
  }

  fill(h, s, b);
  noStroke();
  beginShape();
  for (const [x, y] of leftEdge) vertex(x * WR, y * WR);
  for (let i = N - 1; i >= 0; i--)
    vertex(rightEdge[i][0] * WR, rightEdge[i][1] * WR);
  endShape(CLOSE);
}

// ─────────────────────────────────────────────
// SECTION 9: Palettes
// ─────────────────────────────────────────────

const PALETTES = {
  primary: {
    bg: [38, 8, 98],
    colors: [
      [42, 88, 95], // gold
      [168, 62, 60], // teal
      [2, 80, 76], // red
      [220, 70, 45], // dark blue
      [28, 90, 90], // orange
    ],
  },
  warm: {
    bg: [38, 6, 97],
    colors: [
      [35, 92, 96], // amber
      [16, 86, 88], // burnt orange
      [350, 76, 72], // crimson
      [198, 62, 55], // steel blue
      [52, 82, 90], // yellow-gold
    ],
  },
  cool: {
    bg: [200, 5, 97],
    colors: [
      [210, 72, 55], // steel blue
      [168, 68, 52], // teal
      [280, 55, 65], // purple
      [240, 60, 42], // navy
      [185, 58, 60], // cyan-teal
    ],
  },
};

// ─────────────────────────────────────────────
// SECTION 10: p5 setup / generate
// ─────────────────────────────────────────────

let _info = {};

function setup() {
  const aspect = DH / DW;
  let ww, wh;
  if (windowHeight >= aspect * windowWidth) {
    ww = windowWidth;
    wh = aspect * windowWidth;
  } else {
    wh = windowHeight;
    ww = windowHeight / aspect;
  }
  WR = ww / DW;
  createCanvas(ww, wh);
  colorMode(HSB, 360, 100, 100, 100);
  noLoop();

  if (tokenData.hash) _mwc.setSeed(tokenData.hash);
  else _mwc.setSeedNumeric(tokenData.numericSeed);

  _generate();
}

function _generate() {
  // ── Configurable parameters ──────────────────────────────────────────
  const baseAngle = rng(Math.PI * 0.15, Math.PI * 0.4);
  const turbulence = wc(["low", 0.2, "med", 0.5, "high", 0.3]);

  const maxHW = rng(3, 10); // max half-width in design units (~0.15–0.7% of canvas)
  const maxLength = DH * 1.3;
  const minLength = DH * 0.4;
  // lengthVariation [0, 1]: 0 = all curves same length (maxLength), 1 = full min–max spread
  const lengthVariation = 0.9;
  const attempts = 3000; // packing: more = denser canvas
  const minSeedDist = maxHW * 2.5;
  // ─────────────────────────────────────────────────────────────────────

  const palKey = wc(["primary", 0.5, "warm", 0.3, "cool", 0.2]);
  const palette = PALETTES[palKey];

  buildFlowField(baseAngle, turbulence);

  const [bh, bs, bb] = palette.bg;
  background(bh, bs, bb);

  const spineHash = new SpatialHash(minSeedDist * 0.5);
  let placed = 0;

  for (let attempt = 0; attempt < attempts; attempt++) {
    // Pick a random seed anywhere on canvas
    const sx = rng(0, DW);
    const sy = rng(0, DH);

    if (spineHash.hasNear(sx, sy, minSeedDist)) continue;

    // Random length split — lengthVariation controls how wide the spread is
    const effectiveMin = maxLength - lengthVariation * (maxLength - minLength);
    const totalLen = rng(effectiveMin, maxLength);
    const fwdLen = totalLen * rng(0.25, 0.75);
    const bwdLen = totalLen - fwdLen;

    const spine = buildSpine(sx, sy, fwdLen, bwdLen);
    if (spine.length < 8) continue;

    // Register all spine points for future seed rejection
    for (let i = 0; i < spine.length; i += 3) {
      // every 3rd point is enough
      spineHash.insert(spine[i][0], spine[i][1]);
    }

    // Trapezoid shape: random rise end, optional plateau, random fall start
    const riseEnd = rng(0.15, 0.55); // rise finishes here
    const platLen = rng(0.0, 0.3); // plateau length (0 = pure triangle)
    const fallStart = Math.min(riseEnd + platLen, 0.92);
    const tipExp = 1.0; // linear = constant taper rate
    const halfWidths = computeHalfWidths(
      spine,
      maxHW,
      riseEnd,
      fallStart,
      tipExp,
    );

    const cidx = Math.floor(rnd() * palette.colors.length);
    const [h, s, b] = palette.colors[cidx];

    renderStripe(spine, halfWidths, h, s, b);
    placed++;
  }

  _info = {
    palette: palKey,
    placed,
    baseAngle: ((baseAngle * 180) / Math.PI).toFixed(1) + "°",
    turbulence: turbulence.toFixed(2),
    maxHW: maxHW.toFixed(0),
  };
}

function windowResized() {
  const aspect = DH / DW;
  let ww, wh;
  if (windowHeight >= aspect * windowWidth) {
    ww = windowWidth;
    wh = aspect * windowWidth;
  } else {
    wh = windowHeight;
    ww = windowHeight / aspect;
  }
  WR = ww / DW;
  resizeCanvas(ww, wh);
  _generate();
}

function keyTyped() {
  if (key === "s" || key === "S") {
    saveCanvas("stripes-" + (tokenData.hash || tokenData.numericSeed), "png");
  }
  if (key === "r" || key === "R") {
    tokenData.hash = null;
    tokenData.numericSeed = Math.floor(Math.random() * 1e9);
    _mwc.setSeedNumeric(tokenData.numericSeed);
    _generate();
    const el = document.getElementById("seed-input");
    if (el) el.value = tokenData.numericSeed;
    _updateInfo();
  }
}

function _updateInfo() {
  const el = document.getElementById("info");
  if (!el) return;
  el.textContent = Object.entries(_info)
    .map(([k, v]) => `${k}: ${v}`)
    .join("  ·  ");
}
