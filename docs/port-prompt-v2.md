# Plotter Algorithm Porting Prompt v2

Use this prompt when porting one generative art algorithm from `/algos/<name>/`
into the plotter app under `/plotter/src/lib/algorithms/<name>/`.

This v2 prompt incorporates lessons from recent ports: original trait metadata
should be used when available, Explore and Expert panels should follow existing
plotter UX patterns, and domain independence must be proven rather than assumed.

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
5. Use `$lib/random` with explicit seeds, `createRandomRoot`, `deriveSeed`, and
   named `RandomStream`s.
6. Split randomness into orthogonal domains. Changing palette must not perturb
   geometry, layout, residue, or material placement. Changing rendering must not
   perturb structure. Changing texture/material must not perturb layout unless
   explicitly designed.
7. Centralize random seed and stream labels in `random-streams.ts`.
8. Prefer shared plotter modules wherever practical.
9. If the algorithm needs a reusable primitive missing from `$lib`, consider
   adding it to the shared library instead of hiding a one-off implementation
   inside the algorithm.
10. Expert mode exposes editable, stable params grouped by orthogonal visual
    concerns. Avoid hidden randomness behind expert controls.
11. Visual fidelity is user-reviewed and expected to iterate.
12. Work is TDD: write tests before or alongside implementation.
13. Finish by running tests, type checks, and lint; resolve failures before
    calling the port complete.

## Shared Module Preference

Use shared modules before writing algorithm-local primitives:

- `$lib/random` for RNG, seeds, weighted choices, shuffles, and distributions.
- `$lib/color` for color conversion, interpolation, jitter, palettes, and roles.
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
3. Original trait inventory, if available.
4. Essential visual identity elements.
5. Proposed param domains.
6. Proposed Explore traits, values, weights, and trait-to-param mapping.
7. Randomness/domain independence plan.
8. Shared `$lib` module mapping.
9. Library gaps and proposed shared-module additions.
10. Rendering/export strategy.
11. Serialization strategy.
12. Expert panel structure.
13. Explore panel structure.
14. Test plan.
15. Implementation phases.
16. Open questions for user review.

The implementation plan must explicitly restate the non-negotiable principles
that apply to the port, especially:

- The port targets recognizable-family similarity, not exact render parity.
- Explore mode is required and must be reviewed before implementation.
- Original trait metadata should be preserved when available.
- Original hash/fxhash/token randomness must not be used as generation source
  of truth.
- Randomness must be split into orthogonal named streams/domains.
- Changing one trait should not perturb unrelated traits.
- Shared plotter modules should be used wherever practical.
- If a reusable primitive is missing, consider adding it to `$lib`.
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
7. Ask the user to approve or revise the trait list before implementation.

Explore traits should be curated, not exhaustive. They should expose the most
meaningful artistic axes, while Expert mode can expose detailed controls.

If original traits are available, prefer using them directly. For example, a
port with original traits such as `Shape`, `Density`, `Essence`, `Palette`,
`Condition`, `Intensity`, `Radiation`, and `Distribution` should use those axes
unless the user approves a different Explore vocabulary.

Traits should be orthogonal where possible. Do not preserve bad original
coupling just because the original sequential RNG made unrelated traits
interact.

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

Trait groups should reflect orthogonal concerns. Examples:

- Identity and palette.
- Structure, shape, or layout.
- Flow, density, or distribution.
- Condition, surface, material, or residue.

Do not invent a bespoke Explore panel style when existing algorithms already
establish a pattern.

## Expert Panel Requirements

Use existing mature Expert panels such as `fidenza` and `trichro` as guidelines.

Required behavior:

- Group controls into sections by orthogonal visual concern.
- Expose variables that materially affect the visualization.
- Include a top variation/seed section when the algorithm has meaningful random
  seeds or seed-derived variation controls.
- Keep palette/color controls separate from geometry/layout controls.
- Keep material/rendering controls separate from structure controls.
- Keep Expert controls stable and serializable.
- Avoid controls that appear editable but are overwritten by hidden generation
  logic.

Expert mode can expose detailed parameters that are hidden from Explore mode,
including expert-only palettes, density overrides, renderer settings, and
algorithm-specific quirks.

## Recommended Param Domains

Use domain-specific params with independent seeds. Names may vary by algorithm,
but the domains should be intentional and orthogonal.

- `structure` or `geometry`: layout, primitive placement, shape construction.
- `condition` or `erosion`: wear, fracture, clipping, disturbance.
- `palette` or `appearance`: palette selection and color assignment.
- `line` or `rendering`: stroke, outline, draw mode, density.
- `material` or `texture`: paper, grain, wash, print feel, surface treatment.
- `residue`, `atmosphere`, or `secondary`: visual secondary effects that should
  not perturb core structure.
- `displacement` or `postprocess`: warping, blur, feedback, pixel effects.
- `canvas`: dimensions, border, export behavior.

Every domain that uses randomness should own a seed or derive from a domain seed.
Generation code should use named streams within the domain.

## Randomness Rules

Do not replay original token-hash randomness. The original RNG may be documented
for research, but the port must use plotter RNG infrastructure.

Required practices:

1. Use `createRandomRoot(seed, { algorithm: '<name>.<domain>' })`.
2. Use named streams from `random-streams.ts`.
3. Use `deriveSeed` or domain-specific seed derivation for Explore mode.
4. Make domain independence testable where practical.
5. Avoid `Math.random()` inside generation/rendering.
6. UI-only random seed generation may follow existing app patterns.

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

If the original has sequential RNG coupling, break it deliberately unless the
coupling is an essential, explicitly designed visual behavior.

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
- Additional geometry/render/material modules as needed.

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
- `exportPng()` is required where feasible.
- `exportSvg()` is optional and should be included only when it naturally fits
  the algorithm.
- Animation methods are optional and should only be added when animation is part
  of the port.

Rendering must clean up DOM, p5 instances, workers, WebGL resources, animation
frames, and event listeners.

## Serialization Requirements

Serialization must be versioned, robust, and URL-safe.

Follow the existing LZString and `toJSON()` patterns used by current algorithms.
Deserialization should tolerate invalid payloads by returning defaults rather
than throwing during route load.

Expert hashes should serialize stable params. Explore hashes should encode
traits plus entropy.

## TDD And Verification Requirements

Work in small TDD phases:

1. Write or update tests for the current phase.
2. Implement the phase.
3. Run targeted tests.
4. Iterate until green.

Add tests where practical for:

- Serialization round-trip.
- Invalid-payload fallback.
- Deterministic generation for identical params.
- Domain independence, especially palette not affecting geometry.
- Explore encode/decode round-trip.
- Trait normalization.
- Domain seed derivation, proving unrelated traits do not perturb unrelated
  domain seeds.
- Palette-only changes preserving non-color scene IR where intended.
- Residue-only changes preserving core structure where intended.
- Material-only changes preserving structure and color assignment where intended.
- Core geometry/layout/material helpers.
- Export behavior if testable.

Final verification before calling the port complete:

```sh
npm run test
npm run check
npm run lint
```

If any final verification cannot be run or remains failing, document the blocker
explicitly. Do not present the port as complete without green verification or a
clear blocker.

## Mandatory Workflow

1. Research the original algorithm.
2. Collect original trait metadata when available.
3. Draft the detailed spec and implementation plan.
4. Propose Explore traits and ask for user feedback.
5. Revise the plan based on feedback.
6. Only then begin implementation.
7. Implement in small TDD phases.
8. Review Expert panel against `fidenza` and `trichro` patterns.
9. Review Explore panel against `fidenza` patterns.
10. Generate reviewable visuals for user fidelity feedback.
11. Iterate on visuals and controls.
12. Run final verification.
13. Summarize completed work, parity gaps, intentional deviations, and test
    results.

## Output Expected Before Coding

Before implementation starts, produce:

- Visual-family summary.
- Original algorithm anatomy.
- Original trait inventory and source.
- Proposed param domains.
- Proposed Explore traits with values, weights, and mappings.
- Proposed Expert panel sections and controls.
- Proposed Explore panel grouping and control style.
- Shared library mapping.
- Library gaps, if any.
- Randomness/domain independence plan.
- Rendering/export strategy.
- Serialization strategy.
- Test plan.
- Implementation phases.
- Open questions.

Ask for user review before moving from spec to implementation.
