# Stairwaves Port Audit

This audit compares the current plotter implementation in `plotter/src/lib/algorithms/stairwaves` against the readable source algorithm in `algos/stairwaves/stairwaves.readable.js`.

No implementation files were changed as part of this review.

## Scope

The review focused on visual fidelity and UI correctness, especially:

- outline enabled/disabled behavior;
- shadow and hatching placement;
- draw order and overlap;
- `Uneven Surface` semantics;
- Expert controls that are weak, dead, or disconnected;
- wave count and top coverage;
- source quirks that materially affect output.

## Summary

The current port is structurally close enough to identify as Stairwaves, but it diverges from the original in several high-impact areas. The largest fidelity problems are shadow placement, shadow stroke rendering, shadow depth math, batched draw order, outline-off behavior, and source loop bounds. These explain the current visible artifacts: missing or weak shadows, pale streaks near wave borders, unexpected seams when outline is off, unclear `Uneven Surface` behavior, and controls that appear to regenerate without visibly changing the artwork.

The most important correction is to move the port closer to the original band-local rendering model: each band should own its fill, hatching, shadows, and final outline before the next band is drawn.

## High-Impact Findings

### 1. Shadow / scuff placement is anchored to the wrong boundary

In the source, `bandPolygonPoints` starts with the lower boundary before top points are appended. Shadow generation then derives `uniqueYs[0]` from that ordered set, so shadows attach to the lower/shared contour and extend downward.

Source references:

- `bandPolygonPoints = lowerBoundaryPoints`: `algos/stairwaves/stairwaves.readable.js:397`
- top points are appended later: `algos/stairwaves/stairwaves.readable.js:519`
- shadow starts from `uniqueYs[0]`: `algos/stairwaves/stairwaves.readable.js:663`

The port anchors shadows to `band.upper`.

Port references:

- `const top = sampleBandY(band, x, 'top')`: `plotter/src/lib/algorithms/stairwaves/scene.ts:323`
- `topPoints.push({ x, y: top })`: `plotter/src/lib/algorithms/stairwaves/scene.ts:328`

Impact: dark wear appears on the wrong face or edge of the stair band.

### 2. Shadow stroke is not source-equivalent

The source sets a white stroke for shadow polygons, but then calls `p.noStroke()` inside the vertex loop before closing the shape.

Source references:

- white stroke setup: `algos/stairwaves/stairwaves.readable.js:331`
- `p.noStroke()` inside the loop: `algos/stairwaves/stairwaves.readable.js:338`

The port explicitly stores and renders a white stroke for every shadow.

Port references:

- `stroke: '#ffffff'`: `plotter/src/lib/algorithms/stairwaves/scene.ts:334`
- shadow stroke rendering: `plotter/src/lib/algorithms/stairwaves/engine.ts:120`

Impact: the port can produce pale halos or narrow streaks around shadows. This likely explains the observed light bleeding around wave borders, especially when outline is off.

### 3. Shadow depth math is materially different

In the source, non-uneven shadows use a fixed depth window scaled by canvas and wave count:

```js
p.random(topY, topY + (scale * depthWindow) / waveCount)
```

Source reference: `algos/stairwaves/stairwaves.readable.js:663`

The port scales shadow depth by band span and caps it by `shadowDepth / bands.length`.

Port reference: `plotter/src/lib/algorithms/stairwaves/scene.ts:326`

Impact: default shadows are often much shallower than the source. `Shadow Depth` is technically connected, but the cap makes it feel weak or inconsistent.

### 4. Uneven-surface shadow math is capped in the port

In the source, `Uneven Surface === "TRUE"` chooses a random depth up to `0.15 * span`, with no additional `shadowDepth` cap.

Source reference: `algos/stairwaves/stairwaves.readable.js:667`

The port caps the same `0.15 * span` by `shadowDepth / bands.length`.

Port reference: `plotter/src/lib/algorithms/stairwaves/scene.ts:327`

Impact: the visual difference between uneven and regular surface can be muted, which makes `Uneven Surface` hard to understand.

### 5. Draw order is globally batched instead of band-local

The source draws each band in this order:

1. band fill;
2. that band's hatching;
3. that band's shadows;
4. that band's final outline;
5. then the next band.

Source references:

- band fill: `algos/stairwaves/stairwaves.readable.js:555`
- hatching: `algos/stairwaves/stairwaves.readable.js:565`
- shadows: `algos/stairwaves/stairwaves.readable.js:635`
- final outline: `algos/stairwaves/stairwaves.readable.js:693`

The port draws all fills first, then all hatches, then all shadows, then all outlines.

Port references:

- all fills: `plotter/src/lib/algorithms/stairwaves/engine.ts:155`
- all hatches: `plotter/src/lib/algorithms/stairwaves/engine.ts:164`
- all shadows: `plotter/src/lib/algorithms/stairwaves/engine.ts:165`
- all outlines: `plotter/src/lib/algorithms/stairwaves/engine.ts:167`

Impact: hatches and shadows can appear above bands that would have covered them in the original. This changes wave-front overlap and edge coverage.

### 6. Outline-off still draws reinforced seams

The source treats `#ffffff` as an outline-off sentinel and calls `p.noStroke()`.

Source references:

- outline-off sentinel: `algos/stairwaves/stairwaves.readable.js:775`
- no stroke in band fill: `algos/stairwaves/stairwaves.readable.js:549`
- no stroke in final outline pass: `algos/stairwaves/stairwaves.readable.js:693`

The port disables outline objects, but still strokes every filled band with the fill color at width `3`.

Port references:

- fill-colored stroke: `plotter/src/lib/algorithms/stairwaves/engine.ts:159`
- SVG equivalent: `plotter/src/lib/algorithms/stairwaves/engine.ts:199`

Impact: outline-off works can still have thickened boundaries or overpainted seams that do not exist in the source.

### 7. Outline-on is overdrawn and too heavy

The source uses `outlineWeight` directly.

Source references:

- source stroke weight: `algos/stairwaves/stairwaves.readable.js:396`
- outline-weight selection: `algos/stairwaves/stairwaves.readable.js:768`

The port multiplies outline weight by `1.5`.

Port references:

- canvas outline: `plotter/src/lib/algorithms/stairwaves/engine.ts:171`
- SVG outline: `plotter/src/lib/algorithms/stairwaves/engine.ts:222`

Impact: enabled outlines are systematically heavier than the original, especially for low-count pieces where source outlines are already thick.

### 8. First / bottom band outline behavior differs

The source adds bottom-corner vertices for band 1 during the fill shape, but final outline rendering is inside `if (bandIndex > 1)`, so band 1 never receives the final outline pass.

Source references:

- band 1 bottom vertices: `algos/stairwaves/stairwaves.readable.js:559`
- hatching/final-outline block starts only for `bandIndex > 1`: `algos/stairwaves/stairwaves.readable.js:565`
- final outline block: `algos/stairwaves/stairwaves.readable.js:693`

The port outlines every band and then draws band 1's upper curve a second time.

Port references:

- all bands outlined: `plotter/src/lib/algorithms/stairwaves/engine.ts:167`
- band 1 extra upper-curve stroke: `plotter/src/lib/algorithms/stairwaves/engine.ts:176`

Impact: the bottom band is not layered like the source. Depending on the current state, it can appear over-emphasized or inconsistent with the original's outline treatment.

## Generation Differences

### 9. The source usually draws an extra mostly off-canvas top band

The source draws the first band, then loops while `y >= -0.05 * bottomY`. For many counts this produces `waveCount + 1` calls to `drawBand`, with the last band mostly off-canvas.

Source references:

- first band: `algos/stairwaves/stairwaves.readable.js:804`
- remaining loop: `algos/stairwaves/stairwaves.readable.js:819`

The port draws exactly `exactWaveCount` bands.

Port reference: `plotter/src/lib/algorithms/stairwaves/scene.ts:233`

Impact: top coverage, color cadence, total hatching/shadow counts, and final repair behavior differ.

### 10. Contour noise is not source-like

The source uses p5 noise, reseeded per band with `seed * bandIndex`, and samples one-dimensional `noise(x / scale)`.

Source references:

- `p.noiseSeed(seed * bandIndex)`: `algos/stairwaves/stairwaves.readable.js:403`
- `p.noise(x / scale)`: `algos/stairwaves/stairwaves.readable.js:415`

The port uses `createPerlinNoise()`, derived per-band seeds, two mixed samples, contrast remapping, `noiseScale`, and `noiseAmplitude`.

Port references:

- Perlin creation: `plotter/src/lib/algorithms/stairwaves/scene.ts:143`
- two-sample blend: `plotter/src/lib/algorithms/stairwaves/scene.ts:151`
- amplitude application: `plotter/src/lib/algorithms/stairwaves/scene.ts:168`

Impact: the wave family is similar, but exact contour character and source seed correspondence will not match.

### 11. X sample handling differs

The source loops with:

```js
for (let x = 0; x <= 1.05 * p.width; x += p.width / pointsAcross)
```

Source references:

- boundary generation: `algos/stairwaves/stairwaves.readable.js:408`
- hatching: `algos/stairwaves/stairwaves.readable.js:572`
- shadows: `algos/stairwaves/stairwaves.readable.js:646`

The port builds samples, rounds to four decimals, de-duplicates them, and also appends `maxX` if needed.

Port reference: `plotter/src/lib/algorithms/stairwaves/scene.ts:116`

Impact: right-edge behavior and point matching can differ, especially at non-1000 sizes or unusual control-point counts.

### 12. Hatch density behavior differs

The source chooses `hatchPassCount = random(300, 500)` per band, then loops `hatchPassCount / waveCount`.

Source reference: `algos/stairwaves/stairwaves.readable.js:568`

The port uses a fixed `hatchDensity / bands.length`.

Port reference: `plotter/src/lib/algorithms/stairwaves/scene.ts:280`

Impact: the source has per-band random hatch density variation; the port has uniform density.

### 13. Hatch geometry construction differs

The source pushes paired top/bottom points for each x, duplicates x=0, sorts by `location`, then renders with p5 `curveVertex`.

Source references:

- point generation: `algos/stairwaves/stairwaves.readable.js:572`
- sorting/rendering: `algos/stairwaves/stairwaves.readable.js:351`

The port builds all top points first, then all bottom points in reverse.

Port reference: `plotter/src/lib/algorithms/stairwaves/scene.ts:282`

Impact: hatch contours differ in vertex order, endpoint duplication, and curve interpolation.

### 14. Curve interpolation is approximate

The source uses p5 `curveVertex()`.

Source references:

- shadow paths: `algos/stairwaves/stairwaves.readable.js:335`
- hatch paths: `algos/stairwaves/stairwaves.readable.js:365`
- band paths: `algos/stairwaves/stairwaves.readable.js:555`

The port converts to Catmull-Rom-like cubic Bezier commands with clamped endpoints.

Port references:

- SVG path generation: `plotter/src/lib/algorithms/stairwaves/engine.ts:20`
- canvas curve rendering: `plotter/src/lib/algorithms/stairwaves/engine.ts:58`

Impact: close, but not p5-equivalent, especially around duplicated endpoints and closed shapes.

## Trait And Parameter Differences

### 15. `Sand & Sea` source-special counts are not enforced at render time

The source forces `Sand & Sea` to 6/8/16 by wave-count label and shifts colors for Low.

Source reference: `algos/stairwaves/stairwaves.readable.js:755`

The port only applies the Low color shift in `resolvePaletteColors()`. Count forcing happens in Explore/Expert handlers, not in scene generation.

Port references:

- Low color shift: `plotter/src/lib/algorithms/stairwaves/scene.ts:347`
- renderer ignores palette name for count: `plotter/src/lib/algorithms/stairwaves/scene.ts:342`
- Explore count override: `plotter/src/lib/algorithms/stairwaves/explore-spec.ts:199`
- Expert count override: `plotter/src/lib/algorithms/stairwaves/ExpertPanel.svelte:87`

Impact: Expert can produce `Sand & Sea` counts impossible in the source. The default currently uses `Sand & Sea`, `Medium`, and exact `10`, but source would force `8`.

### 16. `Uneven Surface` source rules are broader in the port

The source returns `undefined` for Low wave count. For Medium, `TRUE` is only possible when normalized outline weight is below `10` and the random sample passes. For High, it is sampled directly.

Source references:

- rule definition: `algos/stairwaves/stairwaves.readable.js:300`
- rule call: `algos/stairwaves/stairwaves.readable.js:786`

The port exposes only `FALSE` and `TRUE`, and all combinations are possible.

Port references:

- trait values: `plotter/src/lib/algorithms/stairwaves/explore-spec.ts:36`
- direct shadow application: `plotter/src/lib/algorithms/stairwaves/scene.ts:326`

Impact: Low uneven works and Medium uneven with thick outlines can exist in the port but not in the original trait space.

### 17. `Wave Count` label can desync from rendered count

The source derives the exact count from the sampled label.

Source reference: `algos/stairwaves/stairwaves.readable.js:748`

The port renders only `structure.exactWaveCount`.

Port reference: `plotter/src/lib/algorithms/stairwaves/scene.ts:342`

Impact: serialized or manually adjusted params can say `Low`, `Medium`, or `High` while rendering a different count.

### 18. `Turbulence` is a preset label, not a direct render input

The source sets drawing mode to `"Turbulent"` unconditionally and uses the turbulence label only to choose `bandPointCount`.

Source references:

- mode is always turbulent: `algos/stairwaves/stairwaves.readable.js:741`
- `bandPointCount` selection: `algos/stairwaves/stairwaves.readable.js:779`

The port renderer reads `controlPointCount`, `noiseScale`, and `noiseAmplitude`, but never reads `params.contour.turbulence` directly.

Port references:

- numeric controls passed into boundary generation: `plotter/src/lib/algorithms/stairwaves/scene.ts:236`
- scene generation entry point: `plotter/src/lib/algorithms/stairwaves/scene.ts:364`

Impact: changing only the stored turbulence label has no effect unless UI handlers also update dependent numeric controls.

### 19. Palette sequence offset is connected, but not source-original

The source starts color assignment from `selectedPalette.colors[bandNumber - 1]`.

Source references:

- first band color: `algos/stairwaves/stairwaves.readable.js:812`
- later band color: `algos/stairwaves/stairwaves.readable.js:836`

The port adds `palette.sequenceOffset`.

Port references:

- offset calculation: `plotter/src/lib/algorithms/stairwaves/scene.ts:229`
- fill assignment: `plotter/src/lib/algorithms/stairwaves/scene.ts:259`

Impact: the control is connected, but it is a port-specific extension. It may feel subtle or cyclic depending on palette length.

## Expert Control Audit

### 20. `Repair Strength` is dead

`repairStrength` is stored, exposed in Expert, and passed into boundary generation, but never read.

Port references:

- params field: `plotter/src/lib/algorithms/stairwaves/params.ts:27`
- Expert control: `plotter/src/lib/algorithms/stairwaves/ExpertPanel.svelte:213`
- function param: `plotter/src/lib/algorithms/stairwaves/scene.ts:141`
- passed value: `plotter/src/lib/algorithms/stairwaves/scene.ts:248`

Impact: moving the slider regenerates but cannot change the artwork.

### 21. `Shadow Depth` is connected but weak

`shadowDepth` is read in shadow generation.

Port reference: `plotter/src/lib/algorithms/stairwaves/scene.ts:326`

The current formula divides/caps by band count, so the visible effect can be small.

Impact: the control appears weak or partially disconnected.

### 22. `Shadow Alpha Min` and `Shadow Alpha Max` are not exposed

The params include `shadowAlphaMin` and `shadowAlphaMax`.

Port references:

- params fields: `plotter/src/lib/algorithms/stairwaves/params.ts:50`
- defaults: `plotter/src/lib/algorithms/stairwaves/params.ts:127`
- generation use: `plotter/src/lib/algorithms/stairwaves/scene.ts:335`

Expert only exposes density and depth.

Port reference: `plotter/src/lib/algorithms/stairwaves/ExpertPanel.svelte:273`

Impact: shadow opacity affects output but cannot be tuned from Expert.

### 23. `structure.seed` is not directly used by scene generation

Scene generation uses contour, palette, outline, surface, and material seeds. `structure.seed` is not read by `generateStairwavesScene()`.

Port references:

- scene generation starts from other domains: `plotter/src/lib/algorithms/stairwaves/scene.ts:215`
- all seeds are changed together by the Expert seed control: `plotter/src/lib/algorithms/stairwaves/params.ts:253`

Impact: the UI seed works because it updates all domains, but changing only `structure.seed` would not affect visual output.

### 24. `outline.seed` has little practical effect

The renderer samples an outline color from the active palette.

Port reference: `plotter/src/lib/algorithms/stairwaves/scene.ts:228`

Current outline arrays appear to contain one color each.

Port reference: `plotter/src/lib/algorithms/stairwaves/palettes.ts:57`

Impact: changing only `outline.seed` usually has no visible effect.

### 25. Several declared random streams are unused

Declared but unused streams include structure wave count/spacing, contour control points/repair, and material frame.

Port reference: `plotter/src/lib/algorithms/stairwaves/random-streams.ts:10`

Impact: this does not directly create a visual bug, but it suggests incomplete domain wiring and makes it harder to reason about which controls own which outputs.

## Source Quirks Not Preserved

### 26. RNG cadence and throwaway draws are not preserved

The source uses one p5 RNG sequence with several throwaway draws before traits, border selection, shadow alpha, frame, and grain.

Source references:

- initial feature draws: `algos/stairwaves/stairwaves.readable.js:726`
- throwaway random draws: `algos/stairwaves/stairwaves.readable.js:729`
- border throwaway: `algos/stairwaves/stairwaves.readable.js:792`
- shadow alpha triple draw: `algos/stairwaves/stairwaves.readable.js:638`

The port intentionally uses orthogonal random domains.

Port references:

- domain streams: `plotter/src/lib/algorithms/stairwaves/random-streams.ts:1`
- contour/palette/outline roots: `plotter/src/lib/algorithms/stairwaves/scene.ts:216`
- surface roots: `plotter/src/lib/algorithms/stairwaves/scene.ts:276`

Impact: this improves controllability but prevents source seed/RNG-cadence parity.

### 27. Shadow alpha cadence differs

The source draws shadow alpha three times and keeps the third value.

Source reference: `algos/stairwaves/stairwaves.readable.js:638`

The port draws one alpha value.

Port reference: `plotter/src/lib/algorithms/stairwaves/scene.ts:335`

Impact: alpha values and downstream RNG cadence differ.

### 28. Santorini malformed color quirk was corrected

The source defines:

```js
const COLOR_SANTORINI_DARK = "363c1e0";
```

Source reference: `algos/stairwaves/stairwaves.readable.js:23`

The port uses a valid normalized color.

Port reference: `plotter/src/lib/algorithms/stairwaves/palettes.ts:31`

Impact: Santorini colors and palette previews may differ from the source bundle's quirky parsing behavior.

### 29. Sand & Sea Low color shift is only approximated

The source shifts the palette colors in-place and leaves the final entry `undefined`.

Source reference: `algos/stairwaves/stairwaves.readable.js:755`

The port shifts with a fallback to the first color.

Port reference: `plotter/src/lib/algorithms/stairwaves/scene.ts:354`

Impact: visible Low-count colors likely mostly match, but malformed tail behavior is not preserved.

### 30. Frame and grain are similar but not source-parity

The source draws a centered frame rectangle using `rectMode(CENTER)` and applies grain with the global source seed.

Source references:

- frame draw: `algos/stairwaves/stairwaves.readable.js:856`
- grain: `algos/stairwaves/stairwaves.readable.js:866`

The port draws `strokeRect(0, 0, width, height)` and uses a material-domain grain stream.

Port references:

- frame: `plotter/src/lib/algorithms/stairwaves/engine.ts:184`
- grain: `plotter/src/lib/algorithms/stairwaves/engine.ts:127`

Impact: visually close, but edge alignment, frame RNG, and grain pattern do not match source.

## Recommended Fix Order

1. Fix shadow anchor, shadow stroke, and shadow depth math first.
2. Change rendering from global batching to source-style per-band draw order.
3. Correct outline-off and outline-on behavior, including removing the `1.5` weight multiplier unless intentionally kept.
4. Revisit first/bottom band outline behavior against the source's actual dead final-outline branch.
5. Match the source top-loop behavior or intentionally document why the port uses exactly `exactWaveCount`.
6. Enforce `Sand & Sea` count rules at render time when the source special case is enabled.
7. Clarify or correct `Uneven Surface` so it reflects the source trait semantics.
8. Remove, wire, or rename dead/weak controls such as `Repair Strength`, `Shadow Depth`, and shadow alpha params.
9. Decide which source quirks should be preserved and which should remain deliberate port deviations.

