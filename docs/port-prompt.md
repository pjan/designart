# Plotter Algorithm Porting Prompt

Use this prompt when porting one generative art algorithm from `/algos/<name>/`
into the plotter app under `/plotter/src/lib/algorithms/<name>/`.

## Primary Goal

Create a productized plotter algorithm that belongs recognizably to the same
visual family as the original.

Exact render parity is not required. Preserve the original algorithm's visual
grammar, compositional logic, material feel, and useful trait vocabulary, but
adapt the implementation to the plotter architecture.

## Non-Negotiable Principles

1. The port targets recognizable-family similarity, not exact render parity.
2. Explore mode is required and must be reviewed before implementation.
3. Do not use `tokenData`, fxhash, hash slicing, original token PRNGs, or p5
   global random state as the generation source of truth.
4. Use `$lib/random` with explicit seeds, `createRandomRoot`, `deriveSeed`, and
   named `RandomStream`s.
5. Split randomness into orthogonal domains. Changing palette must not perturb
   geometry. Changing rendering must not perturb structure. Changing
   texture/material must not perturb layout unless explicitly designed.
6. Centralize random seed and stream labels in `random-streams.ts`.
7. Prefer shared plotter modules wherever practical.
8. If the algorithm needs a reusable primitive missing from `$lib`, consider
   adding it to the shared library instead of hiding a one-off implementation
   inside the algorithm.
9. Expert mode exposes editable, stable params. Avoid hidden randomness behind
   expert controls.
10. Visual fidelity is user-reviewed and expected to iterate.
11. Work is TDD: write tests before or alongside implementation.
12. Finish by running tests, type checks, and lint; resolve failures before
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
3. Essential visual identity elements.
4. Proposed param domains.
5. Proposed Explore traits, values, weights, and trait-to-param mapping.
6. Randomness/domain independence plan.
7. Shared `$lib` module mapping.
8. Library gaps and proposed shared-module additions.
9. Rendering/export strategy.
10. Serialization strategy.
11. Test plan.
12. Implementation phases.
13. Open questions for user review.

The implementation plan must explicitly restate the non-negotiable principles
that apply to the port, especially:

- The port targets recognizable-family similarity, not exact render parity.
- Explore mode is required and must be reviewed before implementation.
- Original hash/fxhash/token randomness must not be used as generation source
  of truth.
- Randomness must be split into orthogonal named streams/domains.
- Changing one trait should not perturb unrelated traits.
- Shared plotter modules should be used wherever practical.
- If a reusable primitive is missing, consider adding it to `$lib`.
- Visual fidelity is user-reviewed and expected to iterate.
- Work is TDD.
- Final tests, checks, and lint must be green.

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

Traits should be named for artistic control, not internal implementation.
Original traits are useful vocabulary, not law. Rename traits when clearer for
users.

Traits should be orthogonal where possible. Do not preserve bad original
coupling just because the original sequential RNG made unrelated traits
interact.

## Recommended Param Domains

Use domain-specific params with independent seeds. Names may vary by algorithm,
but the domains should be intentional and orthogonal.

- `structure` or `geometry`: layout, primitive placement, shape construction.
- `palette` or `appearance`: palette selection and color assignment.
- `line` or `rendering`: stroke, outline, draw mode, density.
- `material` or `texture`: paper, grain, wash, print feel, surface treatment.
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
- Deterministic generation for identical params.
- Domain independence, especially palette not affecting geometry.
- Explore encode/decode round-trip.
- Trait normalization.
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
2. Draft the detailed spec and implementation plan.
3. Propose Explore traits and ask for user feedback.
4. Revise the plan based on feedback.
5. Only then begin implementation.
6. Implement in small TDD phases.
7. Generate reviewable visuals for user fidelity feedback.
8. Iterate on visuals and controls.
9. Run final verification.
10. Summarize completed work, parity gaps, intentional deviations, and test
    results.

## Output Expected Before Coding

Before implementation starts, produce:

- Visual-family summary.
- Original algorithm anatomy.
- Proposed param domains.
- Proposed Explore traits with values, weights, and mappings.
- Shared library mapping.
- Library gaps, if any.
- Randomness/domain independence plan.
- Rendering/export strategy.
- Serialization strategy.
- Test plan.
- Implementation phases.
- Open questions.

Ask for user review before moving from spec to implementation.
