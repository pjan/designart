# Monument Library Extraction Spec

Status: implementation plan, not yet implemented.

This document describes how to extract the reusable primitives found during the
Monument port into shared plotter libraries. The scope is intentionally limited
to the strong candidates:

- rectangle edges to merged layout segments
- jittered hand-drawn line segments
- pixel-density dots along a segment
- brush-stroke texture inside rectangles

The goal is to improve `$lib` without weakening Monument fidelity or turning
artwork-specific behavior into generic library policy.

## 1. Principles

- Strict typing: no `any`, no broad suppression comments, no unchecked exports.
- TDD: add focused library tests before migrating Monument.
- Data structures are key: use existing `$lib` types where they already express
  the concept; add narrow option/result types only when necessary.
- Pure functions: new helpers take all inputs explicitly and return data. They
  do not render, mutate global state, read params, or allocate hidden RNGs.
- Consistent with current code: follow `$lib/materials`, `$lib/layout`,
  `$lib/random`, and `$lib/geometry` conventions.
- Export only what needs to be exported: helper internals stay private.
- Preserve random-call order when migrating Monument. If a helper changes RNG
  cadence, do not migrate that call site until the helper can preserve cadence.

## 2. Existing Source Behavior

The reusable behavior currently lives in:

- `plotter/src/lib/algorithms/monument/scene.ts`
  - `convertToLines()`
  - `materialLine()`
  - `lineDots()`
  - `paintStrokes()`

These helpers are data-producing functions in practice, but they currently
produce Monument-local DTOs:

```ts
interface GridLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

interface MaterialLine extends GridLine {
  strokeWidth: number;
  color: string;
  alpha: number;
}

interface MaterialDot {
  x: number;
  y: number;
  rx: number;
  ry: number;
  color: string;
  alpha: number;
}

interface PaintStroke extends GridLine {
  strokeWidth: number;
  color: string;
  alpha: number;
}
```

The shared library equivalents are:

- `$lib/layout/types.ts`
  - `GridRect`
  - `LayoutSegment`
- `$lib/materials/types.ts`
  - `MaterialRuntime`
  - `MaterialColor`
  - `LineMaterialMark`
  - `DotMaterialMark`
  - `EllipseMaterialMark`
- `$lib/geometry/types.ts`
  - `Vec2`
  - `AABB`

The extraction should not force Monument to adopt shared scene DTOs. Monument
can call shared helpers and map results back into its scene IR.

## 3. Candidate A: Rectangles To Merged Segments

### Target

Update:

- `plotter/src/lib/layout/outlines.ts`

Potentially update exports in:

- `plotter/src/lib/layout/index.ts`

### Existing Related Library Code

`rectsToOutlineSegments(rects, options)` already exists. It:

- accepts `GridRect[]`
- emits `LayoutSegment[]`
- can include interior edges via `includeInteriorEdges`
- can merge collinear segments

Monument currently uses a local `GridRect` shape with `{ x, y, width, height }`
instead of layout `GridRect` with `{ col, row, columns, rows }`.

### Proposed API

Add a small adapter helper only if existing `rectsToOutlineSegments()` is not
ergonomic enough for simple generated line work:

```ts
export interface RectEdgesToSegmentsOptions {
  readonly includeInteriorEdges?: boolean;
  readonly mergeCollinear?: boolean;
  readonly kind?: LayoutSegment['kind'];
  readonly role?: string;
}

export function rectEdgesToMergedSegments(
  rects: readonly GridRect[],
  options?: RectEdgesToSegmentsOptions,
): readonly LayoutSegment[];
```

Implementation should delegate to `rectsToOutlineSegments()` wherever possible.
If this API would duplicate `rectsToOutlineSegments()` exactly, do not add it.
Instead, update Monument to call `rectsToOutlineSegments()` through a local
adapter:

```ts
function monumentRectToGridRect(rect: GridRect): LayoutGridRect {
  return {
    col: rect.x,
    row: rect.y,
    columns: rect.width,
    rows: rect.height,
  };
}
```

### Data Contract

- Inputs are immutable by convention.
- Returned segments must be axis-aligned.
- Output order must be deterministic for identical input.
- Interior shared edges are included only when requested.
- Segment coordinates stay in grid-space, not canvas-space.

### Tests

Add tests under `plotter/test/lib/layout/outlines.test.ts`.

Required cases:

- single rect returns four boundary segments
- two adjacent rects with `includeInteriorEdges: false` exclude the shared edge
- two adjacent rects with `includeInteriorEdges: true` include the shared edge
- top and bottom edges merge across adjacent rects
- vertical edges merge across stacked rects
- output is deterministic for differently copied but equal inputs
- input rects are not mutated

### Monument Migration

Replace `convertToLines()` internals with:

1. map Monument rects to layout `GridRect`
2. call `rectsToOutlineSegments(..., { includeInteriorEdges: true, mergeCollinear: true })`
3. map `LayoutSegment` back to Monument `GridLine`
4. preserve current rounding behavior

Keep `convertToLines()` exported for Monument tests unless another module
starts using the shared helper directly.

### Fidelity Guard

Before migration, capture current `convertToLines()` output in tests for:

- one rect
- two adjacent horizontal rects
- two adjacent vertical rects
- three alternating rects with a gap

After migration, those exact tests must still pass.

## 4. Candidate B: Jittered Hand-Drawn Line Segments

### Target

Update:

- `plotter/src/lib/materials/line-media.ts`

Potentially update exports in:

- `plotter/src/lib/materials/index.ts`

### Existing Related Library Code

`$lib/materials/marks.ts` already has scratch/streak helpers, but Monument's
`materialLine()` is more specific:

- takes an existing segment
- extends one endpoint by a random undershoot/overshoot amount
- extends the other endpoint in the opposite direction by the same amount
- jitters only along the segment's dominant axis
- samples stroke width once
- preserves color and alpha

### Proposed API

```ts
export interface JitteredLineSegmentInput {
  readonly a: Vec2;
  readonly b: Vec2;
}

export interface JitteredLineSegmentOptions {
  readonly width: readonly [min: number, max: number];
  readonly undershoot: number;
  readonly overshoot: number;
  readonly opacity?: number;
  readonly color?: MaterialColor;
  readonly kind?: Extract<LineMaterialMark['kind'], 'line' | 'scratch' | 'streak'>;
}

export function jitterLineSegment(
  segment: JitteredLineSegmentInput,
  options: JitteredLineSegmentOptions,
  runtime: MaterialRuntime,
): LineMaterialMark;
```

### Data Contract

- Pure data in, data out.
- Throws on non-finite coordinates or invalid ranges.
- Does not round coordinates; callers round if their scene format requires it.
- Uses exactly two random samples:
  1. endpoint jitter amount
  2. line width
- Does not call RNG for color or opacity.
- Horizontal vs vertical behavior follows dominant axis:
  - `abs(dx) >= abs(dy)` jitters x
  - otherwise jitters y

### Tests

Add tests under `plotter/test/lib/materials/line-media.test.ts`.

Required cases:

- zero undershoot/overshoot preserves endpoints
- horizontal segment changes only x coordinates
- vertical segment changes only y coordinates
- diagonal segment uses dominant axis
- width stays within range
- opacity/color/kind pass through unchanged
- deterministic with fixed `createRandomStream()`
- invalid width range throws
- non-finite coordinate throws

### Monument Migration

Replace `materialLine()` internals with a call to `jitterLineSegment()`.

Mapping:

```ts
const mark = jitterLineSegment(
  { a: { x: line.x1, y: line.y1 }, b: { x: line.x2, y: line.y2 } },
  {
    width: [options.minWidth, options.maxWidth],
    undershoot: options.undershoot,
    overshoot: options.overshoot,
    opacity: options.alpha,
    color,
    kind: 'line',
  },
  { rng },
);
```

Then map `LineMaterialMark` back to `MaterialLine`.

### Fidelity Guard

The helper must preserve Monument's RNG cadence and endpoint math exactly. Add
a Monument regression test that compares a known `materialLine()` output for a
fixed seed before and after migration.

## 5. Candidate C: Pixel-Density Dots Along A Segment

### Target

Update:

- `plotter/src/lib/materials/marks.ts`

Potentially update exports in:

- `plotter/src/lib/materials/index.ts`

### Existing Related Library Code

`pigmentDotsAlongSegment()` exists, but it takes an explicit count. Monument's
`lineDots()` computes count from rendered pixel length and produces elliptical
dots. That behavior is broadly useful for canvas/SVG renderers with logical
scene coordinates.

### Proposed API

Use a new function rather than overloading the current helper:

```ts
export interface DotsAlongSegmentByLengthOptions {
  readonly a: Vec2;
  readonly b: Vec2;
  readonly densityPerPixel: number;
  readonly scaleX: number;
  readonly scaleY: number;
  readonly normalOffset: readonly [min: number, max: number];
  readonly radiusX: readonly [min: number, max: number];
  readonly radiusY?: readonly [min: number, max: number];
  readonly opacity: readonly [min: number, max: number];
  readonly color?: MaterialColor;
  readonly blendMode?: MaterialBlendMode;
  readonly kind?: 'dot' | 'ellipse';
}

export function pigmentDotsAlongSegmentByLength(
  options: DotsAlongSegmentByLengthOptions,
  runtime: MaterialRuntime,
): readonly (DotMaterialMark | EllipseMaterialMark)[];
```

Default:

- if `radiusY` is omitted, use `radiusX`
- if `kind` is omitted:
  - return `DotMaterialMark` when radius ranges are equivalent
  - return `EllipseMaterialMark` otherwise

### Data Contract

- Count is `floor(pixelLength * densityPerPixel)`.
- `pixelLength = hypot((b.x - a.x) * scaleX, (b.y - a.y) * scaleY)`.
- Zero-length segments return an empty array.
- Each mark samples:
  1. `t`
  2. side sign
  3. offset magnitude
  4. radius x
  5. radius y
  6. opacity
- Does not round coordinates.
- Does not clamp marks to a region.
- Throws on negative density, negative scale, invalid ranges, or non-finite
  numeric input.

### Tests

Add tests under `plotter/test/lib/materials/marks.test.ts` or split into
`plotter/test/lib/materials/segment-dots.test.ts` if marks tests are already
large.

Required cases:

- zero-length segment returns `[]`
- count equals `floor(pixelLength * densityPerPixel)`
- doubling `scaleX` doubles count for horizontal segments
- doubling `scaleY` doubles count for vertical segments
- dot centers lie on the line plus normal offset envelope
- radius x and radius y stay within ranges
- opacity stays within range
- deterministic with fixed RNG seed
- input options are not mutated
- invalid density/range/scale throws

### Monument Migration

Replace `lineDots()` internals with a call to
`pigmentDotsAlongSegmentByLength()`.

Mapping details:

- Monument uses line `strokeWidth` to compute offset:
  - `normalOffset = [line.strokeWidth * 0.2, line.strokeWidth * 0.6]`
  - side sign is handled by the helper
- Monument uses original p5 diameters divided by 2:
  - `radiusX = [minDiameter / 2, maxDiameter / 2]`
  - `radiusY = [minDiameter / 2, maxDiameter / 2]`
- Preserve `color` and `alpha` mapping.
- Round coordinates/radii/opacity when converting back to Monument DTO.

### Fidelity Guard

Existing Monument tests for pixel-length dot density must remain green. Add a
test that verifies count and radius bounds after migration for one fixed line.

## 6. Candidate D: Brush-Stroke Texture Inside Rectangles

### Target

Update:

- `plotter/src/lib/materials/marks.ts`

Potentially update exports in:

- `plotter/src/lib/materials/index.ts`

### Existing Related Library Code

`brushStreaksInAABB()` exists, but Monument's `paintStrokes()` differs:

- it emits paired horizontal and vertical strokes per count
- each stroke is strictly inside the rectangle
- stroke width acts as an inset
- color is selected with a callback-like rule based on fill/paper/black

### Proposed API

```ts
export type BrushStrokeOrientation = 'horizontal' | 'vertical';

export interface BrushStrokeColorContext {
  readonly orientation: BrushStrokeOrientation;
  readonly pairIndex: number;
  readonly strokeIndex: number;
  readonly width: number;
  readonly a: Vec2;
  readonly b: Vec2;
  readonly runtime: MaterialRuntime;
}

export interface BrushStrokesInRectOptions {
  readonly bounds: AABB;
  readonly pairCount: number;
  readonly width: readonly [min: number, max: number];
  readonly orientations?: readonly BrushStrokeOrientation[];
  readonly opacity?: number;
  readonly kind?: Extract<LineMaterialMark['kind'], 'line' | 'streak'>;
  color?: MaterialColor | ((context: BrushStrokeColorContext) => MaterialColor);
}

export function brushStrokesInRect(
  options: BrushStrokesInRectOptions,
  runtime: MaterialRuntime,
): readonly LineMaterialMark[];
```

Default:

- `orientations = ['horizontal', 'vertical']`
- `opacity = 1`
- `kind = 'streak'`

### Data Contract

- `pairCount` is floored and clamped to `>= 0`.
- For each pair index, generate orientations in the given order.
- For each stroke:
  - sample width first
  - inset the stroke by width
  - choose start and end positions inside bounds
  - call color resolver after geometry is known
- Does not round coordinates.
- Throws on invalid bounds, invalid width range, or non-finite input.
- If the rectangle is too small for the requested width, use the same
  max/min-safe behavior Monument currently uses: endpoints collapse safely
  inside the bounds rather than escaping.

### Tests

Add tests under `plotter/test/lib/materials/brush-strokes.test.ts`.

Required cases:

- all endpoints are inside bounds
- `pairCount = 0` returns `[]`
- default orientations return `pairCount * 2` strokes
- custom `['horizontal']` returns only horizontal strokes
- custom `['vertical']` returns only vertical strokes
- width stays within range
- color callback is called once per stroke
- callback receives orientation, pair index, stroke index, endpoints, width, and
  runtime
- deterministic with fixed RNG seed
- tiny bounds do not produce out-of-bounds strokes
- invalid bounds/ranges throw

### Monument Migration

Replace `paintStrokes()` internals with `brushStrokesInRect()`.

Mapping:

- Monument `rect` maps to `AABB`:
  - `minX = rect.x`
  - `minY = rect.y`
  - `maxX = rect.x + rect.width`
  - `maxY = rect.y + rect.height`
- `pairCount = count`
- `width = [0.0125, 0.0875]`
- `orientations = ['horizontal', 'vertical']`
- color resolver preserves current Monument logic:
  - `rng.bool(0.5)`
  - interpolate fill toward paper in Lab by `[0, 0.008]`
  - or interpolate fill toward black in sRGB by `[0, 0.007]`
- Convert marks back to `PaintStroke`, rounding at Monument boundary.

### Fidelity Guard

Add a Monument regression test that compares:

- stroke count
- every stroke stays inside painted rect
- color is never the paper background
- material signature is stable for a fixed seed before/after migration

## 7. Exports

Only export the helpers and option types that external modules need.

Recommended new exports:

From `$lib/materials/index.ts`:

```ts
export type {
  BrushStrokeColorContext,
  BrushStrokeOrientation,
  BrushStrokesInRectOptions,
  DotsAlongSegmentByLengthOptions,
  JitteredLineSegmentInput,
  JitteredLineSegmentOptions,
} from './types-or-source-module.ts';

export {
  brushStrokesInRect,
  jitterLineSegment,
  pigmentDotsAlongSegmentByLength,
} from './marks-or-line-media.ts';
```

Do not export private helpers:

- `randRange`
- `randPoint`
- validation internals
- Monument-specific adapters

For layout, prefer using the existing `rectsToOutlineSegments()` export if
possible. If a new helper is added, export only:

```ts
export type { RectEdgesToSegmentsOptions } from './types.ts';
export { rectEdgesToMergedSegments } from './outlines.ts';
```

## 8. Implementation Sequence

### Phase 1: Layout Extraction

1. Add layout tests for existing or new rect-edge helper.
2. Implement only the missing helper, or confirm `rectsToOutlineSegments()` is
   sufficient.
3. Migrate Monument `convertToLines()`.
4. Run:
   - `npm test -- test/lib/layout test/algorithms/monument`
   - `npm run check`
   - `npm run lint`

### Phase 2: Jittered Lines

1. Add material tests for `jitterLineSegment()`.
2. Implement in `line-media.ts` or `marks.ts`.
3. Export narrowly from `$lib/materials`.
4. Migrate Monument `materialLine()`.
5. Run:
   - `npm test -- test/lib/materials test/algorithms/monument`
   - `npm run check`
   - `npm run lint`

### Phase 3: Pixel-Density Segment Dots

1. Add tests for `pigmentDotsAlongSegmentByLength()`.
2. Implement in `marks.ts`.
3. Export narrowly from `$lib/materials`.
4. Migrate Monument `lineDots()`.
5. Run:
   - `npm test -- test/lib/materials test/algorithms/monument`
   - `npm run check`
   - `npm run lint`

### Phase 4: Rectangle Brush Strokes

1. Add tests for `brushStrokesInRect()`.
2. Implement in `marks.ts`.
3. Export narrowly from `$lib/materials`.
4. Migrate Monument `paintStrokes()`.
5. Run:
   - `npm test -- test/lib/materials test/algorithms/monument`
   - `npm run check`
   - `npm run lint`

### Phase 5: Full Verification

After all phases:

```bash
npm test -- test/lib/materials test/lib/layout test/algorithms/monument
npm run check
npm run lint
npm run build
```

## 9. Compatibility And Fidelity Rules

- Keep Monument scene signatures stable after each migration unless the helper
  intentionally fixes a known bug.
- Do not change random stream labels.
- Do not add hidden random draws.
- Do not move rounding into shared helpers if Monument currently rounds at its
  scene boundary.
- Do not make shared helpers know about Monument's grid size, paper color, or
  tribute palettes.
- Do not replace Monument color math as part of this extraction.
- If a shared helper cannot preserve the Monument output exactly, leave the
  Monument helper local and document the reason.

## 10. Non-Goals

- No palette refactor.
- No replacement of `original-palettes.ts`.
- No change to Explore or Expert UI.
- No change to Monument params or serialization.
- No visual retuning.
- No broad shared "generative art material engine" abstraction.
- No renderer changes.

## 11. Acceptance Criteria

The work is complete when:

- new shared helpers have focused unit tests
- Monument consumes the shared helpers for the four strong candidates where
  fidelity is preserved
- Monument regression tests remain green
- no broad lint or TypeScript suppressions are introduced
- only necessary helper APIs are exported
- `npm test`, `npm run check`, `npm run lint`, and `npm run build` pass
- the PR or change summary explicitly lists any candidate that was not migrated
  and why

