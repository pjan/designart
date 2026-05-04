# Fidenza Modernisation Plan

Convert the monolithic 1 715-line p5 sketch in `fidenza/engine.ts` to the
modern worker + loading-canvas architecture used by keepsakes, stairwaves,
and trichro.

## Guiding principles

- Use `$lib/*` modules wherever the functionality already exists; no local
  copies of library functionality.
- Interfaces and maps (rather than switch statements and class methods) keep
  concerns coherent and extensions safe — match the keepsakes pattern.
- TDD: tests written before or alongside each phase; lint + test must be green
  before moving to the next phase.
- Visual fidelity check by pjan required between phases.

---

## Architecture after migration

```
params.ts          unchanged
palettes.ts        unchanged
random-streams.ts  unchanged
scene.ts           NEW  — pure generation, no p5, no DOM
render-worker.ts   NEW  — worker executor + progress reporting
engine.ts          REWRITE — thin orchestrator, loading canvas, p5 rendering
```

---

## Key types (`scene.ts`)

### Internal (mutable, generation-only)

```typescript
interface GrowingCurve {
  id: number;
  points: Point[];
  width: number;
  segCounter: number;
  alive: boolean;
}
```

### Exported (immutable, transferred to engine)

```typescript
export interface Point { x: number; y: number }

export interface FidenzaCurve {
  id: number;
  points: Point[];
  width: number;
  segmentRanges: SegmentRange[];
  segmentColorSamples: number[][];
}

export interface FidenzaRenderConfig {
  renderMode: FidenzaRenderMode;
  stepLength: number;
  borderWidth: number;
  edgeStrokeWeight: number;
  edgeStrokeOpacity: number;
  boilAmount: number;
  texture: TextureType;
  brushDensity: number;
  brushNoise: number;
  brushOpacity: number;
  brushSpanJitter: number;
  brushBoil: number;
  angleDivisor: number;
}

export interface FidenzaScene {
  canvasWidth: number;
  canvasHeight: number;
  background: string;       // CSS color for p.background() and border fill
  bgHsl: FidenzaHslColor;   // needed by resolveColorFromSamples
  palette: FidenzaPalette;  // needed by resolveColorFromSamples
  curves: FidenzaCurve[];
  renderConfig: FidenzaRenderConfig;
}
```

---

## Maps / dispatchers (`engine.ts`)

Replaces the two `switch` texture functions and the `curve.display()` if-chain.

### Texture material presets

```typescript
// replaces materialPresetForTexture()
const TEXTURE_MATERIAL_PRESETS: Partial<Record<TextureType, MaterialPresetName>> = {
  concrete:   'concrete',
  risograph:  'risograph',
  watercolor: 'watercolorWash',
  // absent = 'paperGrain' fallback
};
```

### Texture transforms

```typescript
// replaces materialTransformForTexture() — absent key = no transform
const TEXTURE_TRANSFORMS: Partial<Record<TextureType, MaterialTransformConfig>> = {
  paper:     { kind: 'grain',            options: { amount: 12, monochrome: true } },
  canvas:    { kind: 'canvasWeave',      options: { spacingX: 3, spacingY: 3, strength: 18, jitter: 0.4 } },
  filmGrain: { kind: 'filmGrain',        options: { amount: 25, blockSize: 2, clusterAmount: 0.4 } },
  halftone:  { kind: 'halftone',         options: { cellSize: 4, blend: 0.35 } },
  vignette:  { kind: 'vignette',         options: { strength: 0.45, power: 2.2 } },
  worn:      { kind: 'luminanceSpeckle', options: { amount: 60, darkProbability: 0.0003, lightProbability: 0.00095 } },
  mezzotint: { kind: 'mezzotint',        options: { amount: 24, darkProbability: 0.15, lightProbability: 0.08 } },
  scanlines: { kind: 'scanlines',        options: { spacing: 3, darken: 25, wobble: 8 } },
};
```

### Render mode dispatch

Built inside `p5.setup()` after `p` is available (partial application):

```typescript
type CurveRenderer = (curve: FidenzaCurve) => void;

const CURVE_RENDERERS: Record<FidenzaRenderMode, CurveRenderer> = {
  filled:    (curve) => renderFilledSegments(p, curve, scene),
  outline:   (curve) => renderOutline(p, curve, scene),
  brush:     (curve) => renderBrush(p, curve, scene),
  strands:   (curve) => renderStrands(p, curve, scene),
  dots:      (curve) => renderDots(p, curve, scene),
  flowField: () => {},   // handled before curve loop
};
```

### SVG export dispatch

```typescript
// absent key falls back to svgExportSuperBlocks
const SVG_CURVE_EXPORTERS: Partial<Record<FidenzaRenderMode,
  (parts: string[], curve: FidenzaCurve, scene: FidenzaScene) => void
>> = {
  strands: svgExportStrands,
  outline: svgExportOutline,
};
```

---

## p5 replacement table (generation path only)

| p5 call | Replacement | Module |
|---|---|---|
| `p.noise(x, y, z)` | `createSimplexNoise3D(noiseSeed)(x, y, z)` | `$lib/scalarfield` |
| `p.noiseSeed(seed)` | seed passed to `createSimplexNoise3D` | `$lib/scalarfield` |
| `p.cos(a)` | `Math.cos(a)` | native |
| `p.sin(a)` | `Math.sin(a)` | native |
| `p.atan2(y, x)` | `Math.atan2(y, x)` | native |
| `p.abs(d)` | `Math.abs(d)` | native |
| `p.PI` | `Math.PI` | native |
| `p.TWO_PI` | `TAU` | `$lib/math` |
| `p.HALF_PI` | `Math.PI / 2` | native |
| `p.dist(...)` | already `distSegmentToSegmentXY` | `$lib/geometry` |

`p.noise()` in `computeEdges` (boil) and `buildSoftShapePolylinePoints` (brush)
stays as `p.noise()` — these are rendering functions that remain in engine.ts.
They gain a `boilNoiseFn: (idx: number, id: number) => number` / noise param so
p5 is injected from the surrounding closure rather than accessed via global.

`p.lerp()` in `buildSoftShapePolylinePoints` → `lerp()` from `$lib/math`.

---

## scene.ts — generation pipeline

```
onProgress('Building flow field')
  createSimplexNoise3D → scalarFieldFromSampler → buildLayeredFn
  → buildField → applySymmetry

onProgress('Generating curves')
  generateCurves loop: randomWidth → testGrow → grow/growBackward
  → SpatialHash<Segment> collision detection

onProgress('Segmenting')
  buildSegmentation: sort by width (optional)
  → createSegmentRanges + captureColorSamples per GrowingCurve
  → convert GrowingCurve[] → FidenzaCurve[]
```

Functions relocated from engine.ts → scene.ts (already exported):
`skewedRandomWith`, `curveSafeInset`, `curveSafeBounds`,
`createSoftShapeLineSpecs`, `captureColorSamples`, `resolveColorFromSamples`

---

## render-worker.ts

```typescript
type FidenzaWorkerResponse =
  | { type: 'progress'; phase: string }
  | { type: 'result'; scene: FidenzaScene }
  | { type: 'error'; error: string }
```

`FidenzaScene` is fully JSON-serialisable (no TypedArrays needed — a typical
scene has ~200 curves × ~100 points = ~20 K points, trivial for structured
clone).

---

## engine.ts — thin rendering orchestrator

1. Resolve palette/background from params synchronously (for loading canvas colours)
2. `createLoadingCanvas` with palette background + best-contrast text colour
3. Spawn `render-worker.ts`
4. On `progress` → `setPhase(phase)`
5. On `result`:
   - `finalizeWith('Final rendering')`
   - `requestAnimationFrame → setTimeout` sequence (guarantees paint before p5 blocks)
   - p5 `setup`: `p.noiseSeed(...)`, build `CURVE_RENDERERS` map, call
     `renderComposition`, `finishAppearance`, swap canvas

---

## Progress phases

```
⠸ Building flow field
⠸ Generating curves
⠸ Segmenting
⣿ Final rendering
```

---

## Visual fidelity note

The noise algorithm changes from p5's Perlin to Simplex (`$lib/scalarfield`).
Flow field shapes will differ from existing Fidenza renders. This is expected
and accepted — all new renders will be internally consistent.

---

## Phases

### Phase 1 — `scene.ts`: types, flow field, curve generation
- Define `Point`, `GrowingCurve`, `FidenzaCurve`, `FidenzaScene`, `FidenzaRenderConfig`
- Extract `normalizeEngineParams` → split into generation-needed and render-needed subsets
- Port `makeFieldCtx` with `createSimplexNoise3D`
- Port `computeFlowField`, `getFlowAngle`
- Port `Curve` class → `GrowingCurve` interface + standalone `grow` / `growBackward` functions
- Port `generateCurves` as a standalone function
- Replace all `p.*` calls with `Math.*` / `$lib/math` equivalents
- **Tests**: determinism, curve count > 0, no NaN coordinates, field coherence
- **Lint + test green → visual check → Phase 2**

### Phase 2 — `scene.ts`: segmentation + `generateScene`
- Port `buildSegmentation` (createSegmentRanges + captureColorSamples)
- Export `generateScene(params, onProgress?): FidenzaScene`
- Relocate `skewedRandomWith`, `curveSafeInset`, `curveSafeBounds`,
  `createSoftShapeLineSpecs`, `captureColorSamples`, `resolveColorFromSamples`
- Update any imports in tests or consumers
- **Tests**: scene has curves, segmentRanges populated, colorSamples length matches
- **Lint + test green → visual check → Phase 3**

### Phase 3 — `render-worker.ts`
- Import `generateScene`, define `FidenzaWorkerResponse`
- Send progress phases: 'Building flow field', 'Generating curves', 'Segmenting'
- Send result via structured clone
- **Tests**: worker message types compile correctly (type-check)
- **Lint + test green → visual check → Phase 4**

### Phase 4 — `engine.ts` rewrite
- Add `TEXTURE_MATERIAL_PRESETS`, `TEXTURE_TRANSFORMS` maps
- Extract standalone rendering functions (`renderFilledSegments`, `renderOutline`,
  `renderBrush`, `renderStrands`, `renderDots`) — each takes `(p, curve, scene)`
- Extract `computeEdges(points, width, boilAmount, boilNoiseFn)`,
  `buildSoftShapePolylinePoints` with noise fn param and `lerp` from `$lib/math`
- Build `CURVE_RENDERERS` and `SVG_CURVE_EXPORTERS` maps inside p5 setup
- Wire loading canvas + worker + ready pattern (matching keepsakes)
- Remove all dead code; keep `exportSvg` via closure over `scene`
- **Tests**: `createSketch` returns `SketchInstance` with `ready` and `exportSvg`
- **Lint + test green → visual check → done**
