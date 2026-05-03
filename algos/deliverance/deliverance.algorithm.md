# Deliverance Algorithm — Reverse Engineering Notes

Source: fxhash generative token.  
Framework: p5.js with WEBGL shader passes.

This document describes the algorithm extracted from the minified generator source. See `deliverance.readable.js` for a readable reconstruction with descriptive variable names.

---

## Design Space

Internal coordinates use a **1200 × 1600** render space (portrait). The display canvas is scaled by 2×:

```js
displayWidth = 800;   displayHeight = 600;  // chosen from FORMAT_OPTIONS
canvasWidth  = 2 * displayWidth;             // 1600
canvasHeight = 2 * displayHeight;            // 1200
```

Four format options, weighted randomly:

| Format | Display W×H | Weight |
|--------|-------------|--------|
| Portrait | 600×800 | 45% |
| Landscape | 800×600 | 22% |
| Wide | 800×500 | 22% |
| Square | 800×800 | 11% |

Landscape mode rotates the internal render buffer 90° when compositing. The pixel density is 2× on all buffers.

---

## 1. Randomness — fxhash Seed

Uses p5.js `random()` and `noise()`, seeded from the fxhash token hash:

```js
// Extract last 11 hex chars of $fx.hash
const seedStr = $fx.hash.slice(-11);
this.seed = parseInt(seedStr, 16);
randomSeed(this.seed);
noiseSeed(this.seed);
```

Falls back to `Date.now()` when fxhash is unavailable.

A custom `weightedRandom(items)` function is used throughout for trait selection:

```js
function weightedRandom(items) {
  let total = items.reduce((sum, item) => sum + item.weight, 0);
  let roll = random(total), acc = 0;
  for (let i = 0; i < items.length; i++) {
    acc += items[i].weight;
    if (roll <= acc) return items[i];
  }
}
```

---

## 2. Trait Extraction (TokenConfig)

All traits are selected in `initConfig()` via weighted random draws:

### Grid Configuration

4 grid presets, each defining path generation parameters:

| Config | pathWidth | gridSize | padding | segmentLength | minSeg | maxSeg | Weight |
|--------|-----------|----------|---------|---------------|--------|--------|--------|
| Standard | 40 | 60 | 2 | 200 | 10 | 150 | 18 |
| Standard-Break | 40 | 100 | 160 | 200 | 50 | 100 | 18 |
| Large | 40 | 60 | 120 | 200 | 50 | 150 | 22 |
| Large-Low-Pad | 40 | 60 | 80 | 200 | 10 | 150 | 10 |

All values are doubled from the config (internal `gridSize = 2 * config.gridSize`).

### Pattern Size

| Pattern | Weight |
|---------|--------|
| Small | 50 |
| Medium | 50 |

### Features (calculated after config)

| Feature | Probability / Method |
|---------|---------------------|
| drift | 35% chance enabled; X from DRIFT_VALUES (1.2–6.0 weighted), Y = 1.8 (30%) or 2.0 (70%) |
| corrupt | 15% chance |
| overlay | enabled if not corrupt, not single-color palette, and random < 0.5 |
| fixedSizeStripes | 15%: random from [3,5,8,10,13]; 20%: always 5; 65%: null |
| distortFunction | weighted: withAttractors (30), scanPass (27), basic (23), curlFlow (20) |
| bezierColorZones | 30% chance (disabled if corrupt) |
| curvatureEnabled | 30% chance |
| curvatureStrength | one of [-0.15, -0.3, -0.5, -0.8] |
| distortPreset | one of 5 presets with amount (360–650) and noiseScale (0.004–0.007) |
| attractorPreset | noiseScale: 0.005 or 0.006; count: 3 or 6; strength: 0.2 or 0.4 |

### Color Zone Types

Controls how fill colors are assigned to land regions:

| Type | Weight | Meaning |
|------|--------|---------|
| 0 | 70 | No zone splitting — each cell gets a random palette color |
| 2 | 20 | Split lands into 2 color groups |
| 3 | 10 | Split lands into 3 color groups |

---

## 3. Palette System

30 named palettes, each with:
- `baseColors[]`: one or more `{background, path, shade, border[]}` sets (randomly selected)
- `colors[]`: array of hex colors used for fills and details
- `weight`: selection weight (100–130 typical)

A **corrupt palette** is independently selected from a curated subset:

| Corrupt Source | Weight |
|----------------|--------|
| Truth | 20 |
| Headland | 20 |
| Muse | 15 |
| Patina & Rust | 12 |
| Wellspring | 12 |
| Drift | 8 |
| Athanasia | 5 |
| Solace | 3 |

The corrupt palette's colors are used when `features.corrupt = true`.

---

## 4. Path Generation

### Orthogonal Random Walk

The main compositional element is an orthogonal path (horizontal/vertical segments only):

```js
// Starting position: random grid-aligned point within padded bounds
startX = round(random(padding + segLen + pathWidth,
                       RENDER_WIDTH - padding - segLen - pathWidth) / gridSize) * gridSize;

// Walk: random direction each step
for (i = 0; i < random(minSegments, maxSegments); i++) {
  direction = floor(random(4));  // 0=up, 1=down, 2=left, 3=right
  // Skip if this would reverse the direction from 2 steps ago
  // Extend position by segmentLength in chosen direction
  // Clamp to padded bounds, snap to grid
  // If in bounds: record segment, mark grid cells as occupied
}
```

**Reverse prevention:** direction `d` is skipped if it reverses `directions[len-2]` (0↔1, 2↔3). This prevents immediate U-turns but allows 2-step reversals.

### Grid Occupancy

A 2D boolean grid tracks which cells the path occupies:
```js
occupiedGrid = Array(floor(RENDER_HEIGHT / gridSize))
  .map(() => Array(floor(RENDER_WIDTH / gridSize)).fill(false));
```

Cells along each path segment are marked `true` by interpolating between endpoints at `gridSize` intervals.

---

## 5. Land Region System

### Empty Cell Collection

After path generation, all grid positions NOT occupied by the path are collected as empty cells (`GridCell` objects with `gridX, gridY, x, y`).

### Connected Region Grouping

Empty cells are grouped into `LandGroup` objects. A cell joins an existing group if it is **adjacent** (Manhattan distance = 1 in grid coordinates) to any cell already in the group. Otherwise a new group is created.

> **Note:** This is a simple single-pass grouping — not a full flood fill. A cell is tested against groups in order and joins the first match. This means cells at group boundaries may not be optimally assigned.

### Filtering

Lands within the padding border are excluded:
```js
filteredLands = landGroups.flatMap(group =>
  group.lands.filter(land =>
    land.gridX > padCells && land.gridX < maxCol - padCells &&
    land.gridY > padCells && land.gridY < maxRow - padCells
  )
);
```

### Polygon Construction

Each land cell is converted to a polygon (4-corner rectangle of `gridSize` dimensions), then **drift-transformed** for the dust glow overlay:

```js
function applyDrift(x, y) {
  const noiseScale = 0.005, amount = 300;
  return [
    x + (noise(x * noiseScale, y * noiseScale) * amount - amount / drift.x),
    y + (noise(x * noiseScale + 5, y * noiseScale + 5) * amount - amount / drift.y)
  ];
}
```

---

## 6. Rendering Pipeline

The render is **staged across multiple frames** using a state machine in `draw()`:

### Frame 1: Background + Land Processing

1. **Wavy background texture** (`drawWavyBackground`): sinusoidal stroke lines across the canvas with optional random wobble, plus 2000 random short line segments in the background color.
2. **Path lines** drawn to the line buffer.
3. **Empty cells collected**, grouped into land regions.
4. **Land polygons** built and drift-transformed.
5. **Land painting**: each cell is filled with a color and decorated with a detail motif.

### Frames 2–6: First Distortion Pass

Pixel displacement using Perlin noise, processed in 5 chunks (one per frame):

```js
// For each pixel:
newX = x + (noise(x * scale, y * scale) * amount - amount / drift.x);
newY = y + (noise(x * scale + offset, y * scale + offset) * amount - amount / drift.y);
// Sample source at (newX, newY) with bilinear interpolation
// Apply noise-based color shading to dark pixels
```

After completion:
- Background texture + distorted line art composited
- **Canvas grain** applied (noise-modulated crosshatch darkening + random film grain)
- **Voronoi shader** applied (GPU): tessellates the image into cells with gradient falloff
- Result composited to the distort buffer

### Frames 7–11: Second Distortion Pass

One of four distortion modes (selected per-token):

| Mode | Description |
|------|-------------|
| `distortSecond` | Same noise displacement as first pass |
| `distortSecondScanPass` | Directional scan (random quadrant determines scan direction) |
| `distortSecondCurlFlow` | Noise displacement + curl rotation (0.35× scale, ±0.35π rotation) |
| `distortSecondWithAttractors` | Noise displacement + 3–6 point attractors with radial falloff |

### Final Compositing

After the second distortion completes:
1. **Curvature shader** (optional, 30%): barrel/pincushion lens distortion via GPU
2. **Dust glow particles**: colored dots placed near drift-transformed land polygons
3. **Random horizontal mirror** (50% chance if enabled)
4. **Bezier color zones** (optional, 30%): OKLab hue/chroma shifts along bezier curves
5. **Noisy border**: noise-modulated irregular frame in the border color
6. **Canvas grain**: final crosshatch + film noise pass
7. **Film grain**: uniform random per-pixel luminance noise (±10)

---

## 7. Distortion System — Detail

All distortion passes share the same core pattern:

1. **Chunked processing**: total pixels divided into `totalChunks` (5) slices, one per frame
2. **Noise-based displacement**: each pixel offset by Perlin noise scaled by `amount` and `noiseScale`
3. **Drift modulation**: displacement divided by `drift.x` and `drift.y` (asymmetric)
4. **Bilinear sampling**: source pixels sampled with sub-pixel interpolation
5. **Dark pixel shading**: pixels with average brightness < 30 get reduced noise modification

### Bilinear Sampling with Edge Fill

The `bilinearSample` function does more than simple interpolation. For pixels with low alpha (< 100), it performs **neighborhood probing** — checking 8 cardinal/diagonal neighbors to find opaque pixels nearby:

```js
// If alpha < 100 at sample point:
//   Check 8 directions (1-step radius)
//   If ≥3 neighbors have alpha > 180: use their color at 40% opacity
//   Else if accumulated neighbor weight ≥ 0.6: use first found neighbor
//   Otherwise: use original (transparent) sample
```

This creates a soft edge-fill effect that prevents transparent gaps from appearing in the distorted result.

### Attractor Distortion

When `distortSecondWithAttractors` is selected, 3–6 attractor points are generated:

```js
for each attractor:
  x = random(0.1 * width, 0.9 * width);
  y = random(0.1 * height, 0.9 * height);
  force = random(-1, 1);  // positive forces have a dead zone at 5% of radius
  radius = random(0.15 * width, 0.4 * width);
  falloff = random(1.5, 3);  // power curve for influence decay
```

Each pixel accumulates displacement from all attractors within range. The displacement magnitude follows `force × (1 - dist/radius)^falloff`. Attractors with positive force skip pixels within 30% of their radius (creating donut-shaped influence).

### Curl Flow Distortion

The curl flow variant adds rotation to the base noise displacement:

```js
// Compute base displacement from noise
// Calculate curl angle: (2 * noise(x * 0.35 * scale + 421.7, y * 0.35 * scale + 173.9) - 1) * π * 0.35
// Rotate displacement by curl angle
// Blend 55% toward rotated displacement
```

---

## 8. Shader Passes

### Voronoi Tessellation (First Pass)

A GLSL fragment shader creates a Voronoi cell pattern:

- **Cell count**: 65 cells
- **Jitter**: 0.9 (high — nearly random cell positions)
- **Gradient intensity**: 0.3 (subtle darkening toward cell edges)
- **Seed**: derived from token seed

The shader uses a stable hash function for reproducible cell positions. Each pixel finds its nearest Voronoi seed and samples the source texture at that seed's UV coordinate, with distance-based darkening.

### Curvature Distortion (Second Pass, Optional)

A barrel/pincushion distortion shader with 4 modes:

| Mode | Description |
|------|-------------|
| 0 | **Barrel/pincushion**: radial distortion from center, `strength × dist²` |
| 1 | **Top warp**: distortion from top center, masked by `smoothstep(radius, 0, y)` |
| 2 | **Bottom warp**: distortion from bottom center |
| 3 | **Corner warp**: four corner attractors, each with radius-based smoothstep falloff |

Strength values are negative ([-0.15, -0.3, -0.5, -0.8]), creating pincushion effects.

---

## 9. Bezier Color Zones (OKLab)

When enabled, 2–7 bezier curves are drawn across the canvas. Pixels near each curve receive hue and chroma shifts in OKLab color space.

### Curve Generation

Each curve starts and ends on different canvas edges (top/bottom/left/right). Control points are randomly offset between the endpoints:

```js
controlPoint1 = start + 0.6 * random + 0.33 * (end - start);
controlPoint2 = start + 0.6 * random + 0.66 * (end - start);
```

Each curve has a `width` (0.15–0.40 of canvas) and a transform index selecting from 6 hue/chroma presets.

### Color Transform

The 6 base transforms are scaled by palette analysis:

```js
baseTransforms = [
  { hueShift: -20, chromaMult: 1.1 },
  { hueShift:  25, chromaMult: 1.1 },
  { hueShift: -10, chromaMult: 0.75 },
  { hueShift:  15, chromaMult: 0.8 },
  { hueShift: -30, chromaMult: 1.15 },
  { hueShift:  35, chromaMult: 1.05 },
];
```

The `hueScale` (0.38–1.0) and `chromaScale` (0.35–1.0) are derived from palette analysis — how spread the palette's hues are and how chromatic the colors are. More diverse palettes get less aggressive shifts.

### Palette-Aware Harmony

A harmony system prevents shifted hues from clashing with the palette:

```js
// Analyze palette: extract unique hues, compute hue spread
// harmonyWindow = 14 + 22 * spread  (wider window for more spread palettes)
// harmonyStrength = 0.55 - 0.25 * spread
// For each shifted pixel: if hue is outside harmonyWindow of any palette hue,
//   pull it toward the nearest palette hue proportionally
```

Chroma is capped at `chromaCap = max(0.1, maxChroma × (1.05 + 0.15 × spread))`.

### Influence Falloff

The bezier influence at each pixel uses Hermite smoothstep:
```js
influence = (1 - sqrt(minDistToSamples) / curveWidth)²  × (3 - 2 × that)
```

Multiple overlapping curves stack with diminishing returns: `effectiveInfluence = rawInfluence × (1 - 0.3 × accumulatedInfluence)`.

---

## 10. Detail Motifs

Two detail motif types are applied to land cells:

| Motif | Weight | Description |
|-------|--------|-------------|
| Dot Grid | 70 | Grid of small colored ellipses at 20px spacing |
| Checkerboard | 30 | Alternating colored/black squares at random cell size (10–60px) |

When `corrupt` is enabled, the motif weights are rebalanced to 50/50, and corrupt circles (concentric rings in corrupt palette colors) are added on top of checkerboard cells.

When `overlay` is enabled, a random arc (semicircle) in a palette color is drawn on each cell.

---

## 11. Canvas Grain

Two grain effects are applied:

### Crosshatch Grain (`applyCanvasGrain`)

A noise-modulated crosshatch pattern:
```js
// For each pixel:
//   Noise-offset the position by ±5px (scale 80)
//   If pixel falls on crosshatch line (spacing=3, threshold=0.2):
//     Darken by 10%, add random grain (0–80), multiply channels
//   Add uniform noise (±30) to all pixels
```

### Film Grain (`addFilmGrain`)

Simple per-pixel luminance noise: `pixel += random(-amount, amount)` applied to R, G, B equally. Amount is 10 for the final pass, 30 for the first-pass composite.

---

## 12. What Makes Deliverance Look Like Deliverance

1. **Orthogonal paths on grid**: the underlying composition is always rectilinear — horizontal and vertical segments only — creating a map-like or circuit-board feel.

2. **Two-pass distortion**: the first pass creates a painterly smear; the Voronoi tessellation fragments it into cell-like regions; the second pass adds more organic displacement. This layered distortion transforms clean geometry into weathered, geological forms.

3. **Land fill detail**: the empty regions between paths are filled with tiny motifs (dots, checkerboards) that create visual texture at multiple scales.

4. **Drift asymmetry**: the `drift.x` and `drift.y` values create directional bias in the noise displacement, giving the distortion a windswept or gravitational quality.

5. **OKLab bezier color zones**: the perceptually uniform color shifts create subtle, naturalistic color variation that avoids the harsh transitions of RGB manipulation.

6. **Corrupt mode**: the 15% corrupt chance replaces palette colors with a secondary palette's colors and enables concentric ring overlays, creating a "glitched" aesthetic layer.

7. **Curvature lens**: the optional barrel/pincushion distortion gives the final image a physical, photographic quality — as if viewed through old glass.

8. **Noise border**: the irregular noise-modulated frame reinforces the aged, physical artifact aesthetic.
