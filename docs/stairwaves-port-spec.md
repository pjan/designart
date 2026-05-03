# Stairwaves Port Spec

The port targets recognizable-family similarity, not exact render parity. It must not use `fxhash`, `fxrand`, original hash slicing, p5 global random/noise state, or sequential original RNG cadence as the generation source of truth. Explore mode is required and uses the original trait vocabulary as its starting point. Randomness is split into named orthogonal domains with `$lib/random`, shared plotter modules are used where practical, reusable gaps are elevated to `$lib` if warranted, work is TDD, and the port is not complete until `npm run test`, `npm run check`, and `npm run lint` are green.

## 1. Visual-Family Summary

- Stairwaves is a square-format stack of horizontal color bands that climb upward like sediment, waterlines, stairs, or contour terraces.
- The family identity comes from broad wavy strata, thick optional outlines, contour-like interior hatching, dark scuffed shadow patches, a heavy border, and pixel-level grain.
- The visual language is graphic and geological at the same time: clean palette blocks are made imperfect by noisy boundaries and handworked interior marks.
- The output should remain recognizably built from layered bands, not turn into a general flow-field, landscape, or ribbon composition.

## 2. Original Algorithm Anatomy

- Creates a square p5 canvas sized to `min(windowWidth, windowHeight)` and draws once.
- Derives a numeric seed from `fxrand()`, then resets both p5 random and p5 noise to that seed in `draw()`.
- Chooses original traits from early random samples:
  - `Wave count`: `Low`, `Medium`, `High`.
  - `Turbulence`: `Low`, `Medium`, `High`.
  - `Palette`: one of 17 named palettes.
  - `Uneven Surface`: `"TRUE"`, `"FALSE"`, or `undefined`, depending on wave count and outline weight.
- Chooses an additional hidden `outline` decision that is not emitted as public trait metadata but materially changes the image.
- Converts `Wave count` into a numeric band count:
  - `Low`: random integer in `[6, 7]`.
  - `Medium`: random integer in `[8, 13]`.
  - `High`: random integer in `[15, 21]`.
- Applies a special `Sand & Sea` palette rule:
  - `Low` forces `waveCount = 6` and shifts palette colors by one.
  - `Medium` forces `waveCount = 8`.
  - `High` forces `waveCount = 16`.
- Converts `Turbulence` into the number of horizontal control points per band:
  - `Low`: `1..3`.
  - `Medium`: `3..4`.
  - `High`: `4..6`.
- Builds bands from bottom to top. Each band reuses the previous band's upper boundary as its lower boundary, then generates a new noisy upper boundary.
- Uses `p.noiseSeed(seed * bandIndex)` for each band, so each stratum has a related but distinct noise contour.
- Repairs some near-top and edge cases to prevent awkward collapsed boundaries, especially when the wave count is low.
- Fills each band from the palette sequence and optionally strokes the band with a palette outline color.
- Adds two types of interior detail on every band after the first:
  - Pale contour hatching polygons sampled between the upper and lower boundary.
  - Dark shadow/scuff polygons near the upper face of the band.
- Draws a thick frame using the selected palette border color.
- Applies deterministic pixel grain by adding a small random RGB shift to every pixel.

## 3. Original Trait Inventory

Local source exposes this trait metadata through `window.$fxhashFeatures`:

| Trait | Values | Source behavior |
| --- | --- | --- |
| `Wave count` | `Low`, `Medium`, `High` | Sample thresholds are `<0.25`, `<0.75`, otherwise high. |
| `Turbulence` | `Low`, `Medium`, `High` | Sample thresholds are `<0.35`, `<0.7`, otherwise high. |
| `Palette` | 17 named palettes | Uniform selection across the palette array. |
| `Uneven Surface` | `"TRUE"`, `"FALSE"`, `undefined` | Only meaningful for medium/high wave counts. Low wave count returns `undefined`. |

Original palette names:

- `Pink & Cream`
- `Sand & Sea`
- `Splendor`
- `Santorini`
- `The Blues`
- `The Cyans`
- `Rainbow`
- `The Ambers`
- `The Browns`
- `Wingspan`
- `Ticket to Ride`
- `Wimbledon`
- `Root`
- `The Greys`
- `The Purples`
- `Scythe`
- `Patchwork`

Additional source variables that materially affect the output but are not emitted as traits:

- `Outline`: hidden `TRUE`/`FALSE` decision. High wave count outlines about 30% of the time; low and medium outline about 50% of the time.
- `Outline weight`: depends on wave count, with heavier outlines for low wave count and lighter outlines for high wave count.
- `Band point count`: derived from `Turbulence`, but the exact integer is random inside each turbulence bucket.
- `Hatch density`, `shadow density`, `shadow alpha`, `grain amount`, and frame color draws are internal material decisions.

## 4. Essential Visual Identity Elements

- Square canvas with the image filling the frame.
- A stack of broad horizontal wavy bands generated from shared boundaries.
- Band count is a primary read: sparse low-count works feel like bold stair steps; high-count works feel like dense strata.
- Palette bands must remain flat and legible, with detail layered on top rather than replacing the band identity.
- Optional outlines should remain chunky and graphic when enabled.
- Interior hatching and shadow scuffs should read as contour/surface wear, not random scribbles.
- Heavy border and pixel grain are part of the print-like finish.

## 5. Proposed Param Domains

- `structure`: seed, wave count trait, exact numeric wave count, band bounds, band ordering, band spacing, canvas size.
- `contour`: seed, turbulence trait, control-point count, noise scale, noise amplitude, boundary repair rules, edge handling.
- `palette`: seed, palette name, band color sequence, `Sand & Sea` color-shift behavior, border color, outline color.
- `outline`: seed, enabled flag, stroke color, stroke weight, wave-count-specific defaults.
- `surface`: seed, uneven surface flag, hatch density, hatch alpha, shadow density, shadow depth, shadow alpha range.
- `material`: seed, pixel grain amount, grain bias, frame thickness, frame color selection, paper/print treatment.
- `canvas`: width, height, pixel density, export size, background.

## 6. Proposed Explore Traits

Use the original trait names and values in Explore where they remain meaningful. Explore traits are not just labels: each trait owns a linked bundle of parameter defaults and ranges. Every Explore value must be selectable at all times, and every combination must normalize to a consistent, renderable parameter set.

- `Wave count`: `Low` 1, `Medium` 2, `High` 1.
- `Turbulence`: `Low` 7, `Medium` 7, `High` 6.
- `Palette`: all 17 original palette names, weight 1 each.
- `Uneven Surface`: `FALSE` 1, `TRUE` 1.

Recommended addition:

- `Outline`: `FALSE` 1, `TRUE` 1.

Rationale for `Uneven Surface`: the original emits `undefined` for low wave-count tokens, but `N/A` is not a useful selectable Explore value. In the port, `Uneven Surface=TRUE` remains valid for low wave counts by mapping to a subtler, safer scuff-depth range. This preserves the original trait axis while avoiding a conditional UI state.

Rationale for `Outline`: it is not an original emitted trait, but it is a major visual axis. Exposing it prevents a large visual difference from being hidden behind seed entropy and makes every meaningful visual variable explicitly controllable in Explore.

## 7. Trait-to-Param Mapping

- `Wave count` maps to `structure.waveCountLabel` and exact `structure.waveCount`.
- `Low` maps to a default exact count around `6..7`, `Medium` to `8..13`, and `High` to `15..21`.
- `Sand & Sea` retains its original forced wave counts unless the user disables `palette.preserveSpecialCases` in expert parameters.
- `Turbulence` maps to `contour.turbulenceLabel`, `contour.controlPointCount`, and default boundary noise amplitude.
- `Palette` maps to `palette.name`, `palette.bandColors`, `palette.borderColors`, and `palette.outlineColors`.
- `Uneven Surface` maps to `surface.unevenSurface`, primarily changing how deep dark scuff polygons can reach into a band. For low wave-count compositions, `TRUE` uses a reduced unevenness range so the large bands remain stable.
- `Outline` maps to `outline.enabled`, `outline.weight`, and `outline.color`.

Normalization rules:

- `Uneven Surface` is always selectable. No wave count may invalidate it.
- `Wave count=Low` plus `Uneven Surface=TRUE` normalizes to a low-amplitude unevenness preset, not to `N/A`.
- If `Outline=FALSE`, force `outline.weight = 0` and use no stroke. This must not perturb structure, palette, or surface geometry.
- If `Palette=Sand & Sea` and source-special-case mode is enabled, forced wave counts are applied after trait mapping.

## 8. Explore Seed Encoding / Normalization

- Use mixed-radix encoding instead of bit packing. It fits the uneven trait cardinalities and matches recent plotter ports.
- `exploreSeed = encodedTraits + entropy * product(cardinalities)`, with `entropy` in `[0, 2047]`, `version=0`.
- Keep trait replacement helpers such as `replaceTrait()` and `replaceEntropy()` so `ShuffleField` can randomize one trait without perturbing unrelated traits.
- Derive each domain seed from only the traits that should affect that domain plus entropy/version.
- A palette-only change must not change band boundaries, hatch placement, shadow placement, outline on/off, or grain placement.
- A turbulence-only change may change band boundaries and downstream interior detail that depends on those boundaries, but must not change palette selection.
- A material-only change must not change band geometry or color assignment.

## 9. Randomness / Domain Independence Plan

- Use `deriveOwnedSeeds(exploreSeed, STAIRWAVES_RANDOM_SEED_LABELS)` or an equivalent per-domain derivation helper.
- Proposed seed labels: `structure`, `contour`, `palette`, `outline`, `surface`, `material`.
- Proposed stream labels:
  - `structure.waveCount`
  - `structure.spacing`
  - `contour.controlPoints`
  - `contour.noise`
  - `contour.repair`
  - `palette.select`
  - `palette.sequence`
  - `palette.border`
  - `outline.enabled`
  - `outline.style`
  - `surface.hatch`
  - `surface.shadow`
  - `surface.uneven`
  - `material.frame`
  - `material.grain`
- Preserve the source's conceptual generation order in scene synthesis, but do not preserve throwaway random calls as coupling.
- Generate a scene IR before rendering. The renderer consumes explicit bands, fills, outlines, hatches, shadows, frame, and grain settings.
- Avoid `Math.random()`, p5 `random()`, and p5 `noise()` in generation. p5 can be used as a rasterizer only if the generated scene data is already deterministic.

## 10. Shared `$lib` Module Mapping

- `$lib/random`: seeds, streams, weighted picks, trait shuffle helpers.
- `$lib/scalarfield`: deterministic 1D/2D noise for band contours. Prefer a shared value/simplex noise helper over p5 noise.
- `$lib/color`: palette parsing, interpolation for hatch strokes, alpha handling, color role helpers.
- `$lib/geometry`: point and polygon helpers, bounds, sorting, simple interpolation between top/bottom boundaries.
- `$lib/paths`: curve smoothing/resampling if a reusable curve helper already exists or is added.
- `$lib/fills`: contour hatching may be a candidate if a reusable polygon-between-boundaries fill emerges.
- `$lib/materials`: print grain, frame/material presets.
- `$lib/rasterfx`: pixel-buffer grain if existing raster helpers fit the implementation.

Algorithm-local modules are still likely for band scene synthesis, Stairwaves-specific boundary repair, and source palette special cases.

## 11. Library Gaps

No mandatory shared gap is obvious before coding, but Stairwaves may reveal useful reusable primitives:

- A deterministic `curveVertex`-style path construction helper for Canvas2D/SVG-compatible rendering.
- A "strip between two sampled boundaries" helper for hatching, shadows, and contour fills.
- A pixel-grain helper that can operate deterministically on an `ImageData` buffer.
- A shared categorical trait shuffle helper if Fidenza/Keepsakes/Trichro patterns are currently duplicated.

These should only move into `$lib` if they are cleanly reusable beyond Stairwaves.

## 12. Rendering / Export Strategy

- Recommended v1 renderer: prefer internal plotter library primitives for path construction, Canvas2D rendering, SVG serialization, and raster effects. Use p5 instance-mode 2D only as a fallback rasterizer if the internal library cannot reasonably reproduce the source's curved band feel.
- Precompute a scene IR:
  - band polygons with ordered curve points,
  - lower/upper boundary point arrays,
  - fill color per band,
  - optional outline style per band,
  - hatching polygons,
  - shadow/scuff polygons,
  - frame style,
  - grain settings.
- Generation must stay outside p5 random/noise either way. If p5 is used, it may only consume the deterministic scene IR to draw curves, fills, strokes, frame, and pixel buffer post-processing.
- `exportPng()` is required.
- `exportSvg()` is required for v1 because Stairwaves is a 2D algorithm and does not require WebGL. The SVG should preserve the core vector composition: band paths, fills, outlines, hatching, shadow/scuff polygons, and frame.
- Pixel grain is raster-native. For SVG export, either omit grain or approximate it with a lightweight filter/overlay only if it does not make the file impractical. The vector structure is the priority.
- Keep square canvas as the default. Expert parameters may expose export dimensions and pixel density.

## 13. Serialization Strategy

- Match existing house pattern with versioned LZString payloads and `toJSON()`.
- Store nested domain params plus `exploreSeed`.
- Prefer delta serialization against the Explore baseline when `exploreSeed` exists; otherwise serialize the full param tree.
- Invalid payloads return defaults and never throw on route load.
- Expert overrides must be stable and explicit. No control should be overwritten by hidden generation logic after serialization.

## 14. Expert Panel Structure

Use Fidenza, Keepsakes, and Trichro as panel guidelines.

- `Variation`: top section with seed/explore seed, reseed/shuffle controls, and variant identity.
- `Structure`: wave count trait, exact wave count override, band vertical bounds, spacing behavior, `Sand & Sea` special-case preservation.
- `Contour`: turbulence trait, control-point count, noise scale, noise amplitude, boundary repair strength, edge repair toggles.
- `Palette`: palette name, band sequence offset, source palette special cases, border color, outline color source.
- `Outline`: enabled flag, stroke weight, wave-count-linked defaults, color.
- `Surface`: uneven surface, hatch density, hatch alpha, shadow density, shadow depth, shadow alpha.
- `Material`: frame thickness, grain amount, grain bias, pixel density, paper/print treatment.
- `Canvas`: dimensions, export size, background.

Keep palette/color controls separate from geometry, keep material/rendering separate from structure, and avoid controls that appear editable but are later replaced by hidden random choices.

## 15. Explore Panel Structure

Use the Fidenza/Keepsakes `ShuffleField` and `ChipGroup` pattern.

- `Identity`: `Wave count`, `Palette`.
- `Contour`: `Turbulence`, optional `Outline`.
- `Surface`: `Uneven Surface`.
- Palette selection should use a `Select` with swatches because the list is long and visually meaningful.
- Each Explore trait should support locking and trait-level randomization.
- Every trait remains selectable in every state. Linked parameter ranges may normalize internally, but the UI should not disable a trait value because another trait is selected.
- Export actions stay at the bottom using existing primitive button components.
- Do not expose low-level seeds, exact band counts, grain, hatch density, or outline weight in Explore.

## 16. Test Plan

- Explore encode/decode round-trip.
- Trait replacement preserves unrelated trait values and entropy where expected.
- Normalization tests:
  - `Wave count=Low` plus `Uneven Surface=TRUE` maps to a reduced unevenness range.
  - `Outline=FALSE` forces neutral outline params.
  - `Sand & Sea` source-special-case mode applies forced wave counts.
- Serialization round-trip and invalid-payload fallback.
- Deterministic scene synthesis for identical params.
- Domain independence tests:
  - Palette change does not alter band boundaries.
  - Palette change does not alter hatching/shadow placement.
  - Outline change does not alter band boundaries.
  - Material/grain change does not alter structure or palette assignment.
  - Turbulence change alters contour geometry without changing palette choice.
- Unit tests for:
  - wave count classification and exact count ranges,
  - turbulence classification and control-point ranges,
  - palette catalog and `Sand & Sea` special case,
  - band boundary generation,
  - boundary repair behavior,
  - band polygon construction,
  - hatching polygon generation,
  - shadow/scuff polygon generation.
- Render smoke test that initializes the algorithm, renders a canvas, and exports PNG without throwing.
- SVG export test that verifies band paths, fills, outlines, hatches/scuffs, and frame are emitted without WebGL-only assumptions.

## 17. Implementation Phases

1. Create `params.ts`, `random-streams.ts`, `explore-spec.ts`, `palettes.ts`, and tests for traits, seed encoding, normalization, and serialization.
2. Build deterministic scene generation: wave count mapping, contour boundaries, repair rules, band polygons, palette assignment, outline style.
3. Add surface detail generation: hatching polygons, shadow/scuff polygons, uneven-surface behavior.
4. Add the internal-library-first 2D renderer, PNG export, and SVG export. Use p5 2D only if the internal path/canvas stack cannot reasonably reproduce the band curves.
5. Add `ExpertPanel`, `ExplorePanel`, `Icon`, registration, and route import.
6. Run a visual fidelity pass against the original local HTML output.
7. Run `npm run test`, `npm run check`, and `npm run lint`; fix failures before calling the port complete.

## 18. Open Questions

No open questions remain for the current spec.

Resolved decisions:

- `Outline` is an Explore trait even though the original did not emit it.
- `Sand & Sea` preserves its exact original forced wave-count behavior by default, with an expert toggle.
- `Uneven Surface` uses `TRUE`/`FALSE` only, and low wave-count `TRUE` maps to a reduced unevenness range.
- Prefer internal plotter library primitives for rendering/export; p5 2D is acceptable only as a fallback rasterizer with deterministic generation outside p5 random/noise.
- SVG export is required for v1 alongside PNG.
