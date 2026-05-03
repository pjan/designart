# Forecast Algorithm — Reverse Engineering Notes

Source: `https://generator.artblocks.io/1/0xababababab20053426ad1c782de9ea8444358070/470000000`  
Artist: Manuel Larino. Art Blocks Explorations, November 2023.  
License: CC BY-NC 4.0

This document describes the algorithm extracted from the minified generator source. See `forecast-readable.js` for a readable re-implementation with descriptive variable and function names, and `forecast-original.js` for the raw decoded version.

**Note:** The source is heavily minified with single-letter variable names. All names below use the readable versions from `forecast-readable.js`.

---

## Design Space

Three aspect ratio modes controlled by URL parameter `?ratio=N`:

| Mode | Width | Height | Keys |
|------|-------|--------|------|
| 0 (default) | 1440 | 1920 | Portrait 3:4 |
| 1 | 1440 | 2560 | Tall |
| 2 | 1920 | 1920 | Square |

The canvas scales to fit the window while preserving the aspect ratio. `pixelDensity(2×)` is applied for retina quality.

Internal grid: **51 columns × 71 rows** of 24px cells. Border offset `borderOffset = (outputWidth - 24*(densityGridCols-1)) / 2`.

---

## 1. Randomness — Dual SFC32 PRNG

Same Art Blocks standard `Random` class as Monument/Fidenza:

```js
class Random {
    constructor() {
        this.useA = false;
        let sfc32 = function(uint128Hex) {
            let a = parseInt(uint128Hex.substr(0, 8), 16);
            let b = parseInt(uint128Hex.substr(8, 8), 16);
            let c = parseInt(uint128Hex.substr(16, 8), 16);
            let d = parseInt(uint128Hex.substr(24, 8), 16);
            return function() {
                a |= 0; b |= 0; c |= 0; d |= 0;
                let t = (((a + b) | 0) + d) | 0;
                d = (d + 1) | 0;
                a = b ^ (b >>> 9);
                b = (c + (c << 3)) | 0;
                c = (c << 21) | (c >>> 11);
                c = (c + t) | 0;
                return (t >>> 0) / 4294967296;
            };
        };
        this.prngA = new sfc32(tokenData.hash.substring(2, 34));
        this.prngB = new sfc32(tokenData.hash.substring(34, 66));
        for (let i = 0; i < 1e6; i += 2) {
            this.prngA();
            this.prngB();
        }
    }
    rd()              { this.useA = !this.useA; return this.useA ? this.prngA() : this.prngB(); }
    rn(a, b)          { return a + (b - a) * this.rd(); }
    ri(a, b)          { return Math.floor(this.rn(a, b + 1)); }
    rb(p)             { return this.rd() < p; }
    e(arr)            { return arr[this.ri(0, arr.length - 1)]; }
    shuffle(arr)      { /* Fisher-Yates */ }
}
```

Pre-computation: 410 random values are cached in `precomputedRandom[]` at startup and reused during rain rendering to determine which particles are shown.

---

## 2. Weather Palette System

16 weather-themed palettes, each with a weight for weighted random selection:

| Palette | Weight | Character |
|---------|--------|-----------|
| Unforgettable Summers | 2 | Lush greens, yellows |
| Galicia | 2 | Muted greens |
| Happy Sunset | 1 | Oranges, warm yellows |
| Gloom | 1 | Dark grays |
| Muddy Monday | 3 | Ochres, earth tones |
| Melancholy | 3.4 | Teals, cold blues |
| Memories | 1.5 | Dusty blues, warm beige |
| Monday | 1 | Cool blues |
| Allnighter | 2 | Dark navy, accent pops |
| Introspection | 1 | Muted purples, blues |
| Sarasota | 2 | Warm pastels, aquas |
| Rhapsody | 1.5 | Bright pops on neutral |
| Isas | 2 | Warm cream, earth |
| Rain or Shine | 2 | Teals, greens |
| Umbrella Bonding | 2 | Forest greens |
| Tuesday | 1.5 | Neutral grays |

Each palette object has:
- `name` = palette name
- `weight` = selection weight
- `inkColor` = stroke/ink color
- `fillColor` = primary fill color
- `bgRectColor` = background rectangle color
- `bgCircleColors[]` = background circle fill colors
- `fgCircleColors[]` = foreground circle fill colors
- `sparkleColorsLight[]` = dot/sparkle colors (lighter variant)
- `sparkleColorsDark[]` = dot/sparkle colors (darker variant)
- `paperColor` = paper/background color
- `extraBgColor` (optional) = extra background color

### Weighted Random Selector

```js
function weightedRandomSelect(items) {
    let total = 0;
    for (let i = 0; i < items.length; i++) total += items[i].weight;
    let pick = prng.rd() * total;
    for (let i = 0; i < items.length; i++) {
        if (pick < items[i].weight) return items[i].value;
        pick -= items[i].weight;
    }
}
```

A second `weightedRandomSelect()` call selects the cloud type (1–28) with its own weights.

---

## 3. Grid Rectangle System

The art is built from a 51×71 grid of 24px cells. The function `placeRectangles(widths, heights)` attempts to place rectangles of given dimensions:

```js
function placeRectangles(widths, heights) {
    for (let col = 0; col < densityGridCols - max(widths); col++)
        for (let row = 0; row < densityGridRows - max(heights); row++) {
            let w = prng.e(widths), h = prng.e(heights);
            // check occupancy, compute arc type, layer, quadrant
            // if valid cell: mark tileDensityGrid[col][row] = false, push to rectangleData[]
            rectangleData.push(new RectangleShape(col, row, w, h, arcType, layer, quadrant, fillColor));
        }
}
```

Each rectangle is a `RectangleShape` object: `{ gridCol, gridRow, gridWidth, gridHeight, arcType (1-6), layer (1-3), quadrant (0-3), fillColor }`.

### Arc Types (h = 1–6)

| Type | Description |
|------|-------------|
| 1 | Single arc (half circle) |
| 2 | Two opposing arcs |
| 3 | Three arcs (with fA/fB corrections) |
| 4 | Diagonal arc |
| 5 | Double parallel arcs |
| 6 | Spiral (two offset arcs with size corrections) |

Arc orientation and size corrections for specific rectangle sizes are handled by `computeArcCorrections()`.

### Cloud Types (t3 = 1–28)

28 cloud templates define different `placeRectangles()` call patterns:

- **cloudType = 1–5**: Simple, sparse (volume tier 0 — very light)
- **cloudType = 6–9**: Medium density (tier 1)
- **cloudType = 10–16**: Complex patterns (tier 2)
- **cloudType = 17–19**: Dense (tier 3)
- **cloudType = 20–28**: Maximum complexity (tier 4)

Volume tier (`cloudVolumeTier = 0–4`) is derived from cloud type and affects rain radius and noise parameters.

---

## 4. Weather Simulation

### Noise Seed
The first 16 hex characters of the token hash seed p5's Perlin noise:
```js
const noiseSeed = parseInt(tokenData.hash.slice(0, 16), 16);
```

### Barometric Pressure and Rainfall

```js
// rN = noise radius offset (0-150 depending on volume tier)
// rM = max rain bubble radius (70-550 depending on tier)
// rt = rainfall percentage (mapped from rM via linear interp)
// ae = barometric pressure in hPa (978-1025, mapped from rN)
```

| Tier | rM range | rN range |
|------|----------|----------|
| 0 | 70–160 | 40–100 |
| 1 | 90–350 | 30–90 |
| 2 | 120–430 | 20–70 |
| 3 | 160–480 | 10–50 |
| 4 | 190–550 | 0–30 |

Higher rainfall % → lower barometric pressure (more rain = lower pressure).

### Cloud/Bubble System (`generateCloudBubbles`)

Bubbles are packed using a **Signed Distance Function** approach:

```js
function signedBubbleDistance(point, bubbles) {
    // returns minimum distance from point to edge of any bubble
    let distances = bubbles.map(b =>
        Math.sqrt((b.pos.x - point.x)² + (b.pos.y - point.y)²) - b.radius - noiseRadiusOffset
    );
    return min(distances);
}
```

`generateCloudBubbles()` runs up to 50,000 iterations, placing random points and accepting them if `signedBubbleDistance() > 0`. Each accepted bubble has:
- `pos`: {x, y} position
- `radius`: bubble radius
- `area`: area = π × r²

### Precipitation Coverage (`computePrecipitation`)

```js
// Total area covered by bubbles relative to artwork area
// pG = clamp(0, 100, floor(100 * totalBubbleArea / canvasArea))
```

### Hurricane/Cyclone Modes (`initWeatherMode`)

Special weather modes activate based on rainfall and pressure:

```js
if (rainfallPercent >= 70 && barometricPressure <= 999 && cloudType < 9) {
    hurricaneCycloneMode = prng.rd() < 0.5 ? 1 : 0;  // hurricane or normal
} else if (rainfallPercent > 50 && rainfallPercent < 70 && barometricPressure <= 1020 && cloudType >= 3 && cloudType <= 19) {
    hurricaneCycloneMode = prng.rd() < 0.4 ? 2 : 0;  // cyclone or normal
} else {
    hurricaneCycloneMode = 0;
}
```

---

## 5. Rain Simulation

### Rain Types (n = 1–8)

8 rain types with 6 direction variants each (ad = 0–5):

| Type | Character |
|------|-----------|
| 1 | Straight down |
| 2 | Angle 225° |
| 3 | Angle 270° |
| 4 | Noise-guided diagonal |
| 5 | Complex diagonal flows |
| 6 | Near-horizontal |
| 7 | Near-vertical (light angle) |
| 8 | Wide spread diagonal |

Rain angle `n3` is computed by `rainTypes(noiseValue, particleIndex)` combining base angles, direction variants, and noise-driven perturbations.

### Particle Simulation (`rR`)

Three simulation modes based on `hurricaneCycloneMode`:

**Normal rain (hc=0):** 27,000 iterations per particle
```js
// Uses Perlin noise field for angle
let noiseVal = noise(pos.x * 5e-4, pos.y * 5e-4);
rainTypes(noiseVal, idx);  // sets rainAngle n3
pos.add(createVector(cos(n3), sin(n3)));
ellipse(pos.x, pos.y, gapSize * j);
// Fade via lerpRGBColor toward paper when iteration > tZ
```

**Hurricane (hc=1):** 10,000 iterations with spiral attractor
```js
let f = createVector(tM * pos.x + 3 * pos.y, -tM * pos.x + 2 * pos.y);
pos.x += 5e-4 * f.x;
pos.y += 5e-4 * f.y;
```

**Cyclone (hc=2):** 5,000 iterations with linear drift
```js
let f = createVector(1 * pos.x + 0 * pos.y, 0 * pos.x + 1 * pos.y);
pos.x += 0.001 * f.x;
pos.y += 0.001 * f.y;
```

### Particle Visibility (`pR[]`)

Pre-computed random values gate particle rendering:
```js
if (pR[idx] >= precipitationCoverage / 100) {
    noFill(); noStroke();  // particle not drawn
}
```

This creates the effect that lighter rain shows fewer particles.

---

## 6. Rendering Pipeline

The `draw()` function uses `renderStep` (currentRenderStep, 0–9) as a state machine, advancing by 1 each frame at `frameRate(5)`:

| renderStep | Operation |
|----|-----------|
| 0 | Base outlines: `initWeatherMode()`, `generateCloudBubbles()`, `computePrecipitation()`, `drawCurvedArcs()`, background gray, `assignGridSizes()`, `findOverlappingCircles()` — setup and debug outlines |
| 1 | Cloud dots debug view |
| 2 | Dot fill pass 1 (black, `drawDotPass(3)`) |
| 3 | Dot fill pass 2 (`drawDotPass(0)`) |
| 4 | Cloud shapes debug (`drawBubbleDebug(cloudBubbles)`) |
| 5 | Rain outlines pass 1 (`renderRain(0)`) |
| 6 | Rain colored pass 2 (`renderRain(1)`) |
| 7 | Border mask (`drawBorderMask(0)`) |
| 8 | **Main render** — full layered composition |
| 9 | Final grain (`renderGrain(1)`, `renderGrain(0)`), then `noLoop()` |

### renderStep=8 Main Render Sequence

21 operations in order:
1. `background(fillColor)` — fill with primary color
2. `drawFilledRectangles()` — draw filled colored rectangles
3. `drawCurvedArcs()` — draw arc curves inside rectangles
4. `drawFilledRectangles()` again
5. `drawCurvedArcs()` again
6. `drawBorderMask(2)` — border mask (no stroke)
7. `renderTexture(20,400)`, `renderTexture(30,300)`, `renderTexture(10,100)` — texture ellipses
8. `drawMicroDots(100, 4, bgRectColor, 0)` — micro dots (BURN blend mode)
9. `drawArcStrokeOutlines()` — rectangle stroke marks
10. `drawSparkleDots(15*dotDensityMultiplier, 3, 2)`, `drawSparkleDots(30*dotDensityMultiplier, 5, 1)` — sparkle dots
11. `drawMicroDots(3*dotDensityMultiplier, 8, bgRectColor, 1)` — more micro dots
12. `drawSparkleDots(2*dotDensityMultiplier, 4, 1)` — more sparkles
13. `renderRain(3)` — rain (particle mode with tail)
14. `drawBorderMask(1)` — border mask with outline
15. `renderTexture(20,200)` — more texture
16. `drawDotPass(1)` — colored dots
17. `renderFog(1)`, `renderFog(2)` — fog passes (BURN blend)
18. `drawMicroDots(3*dotDensityMultiplier, 6, fillColor, 1)` — final micro dots
19. `renderRain(2)` — rain colored final pass
20. `renderTexture(20,200)` — more texture
21. `drawSparkleDots(5*dotDensityMultiplier, 8, 2)` — final sparkles

---

## 7. Rendering Functions

### `drawCurvedArcs()` — Draw Curved Arc Shapes

Renders the decorative arc patterns inside each rectangle using `drawFilledArc()` (filled arcs) and `drawOutlineArc()` (outline arcs). Each arc is drawn as concentric rings with `concentricStep` step size:

- z=1: concentricStep=0.5 (finest rings)
- z=2: concentricStep=1
- z=3: concentricStep=2 (coarsest)
- z=4: concentricStep=4

### `assignGridSizes()` — Set Grid (assign arc sizes and colors)

Pre-assigns to each circle position a tone size from lookup tables keyed by `arcArea × layer`:

```js
// For each circleGrid entry: look up size table by (arcWidth*arcHeight, layerDepth)
// Shuffle the size options and pick one
// Store in toneGrid[], colorGrid2[], colorGrid3[]
```

### `findOverlappingCircles()` — Locate Overlapping

Filters `allCircleCenters[]` (all potential circle centers) against `cloudBubbles[]` (rain bubbles) to find circles inside clouds:
```js
overlappingCircles = allCircleCenters.filter(e => cloudBubbles.some(b => dist(e.x, b.pos.x, e.y, b.pos.y) < b.radius));
```

### `renderFog(pass)` — Fog Effect

Two passes of noise-driven ellipses using `BURN` blend mode:
```js
blendMode(BURN);
// Grid scan at 4-pixel resolution
// noise(x * 0.07, y * 0.19) drives fog density
// Two threshold bands per pass produce wispy fog
```

### `renderTexture(count, scale)` — Texture Dots

Scattered semi-transparent ellipses for painterly texture:
```js
fill(uiColor);  // nearly transparent
// Random positions weighted toward center or edge based on n (render step)
// Size = 2 * scale * random(0.005, 3), diminishing with each repetition
```

### `drawMicroDots(count, size, color, mode)` — Micro Dots

Two rendering modes:
- mode=0: BURN blend mode with near-transparent fill (creates subtle texture)
- mode=1: Solid fill at given color, clustered in small groups

### `drawSparkleDots(count, size, half)` — Sparkle Dots

Colored dot clusters drawing 3-row stacked ellipses per position:
```js
for each sparkle:
    for r in 0..4:
        ellipse(rx + rand, ry - r/7, size + rand + r/5, size + rand)
        ellipse(rx + rand, ry - r/7, size + rand + r/5, size + rand)
```

### `renderGrain(pass)` — Pixel Grain

Two passes of grain noise:
- pass=0: 200,000 pixels, size 1-2
- pass=1: 1,200,000 pixels, size 0.5-1

Uses alternating dark/light semi-transparent fills. "Gloom" and "Introspection" have slightly different grain intensities.

---

## 8. Color Utilities

### `lerpRGBColor(c1, c2, t)`

Linear interpolation in RGB space (not CIELAB like Monument/Fidenza):
```js
// r = r1 + (r2 - r1) * t
// g = g1 + (g2 - g1) * t
// b = b1 + (b2 - b1) * t
```

Used for rain fade-out: particles gradually fade toward the paper color over iterations.

### `randomizeColor(c, dh, ds, db)`

Adds small random jitter to hue, saturation, brightness in HSB space:
```js
hue' = (hue + R.ri(-dh, dh) + 360) % 360
sat' = clamp(sat + R.ri(-ds, ds), 0, 100)
bri' = clamp(bri + R.ri(-db, db), 0, 100)
```

---

## 9. Key Parameters and Traits

| Parameter | Range | Description |
|-----------|-------|-------------|
| Palette | 16 options | Weather color theme |
| Cloud type | 1–28 | Arc arrangement complexity |
| Volume tier | 0–4 | Cloud density (derived from type) |
| Rain type | 1–8 | Rain flow pattern |
| Direction | 0–5 | Rain angle variant |
| Hurricane mode | 0/1/2 | None / hurricane / cyclone |
| Barometric pressure | 978–1025 hPa | Weather condition indicator |
| Rainfall | 0–100% | How much rain falls |
| Precipitation | 0–100% | Coverage area of clouds |
| Ratio | 0/1/2 | Aspect ratio mode |
| Flip X | 0/1 | Horizontal mirror |
| Flip Y | 0/1 | Vertical mirror |

---

## 10. What Makes Forecast Look Like Forecast

1. **Weather metaphor**: Every visual element maps to a meteorological concept — clouds (bubbles), rain (particles), pressure (hPa), coverage (%).

2. **Arc-based cloud forms**: The grid of decorative arcs creates abstract cloud formations that feel organic despite being generated from a rigid 24px grid.

3. **Noise-guided rain**: Perlin noise gives each rain type flowing, believable directionality rather than uniform straight lines.

4. **Hurricane/cyclone**: The spiral and drift attractors create dramatically different rain patterns that swirl or drift diagonally — rare but visually striking.

5. **Layered fog passes**: Two BURN-blended fog passes with noise thresholds create convincing atmospheric depth.

6. **Grain**: The 1.4M-pixel grain pass (renderStep=9) at the very end unifies all the layers into a coherent atmospheric texture.

7. **Palette chemistry**: Each palette is carefully tuned so its `sparkleColorsLight`/`sparkleColorsDark` dot colors, `bgCircleColors`/`fgCircleColors` circle colors, and paper all work together to evoke a specific weather mood.
