# Fidenza Delta Report: Original vs. Port

Comprehensive comparison between the original `fidenza-original.js` and the
TypeScript port in `plotter/src/lib/algorithms/fidenza/`.

Grouped by visual significance. Resolved items should be marked with ✅.

---

## Critical — visually significant, non-trivial

### 1. Noise algorithm: Simplex vs. p5 Perlin
- **Original**: `p5.noise(x, y, z)` — p5's Perlin noise, seeded via `p.noiseSeed()`
- **Port**: `createSimplexNoise3D(seed)` from `$lib/scalarfield`
- **Effect**: Simplex and Perlin have different frequency characteristics and isotropy.
  Every curve trajectory will differ for the same seed. Flow fields look different —
  Simplex is smoother and more isotropic; p5 Perlin is grainier.
- **Fixable**: Only by reimplementing p5's exact Perlin, or accepting the difference
  permanently. If hash portability with on-chain works is a goal, this blocks it.
- **Status**: Intentional architectural choice — accepted visual difference.

---

### 2. Bidirectional vs. forward-only growth
- **Original** (lines 798–886): Traces curves in **one direction only** from spawn point.
- **Port** (`scene.ts`, `growForward` + `growBackward`): Grows **both forward and backward**
  from the spawn point.
- **Effect**: Port curves are up to 2× longer and symmetric around the spawn midpoint.
  Original curves have a definite start and end; port curves have a midpoint.
  This fundamentally changes curve character — original curves feel more like strokes,
  port curves like ribbons.
- **Status**: Major intentional architectural change.

---

### 3. ✅ Random spawn vs. grid+jitter spawn
- **Original** (`buildSpawnPoints`, lines 754–782): Pre-generates a **jittered grid** of
  candidate spawn points, giving guaranteed spatial coverage across the canvas.
- **Port**: Picks **uniform random positions** within `curveSafeBounds`, retrying on failure.
- **Effect**: Original fills the canvas more uniformly; port can cluster or leave gaps,
  especially at low `maxSpawnAttempts`.
- **Status**: Intentional architectural simplification.

---

### 4. Bilinear interpolation vs. nearest-neighbour field lookup
- **Original** (line 684–691): Direct array lookup — `field[col][row]` — nearest-neighbour.
- **Port**: `sampleField()` from `$lib/flowfield` applies **bilinear interpolation**.
- **Effect**: Original produces slightly "blocky" field transitions at grid boundaries;
  port smooths these away. Noticeable at low `flowCellSize` settings.
- **Status**: Known intentional difference — port chose the geometrically correct approach.

---

### 5. Minimum curve length
- **Original**: Accepts curves of **2+ points** — tiny stubs appear at high density.
- **Port**: Requires **`minCurveLength` (default 10) points** or border-touching.
- **Effect**: Port produces fewer, longer curves. Original scatters many tiny stubs across
  dense regions, giving a characteristic texture at high density.
- **Status**: Intentional quality control in the port.

---

## Moderate — visible but manageable

### 6. Turbulence radius bug not replicated
- **Original** (line 677): `med` and `high` turbulence use **identical swirl radius** (`w(0.18)`)
  due to an assignment/comparison bug — only `low` differs (`w(0.25)`).
- **Port**: Noise-scale-based turbulence — all three values are distinct.
- **Effect**: Original's `med` and `high` feel the same; port's are genuinely graduated.
  The original's idiosyncratic feel partly comes from this collapse.
- **Status**: Unintentional fix — original bug removed.

---

### 7. Spiral center exclusion: hard radius vs. field repulsion
- **Original** (line 730): Hard exclusion radius `1.3 * margin` around the spiral center.
- **Port**: Relies on the spiral field layer to repel curves — no explicit radius.
- **Effect**: Original refuses to spawn curves near the spiral eye; port allows curves
  closer to the center (soft repulsion only).
- **Status**: Intentional simplification.

---

### 8. ✅ Segment count: random distribution vs. deterministic
- **Original** (`numSegs`, lines 1009–1012): Segment count drawn from weighted random distribution:
  `wc([0, 0.2, 1, 0.1, 2, 0.15, 4, 0.4, 8, 0.12, 16, 0.03])` — weighted heavily toward 4.
- **Port**: Fixed `segmentCountPerSide` param (default 3) — same count for every curve.
- **Effect**: Original produces highly varied segment counts per curve (0 to 16) giving
  organic unpredictability; port is uniform and controlled.
- **Status**: Intentional simplification — could be restored as a weighted random draw.

---

### 9. Index-based boil vs. arc-length boil
- **Original**: Boil (edge displacement noise) sampled along **arc length** of the curve.
- **Port** (`engine.ts`, line ~143): Sampled by **point index** (`index * 0.15`).
- **Effect**: Different spatial frequencies for edge wobble. Arc-length produces consistent
  spatial frequency regardless of curve parameterisation; index-based can bunch at
  tightly spaced points.
- **Status**: Implementation choice — minor visual difference.

---

### 10. Endpoint smoothing not in original
- **Original**: No sharp-turn trimming or smoothing at curve endpoints.
- **Port** (`smoothedPoints` in `scene.ts`): Trims end-turns sharper than π/4 and applies
  5-point weighted average smoothing.
- **Effect**: Port curve endpoints are softer; original may have sharp terminal kinks.
- **Status**: Enhancement in the port.

---

## Minor — subtle or inconsequential

### 11. Multi-scale field coherence check
- **Original**: Simple immediate lookahead before spawning.
- **Port** (`isFieldCoherentDeep`): Validates field coherence at 3 scales (stepLength,
  stepLength×3, stepLength×6) before spawning.
- **Effect**: Port is stricter — slightly fewer curves in chaotic field regions.
- **Status**: Enhancement for stability.

---

### 12. Collision margin formula
- **Original**: Empirical `margin * 0.47 - 0.2` for display half-width.
- **Port**: `ribbonSafeInset()` from geometry library.
- **Effect**: Slight difference in how tightly curves are allowed near canvas edge.
- **Status**: Modernisation.

---

### 13. Edge normals: smooth vs. atan2-based
- **Original** (`buildEdge`, lines 930–950): Per-point perpendicular via `atan2(next - cur)`.
- **Port**: 5-point smoothed normals from `buildRibbonGeometry()` in `$lib/ribbons`.
- **Effect**: Port edges are noticeably smoother at sharp curve bends; original has
  occasional sharp jags on tight turns.
- **Status**: Intentional upgrade.

---

### 14. Soft shapes / brush: Gaussian vs. uniform line distribution
- **Original**: Uniformly spaced parallel strokes.
- **Port**: Line specs with Gaussian-distributed start/end points via `createSoftShapeLineSpecs`.
- **Effect**: Port brush mode looks slightly more organic with varied line extents.
- **Status**: Enhancement.

---

### 15. Density as implicit vs. explicit trait
- **Original**: Density is an explicit generation trait (highAF / high / med / low)
  controlling `numCurves` independently.
- **Port**: Density is baked into the scale preset via `maxSpawnAttempts` and
  `maxGenerationTime` — not independently adjustable.
- **Effect**: Less granular density control in the port.
- **Status**: Intentional simplification.

---

### 16. PRNG incompatibility
- **Original**: Custom MWC + MurmurHash2 PRNG.
- **Port**: `$lib/random` library PRNG.
- **Effect**: Same numeric seed produces a completely different random sequence.
  On-chain hash portability with original collection artworks is not achievable.
- **Status**: Architectural choice — accepted.

---

## The five highest-leverage items (if closing the gap matters)

1. **Unidirectional growth** (#2) — biggest character difference
2. **Grid spawn distribution** (#3) — affects canvas fill pattern most
3. **Noise algorithm** (#1) — changes every curve path
4. **Random segment count distribution** (#8) — affects colour variety per render
5. **Turbulence radius bug** (#6) — part of the original's idiosyncratic feel
