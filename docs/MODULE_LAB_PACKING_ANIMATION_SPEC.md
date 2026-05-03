# Module Lab Packing Animation - Reviewed Spec and Implementation Plan

> Status: reviewed implementation plan
> Date: 2026-05-02
> Scope: next Module Lab animation target after simulation

---

## 1. Staff Review Decision

Three staff-level reviews compared `packing`, `flowfield`, `sampling`, and lower-risk renderer-only candidates.

Decision: implement **Module Lab packing animation** next.

Agreement:

- `packing` and `flowfield` are both strong post-simulation targets.
- `sampling` should wait because the most meaningful modes need per-algorithm history or trace APIs.
- The next implementation should preserve static rendering, start paused, and use the existing floating transport controls rather than ExpertPanel runtime buttons.
- Current progress state is too simulation-specific and should become more generic before another module is added.

Why packing wins V1:

- `PackedCircle.attempt` already gives deterministic process order for accepted-circle reveal.
- V1 can build `PackingSceneData` once and animate subsets without rerunning packing each frame.
- It exercises reusable finite animation infrastructure without adding core algorithm trace hooks first.
- It avoids flowfield's obstacle-drag reset semantics, which should be handled deliberately when flowfield animation is implemented.

Runner-up:

- `flowfield` should be next after packing, scoped first to streamline/seed reveal. Particle advection should wait until there is a small dedicated runtime and clear behavior for obstacle edits.

---

## 2. Problem

Packing currently renders only the final packed result. That hides the algorithmic process users need to understand:

- which circles were accepted early;
- how seeded circles affect the final packing;
- how radius sampler, candidate sampler, spacing, and shrink-to-fit change packing order;
- whether saturation happens because the domain is full or because candidate generation is poor.

The goal is not to implement full rejection/candidate tracing in V1. The goal is to add a deterministic, useful reveal of accepted packing output and establish reusable non-simulation animation infrastructure.

---

## 3. Non-Goals

- Do not change static packing rendering output.
- Do not rerun `packCircles`, `sdfBubblePacking`, `packCirclesInCircle`, or `packCirclesInPolygon` per animation frame.
- Do not animate rejected candidates in V1.
- Do not store every candidate/rejection event in memory in V1.
- Do not add WebGL, workers, or OffscreenCanvas for packing V1.
- Do not animate `siblings` mode in V1 unless the implementation can do it without ambiguity. Static fallback is acceptable.

---

## 4. User Experience

## 4.1 ExpertPanel

Add a packing-specific `Animation` section shown only when:

- `store.scene === 'packing'`;
- `store.packing.mode !== 'siblings'` for V1;
- the current packing mode has accepted circles.

Controls:

- Playback: `Static snapshot` or `Reveal packing`.
- Reveal order:
  - `Accepted order`: by `PackedCircle.attempt`, fixed seeded circles first.
  - `Largest first`: radius descending, useful for reading radius sampler effects.
  - `Best clearance`: clearance descending, useful for domain/candidate quality.
- Circles per frame: integer, default `1`, range `1..250`.
- Speed: multiplier, default `1`, range `0.1..4`.
- Grow radius: boolean, default `true`.
- Loop: boolean, default `false`.

ExpertPanel remains configuration-only. It must not show Play, Pause, Restart, or Step buttons.

## 4.2 Floating Transport

Reuse the existing floating canvas transport, but make its labels generic enough for non-simulation animation.

Recommended state fields:

```ts
export interface SketchAnimationState {
  supported: boolean;
  playing: boolean;
  frame: number;
  label?: string;
  progress?: number;
  total?: number;
  fps?: number;
  stepMs?: number;
  renderMs?: number;
}
```

Packing should report labels like:

- `Accepted 18 / 72`
- `Growing 18 / 72`
- `Complete 72 / 72`

The overlay should display `label` when present. It can still show `Frame N` as a fallback.

---

## 5. Parameter Contract

Add serialized packing animation config under `packing.animation`.

```ts
export type ModuleLabPackingAnimationPlayback = 'static' | 'reveal';
export type ModuleLabPackingAnimationOrder = 'attempt' | 'radiusDesc' | 'clearanceDesc';

export interface ModuleLabPackingAnimationState {
  playback: ModuleLabPackingAnimationPlayback;
  order: ModuleLabPackingAnimationOrder;
  itemsPerFrame: number;
  speed: number;
  loop: boolean;
  growRadius: boolean;
}
```

Default:

```ts
animation: {
  playback: 'static',
  order: 'attempt',
  itemsPerFrame: 1,
  speed: 1,
  loop: false,
  growRadius: true,
}
```

Rules:

- Do not serialize current frame/progress.
- Normalize values in defaults/deserialization and in ExpertPanel relevance handlers.
- No legacy migration is required for Module Lab.
- Running animation uses a cloned render-time param snapshot. ExpertPanel edits after Render affect the next Render only.

---

## 6. Runtime Design

## 6.1 Static Path

Unchanged:

```ts
renderPackingScene(ctx, buildPackingScene(params), params);
```

Static packing must keep the same scene builder and renderer behavior.

## 6.2 Animated Path

New branch:

```ts
if (params.scene === 'packing' && params.packing.animation.playback === 'reveal') {
  return createAnimatedPackingSketch(canvas, ctx, params);
}
```

The animated sketch should:

1. clone params at render start;
2. call `buildPackingScene(params)` once;
3. build a deterministic reveal list from final circles;
4. render frame 0 paused;
5. advance reveal progress only through transport Play or Step;
6. return the current canvas for PNG export;
7. cancel RAF and release resources on destroy.

## 6.3 Animator Contract

```ts
interface PackingAnimator {
  step(items: number): void;
  frame(): PackingAnimationFrame;
  reset(): void;
  destroy(): void;
}

interface PackingAnimationFrame {
  scene: PackingSceneData;
  visibleCircles: readonly PackedCircle[];
  activeCircle?: PackedCircle;
  activeRadiusScale: number;
  progress: number;
  total: number;
  complete: boolean;
  label: string;
}
```

The animator is finite. When complete:

- if `loop === false`, stop advancing and set status to complete;
- if `loop === true`, reset to frame 0 and continue.

## 6.4 Reveal Semantics

Seeded fixed circles:

- Always visible at frame 0.
- If the user chooses `Accepted order`, seeded circles are listed before generated circles and labeled as fixed.
- They do not consume animation progress unless an implementation explicitly adds `includeSeedsInReveal`; V1 should not.

Generated circles:

- `attempt`: ascending `attempt`, stable tie-break by original index.
- `radiusDesc`: descending `radius`, stable tie-break by attempt.
- `clearanceDesc`: descending `clearance`, stable tie-break by attempt.

Grow radius:

- The newly active circle renders with `radius * activeRadiusScale`.
- Previously revealed circles render at full radius.
- A simple local interpolation over one item frame is enough for V1.
- Static domain, seeded circles, and already accepted circles should not pulse or shift.

---

## 7. Renderer Requirements

Refactor packing rendering into smaller helpers:

- domain/background rendering;
- circles rendering;
- seeded/fixed circle styling;
- clearance rendering;
- stats rendering;
- siblings rendering.

The animated renderer must be able to render:

```ts
renderPackingSceneFrame(ctx, scene, params, {
  circles: visibleCircles,
  activeCircle,
  activeRadiusScale,
  statsOverride,
});
```

Stats during animation must not imply final progress only. Show both visible and final state:

- `accepted: 18 / 72`
- `coverage: visible 0.18 / final 0.47`
- `attempts: final 12000`
- `terminated: saturated`

Clearance display should only draw for visible circles. Domain outlines remain visible for context.

---

## 8. Candidate Trace V2

Candidate/rejection animation should be a separate phase after V1.

Target public API shape:

```ts
export type PackingTraceEvent =
  | { type: 'seed'; circle: PackedCircle }
  | { type: 'candidate'; attempt: number; point: Vec2; sampledRadius: number | null }
  | { type: 'reject'; attempt: number; point: Vec2; reason: PackingRejectReason }
  | { type: 'accept'; attempt: number; circle: PackedCircle }
  | { type: 'terminate'; attempts: number; rejected: number; reason: PackingTerminationReason };

export interface PackingTraceOptions {
  maxEvents?: number;
  onEvent?(event: PackingTraceEvent): void;
}
```

Constraints:

- Trace storage must be capped.
- The core packing API must stay usable without tracing overhead.
- Module Lab can use trace events for rejection diagnostics, candidate trails, and saturation explanations.

---

## 9. Lifecycle And Memory

The packing animation path must follow the simulation live path discipline:

- Render creates a paused sketch.
- Play starts RAF.
- Pause cancels RAF.
- Reset returns to frame 0 and redraws.
- Destroy is idempotent.
- Re-render destroys the previous sketch before creating a new one.
- No RAF ticks mutate serialized params or URL state.
- The scene is built once and then only arrays/subsets/progress are updated.

Memory expectations:

- Do not allocate a full new `PackingSceneData` per frame.
- Reuse sorted reveal arrays.
- Avoid cloning all circles every frame.
- A visible slice allocation is acceptable for V1 at current counts, but renderer helper APIs should permit index-count rendering later.

---

## 10. Implementation Plan

## Phase 1 - Generic Transport Hardening

1. Extend `SketchAnimationState` with optional `label`, `progress`, and `total`.
2. Update `SimulationTransportOverlay.svelte` to display `label` when provided.
3. Keep existing simulation behavior working unchanged.
4. Optional rename later: `SimulationTransportOverlay` -> `AnimationTransportOverlay`. Do not block V1 on rename.

## Phase 2 - Params And UI

1. Add `packing.animation` types/defaults/deserialization.
2. Add ExpertPanel animation controls for packing.
3. Hide animation controls for `siblings` in V1.
4. Clamp `itemsPerFrame`, `speed`, and normalize `order`.

## Phase 3 - Packing Animator

1. Add `scenes/packing-live.ts`.
2. Build scene once with `buildPackingScene`.
3. Create sorted reveal list.
4. Implement `step`, `frame`, `reset`, and `destroy`.
5. Ensure render starts paused and can Step once without Play.

## Phase 4 - Renderer Split

1. Split `renderPackingScene` internals into reusable helpers.
2. Add `renderPackingAnimationFrame`.
3. Render visible generated circles plus fixed circles.
4. Render partial stats.
5. Preserve static renderer behavior.

## Phase 5 - Engine Integration

1. Add `createAnimatedPackingSketch`.
2. Reuse the same RAF fixed-tick pattern as simulation.
3. Report generic animation state labels.
4. Ensure export returns current visible canvas.
5. Ensure destroy cancels RAF and releases canvas backing store.

## Phase 6 - Tests

1. Param tests for defaults and serialization.
2. Animator tests for order, seeded circles, progress, reset, and loop behavior.
3. Renderer tests for visible-count behavior where practical.
4. Lifecycle tests for play/pause/reset/step/destroy if the existing test harness supports canvas RAF.
5. Regression tests proving static packing scene output remains deterministic.

---

## 11. Acceptance Criteria

- Static packing rendering is unchanged when playback is `static`.
- Packing reveal builds `PackingSceneData` once and never reruns packing per frame.
- Pressing Render in reveal mode draws a paused initial frame.
- Play, Pause, Step, and Restart work through the floating transport.
- PNG export captures the current visible animation frame.
- Same seed and params produce the same reveal sequence.
- ExpertPanel animation controls are hidden for unsupported modes.
- Stats distinguish visible progress from final packing result.
- Destroy, scene change, route change, and re-render leave no active RAF.
- `npm run check`, `npm run lint`, targeted module-lab tests, and build pass.

---

## 12. Deferred Flowfield Plan

Flowfield remains the next best target after packing.

Recommended V1 scope:

- `streamlineReveal`;
- `seedReveal`;
- no particle advection yet;
- pause/rebuild/reset behavior on obstacle drag.

Why deferred:

- Flowfield animation is visually strong, but obstacle interaction creates state invalidation questions that should not be solved while also generalizing animation beyond simulation.
- Packing gives a cleaner second implementation and hardens the shared transport before flowfield adds interactive invalidation.
