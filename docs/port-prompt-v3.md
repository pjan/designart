# Plotter Algorithm Porting Prompt v3

Use this prompt when porting one generative art algorithm from `/algos/<name>/`
into the plotter app under `/plotter/src/lib/algorithms/<name>/`.

This v3 prompt builds on v2 and incorporates lessons from the existing
`fidenza`, `keepsakes`, `stairwaves`, and `trichro` ports:

- Treat the scene or render-data object as the core product, not the canvas draw
  routine.
- Preserve original trait vocabulary where it exists, but break accidental
  original RNG coupling.
- Prove randomness/domain independence with scene signatures, not only seed
  comparisons.
- Keep canvas, PNG, SVG, and WebGL render paths structurally aligned.
- Use mature Expert and Explore panel patterns rather than inventing bespoke UI.
- Make worker, serialization, color, export, and finite-geometry behavior
  explicit and testable.

## Primary Goal

Create a productized plotter algorithm that belongs recognizably to the same
visual family as the original.

Exact render parity is not required. Preserve the original algorithm's visual
grammar, compositional logic, material feel, and useful trait vocabulary, but
adapt the implementation to the plotter architecture.

## Non-Negotiable Principles

1. The port targets recognizable-family similarity, not exact render parity.
2. Explore mode is required and must be reviewed before implementation.
3. If original trait metadata exists, use it as the starting point for Explore
   traits. Do not invent replacement trait axes unless there is a clear product
   or visual reason and the user approves it.
4. Do not use `tokenData`, fxhash, hash slicing, original token PRNGs, or p5
   global random state as the generation source of truth.
5. Use `$lib/random` with explicit seeds, `createRandomRoot`, `deriveSeed`,
   `deriveOwnedSeeds`, and named `RandomStream`s as appropriate.
6. Split randomness into orthogonal domains. Changing palette must not perturb
   geometry, layout, residue, or material placement. Changing rendering must not
   perturb structure. Changing texture/material must not perturb layout unless
   explicitly designed.
7. Centralize random seed labels and stream labels in `random-streams.ts`.
8. Prefer shared plotter modules wherever practical.
9. If the algorithm needs a reusable primitive missing from `$lib`, consider
   adding it to the shared library instead of hiding a one-off implementation
   inside the algorithm.
10. Build a deterministic, testable scene IR or render-data object before
    drawing. Rendering should consume this object.
11. Expert mode exposes editable, stable params grouped by orthogonal visual
    concerns. Avoid hidden randomness behind expert controls.
12. Explore and Expert panels must follow existing plotter UX patterns.
13. Visual fidelity is user-reviewed and expected to iterate.
14. Work is TDD: write tests before or alongside implementation.
15. Finish by running tests, type checks, and lint; resolve failures before
    calling the port complete.

## Shared Module Preference

Use shared modules in `$lib` whenever possible. This is the default posture for
all ports: before writing an algorithm-local helper, primitive, geometry
routine, color utility, renderer utility, sampler, material effect, layout
helper, or randomization helper, inspect the existing modules under
`plotter/src/lib/` and reuse them when they fit.

Only write algorithm-local primitives when:

- The behavior is genuinely specific to the original artwork's visual grammar.
- No existing `$lib` module covers the need.
- Adapting an existing `$lib` module would make it less coherent or too
  algorithm-specific.
- You document the reason in the implementation plan.

If the missing primitive is reusable across algorithms, add it to `$lib` with
focused tests instead of hiding it inside the port.

Use these shared modules before writing algorithm-local primitives:

- `$lib/random` for RNG, seeds, weighted choices, shuffles, and distributions.
- `$lib/color` for color conversion, interpolation, jitter, palettes, contrast,
  color-distance metrics, color roles, and visibility checks.
- `$lib/geometry` for points, polygons, bounds, intersections, and SDFs.
- `$lib/paths` for path measurement, resampling, smoothing, offsets, and frames.
- `$lib/ribbons` for variable-width strips, chunks, caps, dots, clipping, and
  triangulation.
- `$lib/flowfield` for fields, streamlines, integration, placement, symmetry,
  layers, and obstacles.
- `$lib/layout` for grids, occupancy, regions, strips, subdivision, placement,
  and rasterization.
- `$lib/packing` for circle/polygon/SDF packing.
- `$lib/fills` for hatching, stippling, contour fills, region fills, and tile
  fills.
- `$lib/materials` for paper, grain, wash, texture, print, masks, and material
  transforms.
- `$lib/rasterfx` for pixel buffers, blending, displacement, filters, feedback,
  pixel sort, and post-processing.
- `$lib/scalarfield` for noise, simplex, sampling, analysis, and warps.

Treat library gaps as first-class findings. A port should improve `$lib` over
time when it reveals reusable missing capabilities.

## Mandatory Pre-Implementation Spec

Before writing integration code, create a detailed spec and implementation plan.
This plan is not optional. It is the source of truth for the integration work
and must be reviewed before coding.

The spec/plan must include:

1. Visual-family summary.
2. Original algorithm anatomy.
3. Original trait inventory, if available, with source.
4. Essential visual identity elements.
5. Proposed param domains.
6. Proposed Explore traits, values, weights, and trait-to-param mapping.
7. Randomness/domain independence plan.
8. Scene IR or render-data shape.
9. Scene signatures for structural/color/material independence tests.
10. Mode/branch coverage matrix.
11. Shared `$lib` module mapping.
12. Library gaps and proposed shared-module additions.
13. Rendering/export strategy.
14. Worker strategy and transfer/clone plan.
15. Serialization strategy and sanitization plan.
16. Expert panel structure, show/hide behavior, and component choices.
17. Explore panel structure and component choices.
18. Color contract and export-background strategy.
19. Test plan.
20. Implementation phases.
21. Visual review artifacts and seed list.
22. Open questions for user review.

The implementation plan must explicitly restate the non-negotiable principles
that apply to the port, especially:

- The port targets recognizable-family similarity, not exact render parity.
- Explore mode is required and must be reviewed before implementation.
- Original trait metadata should be preserved when available.
- Original hash/fxhash/token randomness must not be used as generation source
  of truth.
- Randomness must be split into orthogonal named streams/domains.
- Changing one trait should not perturb unrelated traits.
- A deterministic scene IR or render-data object must exist before rendering.
- Canvas/export/WebGL render paths must preserve the same structural coverage
  unless differences are intentionally documented.
- Shared plotter modules should be used wherever practical.
- If a reusable primitive is missing, consider adding it to `$lib`.
- Expert and Explore panels must follow existing plotter component patterns.
- Visual fidelity is user-reviewed and expected to iterate.
- Work is TDD.
- Final tests, checks, and lint must be green.

## Original Trait Requirements

When an original project exposes token traits, collect the full trait vocabulary
before proposing Explore mode.

Required steps:

1. Inspect local source for trait emission logic.
2. If public token metadata exists, query representative tokens to recover
   observed trait names, values, and approximate distribution.
3. Preserve original trait axes and value names when they are meaningful to the
   work.
4. If renaming or merging traits, document exactly why and ask for approval.
5. Keep rare or unreachable values explicit. If a value is intentionally
   expert-only or weight-zero, mark it as such instead of dropping it silently.

Original traits are not a mandate to reproduce original RNG coupling. They are
the user-facing vocabulary of the artwork and should guide Explore mode unless
the user asks otherwise.

## Explore Mode Requirements

Explore mode is required for every port.

Before implementation:

1. Propose a trait set.
2. Explain why each trait is artistically meaningful.
3. Define values and random weights.
4. Define trait-to-param mapping.
5. Define seed encoding/decoding.
6. Define trait normalization rules, if needed.
7. Define entropy replacement behavior.
8. Define domain seed derivation.
9. Ask the user to approve or revise the trait list before implementation.

Explore traits should be curated, not exhaustive. They should expose the most
meaningful artistic axes, while Expert mode can expose detailed controls.

If original traits are available, prefer using them directly. For example, a
port with original traits such as `Shape`, `Density`, `Essence`, `Palette`,
`Condition`, `Intensity`, `Radiation`, and `Distribution` should use those axes
unless the user approves a different Explore vocabulary.

Traits should be orthogonal where possible. Do not preserve bad original
coupling just because the original sequential RNG made unrelated traits
interact.

## Explore Seed Lifecycle Requirements

Implement and test the full Explore seed lifecycle:

- `encodeSeed(traits, entropy)` and `decodeSeed(seed)` must round-trip all
  valid trait values.
- `decodeSeed -> normalizeTraits -> encodeSeed` must produce the canonical
  explore seed for normalized traits.
- `replaceEntropy(seed, entropy)` must preserve trait identity while changing
  only variation entropy.
- `randomTraits(lockedTraits, currentTraits)` must preserve locked traits.
- `traitsToParams()` must set `exploreSeed` to the canonical encoded seed.
- Expert mode must preserve `exploreSeed` while linked to Explore.
- Expert reroll should replace entropy and update only the domain seeds that
  derive from the new Explore baseline.
- Expert "Back to Explore" must reconstruct canonical Explore state.
- Expert "Unlink" must clear `exploreSeed` without resetting user-edited params.

## Explore Panel UX Requirements

Use the existing `fidenza` Explore panel as the default guideline.

Required behavior:

- Use `ShuffleField` for trait-level locking and randomization.
- Use `ChipGroup` for compact categorical traits.
- Use `Select` for long palette lists or visually rich palette choices.
- Show palette swatches when palette selection is exposed.
- Group traits into visually meaningful sections rather than dumping every
  trait into one flat list.
- Keep the panel focused on Explore traits, not low-level seeds or expert-only
  params.
- Put export actions at the bottom using existing primitive button components.
- Preserve locked traits when randomizing.
- Use the app's `ExplorePanelProps` shape: current traits, locked traits,
  trait change handlers, current seed, seed change handler, new seed handler,
  and optional export handlers.

Trait groups should reflect orthogonal concerns. Examples:

- Identity and palette.
- Structure, shape, or layout.
- Flow, density, or distribution.
- Condition, surface, material, or residue.

Do not invent a bespoke Explore panel style when existing algorithms already
establish a pattern.

## Expert Panel Requirements

Use existing mature Expert panels such as `fidenza`, `keepsakes`,
`stairwaves`, and `trichro` as guidelines.

Required behavior:

- Use the app's `ExpertPanelProps` shape: bindable `store`, `onRegenerate`,
  optional `onExportPng`, optional `onExportSvg`, and optional
  `onSwitchToExplore`.
- Wrap the panel body in an `expert-stack` container for consistent spacing.
- Use top-level `FieldGroup label="..." variant="section"` sections.
- Use inner `div.field-stack` or nested `FieldGroup` only when it clarifies a
  dense group of related controls.
- Group controls by orthogonal visual concern.
- Expose variables that materially affect the visualization.
- Include a top `Variation` section when the algorithm has meaningful random
  seeds or Explore-derived variation.
- Keep palette/color controls separate from geometry/layout controls.
- Keep material/rendering controls separate from structure controls.
- Keep canvas/export controls separate from generator controls.
- Keep Expert controls stable and serializable.
- Avoid controls that appear editable but are overwritten by hidden generation
  logic.
- Put export actions at the bottom using `ButtonGroup fullWidth`.

Expert mode can expose detailed parameters that are hidden from Explore mode,
including expert-only palettes, density overrides, renderer settings, and
algorithm-specific quirks.

## Expert Panel Component Principles

Use existing primitive components consistently:

- `FieldGroup` for sections.
- `Field` for every labeled control.
- `Slider` for numeric ranges; use `numericInput` when exact values are useful.
- `NumberInput` for seed entry and precise numeric fields that are not good
  slider candidates.
- `Select` for enum values, modes, long lists, and boolean on/off controls.
- `ButtonGroup fullWidth` for grouped commands such as seed randomization,
  Explore reroll/back/unlink, render/export actions, and paired actions.
- `Button` for commands.
- `ChipGroup` only where compact categorical selection is clearly better than a
  select; this is more common in Explore than Expert.
- Palette selects should include swatch/trailing visuals when practical.

Use `Field` snippets correctly:

- Pass `id={control.id}` to the input component.
- Pass `aria-labelledby={control.labelId}` or
  `aria-describedby={control.describedBy}` as appropriate.
- Use `labelAs="span"` when the label should not be a direct `<label>` for a
  composite control.
- Use `headerValue` for sliders and values whose current numeric state should
  be scannable without opening the control.
- Include units or suffixes in `headerValue` for percentages, pixels, and other
  non-obvious units.

## Expert Panel Variation Section

Every mature port uses a variation pattern. Follow it unless there is a clear
reason not to.

When `store.exploreSeed != null`:

- Show a small linked status such as `Linked to Explore`.
- Provide `Reroll`, `Back to Explore`, and `Unlink` actions when applicable.
- `Reroll` should call `replaceEntropy`, decode/normalize the new seed, derive
  a new Explore baseline, update `store.exploreSeed`, update domain seeds from
  that baseline, and call `onRegenerate`.
- `Back to Explore` should call `onSwitchToExplore`.
- `Unlink` should set `store.exploreSeed = null` and keep current expert params.

When `store.exploreSeed == null`:

- Show a `Seed` field.
- Use `NumberInput` for the seed value.
- Use a `Randomize` button.
- Seed changes should call the algorithm's `setAll...Seeds()` helper when all
  domains are intentionally synchronized.
- Seed changes that should immediately refresh the image may call
  `onRegenerate`; ordinary parameter edits should not secretly regenerate unless
  that is already the algorithm's established UX.

## Expert Panel Show/Hide Mechanics

Conditional controls should make the panel easier to understand without hiding
state in surprising ways.

Required practices:

- Show sub-controls only when they affect output.
- Hide or omit dependent controls when their parent toggle/mode disables their
  effect. Examples: outline weight appears only when outline is enabled; tile
  dimensions appear only when tiling is enabled; frame thresholds appear only
  when frame avoidance is enabled; palette-specific rules appear only for that
  palette.
- Prefer hiding inactive dependent controls over showing disabled controls when
  disabled controls would create visual clutter.
- Do not mutate hidden dependent values just because they are hidden. Preserve
  them so turning the parent mode back on restores the user's previous detail
  settings.
- If changing a mode makes existing dependent values invalid, clamp or
  normalize them in the param layer or mode-change handler and document the
  behavior.
- If a control is shown conditionally for an algorithm-specific special case,
  name it literally and keep it close to the parent control.
- Avoid empty sections. If all controls in a section are conditional, hide the
  section or provide at least one meaningful parent mode control.
- Avoid nested cards. Use sections and field stacks, not cards inside cards.

## Expert Panel Section Shape

Use sections that mirror param domains and user mental models. Common shapes:

- `Variation`: seed, Explore link, reroll, unlink, Back to Explore.
- `Structure` or `Composition`: geometry, count, scale, placement, packing,
  shape, margins, collision.
- `Contour`, `Flow`, or `Field`: field/noise/control-point behavior.
- `Palette` or `Appearance`: active palette, palette mode, color range, color
  sequence, background, contrast/shading color behavior.
- `Line`, `Outline`, or `Rendering`: stroke mode, outline chance, stroke
  weight, line contrast, renderer mode.
- `Surface`, `Residue`, or `Condition`: hatches, shadows, erosion, chip/fracture
  state, residue density/intensity/radiation.
- `Material` or `Texture`: grain, wash, paper, pixel density, raster material
  treatment.
- `Displacement`, `Warp`, `Spiralize`, or `Wave`: post-geometry screen or
  coordinate distortion.
- `Canvas`: width, height, border, frame, export pixel density.

Sections should be ordered from broad identity/variation to structure, then
appearance, detail, material, post-processing, canvas, and exports.

## Expert Panel Data And Regeneration Rules

- Expert controls must mutate `store` fields directly or through small typed
  handlers.
- Controls must write serializable values only.
- Avoid ephemeral component-local state except for UI-only helpers such as
  open modal state.
- Avoid hidden randomization behind ordinary control changes.
- A control that changes seed/domain identity may call `onRegenerate`.
- Ordinary control edits can rely on the page-level Render button unless the
  existing algorithm UX intentionally regenerates immediately.
- If an Expert control maps to an Explore trait, document whether editing it
  keeps or breaks the Explore link.
- If an Expert control changes a derived field, update the canonical source of
  truth rather than writing a generated output field.

## Recommended Param Domains

Use domain-specific params with independent seeds. Names may vary by algorithm,
but the domains should be intentional and orthogonal.

- `structure` or `geometry`: layout, primitive placement, shape construction.
- `condition` or `erosion`: wear, fracture, clipping, disturbance.
- `essence`: internal field, strata, or core behavioral identity when the
  original uses that vocabulary.
- `palette` or `appearance`: palette selection and color assignment.
- `line`, `outline`, or `rendering`: stroke, outline, draw mode, density.
- `material` or `texture`: paper, grain, wash, print feel, surface treatment.
- `surface`: hatches, shadows, local detail on existing geometry.
- `residue`, `atmosphere`, or `secondary`: visual secondary effects that should
  not perturb core structure.
- `displacement`, `warp`, or `postprocess`: warping, blur, feedback, pixel
  effects.
- `overlay`: grid overlays, debug overlays, or secondary compositing.
- `canvas`: dimensions, border, frame, export behavior.

Every domain that uses randomness should own a seed or derive from a domain
seed. Generation code should use named streams within the domain.

## Randomness Rules

Do not replay original token-hash randomness. The original RNG may be documented
for research, but the port must use plotter RNG infrastructure.

Required practices:

1. Use `createRandomRoot(seed, { algorithm: '<name>.<domain>' })`.
2. Use named streams from `random-streams.ts`.
3. Use `deriveSeed`, `deriveOwnedSeeds`, or domain-specific seed derivation for
   Explore mode.
4. Make domain independence testable with scene signatures where practical.
5. Avoid `Math.random()` inside generation/rendering.
6. UI-only random seed generation may follow existing app patterns.
7. Avoid `Date.now()` in generation logic. It is acceptable for UI-only random
   trait streams or safety instrumentation when it does not affect deterministic
   output.
8. If a time budget exists, it should be a safety valve, not part of normal
   deterministic output.

For Explore mode, do not derive all domain seeds from the full encoded trait
bundle if that makes unrelated trait changes perturb unrelated domains. Derive
each domain seed from only the traits that should affect that domain plus the
shared entropy/version as needed.

Examples:

- Palette trait changes may update palette seed and color assignment, but must
  not update structure, condition, residue placement, or material placement
  seeds.
- Residue trait changes may update residue emission/scatter, but must not update
  core geometry or color-band assignment.
- Material trait changes may update stroke or surface texture, but must not
  update structure or palette assignment.
- Outline trait changes may update outline seed/style, but must not update core
  geometry or palette sequence unless explicitly designed.

If the original has sequential RNG coupling, break it deliberately unless the
coupling is an essential, explicitly designed visual behavior.

## Scene IR And Render-Data Requirements

Ports should separate generation from rendering. Build a deterministic,
testable scene or render-data IR before drawing.

Required:

- Scene/render-data must be deterministic for identical params.
- Scene/render-data must represent the visual structure explicitly enough to
  test geometry, palette/color assignment, material placement, and render-mode
  edge cases.
- Scene/render-data must be structured-clone-safe, or explicitly packed into
  transferable buffers.
- Do not return functions, class instances with required prototypes, DOM nodes,
  p5 objects, WebGL resources, or non-cloneable values from workers.
- Add finite-geometry tests for scene objects.
- Add zero-count/sparse-case tests for every meaningful scene branch.
- Add structural signatures for domain-independence tests.
- Keep renderer-only details out of the scene unless they are stable render-data
  needed by multiple render paths.

Useful signatures:

- `geometrySignature`: core shapes, paths, cells, bands, polygons, or ribbons.
- `placementSignature`: residue/scatter/hatch/shadow positions.
- `colorAssignmentSignature`: logical color indices or palette role assignment.
- `materialSignature`: grain, stroke weights, material variants, shader uniforms
  where they should be independent.

## Mode And Branch Coverage Matrix

Before implementation, define a matrix of the modes and scene branches that must
be covered by rendering and tests.

Include:

- Render modes.
- Segmentation or composition modes.
- Empty/zero-count branch cases.
- Rare trait combinations.
- Palette modes, including generated and black-and-white modes where relevant.
- Worker result shape.
- Canvas render path.
- PNG export path.
- SVG export path, if implemented.
- WebGL render path, if implemented.

Every renderer/exporter must consciously handle every scene branch it consumes.
If one mode draws a base layer plus overlays, equivalent modes must either draw
that base layer or document why they intentionally do not.

## Rendering And Export Requirements

Rendering must be deterministic for a given scene/render-data object and params.

Required:

- Canvas, PNG export, SVG export, and WebGL paths must preserve the same
  structural coverage unless an intentional difference is documented.
- PNG export must composite transparent canvases over the resolved artwork
  background.
- SVG export must escape attribute values.
- SVG export must preserve base layers, overlays, strokes, frame/border, and
  mode-specific branches.
- WebGL render data must have documented units at the shader boundary.
- Renderer cleanup must remove p5 instances, canvases, WebGL resources,
  animation frames, workers, and event listeners.
- Export should return `null` until a final canvas/render is available.
- Known export parity gaps must be documented and tested where possible.

## Worker Requirements

Use a render worker for expensive scene generation or render-data preparation.

Required:

- Worker request params must be serialized plain data from `toJSON()`.
- Worker responses should be typed as a discriminated union:
  `progress`, `result`, and `error`.
- Worker should post meaningful progress phase labels.
- Worker should catch errors and return a useful message.
- Main thread must terminate workers on success, failure, and destroy.
- Large payloads should use `Float32Array`/typed-array packing and transfer
  buffers zero-copy when practical.
- Add structured-clone or worker response tests where practical.
- If Worker API is unavailable, either provide a synchronous fallback or handle
  the unavailable state explicitly.
- Use loading canvases and progress phases for long operations.
- For blocking final render/unpack work, use `requestAnimationFrame` followed by
  `setTimeout` when needed so the browser can paint the loading/finalizing
  phase before blocking.

## Color Contract Requirements

Be explicit about color units and comparison semantics.

Required:

- Document whether a function uses CSS strings, hex, RGB 0-1, RGB 0-255, HSL
  0-1, HSL degrees/percent, OKLCH, Lab, or WebGL uniform values.
- Convert at boundaries. Do not let mixed color units leak through the pipeline.
- Validate palette names against local palette tables or the shared palette
  registry.
- Palette selects should show swatches/trailing visuals when practical.
- Use `$lib/color` metrics for contrast, distance, near equality, conversion,
  and interpolation when possible.
- If an algorithm needs a custom visibility guard, name it for its semantics
  such as "minimum contrast" or "lightness separation"; do not hide it behind a
  generic name like `near`.
- Export background must use the resolved palette/render-data background, not a
  stale authored palette default.
- Add tests for shader color-unit contracts and export background behavior when
  relevant.

## Serialization Requirements

Serialization must be versioned, robust, URL-safe, and tolerant of evolution.

Follow the existing LZString and `toJSON()` patterns used by current algorithms.

Required:

- Params expose a `toJSON()` method that returns plain serialized params.
- Serialization payloads include a version.
- Deserialization should tolerate invalid payloads by returning defaults rather
  than throwing during route load.
- Partially valid payloads should be sanitized when practical: preserve valid
  fields, clamp invalid numeric fields, replace invalid enum/palette values with
  defaults, and reject `NaN`/`Infinity`.
- Expert hashes should serialize stable params.
- Explore hashes should encode traits plus entropy.
- Explore-derived Expert hashes may use a compact delta payload if the baseline
  can be reconstructed safely.
- Add round-trip, invalid-payload, and partial-sanitization tests.

## Required Algorithm Files

Add an algorithm folder under `plotter/src/lib/algorithms/<name>/`.

Expected files:

- `index.ts`
- `params.ts`
- `engine.ts`
- `random-streams.ts`
- `explore-spec.ts`
- `ExpertPanel.svelte`
- `ExplorePanel.svelte`
- `Icon.svelte`
- `about.md`
- `render-worker.ts` for non-trivial generation/render-data work
- Additional geometry/render/material modules as needed

Register the algorithm in `plotter/src/routes/+layout.svelte` with a
side-effect import.

## App Integration Requirements

The algorithm must implement the app `Algorithm` contract:

- `id`
- `name`
- `icon`
- `createParamStore`
- `serializeParams`
- `deserializeParams`
- `ExpertPanel`
- `ExplorePanel`
- `createSketch`
- `exploreSpec`
- `getExportBasename`, when useful

`createSketch()` must return a valid `SketchInstance` with cleanup:

- `destroy()` is required.
- `ready?: Promise<void>` should resolve when the final render is mounted and
  reject on unrecoverable render failures.
- `exportPng()` is required where feasible.
- `exportSvg()` is optional and should be included only when it naturally fits
  the algorithm.
- Animation methods are optional and should only be added when animation is part
  of the port.

Rendering must clean up DOM, p5 instances, workers, WebGL resources, animation
frames, and event listeners.

## About Documentation Requirement

Every port should include `about.md`. The app automatically loads this by
convention.

The document should include:

- BLUF summary.
- Pipeline overview.
- Core algorithm idea.
- Trait-to-domain table.
- Randomness/domain-preservation table.
- Major scene-generation stages.
- Rendering/export notes.
- Intentional deviations from original behavior.
- Known parity gaps and review notes.

This file is not marketing copy. It should explain the actual port architecture
well enough for future debugging and iteration.

## TDD And Verification Requirements

Work in small TDD phases:

1. Write or update tests for the current phase.
2. Implement the phase.
3. Run targeted tests.
4. Iterate until green.

Add tests where practical for:

- Serialization round-trip.
- Invalid-payload fallback.
- Partial payload sanitization.
- Deterministic generation for identical params.
- Finite scene geometry and bounds.
- Empty/zero-count branch cases.
- Domain independence, especially palette not affecting geometry.
- Scene signatures for geometry, placement, color assignment, and material
  assignment.
- Explore encode/decode round-trip.
- Explore entropy replacement.
- Trait normalization.
- Locked trait preservation.
- Domain seed derivation, proving unrelated traits do not perturb unrelated
  domain seeds.
- Palette-only changes preserving non-color scene IR where intended.
- Residue/surface-only changes preserving core structure where intended.
- Material-only changes preserving structure and color assignment where
  intended.
- Renderer/export structural coverage for each mode branch.
- Worker structured-clone or transfer behavior.
- Core geometry/layout/material helpers.
- Color-unit and export-background contracts.
- Expert/Explore panel behavior when practical.

Final verification before calling the port complete:

```sh
npm run test
npm run check
npm run lint
```

If any final verification cannot be run or remains failing, document the blocker
explicitly. Do not present the port as complete without green verification or a
clear blocker.

## Visual Review Requirements

Visual fidelity is user-reviewed and expected to iterate.

Before calling a port complete:

- Generate 3-5 canonical review seeds.
- Include at least one rare-trait or edge-case seed.
- Include at least one seed for every major render mode.
- Include before/after screenshots when iterating on visual changes.
- Keep a list of known problematic seeds and test them after renderer changes.
- Summarize intentional deviations and remaining parity gaps.

## Mandatory Workflow

1. Research the original algorithm.
2. Collect original trait metadata when available.
3. Draft the detailed spec and implementation plan.
4. Propose Explore traits and ask for user feedback.
5. Revise the plan based on feedback.
6. Only then begin implementation.
7. Implement in small TDD phases.
8. Build the scene IR/render-data before renderer integration.
9. Review Expert panel against `fidenza`, `keepsakes`, `stairwaves`, and
   `trichro` patterns.
10. Review Explore panel against `fidenza` patterns.
11. Review render/export paths against the mode/branch coverage matrix.
12. Generate reviewable visuals for user fidelity feedback.
13. Iterate on visuals and controls.
14. Run final verification.
15. Summarize completed work, parity gaps, intentional deviations, and test
    results.

## Output Expected Before Coding

Before implementation starts, produce:

- Visual-family summary.
- Original algorithm anatomy.
- Original trait inventory and source.
- Essential visual identity elements.
- Proposed param domains.
- Proposed Explore traits with values, weights, and mappings.
- Proposed Expert panel sections, show/hide mechanics, and component choices.
- Proposed Explore panel grouping and control style.
- Scene IR/render-data shape.
- Scene signature plan.
- Mode/branch coverage matrix.
- Shared library mapping.
- Library gaps, if any.
- Randomness/domain independence plan.
- Worker/transfer plan.
- Rendering/export strategy.
- Serialization/sanitization strategy.
- Color contract.
- Test plan.
- Visual review seed plan.
- Implementation phases.
- Open questions.

Ask for user review before moving from spec to implementation.
