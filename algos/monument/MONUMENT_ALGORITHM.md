# Drawings for a Monument — Reverse Engineering Notes

Source: `https://generator.artblocks.io/1/0xababababab20053426ad1c782de9ea8444358070/3000000`  
Author: Jeff Davis. Art Blocks Explorations, December 2025.

This document is a complete description of the original algorithm, extracted from the generator source. The algorithm generates hand-drawn geometric studies — rectangles arranged in linear frameworks with pencil guidelines, painted color fills, and black outlines. Each output pays tribute to one of 103 Art Blocks Curated projects by using that project's color palette.

---

## Design Space

The artwork uses a **4:3 landscape** aspect ratio. The canvas fills the window, centered:

```js
if (w/h > 4/3) {
    ph = h;
    pw = h * 4/3;
} else {
    pw = w;
    ph = w * 3/4;
}
px = (w - pw) / 2;  // horizontal offset to center
py = (h - ph) / 2;  // vertical offset to center
```

Internal coordinates use a **24 wide x 18 tall** grid. Two scale factors convert grid units to pixels:

```js
u  = pw / 24;    // one grid unit in pixels
tu = u / 40;     // texture unit — used for hand-drawn line rendering
```

All rectangle coordinates (x, y, width, height) are stored in grid units and multiplied by `u` at render time. The `px`/`py` offsets translate the origin to the canvas center.

The background is a warm off-white paper color: `HSB(32, 5, 97)`.

---

## 1. Randomness — Dual SFC32 PRNG

The algorithm uses the standard Art Blocks dual-PRNG pattern: two SFC32 generators seeded from opposite halves of the token hash, with a 1M-iteration warmup.

### PRNG Construction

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
        this.prngA = new sfc32(tokenData.substr(2, 32));   // hash chars 2-33
        this.prngB = new sfc32(tokenData.substr(34, 32));   // hash chars 34-65
        for (let i = 0; i < 1e6; i += 2) {
            this.prngA();
            this.prngB();
        }
    }
```

### PRNG Helpers

```js
random_dec()          // alternates A/B, returns float in [0, 1)
random_num(a, b)      // uniform float in [a, b)
random_int(a, b)      // uniform integer in [a, b] inclusive
random_bool(p)        // true with probability p
random_choice(list)   // uniform pick from array
```

The alternation between generators A and B on every call is deterministic — `useA` toggles each time `random_dec()` is called.

### scramble (Fisher-Yates Shuffle)

```js
function scramble(array) {
    let shuffled = array;          // note: mutates in-place, no copy
    for (let i = shuffled.length - 1; i > 0; i--) {
        let j = R.random_int(0, i);
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}
```

Used throughout the tribute color system to randomize palette order.

---

## 2. Tribute Color System

Each output is associated with one of **103 tribute entries** (ids 0–102), each honoring an Art Blocks Curated project. The tribute is chosen uniformly at random:

```js
project = R.random_choice(tributes);
```

Each tribute has an `id`, `title`, and `colors()` function that returns an array of HSB triples `[h, s, b]` where h is 0–360 and s/b are 0–100. The color generation strategy varies per tribute:

### Strategy Categories

**Fixed palettes** — a static set of colors, possibly shuffled:
```js
// id 8: NimBuds
colors: function() {
    let colors = [[344, 58, 95], [186, 84, 85], [158, 67, 85], [45, 84, 95]];
    colors = scramble(colors);
    return colors;
}
```

**Random hue walks** — generate colors by stepping through hue space:
```js
// id 0: Chromie Squiggle
colors: function() {
    let colors = [];
    let h = R.random_int(0, 360);
    let s = R.random_int(4, 8);
    let d = R.random_choice([-1, 1]);
    for (let i = 0; i < s; i++) {
        colors.push([(h + (i * 30 * d) + 360) % 360, 100, 100]);
    }
    return colors;
}
```

**Palette selection with CIELAB interpolation** — choose a base palette, then derive intermediate colors using `betterLerpHSB`:
```js
// id 1: Genesis
colors: function() {
    let bg = [R.random_int(0, 360), R.random_int(55, 100), R.random_int(80, 100)];
    let p1 = [R.random_int(0, 360), R.random_int(55, 100), R.random_int(80, 100)];
    // ensure hue distance >= 60
    while (Math.min(Math.abs(p1[0] - bg[0]), 360 - Math.abs(p1[0] - bg[0])) < 60) {
        p1[0] = R.random_int(0, 360);
    }
    let p2 = [R.random_int(0, 360), R.random_int(55, 100), R.random_int(80, 100)];
    while (Math.min(Math.abs(p2[0] - p1[0]), 360 - Math.abs(p2[0] - p1[0])) < 60) {
        p2[0] = R.random_int(0, 360);
    }
    let c1 = betterLerpHSB(bg, p1, 0.4);
    let c2 = betterLerpHSB(c1, p1, 0.4);
    let c3 = betterLerpHSB(c2, p2, 0.5);
    return [bg, c1, c2, c3];
}
```

**Multi-palette with random selection** — pick from multiple curated sub-palettes:
```js
// id 28: Fidenza — uses power-law biased selection
colors: function() {
    let c;
    if (R.random_bool(0.5)) {
        c = choices[0];        // 50% chance of the first (largest) palette
    } else {
        c = R.random_choice(choices);
    }
    let used = [];
    let colors = [];
    for (let i = 0; i < Math.min(8, c.length); i++) {
        let selected = Math.floor(Math.pow(R.random_dec(), 2) * c.length);
        while (used.includes(selected)) {
            selected = Math.floor(Math.pow(R.random_dec(), 2) * c.length);
        }
        used.push(selected);
        colors.push(c[selected]);
    }
    return colors;
}
```

### Color Capping

After the tribute function returns, colors are capped to at most 5–8 entries:

```js
colors = project.colors().slice(0, Math.min(project.colors().length, R.random_int(5, 8)));
```

**Important:** `project.colors()` is called **twice** here — once for the `.length` check and once for the `.slice()`. Each call consumes PRNG draws, meaning the palette generation runs twice with different random sequences. This is a quirk of the original code.

### Complete Tribute List (103 entries)

| ID | Title | ID | Title |
|---|---|---|---|
| 0 | Chromie Squiggle | 52 | Memories of Qilin |
| 1 | Genesis | 53 | Skulptuur |
| 2 | Construction Token | 54 | Paper Armada |
| 3 | Dynamic Slices | 55 | Anticyclone |
| 4 | Cryptoblots | 56 | Phototaxis |
| 5 | Elevated Deconstructions | 57 | Gumbo |
| 6 | Singularity | 58 | Meridian |
| 7 | Ignition | 59 | Incomplete Control |
| 8 | NimBuds | 60 | Cargo |
| 9 | HyperHash | 61 | Void |
| 10 | Unigrids | 62 | Running Moon |
| 11 | Ringers | 63 | Friendship Bracelets |
| 12 | Spectron | 64 | Good, Computer |
| 13 | 27-Bit Digital | 65 | Fontana |
| 14 | Archetype | 66 | 100 Untitled |
| 15 | 720 Minutes | 67 | Tide Predictor |
| 16 | Apparitions | 68 | Generative Loot |
| 17 | Inspirals | 69 | Loom |
| 18 | Aerial View | 70 | Rapture |
| 19 | Synapses | 71 | Alien Insects |
| 20 | Algobots | 72 | Gazers |
| 21 | Elementals | 73 | Formation |
| 22 | Subscapes | 74 | Asemica |
| 23 | Watercolor Dreams | 75 | Sinter |
| 24 | Bubble Blobby | 76 | The Harvest |
| 25 | AlgoRhythms | 77 | QQL |
| 26 | Frammenti | 78 | Seed Capital |
| 27 | The Blocks of Art | 79 | Screens |
| 28 | Fidenza | 80 | Zenerative Ix |
| 29 | Dreams | 81 | Ecumenopolis |
| 30 | CENTURY | 82 | Deafbeef: Glitchbox |
| 31 | glitch crystal monsters | 83 | Light Leaks |
| 32 | Endless Nameless | 84 | Dipolar |
| 33 | Pigments | 85 | Spaghetti Bones |
| 34 | Scribbled Boundaries | 86 | Fleeting |
| 35 | phase | 87 | Network A |
| 36 | Geometry Runners | 88 | Blind Spots |
| 37 | Elevated Deconstructions | 89 | Rituals - Venice |
| 38 | Empyrean | 90 | Primordial |
| 39 | Ode to Roy | 91 | Divisions |
| 40 | Bauhaus Blocks | 92 | Divenire |
| 41 | Parcels | 93 | Trossets |
| 42 | Brushpops | 94 | Cosmic Reef |
| 43 | Ensō | 95 | GORGO |
| 44 | Antennas | 96 | 923 Empty Rooms |
| 45 | EnergySculpture | 97 | Torrent |
| 46 | The Eternal Pump | 98 | Ceramics |
| 47 | Obicera | 99 | Box Light Studies |
| 48 | Return | 100 | BUSY |
| 49 | Catharsis | 101 | Gas Wars |
| 50 | Fragmented | 102 | Quine |
| 51 | entretiempos | | |

---

## 3. Paint Color Simulation

This is the most novel system in the algorithm. It maps ideal HSB colors to simulated physical paint colors, making digital fills look like real gouache or watercolor on paper.

### Reference Pigment Table

The system uses a lookup table of 13 reference hues, representing real paint pigments arranged around the color wheel:

```js
function paintColor(h, s, b) {
    let p = [
        [5, 89, 84],       // cadmium red
        [9, 82, 93],        // vermilion
        [25, 95, 100],      // orange
        [33, 100, 100],     // cadmium yellow deep
        [56, 100, 100],     // cadmium yellow
        [70, 80, 86],       // yellow-green
        [138, 78, 77],      // viridian
        [175, 99, 71],      // teal
        [187, 100, 77],     // cerulean
        [195, 70, 90],      // sky blue
        [219, 97, 78],      // ultramarine
        [325, 85, 72],      // magenta
        [354, 92, 74]       // alizarin crimson
    ];
    let k = [240, 3, 13];   // "black" pigment (dark blue-black)
    let w = [40, 1, 99];    // "white" pigment (warm near-white)
```

### Hue Interpolation

The input hue `h` is located between two adjacent pigments, and the algorithm interpolates between them in CIELAB space:

```js
    // Wrap-around for hues below the first pigment or above the last
    if (h < p[0][0]) {
        let t = (h + 360 - p[p.length-1][0]) / (360 - p[p.length-1][0] + p[0][0]);
        // CIELAB lerp between last pigment (alizarin) and first (cadmium red)
        c = betterLerp(color(p[p.length-1]), color(p[0]), t);
    } else if (h > p[p.length-1][0]) {
        let t = (h - p[p.length-1][0]) / (360 - p[p.length-1][0] + p[0][0]);
        c = betterLerp(color(p[p.length-1]), color(p[0]), t);
    } else {
        // Find the bracket [p[index], p[index+1]] containing h
        let index = 0;
        while (index < p.length - 1 && !(h >= p[index][0] && h <= p[index+1][0])) {
            index++;
        }
        let t = (h - p[index][0]) / (p[index+1][0] - p[index][0]);
        c = betterLerp(color(p[index]), color(p[index+1]), t);
    }
```

### Saturation & Brightness Mapping

After finding the base pigment color `c`, the algorithm simulates mixing with white and black pigments. The key insight: the **maximum achievable saturation and brightness are limited by the pigment**, not the ideal HSB value.

```js
    let maxw = saturation(c);     // max saturation from the pigment interpolation
    let maxk = brightness(c);     // max brightness from the pigment interpolation
    let f = (s / 100) * (b / 100);  // combined saturation-brightness factor

    // Linear range: white pigment → input value
    let s1 = w[1] + (s / 100) * (100 - w[1]);       // saturation toward white
    let b1 = k[2] + (b / 100) * (w[2] - k[2]);       // brightness from black to white

    // Pigment-limited range: white pigment → pigment max
    let s2 = w[1] + (s / 100) * (maxw - w[1]);       // saturation toward pigment max
    let b2 = k[2] + (b / 100) * (maxk - k[2]);       // brightness toward pigment max

    // Blend between ideal and pigment-limited based on combined factor
    let news = s1 + f * (s2 - s1);
    let newb = b1 + f * (b2 - b1);
    return color(h, news, newb);
}
```

The effect: fully saturated bright colors look like concentrated pigment; desaturated or dark colors converge toward the white or black pigment tones. Colors that are both low-saturation and low-brightness are nearly unaffected. This creates the characteristic "paint mixed on a palette" appearance.

---

## 4. Grid Layout Generation

### Parameter Selection

All layout parameters are drawn in `setup()`:

```js
extension = 0.5 * R.random_choice([1, 1, 2]);  // 0.5 (67%) or 1.0 (33%)
margin = 2 + extension;                          // 2.5 or 3.0 grid units
aw = 24 - 2 * margin;                           // artwork width  (18 or 19)
ah = 18 - 2 * margin;                           // artwork height (12 or 13)

horizontal = R.random_bool(0.4);                 // 40% horizontal, 60% vertical
if (horizontal) {
    r = R.random_int(5, 12);                     // 5–12 rectangles
} else {
    r = R.random_int(5, 18);                     // 5–18 rectangles
}
let rt = R.random_int(1, 3);                     // rectangle thickness: 1–3 units
```

### Rectangle Placement

Rectangles are placed in a single row (or column), centered in the artwork area:

```js
if (horizontal) {
    rw = aw;                                     // full artwork width
    rh = Math.min(rt, Math.floor(ah / r));       // capped so they fit
    rx = margin;
    ry = margin + (ah - r * rh) / 2;            // vertically centered
} else {
    rh = ah;                                     // full artwork height
    rw = Math.min(rt, Math.floor(aw / r));
    rx = margin + (aw - r * rw) / 2;            // horizontally centered
    ry = margin;
}
```

Each rectangle is `[x, y, width, height]` in grid units. For vertical orientation, rectangles tile left-to-right; for horizontal, top-to-bottom.

### 50% Random Rotation

At the start of `draw()`, there is a 50% chance the entire composition is rotated 180 degrees:

```js
if (R.random_bool(0.5)) {
    translate(w, h);
    rotate(PI);
}
```

---

## 5. Grid Transformations

Transformations are applied to the rectangle array in a fixed order. Each is controlled by boolean flags drawn in `setup()`.

### Boolean Flags

| Flag | Probability | Purpose |
|---|---|---|
| `merge` | 50% | Combine adjacent rectangles into one |
| `skip` | 50% | Remove some rectangles, creating gaps |
| `process` | 75% | Apply subdivision or endcaps |
| `subdivision` | 40% | Subdivide one rectangle (vs. endcaps) |
| `doublecap` | 30% | Add caps at both ends (vs. one end) |
| `alternate` | 50% | Remove every other rectangle |
| `symmetry` | 20% | Force mirror symmetry in all operations |
| `partial` | 40% | Partial outline mode |
| `random` | 10% | Random color assignment |
| `consecutive` | 50% | Consecutive color assignment |

### 5a. Merge (50% chance, requires > 6 rectangles)

Combines `ma` adjacent rectangles starting at index `mi` into a single large rectangle:

```js
if (merge && cc > 6) {
    if (symmetry) {
        // ma must have same parity as cc, centered
        ma = minr + R.random_int(0, Math.floor((maxr - minr) / 2)) * 2;
        mi = Math.floor((cc - ma) / 2);
    } else {
        ma = R.random_int(2, cc - 4);       // merge 2 to (count-4)
        mi = R.random_int(0, cc - ma);      // starting position
    }
}
```

The merged rectangle replaces its constituents in both the `pr` (pencil) and `or` (outline) arrays.

### 5b. Alternate / Skip

If **not merged**, odd count, >= 7 rectangles, and `alternate` is true: removes every other rectangle (indices 1, 3, 5, ...).

Otherwise, if `skip` and > 4 rectangles: removes 1–3 random non-adjacent rectangles from the interior (never the first or last). With `symmetry`, removals are mirrored around the center.

Skipped rectangles are stored in `sr` — their guidelines still appear as pencil lines spanning the full width/height.

### 5c. Process: Subdivision or Endcaps (75% chance)

Applied when `process` is true or the rectangle count drops below 5.

**Subdivision** (`subdivision` flag, 40% of process cases):
- Picks one rectangle (center one if `symmetry`, else random)
- Finds all integer divisors of the rectangle's extent along the stacking axis
- Randomly picks a divisor and splits the rectangle into equal parts

```js
let dv = [];
for (let i = 2; i <= sb; i++) {
    if (sb % i === 0) {
        dv.push([sb / i, i]);    // [size of each part, count]
    }
}
let di = dv[R.random_int(0, dv.length - 1)];
```

**Note:** If `symmetry` is active and the rectangle count is even, subdivision is forced off (endcaps are used instead).

**Endcaps** (when subdivision is not used):
- Identifies groups of adjacent rectangles
- Adds cap rectangles at the beginning and/or end of each group
- `doublecap`: caps at both ends; otherwise caps at one end (randomly beginning or end)
- Cap size: `R.random_int(1, emax)` where `emax` depends on orientation and doublecap

The existing rectangles are shrunk to make room for the caps. Endcap indices are tracked in `ei` for later use in color assignment and partial outline logic.

---

## 6. Color Assignment

After transformations, colors from the paint palette are assigned to a subset of rectangles.

```js
let np = Math.min(palette.length, or.length);
```

Three strategies, selected by the `random` and `consecutive` flags:

### Random (10% chance)

```js
if (random) {
    // Collect all small rectangles (area < 40), excluding endcaps when skipped
    let ar = [];
    for (let i = 0; i < or.length; i++) {
        if (!(si.length > 0 && doublecap && ei.includes(i)) && wu * hu < 40) {
            ar.push([i, [xu, yu, wu, hu]]);
        }
    }
    ar = scramble(ar);
    let selected = ar.slice(0, Math.min(np, ar.length));
    // ... assign palette colors in order to shuffled selection
}
```

### Consecutive (50% of remaining = ~45%)

Picks a random starting index and assigns colors to a contiguous run of small rectangles. If it runs out of rectangles before using all colors, it retries from an earlier starting position.

### By Size (default, ~45%)

Sorts rectangles by area (smallest first) and assigns colors to the smallest ones:

```js
ora.sort((a, b) => a[1][2] * a[1][3] - b[1][2] * b[1][3]);
for (let i = 0; i < Math.min(np, ora.length); i++) {
    if (wu * hu < 40) {
        pnt.push([xu, yu, wu, hu, palette[i]]);
    }
}
```

**Key rule:** Rectangles with area >= 40 grid units are **always excluded** from coloring. This ensures large merged rectangles stay unpainted.

---

## 7. Partial Outline Mode

When `partial` is true (40% chance), the algorithm selectively determines which rectangles get thick outlines, rather than outlining all of them.

The logic checks whether painted rectangles include endcaps, subdivisions, or both:

| Painted includes endcaps? | Painted includes non-endcaps? | Outline set |
|---|---|---|
| Yes | Yes | All rectangles |
| Yes | No | Endcaps only |
| No | Yes | Non-endcaps only |
| Neither (no endcaps exist) | — | Painted rects + unpainted subdivisions |

When `partial` is false, all rectangles in `or` get outlines.

The outline set is converted to line segments using `convertToLines()`.

---

## 8. Line Deduplication — convertToLines

Rectangles are converted to line segments with automatic merging of overlapping/adjacent segments on the same axis:

```js
function convertToLines(ra) {
    let hs = [];  // horizontal segments grouped by y-coordinate
    let vs = [];  // vertical segments grouped by x-coordinate
    for (let i = 0; i < ra.length; i++) {
        // Add top, bottom edges to hs; left, right edges to vs
        // Group by coordinate, merge overlapping segments
    }
    // mergeSegments: sort by start, combine overlapping ranges
    // Convert to [x1, y1, x2, y2] line format
    return lines;
}
```

This prevents double-drawing of shared edges between adjacent rectangles.

---

## 9. Guideline Extensions

Full-span pencil lines (those crossing the entire drawing width or height) are extended by `extension` units (0.5 or 1.0) beyond the drawing bounds:

```js
for (let i = 0; i < ul.length; i++) {
    let [x1, y1, x2, y2] = ul[i];
    if (y1 === y2 && (x2 - x1) === dw) {
        ul[i] = [x1 - extension, y1, x2 + extension, y2];
    } else if (x1 === x2 && (y2 - y1) === dh) {
        ul[i] = [x1, y1 - extension, x2, y2 + extension];
    }
}
```

Skipped rectangles also contribute guideline-only lines spanning the full drawing extent.

---

## 10. Rendering

Three layers are drawn in order: pencil guidelines, paint fills, then outlines.

```js
// 1. Pencil guidelines
for (let i = 0; i < ul.length; i++) {
    pencilLine(x1u * u + px, y1u * u + py, x2u * u + px, y2u * u + py, pencil);
}
// 2. Painted rectangles
for (let i = 0; i < pnt.length; i++) {
    paintRect(xu * u + px, yu * u + py, wu * u, hu * u, col, paper);
}
// 3. Outlines
for (let i = 0; i < olc.length; i++) {
    outlineLine(x1u * u + px, y1u * u + py, x2u * u + px, y2u * u + py, crayon);
}
noLoop();
```

### 10a. Pencil Guidelines

Thin gray lines (`HSB(0, 0, 75)`) simulating pencil marks on paper. The hand-drawn effect comes from random endpoint overshoot and scattered dots along the line.

```js
function pencilLine(x1, y1, x2, y2, c) {
    let ud = tu;                    // undershoot range
    let od = tu;                    // overshoot range
    let minw = 0.55 * tu;          // min stroke weight
    let maxw = 0.75 * tu;          // max stroke weight
    let d = 0.8;                   // dot density (dots per pixel of line length)
    let of = 0.2;                  // offset factor for dot scatter
    let range = 0.4;               // additional random offset range
    let mina = 0;                  // min dot opacity
    let maxa = 1;                  // max dot opacity
    let mins = 0.3 * tu;           // min dot size
    let maxs = tu;                 // max dot size

    // Randomly extend/contract endpoints along the line's major axis
    let v = R.random_num(-ud, od);
    if (abs(x2 - x1) > abs(y2 - y1)) {
        sx = x1 - v; ex = x2 + v;   // horizontal line: extend/contract x
    } else {
        sy = y1 - v; ey = y2 + v;   // vertical line: extend/contract y
    }

    // Draw the main line
    let sw = R.random_num(minw, maxw);
    stroke(c);
    strokeWeight(sw);
    line(sx, sy, ex, ey);

    // Scatter dots along the line for pencil texture
    let l = dist(sx, sy, ex, ey);
    let n = int(l * d);
    for (let i = 0; i < n; i++) {
        let t = R.random_dec();
        let x = lerp(sx, ex, t);
        let y = lerp(sy, ey, t);
        // Offset perpendicular to line direction
        let offset = sw * of + R.random_num(0, sw * range);
        let side = R.random_choice([1, -1]);
        x += side * (-dy / l) * offset;
        y += side * (dx / l) * offset;
        let a = R.random_num(mina, maxa);
        fill(hue(c), saturation(c), brightness(c), a);
        noStroke();
        ellipse(x, y, R.random_num(mins, maxs), R.random_num(mins, maxs));
    }
}
```

### 10b. Painted Rectangles

Fills rectangles with simulated paint color, then adds 8 horizontal and 8 vertical brush strokes for texture.

```js
function paintRect(x, y, rw, rh, c, bg) {
    let d = 8;                      // number of strokes per axis
    let minw = 0.5 * tu;           // min stroke weight
    let maxw = 3.5 * tu;           // max stroke weight
    let sl = 0.008;                // max lighten amount (CIELAB lerp toward paper)
    let sd = 0.007;                // max darken amount (brightness multiplier)

    // Base fill
    fill(hue(c), saturation(c), brightness(c));
    noStroke();
    rect(x, y, rw, rh);

    // 8 horizontal brush strokes
    for (let i = 0; i < d; i++) {
        let sw = R.random_num(minw, maxw);
        let sy = y + R.random_num(sw, rh - sw);
        let sxs = x + R.random_num(sw, rw - sw);
        let sxe = x + R.random_num(sxs - x + sw, rw - sw);
        if (R.random_bool(0.5)) {
            // Lighten: CIELAB lerp toward paper color
            let lighten = R.random_num(0, sl);
            colorMode(RGB);
            stroke(betterLerp(c, bg, lighten));
            colorMode(HSB);
        } else {
            // Darken: reduce brightness
            let darken = R.random_num(1 - sd, 1);
            stroke(color(hue(c), saturation(c), brightness(c) * darken));
        }
        strokeWeight(sw);
        line(sxs, sy, sxe, sy);
    }

    // 8 vertical brush strokes (same logic, rotated axis)
    for (let i = 0; i < d; i++) {
        // ... analogous vertical strokes
    }
}
```

The lighten/darken amounts are extremely subtle (0.7–0.8% variation) — just enough to simulate paint texture without visible color shifts.

### 10c. Outline Lines

Thick dark crayon lines (`HSB(0, 0, 26)`) with the same hand-drawn technique as pencil, but thicker and with denser, more opaque dots.

```js
function outlineLine(x1, y1, x2, y2, c) {
    let ud = 1.7 * tu;             // undershoot range (larger than pencil)
    let od = 0.7 * tu;             // overshoot range (asymmetric)
    let minw = 1.8 * tu;           // stroke weight: ~3x pencil
    let maxw = 2.2 * tu;
    let d = 4;                     // dot density: 5x pencil
    let of = 0.2;
    let range = 0.4;
    let mina = 0.25;               // dots always at least 25% opaque
    let maxa = 0.35;               // max 35% opaque (semi-transparent)
    let mins = 0.3 * tu;
    let maxs = 0.7 * tu;           // slightly smaller max dot size
    // ... same structure as pencilLine
}
```

Key differences from pencil:
- **3x stroke weight** (1.8–2.2 tu vs. 0.55–0.75 tu)
- **5x dot density** (4 dots/px vs. 0.8)
- **Semi-transparent dots** (0.25–0.35 opacity vs. 0–1)
- **Asymmetric overshoot**: undershoots more (1.7 tu) than it overshoots (0.7 tu), giving outlines a slightly "pulled back" feel at endpoints

---

## 11. Color Math Utilities

### betterLerp — CIELAB Interpolation

Interpolates between two p5.js `color` objects in CIELAB space for perceptually uniform blending:

```js
function betterLerp(col1, col2, t) {
    let arr1 = rgbToLab(col1);
    let arr2 = rgbToLab(col2);
    let lab = [];
    lab[0] = arr1[0] + t * (arr2[0] - arr1[0]);
    lab[1] = arr1[1] + t * (arr2[1] - arr1[1]);
    lab[2] = arr1[2] + t * (arr2[2] - arr1[2]);
    return labToRgb(lab);
}
```

### rgbToLab / labToRgb

Standard RGB to CIELAB conversion via XYZ intermediate, using D65 illuminant reference values (95.047, 100, 108.883).

### betterLerpHSB

Convenience function: converts two HSB triples to RGB p5 colors, does CIELAB interpolation via `betterLerp`, converts the result back to HSB:

```js
function betterLerpHSB(hsb1, hsb2, amount) {
    let rgb1 = hsbToRgb(hsb1[0], hsb1[1], hsb1[2]);
    let rgb2 = hsbToRgb(hsb2[0], hsb2[1], hsb2[2]);
    colorMode(RGB);
    let c1 = color(rgb1[0], rgb1[1], rgb1[2]);
    let c2 = color(rgb2[0], rgb2[1], rgb2[2]);
    let c = betterLerp(c1, c2, amount);
    let result = rgbToHsb(red(c), green(c), blue(c));
    colorMode(HSB);
    return result;
}
```

### hsbToRgb / rgbToHsb

Standard conversions. HSB uses h=0–360, s=0–100, b=0–100. RGB uses 0–255.

---

## 12. Traits / Features

Only two metadata traits are exposed:

| Trait | Value |
|---|---|
| **Drawing** | "Claimed" (from on-chain external asset dependency) |
| **Tribute** | The title of the Curated project being honored (e.g., "Fidenza", "Ringers", "Chromie Squiggle") |

---

## 13. What Makes Monument Look Like Monument

The visual character comes from these specific design choices:

1. **Pencil-then-paint-then-outline layering** — the three rendering passes create a convincing analog-art hierarchy: construction lines underneath, paint fills in the middle, confident outlines on top.

2. **Paint color simulation** — the pigment lookup table and saturation/brightness remapping make digital HSB colors behave like physical paint mixed with white and black. This is the single most important visual innovation. Colors look muted and grounded rather than digital.

3. **Scattered dot texture** — both pencil and outline lines scatter semi-transparent ellipses along their paths, perpendicular to the line direction. This creates a hand-drawn, slightly rough texture that reads as graphite and crayon.

4. **Asymmetric outline overshoot** — outline lines undershoot more than they overshoot (1.7 tu vs. 0.7 tu), giving them a "drawn by hand, stopped slightly short" quality rather than perfectly aligned endpoints.

5. **Guideline extensions** — pencil lines extend 0.5–1.0 units beyond the drawing edges, mimicking a real artist's construction lines that overshoot the intended boundary.

6. **Discrete grid geometry** — all rectangles snap to an integer grid (24 x 18 units), producing the clean geometric vocabulary of rectangles, subdivisions, and endcaps. The compositions feel deliberate and studied, not random.

7. **Area-based coloring** — the largest rectangles stay unpainted (area >= 40), and the "by size" strategy paints the smallest first. This creates a consistent visual weight: small forms carry color, large forms are structural.

8. **103 tribute palettes** — the enormous variety of color palettes, each paying homage to a different generative art project, gives every output a distinct mood while the structural vocabulary stays constant.
