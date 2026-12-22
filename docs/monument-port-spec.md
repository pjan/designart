# Monument Port Spec

Status: reviewed for implementation. User-approved decisions:

- Added Explore axes are approved: `Orientation`, `Construction`, `Process`, `Color placement`, `Outline`, and `Surface`.
- `Drawing=Claimed` must not appear in Explore, UI metadata, or generated output metadata.
- Include all 103 tribute palettes in v1.
- SVG export defaults to structural output, with optional material detail.
- Tribute palette generation calls each selected tribute once, persists that raw palette, and uses it for both length capping and final slicing. The original double-call RNG quirk is intentionally not preserved.

The port targets recognizable-family similarity, not exact render parity. It must not use `tokenData`, original hash slicing, dual SFC32 cadence, p5 global random state, or throwaway original RNG calls as the generation source of truth. Explore mode is required. Original metadata traits are preserved where meaningful, but additional Explore axes are proposed below because the source exposes only one visual trait. Randomness is split into named orthogonal domains with `$lib/random`; changing palette must not perturb geometry, changing material must not perturb structure, and changing outline/material controls must not silently regenerate unrelated scene data. A deterministic scene IR is generated before rendering. Canvas, PNG, and SVG paths consume the same scene. Shared `$lib` modules are used where practical, reusable gaps are elevated only when they are cleanly general, work is TDD, and the port is not complete until `npm run test`, `npm run check`, and `npm run lint` are green.

## 1. Visual-Family Summary

- Monument is a 4:3 landscape drawing built from a 24 by 18 grid.
- The image reads as a hand-drawn geometric study: pencil construction lines, painted rectangles, then dark crayon-like outlines.
- The structural vocabulary is intentionally narrow: one centered row or column of snapped rectangles, modified by merge, skip, alternate removal, subdivision, and endcaps.
- Color identity comes from a tribute palette system: each output honors one of 103 Art Blocks Curated projects, then maps those ideal HSB colors through a pigment-limited paint simulation.
- The port should feel like a deliberate studio study on warm paper, not a general rectangle packing or abstract dashboard.

## 2. Original Algorithm Anatomy

- Source files: `algos/monument/monument-original.js` and `algos/monument/MONUMENT_ALGORITHM.md`.
- Creates a full-window p5 canvas and fits a 4:3 drawing area into it.
- Uses internal grid units: width 24, height 18, `u = drawingWidth / 24`, `tu = u / 40`.
- Paper is warm off-white HSB `(32, 5, 97)`.
- Selects one of 103 tribute entries uniformly. Each entry emits an HSB palette by fixed colors, shuffled palettes, hue walks, CIELAB interpolation, or project-specific randomized palette rules.
- The original calls `project.colors()` twice before slicing to 5-8 colors. The port intentionally fixes this accidental RNG coupling by calling the selected tribute generator once, persisting the raw generated palette, and slicing that same array.
- Maps HSB colors through the Monument pigment model: a 13-pigment hue wheel interpolated in CIELAB, then saturation/brightness remapped against warm white and blue-black pigment limits.
- Chooses layout values: guideline extension 0.5 or 1.0, margin 2 plus extension, orientation, rectangle count, and base thickness.
- Builds one row or one column of equal rectangles, centered in the artwork bounds.
- Applies source transformations in order: merge, alternate/skip, subdivision or endcaps, guideline extension, paint assignment, partial outline selection.
- Converts rectangles to deduplicated line segments.
- Renders three layers: pencil lines, paint fills with subtle strokes, and dark outline lines with dense dot texture.

## 3. Original Trait Inventory

Original metadata exposes only two traits:

| Trait | Values | Port treatment |
| --- | --- | --- |
| `Drawing` | `Claimed` | Do not expose or emit. It is a source artifact, constant, and not visually meaningful. |
| `Tribute` | 103 Art Blocks Curated project titles | Preserve as the primary Explore identity trait. |

Tribute values are: Chromie Squiggle, Genesis, Construction Token, Dynamic Slices, Cryptoblots, Elevated Deconstructions, Singularity, Ignition, NimBuds, HyperHash, Unigrids, Ringers, Spectron, 27-Bit Digital, Archetype, 720 Minutes, Apparitions, Inspirals, Aerial View, Synapses, Algobots, Elementals, Subscapes, Watercolor Dreams, Bubble Blobby, AlgoRhythms, Frammenti, The Blocks of Art, Fidenza, Dreams, CENTURY, glitch crystal monsters, Endless Nameless, Pigments, Scribbled Boundaries, phase, Geometry Runners, Elevated Deconstructions, Empyrean, Ode to Roy, Bauhaus Blocks, Parcels, Brushpops, Enso, Antennas, EnergySculpture, The Eternal Pump, Obicera, Return, Catharsis, Fragmented, entretiempos, Memories of Qilin, Skulptuur, Paper Armada, Anticyclone, Phototaxis, Gumbo, Meridian, Incomplete Control, Cargo, Void, Running Moon, Friendship Bracelets, Good, Computer, Fontana, 100 Untitled, Tide Predictor, Generative Loot, Loom, Rapture, Alien Insects, Gazers, Formation, Asemica, Sinter, The Harvest, QQL, Seed Capital, Screens, Zenerative Ix, Ecumenopolis, Deafbeef: Glitchbox, Light Leaks, Dipolar, Spaghetti Bones, Fleeting, Network A, Blind Spots, Rituals - Venice, Primordial, Divisions, Divenire, Trossets, Cosmic Reef, GORGO, 923 Empty Rooms, Torrent, Ceramics, Box Light Studies, BUSY, Gas Wars, Quine.

Because `Tribute` is the only variable visual metadata trait, Explore adds user-approved axes derived from material source behavior. These are defined in section 6.

## 4. Essential Visual Identity Elements

- Warm paper background.
- 24 by 18 snapped grid with a single centered row or column.
- Pencil construction lines that extend past the intended frame.
- Colored rectangles constrained to smaller forms; rectangles with area `>= 40` grid units remain unpainted.
- Paint colors are muted by pigment simulation, not raw digital HSB.
- Paint texture is subtle: base fill plus short horizontal and vertical strokes.
- Dark crayon outlines use thicker strokes, dense dots, and asymmetric endpoint undershoot.
- Partial outline logic can leave parts of the structure as pencil-only construction.
- Skipped rectangles still leave guideline evidence.

## 5. Proposed Param Domains

- `structure`: orientation, rectangle count, base thickness, extension, margin, merge/skip/alternate/symmetry flags, transformation mode, rotation.
- `process`: subdivision vs endcap behavior, cap size, doublecap, beginning/end cap choice, subdivision divisor.
- `palette`: tribute id/title, raw HSB palette, capped palette length, pigment-mapped paint colors, paper/pencil/crayon colors.
- `colorPlacement`: assignment mode, selected rectangle indices, palette index per painted rectangle.
- `outline`: partial/full outline mode, endcap/subdivision outline filtering, outline line list.
- `material`: pencil line marks, outline marks, paint brush strokes, density multipliers, stroke-width ranges.
- `canvas`: logical grid size, export dimensions, pixel density, background.

## 6. Proposed Explore Traits

Use mixed-radix encoding with `entropy` in `[0, 2047]` and version 0. Trait weights below are relative weights.

| Trait | Values and weights | Why it matters | Mapping |
| --- | --- | --- | --- |
| `Tribute` | all 103 titles, weight 1 each | Primary original visual trait and palette identity. | `palette.tributeId`, tribute palette generator, pigment map. |
| `Orientation` | `Vertical` 3, `Horizontal` 2 | Source is 60/40 vertical/horizontal and this strongly changes composition. | `structure.orientation`; exact count ranges are vertical 5-18, horizontal 5-12. |
| `Construction` | `Continuous` 2, `Gapped` 2, `Merged` 2, `Alternating` 1, `Symmetric` 1 | Captures merge/skip/alternate/symmetry, the main structural differences. | Sets merge/skip/alternate/symmetry defaults; exact indices still entropy-driven. |
| `Process` | `Plain` 25, `Endcaps` 45, `Subdivision` 30 | Captures the source process/endcap/subdivision branch. | Sets process branch; endcap/subdivision details derive from `process` seed. |
| `Color placement` | `By size` 45, `Consecutive` 45, `Scattered` 10 | Preserves the three original paint-assignment strategies. | Sets color assignment mode without moving rectangles. |
| `Outline` | `Full` 3, `Partial` 2 | Partial outline is a major read and should not be hidden. | Sets outline filtering only; geometry and paint placement are preserved. |
| `Surface` | `Light` 1, `Source` 3, `Worked` 1 | Exposes material intensity while keeping Expert for exact densities. | Scales line dot density, brush stroke count, stroke opacity and mark sizes. |

Normalization rules:

- `Drawing=Claimed` is preserved as constant metadata, not encoded as a selectable Explore trait.
- `Alternating` requires odd rectangle count and at least seven rectangles. If the entropy-derived count cannot support it, the count is nudged to the nearest valid odd count inside the orientation range.
- `Subdivision` requires at least one valid divisor along the split axis. If no valid divisor exists after other mappings, normalize to `Endcaps`.
- `Symmetric` forces mirrored skip/merge behavior and doublecap when endcaps are active, matching the original constraints.
- `Color placement=Consecutive` with endcaps may normalize to `By size` only if no valid consecutive small-rectangle run exists; this is recorded in scene metadata.

## 7. Randomness And Domain Independence Plan

Create `random-streams.ts` with seed labels:

- `structure`
- `process`
- `palette`
- `colorPlacement`
- `outline`
- `material`

Use `createRandomRoot(seed, { algorithm: 'monument.<domain>' })` for each domain and named streams such as:

- `structure.extension`
- `structure.count`
- `structure.thickness`
- `structure.transform-index`
- `process.subdivision`
- `process.endcaps`
- `palette.tribute`
- `palette.sequence`
- `palette.paint-map`
- `colorPlacement.selection`
- `outline.filter`
- `material.pencil`
- `material.paint`
- `material.outline`

Domain preservation rules:

- Changing `Tribute` changes palette colors and palette-derived signatures only.
- Changing `Orientation`, `Construction`, or `Process` may change geometry and downstream outline/material positions.
- Changing `Color placement` changes painted rectangle selection and color-assignment signature, but not rectangle geometry or pencil guidelines.
- Changing `Outline` changes outline filtering and outline material only.
- Changing `Surface` changes material marks and texture strokes only.
- Expert seed randomization updates all domain seeds only when the user explicitly randomizes the master variation.

## 8. Scene IR / Render-Data Shape

`MonumentScene` should be structured-clone-safe and contain no p5 objects, DOM nodes, functions, or class instances.

```ts
interface MonumentScene {
  version: 1;
  grid: { width: 24; height: 18; margin: number; extension: number };
  canvas: { aspectRatio: number; backgroundHex: string };
  tribute: { id: number; title: string; rawHsb: HsbColor[]; paintHex: string[] };
  traits: NormalizedMonumentTraits;
  structure: {
    orientation: 'vertical' | 'horizontal';
    baseRect: GridRect;
    sourceRectangles: GridRect[];
    pencilRectangles: GridRect[];
    outlineRectangles: GridRect[];
    skippedRectangles: GridRect[];
    endcapIndices: number[];
    subdivisionGroups: number[][];
    rotated180: boolean;
  };
  paint: PaintedRect[];          // rect + palette index + resolved hex
  pencilLines: GridLine[];
  outlineLines: GridLine[];
  material: {
    pencilStrokes: MaterialLine[];
    pencilDots: MaterialDot[];
    paintStrokes: PaintStroke[];
    outlineStrokes: MaterialLine[];
    outlineDots: MaterialDot[];
  };
  signatures: MonumentSceneSignatures;
}
```

Material coordinates and stroke widths are stored in grid units, including `tu = 1 / 40`, so Canvas, PNG, and SVG can scale consistently to any output size.

## 9. Scene Signatures

- `geometrySignature`: orientation, base rect, transformed rectangle list, skipped rects, endcap indices, subdivision groups, pencil lines.
- `paintPlacementSignature`: painted rectangle coordinates and logical palette indices, not actual colors.
- `paletteSignature`: tribute id/title, raw rounded HSB list, pigment-mapped hex list.
- `outlineSignature`: selected outline rectangles and deduplicated outline lines.
- `materialSignature`: stroke/dot/stroke-count summaries and stable hashes of material mark positions.
- `exportSignature`: counts of SVG/canvas drawable primitives by layer.

## 10. Mode / Branch Coverage Matrix

| Area | Branches to cover |
| --- | --- |
| Orientation | vertical, horizontal |
| Construction | continuous, gapped skip, alternating, merged, symmetric |
| Process | plain, endcaps one side, endcaps doublecap, subdivision |
| Color placement | by size, consecutive, scattered, no paintable rectangles |
| Outline | full, partial endcaps-only, partial non-endcaps-only, partial paint-only, partial subdivision recovery |
| Palette | fixed tribute, randomized tribute palette, generated hue-walk tribute, black/near-white tribute |
| Surface | light, source, worked |
| Rendering | canvas, PNG export, SVG export |
| Worker | progress, result, error, worker unavailable fallback if needed |
| Edge cases | sparse 5-rect count, max vertical count, area `>= 40` exclusion, invalid serialized payload |

## 11. Shared Library Mapping

- `$lib/random`: seed derivation, random roots, streams, shuffle, weighted choices.
- `$lib/color`: HSB/HSV conversion, CIELAB interpolation, hex formatting, color metrics.
- `$lib/geometry`: points, bounds, finite number checks, line/rect helpers if existing helpers fit.
- `$lib/materials`: line-media mark concepts may guide pencil/crayon dot generation, but Monument needs axis-aware endpoint overshoot and grid-unit marks.
- `$lib/rasterfx`: optional paper grain or export compositing helpers if later added.
- `$lib/components/primitives`: `FieldGroup`, `Field`, `Slider`, `NumberInput`, `Select`, `ChipGroup`, `ShuffleField`, `ButtonGroup`, `Button`.

## 12. Library Gaps

Likely algorithm-local in v1:

- Monument tribute palette table and palette-generation quirks.
- Monument pigment-wheel mapping because the 13-pigment table and HSB saturation/brightness remap are artwork-specific.
- Endcap/subdivision grid transformation helpers.
- Source-like pencil/crayon overshoot and mark synthesis.

Possible reusable additions only if the implementation stays cleanly generic:

- A shared rectangle-to-deduplicated-lines helper in `$lib/geometry`.
- A shared grid-unit material line mark helper in `$lib/materials`.
- A shared HSV/HSB Lab interpolation helper if current `$lib/color` conversion utilities are awkward for this use.

## 13. Rendering / Export Strategy

- Use Canvas 2D as the primary renderer. Do not use p5 as a random or generation dependency.
- Generate `MonumentScene` first, then render the explicit layers in order: paper, pencil, paint, outline.
- PNG export composites over `scene.canvas.backgroundHex` and returns `null` until a final canvas exists.
- SVG export is included because the artwork is 2D vector-friendly. Default SVG output serializes the structural artwork: paper, pencil guide lines, paint rectangles, paint strokes as practical, and outline lines. Attribute values must be escaped.
- Material detail is optional in SVG. Expert should expose a material-detail export option or cap for pencil dots, outline dots, and dense paint strokes so users can choose fidelity over file size.
- WebGL is not planned for v1.

## 14. Worker / Transfer Plan

- Use `render-worker.ts` for scene generation and material mark preparation.
- Request payload is `params.toJSON()` plain data.
- Response union: `{ type: 'progress', phase }`, `{ type: 'result', scene }`, `{ type: 'error', message }`.
- Scene is initially plain arrays for clone simplicity. If material dots become large, pack marks into `Float32Array` buffers and transfer them.
- Main thread terminates the worker on success, error, or component destroy.
- If Worker API is unavailable, use a synchronous scene-generation fallback and surface a loading phase before blocking work.

## 15. Serialization / Sanitization Strategy

- Follow existing versioned LZString and `toJSON()` patterns.
- Store nested domain params plus `exploreSeed`.
- `deserializeParams()` returns defaults on invalid payloads and sanitizes partial payloads.
- Clamp numbers, reject `NaN`/`Infinity`, validate enum values, validate tribute ids/titles against the local tribute table, and validate colors as hex.
- Expert linked to Explore preserves `exploreSeed`; `Unlink` clears it without resetting edited params.
- `Back to Explore` reconstructs canonical Explore state from `exploreSeed`.
- Tribute palette generation persists the once-generated raw HSB palette in scene data. Serialization stores only stable params, not generated palette arrays; regeneration from the same params reproduces the same persisted scene palette.

## 16. Expert Panel Structure

Use mature panel patterns from Fidenza, Keepsakes, Stairwaves, and Trichro.

- `Variation`: linked Explore status, `Reroll`, `Back to Explore`, `Unlink`; otherwise master seed `NumberInput` and `Randomize`.
- `Structure`: orientation, rectangle count, thickness, extension, margin, rotation, construction mode, symmetry.
- `Process`: plain/endcaps/subdivision, doublecap, cap size, subdivision divisor policy.
- `Palette`: tribute select with swatches, palette cap length, pigment simulation toggle/strength, paper/pencil/crayon colors.
- `Color Placement`: assignment mode, large-rect exclusion threshold, consecutive run bias.
- `Outline`: full/partial, outline branch behavior, stroke width range, dot density.
- `Surface`: pencil density, paint stroke count, paint variation, crayon density, material intensity.
- `Canvas`: width, height, pixel density, SVG material detail, export controls.

Show/hide mechanics:

- Show cap controls only for endcaps.
- Show subdivision controls only for subdivision.
- Show partial-outline branch controls only when outline is partial.
- Show pigment controls only when pigment simulation is enabled.
- Preserve hidden dependent values instead of resetting them.

## 17. Explore Panel Structure

- `Identity`: `Tribute` using `Select` with swatches; `Surface` using `ChipGroup`.
- `Structure`: `Orientation`, `Construction`, `Process` using `ShuffleField` plus `ChipGroup`.
- `Paint`: `Color placement`, `Outline` using `ShuffleField` plus compact chips.
- Export actions at the bottom with existing primitive buttons.
- Trait locking and randomization use the standard `ExplorePanelProps` shape and preserve locked traits.

## 18. Color Contract

- Source tribute colors are HSB/HSV triples: hue 0-360, saturation/value 0-100.
- Internal paint colors are resolved to hex strings before scene rendering.
- Canvas and SVG consume CSS hex/rgb/rgba only.
- Paper default is source HSB `(32, 5, 97)` converted through the same color contract to hex.
- Pencil and crayon defaults are source HSB `(0, 0, 75)` and `(0, 0, 26)` converted to hex.
- CIELAB interpolation uses `$lib/color` conversion helpers where practical.
- Export background must always use `scene.canvas.backgroundHex`, not an authored default.

## 19. Test Plan

- Explore encode/decode round-trip for all trait values, including all 103 tribute slots.
- `replaceEntropy()` preserves trait identity.
- `randomTraits()` preserves locked traits.
- Trait normalization tests for alternating counts, unsupported subdivision, and symmetric endcaps.
- Serialization round-trip, invalid fallback, and partial sanitization.
- Deterministic scene generation for identical params.
- Finite geometry tests for rectangles, lines, material marks, and bounds.
- Branch tests for every mode in the coverage matrix.
- Domain independence tests:
  - Tribute change preserves `geometrySignature`, `paintPlacementSignature`, and `outlineSignature`.
  - Color placement change preserves `geometrySignature`.
  - Outline change preserves geometry and paint placement.
  - Surface change preserves geometry, palette, paint placement, and outline line selection.
- Worker structured-clone/result-shape tests.
- SVG escaping and structural primitive count tests.
- PNG export background compositing test.
- Color tests for HSB conversion, pigment mapping, Lab interpolation, and known source palette samples.

## 20. Visual Review Seed Plan

Generate 5 review seeds after implementation:

- A vertical source-like study with `By size`, `Endcaps`, `Full`, `Source`.
- A horizontal gapped study with `Consecutive`, `Plain`, `Partial`, `Light`.
- A symmetric doublecap study.
- A subdivision study with partial outline.
- A rare `Scattered` color-placement study with a high-contrast or black-heavy tribute.

Each review artifact should include the Explore seed, normalized traits, PNG screenshot, SVG smoke export, and known deviations.

## 21. Implementation Phases

1. Port spec approval and trait vocabulary revisions.
2. Scaffold `plotter/src/lib/algorithms/monument/` and registration.
3. Add params, serialization, random streams, and Explore seed lifecycle tests.
4. Implement tribute palette table, color contract, pigment mapping, and tests.
5. Implement rectangle generation/transformation scene geometry and signatures with tests.
6. Implement paint placement and outline selection with tests.
7. Implement material mark generation and worker result shape with tests.
8. Implement Canvas renderer, PNG export, and SVG export with structural tests.
9. Implement Explore and Expert panels against existing component patterns.
10. Add `about.md`, visual review seeds, screenshots, and final verification.

## 22. Open Questions

Resolved:

- Added Explore axes are approved.
- `Drawing=Claimed` should not appear anywhere in the port.
- Include all 103 tribute palettes in v1.
- SVG defaults to structural export with optional material detail.
- Call each selected tribute palette generator once, persist the generated raw palette, and cap/slice that same palette. Do not preserve the source double-call quirk.
