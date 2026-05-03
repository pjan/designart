# Stairwaves

## BLUF

Stairwaves builds an image from stacked horizontal bands. Each band shares one contour with the band below it, then generates a new noisy upper contour. That shared-boundary construction makes the image read as layered waves, steps, or terrain rather than as independent stripes.

The pipeline is:

1. Resolve trait-derived parameters, target structural counts, palette data, and independent random domains.
2. Build band boundaries from the bottom of the canvas upward.
3. Assign each band a fill color and optional outline color.
4. Generate open hatch strokes inside each band.
5. Generate shadow shapes anchored to the shared lower boundary of each band.
6. Render the scene from a precomputed scene object to canvas or SVG.
7. Add a frame and optional raster grain.

## The Core Idea

Stairwaves treats the canvas as a stack of filled polygons. The lower edge of a band is the upper edge of the previous band. The next upper edge is created by sampling Perlin noise along the x-axis and offsetting the shared boundary upward.

In simplified form:

```ts
lower = previousUpper
upper = lower.map((point) => ({
  x: point.x,
  y: point.y - noise(point.x, bandIndex) * maxOffset,
}))
polygon = [...lower.reverse(), ...upper]
```

The real implementation also repairs near-top contours, duplicates edge points to stabilize the sides, and extends x samples slightly past the canvas width. The important generative rule is still simple: one contour becomes the next band's floor, then noise cuts a new ceiling above it.

This is why the surfaces can be rendered locally per band. Hatches and shadows do not need to invent separate geometry; they sample between the band's `upper` and `lower` contours.

## Trait And Parameter Flow

Stairwaves stores parameters in named domains. Those domains separate structural layout, contour generation, color, surface detail, and material effects.

| Trait / Parameter Area | Domain | Role |
| --- | --- | --- |
| `waveCount`, `targetWaveCount`, `topMarginRatio`, `bottomMarginRatio` | `structure` | Sets the vertical stack. `targetWaveCount` is rounded and clamped to `2..21`; margins define the usable vertical range. |
| `turbulence`, `controlPointCount`, `noiseScale`, `noiseAmplitude`, `repairStrength` | `contour` | Controls how many x samples shape each contour and how strongly Perlin noise moves the next boundary upward. The `turbulence` trait initializes contour defaults; generation uses the numeric contour fields. |
| `activePaletteName`, `sequenceOffset`, `preserveSandSeaSpecialCase` | `palette` | Selects the repeated color sequence, shifts band colors, chooses the frame color, and optionally applies the Sand & Sea low-count color shift. |
| `enabled`, `weight` | `outline` | Adds a shared outline color around bands and redraws upper outlines after surface passes. |
| `unevenSurface`, `hatchDensity`, `hatchAlpha`, `shadowDensity`, `shadowDepth`, `shadowAlphaMin`, `shadowAlphaMax` | `surface` | Generates per-band hatch strokes and shadow fills. Uneven surface changes how shadow depth is sampled. |
| `frameThickness`, `grainAmount`, `grainBias`, `pixelDensity`, `background` | `material` | Controls the canvas background, frame stroke, raster pixel density, and final grain pass. |
| `width`, `height` | `canvas` | Defines the coordinate space for all geometry. Defaults are based on a 1000 by 1000 design size. |

The `waveCount` and `turbulence` labels are trait-level categories. In the scene generator, the effective values are `structure.targetWaveCount` and `contour.controlPointCount`.

## Randomness In Brief

Stairwaves uses independent seeds for `structure`, `contour`, `palette`, `outline`, `surface`, and `material`. Each domain creates named random streams so changes stay localized.

| Change | Preserved |
| --- | --- |
| Palette name, palette seed, or sequence offset | Band geometry, hatch placement, shadow placement, material grain. |
| Outline enabled or weight | Band geometry, palette fills, hatch placement, shadow placement. |
| Surface seed or surface densities | Band geometry, palette fills, outlines, frame color. |
| Material seed, grain, background, or frame thickness | Band geometry, palette fills, surface placement. |
| Contour seed or contour parameters | Palette choice, material settings, but not band geometry. |
| Structure count or margins | Palette choice and material settings, but the band stack and surface density distribution change. |

There is intentional coupling between wave count and surface density. Hatch and shadow counts are divided by the resolved wave count, so denser stacks do not automatically become overloaded with texture.

## 1. Resolving Counts, Colors, And Domains

`generateStairwavesScene` starts by resolving palette colors, target wave count, and control point count.

`resolveTargetWaveCount` rounds `structure.targetWaveCount` and clamps it to `2..21`. This value drives vertical spacing, repair behavior, hatch density, and shadow density. The older categorical `waveCount` value remains as trait metadata and as an initializer for target counts, but it is not the value used by scene generation. The final rendered band array can include an extra top-coverage band, so this is a structural target rather than an exact output length.

`resolveControlPointCount` rounds `contour.controlPointCount` and clamps it to `1..6`. This controls the number of x samples used for band boundaries and surface polygons. More control points create more frequent lateral changes; fewer control points produce broader, simpler steps.

`resolvePaletteColors` clones the active palette, normalizes hex colors, and chooses a frame color from the palette border stream. When the palette is `Sand & Sea`, `preserveSandSeaSpecialCase` is true, and the resolved wave count is `7` or lower, the color sequence shifts forward by one entry. That rule changes only colors, not geometry.

## 2. Building Shared Band Boundaries

Band construction happens in `generateBands`. It begins near the bottom margin and walks upward until the top coverage condition is satisfied.

The key output is an array of `StairwavesBand` objects:

| Band field | Meaning |
| --- | --- |
| `index` | One-based band number. |
| `fill` | Palette-derived fill color. |
| `outline` | Shared outline color, or `null`. |
| `outlineWeight` | Stroke width used when outlines are enabled. |
| `upper` | Noisy upper boundary for this band. |
| `lower` | Bottom boundary, usually the previous band's `upper`. |
| `polygon` | Closed polygon assembled from lower and upper boundaries. |

The first band uses the bottom of the canvas as its lower edge. Every later band copies the previous upper boundary, sorts it by x, and uses it as the lower edge. The generator avoids mutating earlier bands when it reverses boundary order for the next construction step.

`xSamples` spreads points from `0` to `width * 1.05` in `width / controlPointCount` increments. The slight overrun gives curved paths enough information past the right edge, and duplicated edge points at `x = 0` and near the right side help the filled shape close cleanly.

Band boundaries are read through sorted boundary samplers. That keeps interpolation stable even when construction temporarily reverses a previous boundary before using it as the next lower edge.

## 3. Generating Noisy Upper Contours

`generateUpperBoundary` creates each new contour. It receives the intended vertical interval, the previous lower boundary, the wave count, the control point count, and contour noise settings.

For each x sample, it combines two Perlin noise samples:

| Component | Role |
| --- | --- |
| `noiseScale` | Stretches or compresses the x-axis sampling frequency. |
| `noiseAmplitude` | Scales how far the new boundary can move away from the previous boundary. |
| `repairStrength` | Blends selected near-top points toward repair targets to keep the stack covering the canvas coherently. |
| `waveCount` | Sets the maximum vertical offset and several repair thresholds. |

If there is a matched point on the previous boundary, the new y value is computed by moving upward from that previous point. If there is no previous boundary, the y value is clamped inside a padded version of the target interval. This gives the first band an anchored base while allowing later bands to inherit the structure below them.

The repair logic is most active near the top of the canvas. It prevents small bands from folding into visible gaps and pushes the final contour high enough that the stack covers the scene.

## 4. Assigning Band Color And Outline

Each band receives a fill from the resolved palette sequence:

```ts
fill = colors[(bandIndex + sequenceOffset) % colors.length]
```

The palettes are intentionally long repeated swatch lists. This keeps color selection deterministic while still making sequence offsets useful across different wave counts.

When outlines are enabled, one outline color is selected from the active palette's outline list through the outline random stream. The same outline color is used across all bands. Visually, this binds the stack together and makes the shared boundaries legible after hatches and shadows are drawn.

## 5. Generating Hatches

`generateHatches` creates open stroked contours for every band except the bottom band. It samples between the band's `upper` and `lower` contours on a denser x-grid than the main band geometry, so hatch strokes can stay smooth even when the structural contours use only a few control points.

For each hatch pass:

1. Sample the top and bottom y values of the band at each x.
2. Choose a base relative position inside the band.
3. Add a small per-stroke slope, so the line can drift upward or downward across the band.
4. Add low-frequency Perlin drift to that relative position, giving the stroke a slow hand-drawn wander.
5. Convert each relative position back to a point between the band's upper and lower boundaries.
6. Smooth the contour with a Gaussian path smoother.
7. Warp the y coordinate with a scalar-field noise sampler for small stroke irregularity.
8. Clip the result to the band span and emit open stroke segments.

The hatch count is based on `hatchDensity / waveCount`, with a small random density variation per band. That keeps texture proportional to the number of layers.

Hatches are stored as `StairwavesSurfacePolygon` records with `closed: false`, `stroke`, `alpha`, and `strokeWeight`. They do not fill the band; they add thin internal surface marks that follow the wave contours while drifting enough to overlap and feel less mechanically parallel.

## 6. Generating Shadows

`generateShadows` also skips the bottom band. Each shadow is anchored to the band's lower boundary, which is the visible step shared with the band below. It then extends downward by a sampled amount.

| Surface setting | Shadow behavior |
| --- | --- |
| `unevenSurface = FALSE` | Depth is sampled up to `shadowDepth / waveCount`, scaled by canvas width. |
| `unevenSurface = TRUE` | Depth is sampled up to 15 percent of the local band span. |

The alpha value is sampled between `shadowAlphaMin` and `shadowAlphaMax`. Shadows use a dark fill and no stroke. Because they are anchored to shared boundaries, they read as local ledges rather than as independent translucent overlays.

## 7. Material Frame And Grain

The scene stores `background`, `frameColor`, `frameThickness`, `grainAmount`, `grainBias`, and `pixelDensity` separately from the band geometry.

The frame is drawn last as a rectangle stroke around the canvas. Its color comes from the active palette's border colors, while its thickness comes from the material domain. This means the border can change without recomputing the underlying bands.

The canvas renderer applies grain after all vector drawing. It reads pixel data into the shared raster buffer format, samples the `material.grain` stream, clamps each channel through shared raster utilities, and shifts each pixel channel by:

```ts
shift = grainAmount * random() + grainBias
```

SVG export preserves the vector bands, hatches, shadows, and frame. It does not include the raster grain pass because grain is applied directly to canvas pixels.

## Rendering The Scene

Generation produces a `StairwavesScene` intermediate representation before anything is drawn.

| Scene field | Meaning |
| --- | --- |
| `width`, `height` | Canvas coordinate space. |
| `background` | Base fill behind all bands. |
| `frameColor`, `frameThickness` | Final border stroke. |
| `grainAmount`, `grainBias`, `pixelDensity` | Canvas raster material settings. |
| `bands` | Filled stair-wave polygons with color and optional outline data. |
| `hatches` | Open stroked hatch contours associated with a band index. |
| `shadows` | Filled shadow polygons associated with a band index. |

Canvas and SVG rendering use the same scene data and the same path-command pipeline. Curves are converted to cubic Bezier paths with a Catmull-Rom-style segment calculation, so the point-based contours render as smooth continuous bands in both outputs.

The draw order is band-local:

1. Fill the band.
2. Stroke the band outline if enabled.
3. Draw that band's hatches.
4. Draw that band's shadows.
5. Redraw outlines for bands above the first band.
6. After all bands, draw the frame.
7. On canvas only, apply grain.

Drawing hatches and shadows inside each band's pass keeps surface detail attached to the band it belongs to. Redrawing upper outlines after the surface passes keeps shared boundaries crisp.

## Why This Algorithm Holds Together

Stairwaves stays coherent because every visual layer refers back to the same shared contour system.

| Process | Visual language |
| --- | --- |
| Shared upper/lower boundaries | Bands interlock instead of crossing as unrelated shapes. |
| Perlin-offset contours | Each layer has organic variation while preserving a clear horizontal stack. |
| Repair near the top edge | The stack covers the canvas without obvious holes or stray caps. |
| Palette sequence by band index | Color changes follow the same vertical rhythm as the geometry. |
| Hatch sampling between band boundaries | Surface marks stay inside the layer they describe while following the same wave language. |
| Shadow anchoring on lower boundaries | Ledges and steps read from the actual band geometry. |
| Final frame and grain | The vector construction receives a consistent material finish. |

The result is a compact generative system: one boundary rule creates the structure, and every later pass samples that structure rather than competing with it.
