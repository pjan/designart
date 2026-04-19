# Trichro Refactor Implementation Plan

**Date:** 2026-04-19  
**Primary input:** [TRICHRO_REFACTOR_REVIEW_AGGREGATED.md](/Users/pieterjan.vandaele/Sources/designart/docs/TRICHRO_REFACTOR_REVIEW_AGGREGATED.md:1)  
**Codebase target:** [plotter/src/lib/algorithms/trichro](/Users/pieterjan.vandaele/Sources/designart/plotter/src/lib/algorithms/trichro)

## Goal

Refactor `trichro` in a way that is safe, reviewable, and regression-resistant while addressing every item in the aggregated review:

- restore known behavior drift before preserving current structure
- add deterministic test coverage around parity-sensitive logic
- split overloaded files only after the behavior model is explicit
- remove dead or misleading runtime surface area only after the active contract is proven

This plan is intentionally phased so that each approved step has:

- one narrow goal
- explicit file scope
- focused automated validation
- a concrete browser review checklist
- a commit boundary before the next phase starts

## Safety Protocol

These rules apply across all phases.

1. No phase starts without an explicit phase spec and approval.
2. Every correctness-sensitive change starts with tests that fail for the intended issue or document the current contract.
3. Structural moves happen only after the behavior they carry is covered.
4. Each phase ends with:
   - focused `npm test` commands for the changed area
   - `npm run check`
   - `npm run lint`
   - a browser review request when user-visible behavior may have changed
5. No unrelated cleanup is bundled into the same phase.
6. Existing uncommitted user work in `plotter/src/lib/algorithms/trichro/*` is treated as authoritative and must be preserved.

## Current Architecture Notes

The plan below is grounded in the current implementation:

- [scene.ts](/Users/pieterjan.vandaele/Sources/designart/plotter/src/lib/algorithms/trichro/scene.ts:1) still owns live RNG/noise objects and broad scene construction.
- [renderer.ts](/Users/pieterjan.vandaele/Sources/designart/plotter/src/lib/algorithms/trichro/renderer.ts:1) currently mixes color conversion, material policy, render-data packing, shader source, and WebGL orchestration.
- [engine.ts](/Users/pieterjan.vandaele/Sources/designart/plotter/src/lib/algorithms/trichro/engine.ts:1) still owns canvas setup, worker orchestration, render bootstrap, and export semantics.
- [render-worker.ts](/Users/pieterjan.vandaele/Sources/designart/plotter/src/lib/algorithms/trichro/render-worker.ts:1) mirrors the current `generateScene -> buildRenderData` pipeline.
- Current tests cover determinism and basic render/export contracts, but not the parity-sensitive issues called out in the review.

## Phase Overview

| Phase | Purpose | Primary outcome |
|---|---|---|
| 0 | Baseline and regression harness | Lock down parity-sensitive contracts before edits |
| 1 | Scene correctness fixes | Fix width/height noise drift with deterministic tests |
| 2 | Material and palette correctness | Restore palette/material semantics and canonical HSL runtime flow |
| 3 | Export correctness and render entry seam | Fix export background semantics and prepare shared compile entry |
| 4 | Shared utility extraction | Canonicalize color, grid, and render-limit helpers |
| 5 | Renderer decomposition | Split `renderer.ts` into material, packing, shader, and WebGL layers |
| 6 | Scene pipeline decomposition | Break scene generation into explicit phases and honest data boundaries |
| 7 | Runtime config simplification | Introduce resolved runtime config and remove dead/misleading knobs |
| 8 | Parity hardening and performance follow-up | Add broader parity coverage and evaluate safe optimizations |
| 9 | Shader color contract cleanup | Move remaining RGB shader uniforms to an explicit HSL-or-boundary contract |

## Execution Cadence

For each phase:

1. I present a short phase spec derived from this document.
2. You approve or redirect it.
3. I implement in small commits within that phase only.
4. I report focused tests, `npm run check`, and `npm run lint`.
5. I ask for a browser review with a specific checklist.
6. If approved, I commit with a normal project commit message.
7. I then propose the next phase spec.

## Phase 0

### Goal

Establish a regression harness around the known high-risk seams before any behavior changes.

### In scope / out of scope

In scope:

- deterministic tests for scene generation drift points
- deterministic tests for material/palette selection behavior
- deterministic tests for export background semantics
- test helpers for snapshotting seeded scene/render summaries

Out of scope:

- changing runtime behavior
- moving production code unless required to expose pure helpers for testing

### Files to change

- [plotter/test/algorithms/trichro/scene.test.ts](/Users/pieterjan.vandaele/Sources/designart/plotter/test/algorithms/trichro/scene.test.ts:1)
- [plotter/test/algorithms/trichro/renderer.test.ts](/Users/pieterjan.vandaele/Sources/designart/plotter/test/algorithms/trichro/renderer.test.ts:1)
- [plotter/test/algorithms/trichro/engine.test.ts](/Users/pieterjan.vandaele/Sources/designart/plotter/test/algorithms/trichro/engine.test.ts:1)
- new focused tests under `plotter/test/algorithms/trichro/` such as:
  - `material.test.ts`
  - `render-data.test.ts`
  - `export.test.ts`
  - `parity-summary.test.ts`

### Implementation steps

1. Identify the smallest stable observable contracts for:
   - width and height derivation from seeded noise
   - palette variant selection and alternate variant behavior
   - polygon-level color assignment summaries
   - export background color source
2. Add helper assertions that summarize seeded outputs without snapshotting large opaque arrays.
3. Add deterministic tests that will fail once the intended bugs are fixed if the old behavior is preserved accidentally.
4. Keep helper extraction minimal and local to support testability only where necessary.

### Tests

- `npm test -- --run plotter/test/algorithms/trichro/scene.test.ts`
- `npm test -- --run plotter/test/algorithms/trichro/renderer.test.ts`
- `npm test -- --run plotter/test/algorithms/trichro/engine.test.ts`
- `npm test -- --run plotter/test/algorithms/trichro/material.test.ts`
- `npm test -- --run plotter/test/algorithms/trichro/render-data.test.ts`
- `npm run check`
- `npm run lint`

### Acceptance criteria

- We can describe current parity-sensitive behavior with deterministic tests.
- At least one test exists for each bug class named in the review.
- There is a stable seeded summary harness we can reuse in later phases.

### Browser review checklist

No browser review required unless a helper extraction accidentally changes visible output. If it does, check:

- same seed produces same composition
- palette mode switching still works
- export still downloads a PNG of the expected dimensions

## Phase 1

### Goal

Fix the confirmed width/height noise sampling drift in scene generation without changing unrelated generation behavior.

### In scope / out of scope

In scope:

- unify width/height noise stat derivation and sampling
- add a pure helper for shape size noise normalization if needed
- keep random consumption order unchanged except where the bug fix requires it

Out of scope:

- scene restructuring
- palette or render-layer behavior changes

### Files to change

- [plotter/src/lib/algorithms/trichro/scene.ts](/Users/pieterjan.vandaele/Sources/designart/plotter/src/lib/algorithms/trichro/scene.ts:1)
- new helper if warranted:
  - `plotter/src/lib/algorithms/trichro/scene-size-noise.ts`
- related tests in `plotter/test/algorithms/trichro/`

### Implementation steps

1. Capture the current seeded width/height outputs in failing tests.
2. Introduce one helper that derives both:
   - the stats scale
   - the actual noise sample coordinates
3. Replace the hardcoded `/ 10` sampling with the configured width/height scale path.
4. Verify that no unrelated scene-generation branches changed.

### Tests

- focused scene regression tests for width/height derivation
- existing `scene.test.ts`
- any parity-summary tests introduced in phase 0
- `npm run check`
- `npm run lint`

### Acceptance criteria

- Width and height sampling use the configured scale consistently.
- Seeded size derivation is deterministic and covered by tests.
- No unrelated scene test contracts regress.

### Browser review checklist

Check with 3-5 fixed seeds in the Trichro UI:

- shapes still fill the canvas plausibly
- no obvious collapse into tiny repeated forms
- no sudden jump to oversized blocks at the same seed
- changing width/height-related controls still visibly affects composition

## Phase 2

### Goal

Restore palette/material correctness and adopt one canonical internal color-space model for runtime material work.

### In scope / out of scope

In scope:

- fix palette-field cache semantics
- restore per-polygon palette/material assignment behavior
- introduce canonical runtime `HslColor` helpers
- stop roundtripping `hex -> hsl -> hex -> hsl` in the material path
- separate CPU material resolution from render-data packing

Out of scope:

- WebGL shell extraction
- runtime config cleanup
- scene pipeline decomposition

### Files to change

- [plotter/src/lib/algorithms/trichro/renderer.ts](/Users/pieterjan.vandaele/Sources/designart/plotter/src/lib/algorithms/trichro/renderer.ts:1)
- [plotter/src/lib/algorithms/trichro/palettes.ts](/Users/pieterjan.vandaele/Sources/designart/plotter/src/lib/algorithms/trichro/palettes.ts:1)
- new files likely needed:
  - `plotter/src/lib/algorithms/trichro/color-utils.ts`
  - `plotter/src/lib/algorithms/trichro/material.ts`
- related tests:
  - `material.test.ts`
  - `renderer.test.ts`
  - `parity-summary.test.ts`

### Implementation steps

1. Add failing tests for:
   - alternate palette behavior under the field cache
   - per-polygon material variation within a group
   - HSL preservation across material resolution
2. Introduce a canonical color helper module with explicit `HexColor` and `HslColor` conversion helpers.
3. Extract material resolution into a pure stage that takes scene data plus params and returns explicit polygon materials.
4. Make the palette-field cache key honest to the variant/selection semantics being used.
5. Move renderer packing to consume resolved HSL materials directly.
6. Preserve shader input values and output rendering unless a reviewed correctness fix requires a visible change.

### Tests

- focused `material.test.ts`
- focused `renderer.test.ts`
- seeded parity-summary tests
- `npm run check`
- `npm run lint`

### Acceptance criteria

- Material resolution is testable without WebGL.
- Alternate palette behavior no longer collapses through cache aliasing.
- Polygon material assignment is no longer implicitly group-wide unless that is explicitly intended and covered.
- Runtime material flow uses one canonical HSL representation internally.

### Browser review checklist

Check with authored, generative, and `bw` palette modes:

- same seed still feels compositionally stable
- alternate palette controls visibly affect polygon colors, not just whole groups
- no washed-out or clipped colors after HSL cleanup
- outline and grid-bleed behavior still looks plausible
- export PNG matches the on-screen palette treatment

## Phase 3

### Goal

Fix export semantics and establish a single shared compile/render-data entry that both direct rendering and worker rendering use.

### In scope / out of scope

In scope:

- export background should come from resolved render state, not authored palette params
- isolate export/canvas concerns from render compilation
- align main-thread and worker compilation entry points

Out of scope:

- full renderer file split
- scene-phase decomposition

### Files to change

- [plotter/src/lib/algorithms/trichro/engine.ts](/Users/pieterjan.vandaele/Sources/designart/plotter/src/lib/algorithms/trichro/engine.ts:1)
- [plotter/src/lib/algorithms/trichro/render-worker.ts](/Users/pieterjan.vandaele/Sources/designart/plotter/src/lib/algorithms/trichro/render-worker.ts:1)
- [plotter/src/lib/algorithms/trichro/renderer.ts](/Users/pieterjan.vandaele/Sources/designart/plotter/src/lib/algorithms/trichro/renderer.ts:1) or a new compile entry file
- new files likely needed:
  - `plotter/src/lib/algorithms/trichro/export.ts`
  - `plotter/src/lib/algorithms/trichro/canvas.ts`
  - `plotter/src/lib/algorithms/trichro/compile.ts`

### Implementation steps

1. Add failing tests for export background divergence.
2. Define one shared compile entry that returns scene/render data needed by both engine paths.
3. Route export background through resolved render state.
4. Move canvas/export helpers out of `engine.ts` with no behavior changes beyond the background fix.
5. Keep worker protocol stable unless a typed compile payload improves safety with no runtime drift.

### Tests

- focused `engine.test.ts`
- new `export.test.ts`
- render-worker tests if added
- `npm run check`
- `npm run lint`

### Acceptance criteria

- Export background is sourced from resolved render state.
- Worker and non-worker rendering share the same compile path.
- `engine.ts` stops owning unrelated export or canvas policy.

### Browser review checklist

Check export specifically:

- the exported PNG background matches the rendered canvas for the same seed
- authored, generative, and `bw` modes export with the expected background
- worker-backed render still completes
- export size and aspect ratio are unchanged

## Phase 4

### Goal

Canonicalize shared utility logic and centralize hard render limits before the larger structural split.

### In scope / out of scope

In scope:

- extract reusable color helpers
- extract grid math or noise-grid helpers used across scene/noise/geometry
- centralize hard render limits and map sizes

Out of scope:

- behavior changes beyond using the shared helpers
- scene-phase decomposition

### Files to change

- current utility hosts:
  - [plotter/src/lib/algorithms/trichro/palettes.ts](/Users/pieterjan.vandaele/Sources/designart/plotter/src/lib/algorithms/trichro/palettes.ts:1)
  - [plotter/src/lib/algorithms/trichro/renderer.ts](/Users/pieterjan.vandaele/Sources/designart/plotter/src/lib/algorithms/trichro/renderer.ts:1)
  - [plotter/src/lib/algorithms/trichro/noise.ts](/Users/pieterjan.vandaele/Sources/designart/plotter/src/lib/algorithms/trichro/noise.ts:1)
  - [plotter/src/lib/algorithms/trichro/geometry.ts](/Users/pieterjan.vandaele/Sources/designart/plotter/src/lib/algorithms/trichro/geometry.ts:1)
- new files:
  - `plotter/src/lib/algorithms/trichro/color-utils.ts`
  - `plotter/src/lib/algorithms/trichro/grid-math.ts`
  - `plotter/src/lib/algorithms/trichro/render-limits.ts`

### Implementation steps

1. Move duplicated pure helpers into canonical modules.
2. Replace local copies with imports without altering call order or arguments.
3. Centralize constants for polygon limits, vertex limits, random table sizes, and UV map sizes.
4. Expand utility tests to cover the extracted helpers directly.

### Tests

- focused utility tests
- existing trichro renderer, scene, and palette tests
- `npm run check`
- `npm run lint`

### Acceptance criteria

- No duplicated color conversion logic remains in `renderer.ts` and `palettes.ts`.
- Grid math shared across modules is defined once.
- Hard render limits live in one module.

### Browser review checklist

Check representative seeds for no visible drift:

- same composition and palette treatment as before
- grid overlay and frame margins still behave the same
- no render clipping or missing polygons

## Phase 5

### Goal

Split `renderer.ts` into honest boundaries after behavior and shared helpers are stabilized.

### In scope / out of scope

In scope:

- isolate material stage
- isolate render-data packing
- isolate shader source
- isolate WebGL program/uniform plumbing

Out of scope:

- changing shader artistic behavior
- changing render limits
- changing palette/material semantics already fixed in phase 2

### Files to change

- [plotter/src/lib/algorithms/trichro/renderer.ts](/Users/pieterjan.vandaele/Sources/designart/plotter/src/lib/algorithms/trichro/renderer.ts:1)
- new files:
  - `plotter/src/lib/algorithms/trichro/material.ts`
  - `plotter/src/lib/algorithms/trichro/render-data.ts`
  - `plotter/src/lib/algorithms/trichro/shaders.ts`
  - `plotter/src/lib/algorithms/trichro/webgl/program.ts`
  - `plotter/src/lib/algorithms/trichro/webgl/trichro-uniforms.ts`
  - `plotter/src/lib/algorithms/trichro/webgl/trichro-webgl-renderer.ts`

### Implementation steps

1. Freeze existing renderer behavior with seeded tests before moving code.
2. Move pure packing functions first.
3. Move shader source and WebGL program helpers second.
4. Replace the old monolith with a thin compatibility facade.
5. Remove dead code and stale comments created by the split.

### Tests

- focused `render-data.test.ts`
- WebGL uniform mapping tests
- existing `renderer.test.ts`
- existing `engine.test.ts`
- `npm run check`
- `npm run lint`

### Acceptance criteria

- `renderer.ts` is no longer the primary behavior sink.
- CPU-side material and packing logic are testable without WebGL.
- WebGL concerns are isolated behind a small renderer adapter.

### Browser review checklist

Check rendering fidelity with multiple seeds:

- no missing layers or blank canvases
- outlines, bleed-through, and displacement still render
- export still works
- performance feels unchanged at normal seeds

## Phase 6

### Goal

Refactor scene generation into explicit phases and eliminate the misleading live-algorithm boundary between scene generation and render compilation.

### In scope / out of scope

In scope:

- break `buildSceneGroups()` into named phases
- extract shared polygon-selection primitives
- move toward a resolved scene shape with no live RNG/noise dependency in render compilation
- reduce cross-phase mutation where it obscures invariants

Out of scope:

- parameter cleanup
- performance tuning not required to preserve behavior

### Files to change

- [plotter/src/lib/algorithms/trichro/scene.ts](/Users/pieterjan.vandaele/Sources/designart/plotter/src/lib/algorithms/trichro/scene.ts:1)
- likely new files:
  - `plotter/src/lib/algorithms/trichro/scene-build.ts`
  - `plotter/src/lib/algorithms/trichro/scene-phases.ts`
  - `plotter/src/lib/algorithms/trichro/polygon-selection.ts`
  - `plotter/src/lib/algorithms/trichro/resolved-scene.ts`

### Implementation steps

1. Identify the actual scene phases in current order:
   - frontier selection and shape creation
   - occupancy update
   - prune and echo work
   - replication
   - frame rejection
   - detail annotation
   - final sort and label-offset resolution
2. Extract shared polygon-selection logic used by replication and detail assignment.
3. Replace cross-phase mutation with explicit intermediate values where it improves correctness visibility.
4. Remove live RNG/noise from the public scene type once render compilation no longer needs them.

### Tests

- new phase-level scene tests
- existing `scene.test.ts`
- parity-summary tests
- `npm run check`
- `npm run lint`

### Acceptance criteria

- Scene generation is explainable as explicit phases.
- Shared selection logic is defined once.
- Render compilation no longer requires live RNG/noise access from the exported scene object.

### Browser review checklist

Check for scene-structure regressions:

- same seed still gives a comparable composition and density
- replication still appears where enabled
- detail regions still appear where expected
- frame rejection still avoids obvious border collisions

## Phase 7

### Goal

Introduce a resolved runtime config layer, shrink the active runtime model, and remove dead or misleading knobs safely.

### In scope / out of scope

In scope:

- `SerializedTrichroParams` remains the persistence boundary
- add `ResolvedTrichroConfig`
- clarify authoritative seed domains
- delete dead knobs or wire them fully if they are intended to stay
- update UI and serialization to match the reduced runtime contract

Out of scope:

- broad UI redesign
- changing explore-mode mappings unless required by dead-surface removal

### Files to change

- [plotter/src/lib/algorithms/trichro/params.ts](/Users/pieterjan.vandaele/Sources/designart/plotter/src/lib/algorithms/trichro/params.ts:1)
- likely new file:
  - `plotter/src/lib/algorithms/trichro/config-resolver.ts`
- likely dependent files:
  - `ExplorePanel.svelte`
  - `ExpertPanel.svelte`
  - `index.ts`
  - tests covering serialization and UI contracts

### Implementation steps

1. Inventory which params are truly consumed by:
   - scene generation
   - material resolution
   - render compilation
2. Introduce `ResolvedTrichroConfig` as the runtime contract.
3. Route compile/generate stages through the resolver.
4. Remove or fully wire dead knobs called out in the review, such as:
   - `paletteDivisionsX`
   - `paletteDivisionsY`
   - `labelLightnessOffsetsMode: 'zeroed'`
   - `u_singlePaletteMode`
   - `u_strokeColor`
5. Simplify seed handling to one runtime authority unless a separate domain is proven necessary and tested.

### Tests

- serialization tests
- config-resolver tests
- scene/material/render integration tests
- `npm run check`
- `npm run lint`

### Acceptance criteria

- Runtime stages consume a smaller explicit config contract.
- Dead or misleading runtime knobs are gone or intentionally wired.
- Persistence remains backward-stable for supported saved URLs/params.

### Browser review checklist

Check the control surface:

- removed controls are truly dead and not visibly needed
- remaining controls still map to visible behavior
- loading existing Trichro URLs still works if backward support is intended
- explore mode still produces reasonable expert params

## Phase 8

### Goal

Harden the refactor with broader parity coverage and only then review safe performance improvements.

### In scope / out of scope

In scope:

- seeded parity summaries across a canonical seed set
- architecture tests for compile/material/render seams
- targeted performance follow-up that does not alter artistic behavior

Out of scope:

- speculative optimization without measurement
- artistic shader changes

### Files to change

- trichro tests across `plotter/test/algorithms/trichro/`
- performance-sensitive modules only if profiling justifies it

### Implementation steps

1. Build a canonical seed set for regression checks.
2. Add parity-summary coverage across the major palette/setup combinations.
3. Measure hot spots after the structural work settles.
4. Only optimize isolated hot paths that are proven safe, such as:
   - noise stat caching
   - repeated grid scans
   - palette-field normalization
5. Keep each optimization in its own reviewable patch if needed.

### Tests

- full trichro test suite
- parity-summary test set
- `npm run check`
- `npm run lint`

### Acceptance criteria

- The refactor has a stable seeded parity harness.
- Any performance changes are measured and behavior-preserving.
- Remaining risks are documented explicitly.

### Browser review checklist

Final visual sweep:

- compare a canonical set of seeds before and after
- verify export, palette modes, outlines, grid overlay, warp options, and detail behavior
- confirm no obvious performance regressions in normal interaction

## Phase 9

### Goal

Clean up the remaining CPU-to-shader color contract so the renderer no longer mixes HSL material payloads with RGB legacy uniforms without an explicit boundary.

### In scope / out of scope

In scope:

- inventory color uniforms that still expect RGB or RGBA
- decide whether they should stay boundary-only RGB or move to HSL
- if moved, update shader expectations and uniform packing together
- remove shader-side RGB-to-HSL conversion that only exists because CPU uploads the wrong shape

Out of scope:

- changing artistic shader behavior beyond the contract cleanup
- unrelated renderer decomposition work already covered by earlier phases

### Files to change

- `plotter/src/lib/algorithms/trichro/renderer.ts`
- `plotter/src/lib/algorithms/trichro/shaders.ts` or equivalent extracted shader host
- `plotter/src/lib/algorithms/trichro/webgl/*` if extraction has already happened by then
- focused Trichro renderer tests

### Implementation steps

1. Identify which uniforms are still RGB-boundary values:
   - background
   - line
   - highlight
   - any remaining stroke/border color paths
2. Choose one explicit contract for each:
   - stay RGB because it is a boundary color
   - or move to HSL because it participates in shader-side color logic
3. Update CPU packing and shader reads together.
4. Remove now-redundant shader-side conversion and compatibility logic.
5. Re-verify authored, generative, and B&W rendering in browser review.

### Tests

- focused Trichro renderer tests
- parity tests for color payloads and export
- `npm run check`
- `npm run lint`

### Acceptance criteria

- the shader color contract is explicit and internally coherent
- no leftover accidental RGB/HSL mixing remains in the render pipeline
- visible rendering remains approved in browser review

### Browser review checklist

- compare authored, generative, and B&W outputs before and after
- verify line color, background color, and highlight treatments remain stable
- verify export background still matches the rendered canvas

## Open Decisions To Confirm Before Phase 1

These do not block writing the plan, but they should be resolved before implementation starts.

1. Is exact original-output parity required where it is practically measurable, or is artistically equivalent output acceptable after explicit review?
2. Do we want to preserve backward compatibility for any already-shared Trichro URLs if dead runtime knobs are removed in phase 7?
3. Do you already have a canonical seed set for browser review, or should phase 0 establish one from current behavior?

## Recommended Starting Phase

Start with **Phase 0**. The review is explicit that the current implementation contains both structural overload and likely behavior drift. Without a regression harness, the later cleanup phases would be too risky.
