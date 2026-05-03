# Fidenza Algorithm — Reverse Engineering Notes

Source: `https://generator.artblocks.io/1/0xa7d8d9ef8d8ce8992df33d8b8cf4aebabd5bd270/78000000`  
Author: Tyler Hobbs. Onchain since June 2021.

This document is a complete description of the original algorithm, extracted from the minified generator source. See `fidenza-original.js` for a faithful re-implementation.

---

## Design Space

All internal coordinates use a **2000 × 2400 design unit** space (portrait, 5:6 ratio).  
The canvas is scaled to fit the window:

```js
if (windowHeight >= 1.2 * windowWidth) {
  ww = windowWidth; wh = 1.2 * windowWidth;
} else {
  wh = windowHeight; ww = windowHeight / 1.2;
}
wr = ww / 2000;  // render ratio
```

Every `vertex()` and `strokeWeight()` call is multiplied by `wr`. Design units below use `w(f) = f * 2000` and `h(f) = f * 2400`.

---

## 1. Randomness — Custom MWC PRNG

The original does **not** use p5.js `random()`. It uses a custom 4-state 16-bit multiply-with-carry (MWC) PRNG, seeded from the token's on-chain hash via two passes of MurmurHash2.

### PRNG

```js
const eps = Math.pow(2, -32);
const m = [32557, 19605, 62509, 22609];
const a = [33103, 63335, 31614, 5125];
const state = new Uint16Array(4);

function rnd() {
  const [s0,s1,s2,s3] = [state[0], state[1], state[2], state[3]];
  const f = 0 | a[0] + m[0]*s0;
  const g = 0 | a[1] + m[0]*s1 + (m[1]*s0 + (f>>>16));
  const h = 0 | a[2] + m[0]*s2 + m[1]*s1 + (m[2]*s0 + (g>>>16));
  state[0]=f; state[1]=g; state[2]=h;
  state[3] = a[3] + m[0]*s3 + (m[1]*s2 + m[2]*s1) + (m[3]*s0 + (h>>>16));
  const i = (s3<<21) + ((s3>>2^s2)<<5) + ((s2>>2^s1)>>11);
  return eps * ((i>>>(s3>>11) | i<<(31 & -(s3>>11))) >>> 0);
  // Output: float in [0, 1)
}
```

### Seeding

```js
// hash32: MurmurHash2 (32-bit)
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
    bytes.push(parseInt(hashStr.slice(i, i+2), 16));
  const e = hash32(bytes, 1690382925);
  const f = hash32(bytes, 72970470);
  new DataView(state.buffer).setUint32(0, e);
  new DataView(state.buffer).setUint32(4, f);
}
```

### PRNG Helpers

```js
// Uniform float in [a,b)
const rng = (a, b) => a + rnd() * (b - a);

// Weighted choice: wc([value0, weight0, value1, weight1, ...])
function wc(pairs) {
  let total = 0;
  for (let i = 1; i < pairs.length; i += 2) total += pairs[i];
  let r = rnd() * total;
  for (let i = 0; i < pairs.length; i += 2) {
    r -= pairs[i+1];
    if (r <= 0) return pairs[i];
  }
  return pairs[pairs.length - 2];
}

// Box-Muller Gaussian (cached)
let _nG = null;
function gssn(mean, std) {
  if (_nG !== null) { const v = _nG; _nG = null; return mean + v * std; }
  const u1 = rnd(), u2 = rnd();
  const mag = std * Math.sqrt(-2 * Math.log(u1));
  _nG = mag * Math.cos(2 * Math.PI * u2);
  return mean + mag * Math.sin(2 * Math.PI * u2);
}

// Boolean with probability p
const od = (p) => rnd() <= p;

// Fisher-Yates shuffle using rnd()
function shffl(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
```

p5.js `noise()` is called with `noiseSeed(0)` once and used **only** in the Soft Shapes renderer. `random()` is not used anywhere in the algorithm.

---

## 2. Trait Extraction

All traits are derived from sequential PRNG draws in `draw()`, in this exact order:

| # | Trait | Method | Values / Weights |
|---|---|---|---|
| 1 | V (density level) | `wc` | V1=.03 V2=.01 V3=.04 V5=.18 V6=.50 V7=.04 V4=.20 |
| 2 | turbulence | `wc` | none=.15 low=.2 med=.45 high=.2 (V7 overrides) |
| 3 | baseAngle | `wc` | π×{.5,.0,.25,.75,.05,.95,.45,.55} with weights {.1,.1,.2,.2,.1,.1,.1,.1} |
| 4 | palette | `wc` | luxe=.55 gS=.1 rad=.09 bkd=.05 pltq=.05 wM=.04 AM=.03 rose=.02 blk=.02 cool=.01 wOC=.01 pG=.01 dL=.01 lD=.01 |
| 5 | sortByWidth | `od(0.6)` | V7 always false |
| 6 | spiral | `od(0.04)` | 4% |
| 7 | softShapes | `od(0.15)` | ~15%, V1 excluded |
| 8 | monoChunk | `od(0.3)` | ~30%, only if !softShapes |
| 9 | outlined | `od(0.025)` | excluded for wM/blk/dL/pG/wOC |
| 10 | superBlockMode | `od(0.025)` | only if !outlined, same palette exclusions |

The V trait maps to what the token metadata shows as **Scale + Density**:

| V | Scale | Density | Width fn | Curve count |
|---|---|---|---|---|
| V1 | Micro-Uniform | High AF | always z1=5 | gssn(10,10) |
| V2 | Small | varies | wc([z0,.15, z1,.25, z2,.35, z3,.20, z4,.05]) | gssn(40,30) |
| V3 | Medium | varies | wc([z1,.10, z2,.20, z3,.20, z4,.30, z5,.12, z6,.08]) | gssn(90,50) |
| V4 | Uniform | varies | always z4=40 | 150 |
| V5 | Large | varies | wc([z1,.01, z2,.03, z3,.07, z4,.24, z5,.33, z6,.25, z7,.07]) | gssn(150,50) |
| V6 | Jumbo | High | wc([z3,.05, z4,.20, z5,.35, z6,.30, z7,.10]) | gssn(200,50) |
| V7 | Jumbo XL | High AF | wc([z5,.20, z6,.50, z7,.30]) | gssn(200,50) |

Width discrete values (design units): z0=2, z1=5, z2=10, z3=20, z4=40, z5=80, z6=160, z7=320.

Display half-width is slightly less than margin/2:
`display_hw = margin * 0.47 - 0.2` (approximately)

---

## 3. Flow Field — The Critical Surprise

**The flow field is NOT Perlin noise.** This is the single most important architectural difference from typical flow field art.

The flow field is a discrete 2D grid of angle values:
- Grid spacing: **10 design units**
- Extent: x from -500 to 2500 (300 columns), y from -600 to 3000 (360 rows)
- Each cell stores one float (angle in radians)

### Initialization

All cells start with the **same constant angle** (the `baseAngle` trait). The entire structure of the flow comes from turbulence perturbations applied afterward.

For **Spiral mode**, initialization is different — each cell gets an Archimedean spiral angle instead:
```js
angle = atan2(h(0.4)-y, w(0.5)-x) - π/2  // toward center, rotated 90°
d = dist(x, y, w(0.5), h(0.4))
angle += remap(d, 0, w(1.5), 0, π)        // add 0..π radians based on radius
```
Turbulence is **not applied** in spiral mode.

### Turbulence Perturbations

After initialization, `N` perturbation blobs are applied:

| turbulence | count N | Gaussian σ |
|---|---|---|
| "none" | 0 | — |
| "low" | 15 | π×0.1 |
| "med" | 28 | π×0.25 |
| "high" | 45 | π×0.45 |

Each perturbation is **type A** (70%) or **type B** (30%):

**Type A — radial falloff blob:**
```js
const cx = rng(-w(0.1), w(1.1));   // center X
const cy = rng(-h(0.1), h(1.1));   // center Y
const deltaAngle = gssn(0, σ);     // Gaussian angle delta
const radius = max(w(0.1), abs(gssn(w(0.35), w(0.15)))); // ~700 units typical
// For each cell within radius:
//   cell_angle += deltaAngle * (1 - dist(cell, center) / radius)
// Full delta at center, linear falloff to 0 at edge.
```

**Type B — swirl turbulence:**
```js
const cx = rng(-w(0.1), w(1.1));
const cy = rng(-h(0.1), h(1.1));
const clockwise = od(0.5);
const sign = clockwise ? 0.025*π : -0.025*π;
const maxDist = turbulence === "low" ? w(0.25) : w(0.18);  // ⚠ bug: "med" and "high" both use w(0.18)
// For each cell:
//   d = dist(cell, center)
//   if d < maxDist: cell_angle += sign * sqrt(d / maxDist)
```

> **Known bug in original**: In type B, the ternary `(f="med") ? w(.18) : w(.12)` is a variable assignment, not a comparison — always truthy. So "med" and "high" turbulence both use `w(0.18)=360` radius. This is part of the canonical on-chain algorithm.

### Field Lookup

```js
// Nearest-neighbor — no interpolation
const col = Math.floor((x - (-500)) / 10);  // LX=-500, spc=10
const row = Math.floor((y - (-600)) / 10);  // TY=-600
angle = field[clamp(col, 0, 299)][clamp(row, 0, 359)];
```

No bilinear interpolation. This creates subtle grid-aligned artifacts.

**When superBlockMode is active**, angles are quantized:
```js
angle = Math.round(angle / (0.2*π)) * (0.2*π);  // snap to 5 discrete angles
```

---

## 4. Curve Generation

### Spawn Point Grid

Spawn points are generated on a grid of horizontal scan lines, then shuffled:

```js
const xStep = { low: w(0.02), highAF: w(0.007), default: w(0.01) }[density];
// = 40, 14, or 20 design units
const ySpacing = { highAF: n*0.5, med: n*2.5, low: n*5, default: n }[density];
// where n = h(0.017) ≈ 40 design units
// Lines from h(-0.1) = -240 to h(1.1) = 2640

const points = [];
for each yLine (shuffled):
  for (let x = w(-0.2); x < w(1.2); x += xStep):
    px = gssn(x, w(0.005))     // ±10 units jitter
    py = gssn(yLine, q)          // q = w(0.03)=60 for dense, w(0.07)=140 for low
    if (spiral && dist(px,py, w(0.5),h(0.4)) < w(0.07)): continue  // center exclusion
    points.push([px, py])

shffl(points);
```

### Curve Tracing (Forward Only)

```js
const stepSize = w(0.007);  // = 14 design units — fixed, not parameterized

function traceFrom(startX, startY, numSteps) {
  const pts = [[startX, startY]];
  let x = startX, y = startY;
  for (let i = 0; i < numSteps; i++) {
    const angle = fieldLookup(x, y);
    x += stepSize * Math.cos(angle);
    y += stepSize * Math.sin(angle);
    pts.push([x, y]);
  }
  return pts;
}
// numSteps drawn per curve: abs(gssn(curveLen, 0.25 * curveLen))
// curveLen is per-V; see §2 curve count table
```

**No backward growth.** Each curve traces forward from its spawn point only.

### Collision Detection

Point-to-point, stored in a spatial sector grid (10×10 sectors covering the canvas):

```js
// Per stored point: [x, y, margin, curveId]
function collides(x, y, margin, grid, curveId, spiral) {
  if (spiral && dist(x,y, w(0.5),h(0.4)) <= 1.3*margin) return true;
  for each nearby stored point [px,py,pm,pid]:
    if (pid !== curveId && dist(x,y,px,py) <= margin + pm) return true;
  return false;
}
```

**Key differences from segment-based collision:**
- Distance is center-to-center, not segment-to-segment
- No self-collision (same curveId always skipped, no gap check)
- Overlapping fat rectangles near turns can still collide even when centers are far apart

### Minimum Length Lookahead

Before committing a new segment start, the algorithm peeks ahead:

```js
const minSteps = Math.max(2, Math.floor(margin / (w(0.001))));  // = max(2, margin/2)
// Check that the next minSteps points are all valid (in bounds + no collision)
// If any fail: abandon this spawn point entirely
// If all pass: commit all minSteps points atomically, then continue
```

---

## 5. Color System

### Color Segment Length

```js
// pSL(V): base segment length in design units
const base = wc([w(.002),.15, w(.004),.40, w(.008),.30, w(.016),.15]);
// = one of [4, 8, 16, 32]
// V1→0.5×, V2→0.75×, V5→1.25×, V7→2.5×, others→1×
```

When `monoChunk=true`:
```js
segLen = 2 * halfWidth;  // segment length = full curve width → square blocks
```

### Color Segment Count

```js
const N = wc([0,.20, 1,.10, 2,.15, 4,.40, 8,.12, 16,.03]);
const nSegments = Math.min(N, Math.floor(arcLength / segLen));
```

N=0 means the full curve shows only the underlying solid background color — no color chunks at all.

### Arc-Length Parameterized Segments

**Critical:** segment boundaries are fractions of **arc length**, not point indices.

```js
function lerpCrv(polyline, t, totalLength) {
  // t in [0,1]: fraction of total arc length
  let target = t * totalLength;
  let accumulated = 0;
  for (let i = 0; i < polyline.length - 1; i++) {
    const segLen = dist(polyline[i], polyline[i+1]);
    if (accumulated + segLen >= target) {
      const frac = (target - accumulated) / segLen;
      return lerp2d(polyline[i], polyline[i+1], frac);
    }
    accumulated += segLen;
  }
  return polyline[polyline.length-1];
}
```

Segments appear visually consistent width regardless of curvature.

### Two-Pass Color Application

The fat polygon is drawn **solid first** (background fill), then color segments are drawn **forward from start and backward from end**, meeting somewhere in the middle:

```js
// Draw solid base
fill(bgColor); drawFatPolygon(topEdge, botEdge);

// Forward pass: segments from t=0 to t=N*f (where f=segLen/arcLength)
// Backward pass: segments from t=1-N*f to t=1
// The middle may be uncovered (shows the base color) — intentional
```

### Anti-Same-As-Background

Before assigning a color, if `margin >= w(0.015)` and not outlined:
```js
let c = pickColor();
while (c === bgColor) c = pickColor();  // re-roll if same as background
```
(Comparison is reference equality — works because palette colors are shared constants.)

---

## 6. Rendering

### Fat Polygon Construction

Top and bottom edges are computed using **per-segment perpendicular offset** (not averaged normals):

```js
function buildEdge(points, halfWidth, side) {
  const sign = side === 'top' ? -1 : 1;
  const edge = [];
  for (let i = 0; i < points.length - 1; i++) {
    const angle = atan2(points[i+1][1]-points[i][1], points[i+1][0]-points[i][0]);
    const nx = Math.cos(angle + sign*π/2) * halfWidth;
    const ny = Math.sin(angle + sign*π/2) * halfWidth;
    edge.push([points[i][0]+nx, points[i][1]+ny]);
  }
  // Extrapolate last point using last segment
  const lastAngle = atan2(points[n-1][1]-points[n-2][1], points[n-1][0]-points[n-2][0]);
  edge.push([points[n-1][0]+Math.cos(lastAngle+sign*π/2)*halfWidth,
             points[n-1][1]+Math.sin(lastAngle+sign*π/2)*halfWidth]);
  return edge;
}
```

**Sharp miter joints** at curve bends — no smoothing, no miter limit.

The angle function normalizes to `[0, 2π)` (not the usual `[-π, π)`):
```js
const ang = (x1,y1,x2,y2) => {
  const a = Math.atan2(y2-y1, x2-x1);
  return a < 0 ? a + 2*π : a;
};
```

### Soft Shapes Renderer

When `softShapes=true`, instead of filled color segments, thin parallel strokes are drawn:

```js
function strokeSegment(color, halfWidth, topEdge, botEdge, topLen) {
  stroke(color); noFill(); strokeWeight(w(0.001));  // thin
  const numLines = halfWidth / w(4e-4);  // = halfWidth / 0.8
  const noiseOffset = rng(0, 10000);     // random per-curve offset

  for (let i = 0; i < numLines; i++) {
    const t = i / numLines;
    const spread = 0.013 * (1 - topLen / w(1));
    // Gaussian start/end to avoid hard edge cutoffs
    const tStart = gssn(2*spread, spread);
    const tEnd   = gssn(1-2*spread, spread);

    beginShape();
    for (let a = tStart; a < tEnd; a += 0.01) {
      const noiseVal = noise(4*(a*(topLen/w(0.25))) + noiseOffset, 1.5*t);
      const tCross = t + 0.15*(0.5 - noiseVal);  // ±0.075 cross-noise
      const [x1,y1] = lerpCrv(topEdge, a, topLen);
      const [x2,y2] = lerpCrv(botEdge, a, topLen);
      vertex(lerp(x1,x2,tCross)*wr, lerp(y1,y2,tCross)*wr);
    }
    endShape();
  }
}
```

Note: uses p5.js `noise()` (seeded to 0) for perpendicular variation. The `rng()` call for `noiseOffset` consumes PRNG per curve.

### Outlined Mode

When `outlined=true`, each color segment is rendered with:
- Fill: the segment color  
- Stroke: HSB(0,0,10) ≈ near-black, weight `w(0.001)`  

The fat polygon is still drawn solid first. The dark outline goes on top with the color fill.

---

## 7. Key Differences vs. `sketch.js`

| Aspect | Original Fidenza | This repo's `sketch.js` |
|---|---|---|
| **Flow field** | Constant angle + Gaussian blobs | Perlin/curl/domain warp etc. |
| **Field resolution** | 10 DU grid, nearest-neighbor | 5px grid, bilinear interpolation |
| **Curve growth** | Forward only from spawn | Forward + backward from midpoint |
| **Step size** | Fixed 14 DU | Configurable |
| **Spawn system** | Scan line grid, shuffled | Fully random within bounds |
| **Collision** | Point-to-point radius | Segment-to-segment distance |
| **Self-collision** | None (curveId skip, no gap) | Yes, with gap check |
| **Width system** | 8 discrete z-levels | Continuous range |
| **Color segments** | Arc-length parameterized | Index-parameterized |
| **Edge normals** | Per-segment (sharp miters) | Averaged (smooth) |
| **PRNG** | Custom MWC + MurmurHash2 | p5.js `random()` |
| **Color mode** | HSB(360,100,100,100) | RGB hex |
| **Canvas** | Responsive, fits window | Fixed 1500×1500 |

---

## 8. What Makes Fidenza Look Like Fidenza

The visual character comes from the interaction of these specific choices:

1. **Constant base angle** — all curves travel in roughly the same direction, giving Fidenza its strong directional flow. The turbulence blobs create local deviations, not global chaos.

2. **Gaussian blob turbulence** — creates smooth, organic regions of deviation rather than fractal noise. The blobs have hard edges (at their radius boundary) which can create subtle "fold" lines in the composition.

3. **Nearest-neighbor field lookup** — the grid creates subtle alignment artifacts that give curves a slightly mechanical quality absent from smooth Perlin fields.

4. **Discrete width levels** (z0–z7) — the width distribution is bimodal in most V levels, creating contrast between thin and fat curves. This is very different from a continuous uniform distribution.

5. **Forward-only tracing from scan lines** — curves start at predictable y-positions and all travel in the same general direction, creating the characteristic "stacked" horizontal composition.

6. **Arc-length parameterized color** — color blocks appear to be consistent geometric widths along the curve, unaffected by local curvature changes.

7. **Two-pass color application with gap** — long curves may have an uncolored middle section showing the base color. This creates visual breathing room and the sense that some curves "peek through."

8. **sortByWidth rendering order** — wide curves drawn first, then thin curves on top. Thin curves appear to weave between the fat ones.
