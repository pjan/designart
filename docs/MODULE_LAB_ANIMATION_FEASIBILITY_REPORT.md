# Module Lab Animation Feasibility Report

> Status: review report
> Scope: animated rendering opportunities across `module-lab`, with implementation feasibility and required architecture changes
> Primary files reviewed: `plotter/src/lib/algorithms/module-lab/engine.ts`, `params.ts`, `ExpertPanel.svelte`, and all `scenes/*-scene.ts` builders

---

## 1. Executive Summary

Module Lab currently renders static snapshots. `SketchCanvas.generate()` destroys the previous sketch and calls `algorithm.createSketch(container, params)`. The Module Lab engine then builds a scene once and draws it once. Flowfield has pointer interaction and rerenders on drag, but it still does not have a time-based render loop.

Animation is most valuable where a module represents a process:

1. `simulation`: strongest candidate. The underlying simulation library already exposes explicit `create*` and `step*` APIs.
2. `packing`: strong candidate. Circle acceptance order already exists via `PackedCircle.attempt`; deeper candidate/rejection animation needs algorithm history hooks.
3. `sampling`: strong candidate. Point reveal is easy; Poisson, best-candidate, and Lloyd process animation need iteration history.
4. `flowfield`: strong candidate. Streamline reveal is easy; live particle advection needs a small runtime.
5. `layout`, `fills`, `paths`, `ribbons`, `random`, `math`, `geometry`, `scalarfield`, and `materials`: useful mostly as reveal/scrub animations or teaching diagnostics, not always true algorithm stepping.

The recommended path is to add a small Module Lab animation runtime first, then implement renderer-only reveal animations, then add stateful simulation playback.

---

## 2. Current Architecture

## 2.1 Static Sketch Lifecycle

The current application shell expects a sketch instance with:

```ts
export interface SketchInstance {
  destroy(): void;
  exportSvg?(): void;
  exportPng?(): HTMLCanvasElement | null;
  ready?: Promise<void>;
}
```

The `SketchCanvas` component owns lifecycle:

1. `generate()` sets a spinner.
2. The old sketch instance is destroyed.
3. `algorithm.createSketch(container, params)` is called.
4. Optional `ready` is awaited.
5. Export reads the current canvas.

This is compatible with animation as long as Module Lab cancels its own `requestAnimationFrame` in `destroy()`.

## 2.2 Module Lab Render Path

`module-lab/engine.ts`:

1. Creates a canvas.
2. Branches on `params.scene`.
3. Calls `buildXScene(params)` once.
4. Calls `renderXScene(ctx, scene, params)` once.
5. Returns a `SketchInstance`.

The only special case is Flowfield, which also installs pointer handlers and rerenders after obstacle edits.

## 2.3 Scene Builder Shape

Each scene builder returns final data, not history:

- `buildSimulationScene` runs `steps` internally and returns final points, segments, grid, and stats.
- `buildPackingScene` returns final circles and result metadata.
- `buildSamplingScene` returns final points and optional Voronoi data.
- `buildFlowfieldScene` returns complete streamlines, vectors, heatmaps, seed points, and obstacle data.
- `buildPathsScene`, `buildRibbonsScene`, `buildLayoutScene`, `buildFillsScene`, `buildMaterialsScene`, `buildMathScene`, `buildRandomScene`, and `buildScalarfieldScene` return final diagnostic data.

This means initial animation can reveal existing final data, but true process playback requires algorithm state or history.

---

## 3. Required Shared Animation Infrastructure

## 3.1 Parameter State

Add an animation state object to `ModuleLabParams`:

```ts
export type ModuleLabAnimationMode =
  | 'off'
  | 'reveal'
  | 'step'
  | 'scrub'
  | 'flow';

export interface ModuleLabAnimationState {
  enabled: boolean;
  mode: ModuleLabAnimationMode;
  speed: number;
  stepsPerFrame: number;
  loop: boolean;
  trailFade: number;
  frame: number;
}
```

Recommended defaults:

```ts
animation: {
  enabled: false,
  mode: 'reveal',
  speed: 1,
  stepsPerFrame: 1,
  loop: true,
  trailFade: 0.12,
  frame: 0,
}
```

Important: `frame` should only serialize if it is user-controlled through a scrubber. Playback should not mutate the URL hash every RAF tick.

## 3.2 Runtime State

Add a local runtime wrapper in `module-lab/engine.ts`:

```ts
interface ModuleLabAnimationRuntime {
  start(): void;
  stop(): void;
  reset(): void;
  draw(timestamp: number): void;
}
```

`createSketch` should:

1. Detect whether `params.animation.enabled` and the selected scene supports animation.
2. If not supported, render static as today.
3. If supported, build either a reveal runtime or a stateful runtime.
4. Start RAF.
5. Cancel RAF in `destroy()`.

## 3.3 Export Semantics

PNG export should export the current visible frame. This matches user expectation and avoids adding sequence export complexity.

Do not add video/GIF export in the first pass. That needs a separate spec because it affects timing, capture, memory, and UI.

## 3.4 Determinism

Animation must remain deterministic for a given seed and parameter set.

Rules:

1. Use seeded runtime streams for any stateful process.
2. Do not consume random numbers based on wall-clock frame rate.
3. Advance by deterministic integer steps per rendered frame.
4. If speed is fractional, accumulate a deterministic step accumulator, not random time deltas.
5. Reset rebuilds runtime from the same seed and params.

---

## 4. UI Model

Add a top-level `Animation` FieldGroup in `ExpertPanel.svelte`, shown only when the selected Module Lab scene and mode have at least one animation mode.

Suggested layout:

1. `Playback` chip group:
   - `Static`
   - `Animate`
2. `Mode` select:
   - options are scene-specific, for example `Reveal`, `Step simulation`, `Flow particles`, `Scrub path`
3. `Speed` slider:
   - visual multiplier, default `1`
   - range `0.1` to `4`
4. `Steps / frame` slider:
   - only for stateful stepping modes
   - range depends on module
5. `Trail fade` slider:
   - only where trails or accumulation are shown
6. `Loop` chip:
   - only for finite reveal/scrub animations
7. `Frame` slider:
   - only when paused or when mode is `scrub`

UI rule: animation controls must be relevance-filtered like the rest of ExpertPanel. If a scene has no useful animation, no Animation section should appear.

---

## 5. Feasibility Matrix

| Scene | Value | Feasibility | Best first animation | Requires algorithm changes |
|---|---:|---:|---|---|
| Simulation | Very high | High | Stateful step playback | Medium refactor |
| Flowfield | High | Medium | Streamline reveal | No for reveal, yes for live particles |
| Packing | High | Medium | Accepted-circle reveal | No for reveal, yes for candidate/rejection history |
| Sampling | High | Medium | Point reveal | No for reveal, yes for rejection/Lloyd history |
| Layout | Medium-high | Medium | Placement/walk reveal | Some modes need history |
| Paths | Medium | Easy | Draw-on path and moving sample | No |
| Ribbons | Medium | Easy-medium | Sweep along spine/chunks | No |
| Fills | Medium | Medium | Artifact accumulation | No for reveal, yes for generator process |
| Materials | Low-medium | Easy-medium | Mask wipe / marks accumulation | Usually no |
| Scalarfield | Medium | Medium | Contour sweep / gradient pulse | No for sweep, yes for animated fields |
| Math | Low-medium | Easy | Moving `t` marker / curve draw-on | No |
| Geometry | Medium | Easy-medium | Bezier `t`, vector interpolation | No for many modes |
| Random | Medium | Easy | Stream/histogram convergence | No |

---

## 6. Per-Scene Review

## 6.1 Simulation

Recommendation: implement first.

Why:

- Simulation is process-based by definition.
- The library already has `create*` and `step*` functions.
- Current Module Lab hides the process by fast-forwarding `steps` inside `buildSimulationScene`.

Good animation modes:

- `Step`: start from initial state and advance continuously.
- `Trail`: accumulate previous positions for particles/boids/particle life/physarum.
- `Scrub`: deterministic frame slider for grid modes and attractors.

Needed:

- Split `buildSimulationScene` into reusable static builder plus a stateful animator.
- Add simulation-specific animation controls.
- Preserve current static snapshot behavior for export and disabled animation.

Feasibility: high.

Risk: performance for high counts and grid modes if rebuilding scene data every frame. Use mutable runtime state and cheap snapshots.

## 6.2 Flowfield

Good animation modes:

- `Streamline reveal`: draw each streamline up to a moving length.
- `Seed reveal`: show seeds appearing over time.
- `Particle flow`: spawn particles and advect them through field samples.
- `Obstacle pulse`: animate influence radius or SDF falloff for teaching.

Needed:

- For reveal: no core changes. Use existing `scene.streamlines` and draw partial polylines.
- For particle flow: add a local particle runtime in Module Lab or reuse `simulation` field force APIs.
- For obstacle editing: pause or rebuild the animation runtime after drag changes.

Feasibility: medium.

Risk: if dragging obstacles while animation is running, state needs clear reset semantics.

## 6.3 Packing

Good animation modes:

- `Accepted circles`: reveal packed circles ordered by `attempt`.
- `Grow circles`: animate radius from zero to accepted radius.
- `Saturation`: show coverage/count/rejection stats changing over time.
- `Candidate debug`: show rejected candidates and clearance probes.

Needed:

- Reveal/grow: no algorithm changes because `PackedCircle.attempt` already exists.
- Candidate/rejection debug: add callback or generator API to `packWithDomain`.

Suggested future API:

```ts
export interface PackingTraceEvent {
  type: 'seed' | 'candidate' | 'reject' | 'accept' | 'terminate';
  attempt: number;
  candidate?: Vec2;
  circle?: PackedCircle;
  reason?: string;
}
```

Feasibility: medium.

Risk: storing every candidate for `maxAttempts = 10000+` can be memory-heavy. Use capped trace buffers or event streaming.

## 6.4 Sampling

Good animation modes:

- Point accumulation by index or attempt.
- Poisson active front.
- Best-candidate trial preview.
- Lloyd relaxation iterations.
- Voronoi cell morph between Lloyd iterations.

Needed:

- Simple reveal: use final `points`.
- Algorithm history:
  - Poisson needs active list/candidate events.
  - Best candidate needs candidate sets per accepted point.
  - Lloyd needs per-iteration point arrays.

Feasibility: medium.

Risk: some sampling modes are deterministic sequences and do not need a heavy animator. Avoid overcomplicating Halton/R2/grid with fake process UI.

## 6.5 Layout

Good animation modes:

- Recursive subdivision split reveal.
- Rect placement accumulation.
- Random walk step reveal.
- Frontier expansion.
- Outline extraction reveal.

Needed:

- Random walk already returns ordered steps.
- Rect placement needs accepted-rect order or event history.
- Subdivision needs tree traversal order.
- Frontier/outline can reveal final arrays.

Feasibility: medium.

Risk: layout modes are heterogeneous. Controls must be mode-specific.

## 6.6 Paths

Good animation modes:

- Draw source/smoothed/simplified path progressively.
- Move a sample marker along the path.
- Sweep frames/normals.
- Animate morph from source to target.
- Dash traversal.

Needed:

- No core changes. Existing `PathsSceneData` has enough data.

Feasibility: easy.

Risk: mostly visual, not as high priority as process modules.

## 6.7 Ribbons

Good animation modes:

- Sweep ribbon body along spine.
- Reveal segment chunks.
- Move width/opacity probe along spine.
- Draw mesh triangles progressively.
- Show clipping transition.

Needed:

- No core changes for sweep/reveal.
- Use `ribbonArcLengthTable` and existing scene geometry.

Feasibility: easy-medium.

Risk: clipping and mesh reveal need careful draw ordering so the animation remains readable.

## 6.8 Fills

Good animation modes:

- Hatch lines drawing in.
- Stipple points accumulating.
- Tiles appearing.
- Flow hatch traces growing.
- Material marks accumulating.

Needed:

- Reveal final `FillResult` artifacts.
- For process accuracy, fill generators need event traces.

Feasibility: medium.

Risk: generated result can contain mixed artifact types; animation controls should adapt to current pattern.

## 6.9 Materials

Good animation modes:

- Base to transformed output crossfade.
- Mask wipe.
- Mark accumulation.
- Dither threshold sweep.
- Catalog item stepping.

Needed:

- Mostly renderer-side compositing and reveal.

Feasibility: easy-medium.

Risk: less algorithmically useful; prioritize after simulation/packing/sampling.

## 6.10 Scalarfield

Good animation modes:

- Contour level sweep.
- Gradient vector pulse.
- Noise phase/time animation.
- Domain warp phase animation.

Needed:

- Sweep/pulse: renderer only.
- Moving scalar fields: add `time` or `phase` to scalarfield config/builders.

Feasibility: medium.

Risk: animated scalar fields may change semantics of static scalar modules if not clearly isolated.

## 6.11 Math

Good animation modes:

- Curve draw-on.
- Moving `t` marker.
- Range remap playback.
- Angle interpolation playback.

Needed:

- Renderer-only.

Feasibility: easy.

Risk: low value compared with simulation.

## 6.12 Geometry

Good animation modes:

- Vector rotation sweep.
- Projection/reflection interpolation.
- Bezier sample `t` marker moving along curve.
- Triangulation reveal.

Needed:

- Renderer-only for most modes.

Feasibility: easy-medium.

Risk: boolean morphs are not recommended. Boolean operation animation should be reveal/diagnostic only.

## 6.13 Random

Good animation modes:

- Stream values appearing.
- Histogram convergence.
- Point clouds accumulating.
- Derived seed lanes revealing one by one.

Needed:

- Renderer-only; final stream data already contains enough ordered values.

Feasibility: easy.

Risk: no major risk.

---

## 7. Implementation Priority

## Phase A - Shared Animation Runtime

1. Add `animation` params and defaults.
2. Add `Animation` UI section with relevance filtering.
3. Add module-lab render-loop helper in `engine.ts`.
4. Add tests for serialization defaults and control relevance.

## Phase B - Renderer-Only Reveals

Implement low-risk animations:

1. Packing accepted-circle reveal.
2. Sampling point reveal.
3. Flowfield streamline reveal.
4. Paths draw-on.
5. Random histogram/stream reveal.

## Phase C - Simulation Animator

Implement stateful simulation playback:

1. Build simulation runtime factory.
2. Step mutable simulation state per frame.
3. Snapshot mutable state to render data.
4. Add pause/reset/scrub controls.
5. Keep static builder intact.

## Phase D - Deeper Process Tracing

Add trace APIs for:

1. Packing candidates/rejections.
2. Poisson/best-candidate sampling.
3. Lloyd iterations.
4. Layout placement/subdivision events.
5. Fill generation events.

---

## 8. Acceptance Criteria

1. Static Module Lab behavior remains unchanged when animation is disabled.
2. Animation stops on route changes, scene changes, and sketch destruction.
3. PNG export returns the current visible frame.
4. Animation is deterministic for identical seed and params.
5. UI only shows animation controls for relevant scenes and modes.
6. `npm run check`, `npm run lint`, and focused tests pass.
7. Simulation playback can run for at least particles, boids, cellular, DLA, reaction diffusion, physarum, differential growth, and space colonization without rebuilding the entire sketch each frame.

