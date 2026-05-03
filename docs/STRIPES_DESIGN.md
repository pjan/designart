# Stripes — Algorithm Design Document

> Status: exploration / pre-implementation  
> Architecture reference: Fidenza (`fidenza-original.js`), Trichro, shared `plotter/src/lib/flowfield/`, `plotter/src/lib/geometry/`, and `plotter/src/lib/random/` subsystems  
> Rendering target: high-resolution print (no time budget constraint)

---

## How to read this document

Each trait is described at two levels:

- **Explore mode** — discrete named options (maps to `explore-spec`), suitable for rarity weighting
- **Expert mode** — continuous numeric value(s) that the explore option maps to

Rarity hints are marked `★` (common), `★★` (uncommon), `★★★` (rare), `★★★★` (very rare).  
These are suggestions — final weights are tuned during implementation.

Open questions are marked `[?]`.

---

## Section 1 — Flow Field

The flow field is the structural skeleton of the piece. Everything else is downstream of it. Getting this right is the highest-leverage decision.

---

The shared `flowfield` module now owns the reusable field and streamline infrastructure. Stripes should consume it rather than implementing its own placement/growth loop. Generic geometry and SDF helpers are owned by `$lib/geometry`; deterministic randomness is owned by `$lib/random`.

Available shared capabilities:

| Concern | Shared API | Stripes responsibility |
|---|---|---|
| Field construction | `FieldLayer[]`, `buildLayeredFn`, `buildField`, `sampleField`, `applySymmetry` | Choose field layers and high-level trait mappings |
| Integration | `traceStreamline`, `IntegrationModifiers` | Choose growth direction, step size, max length, exit behavior |
| Seeding | `createSeeds` / `SeedGeneratorConfig` | Map explore traits to generator configs |
| Density / importance | `buildImportanceMap` / `ImportanceMapConfig` | Decide which scalar signal controls density |
| Placement | `generateStreamlines`, `placeStreamlines`, `PlacementPolicyConfig` | Choose policy preset and stripe-specific acceptance rules |
| Post-process | `applyPostProcess` / `PostProcessConfig` | Trim, fill, merge, or relax generated streamlines |
| Geometry / SDF | `Shape2D`, `sdfForShape`, `aabbForShape`, distance helpers from `$lib/geometry` | Define hidden shape fields, bounds, clipping, and stripe polygon construction |
| Path operations | `$lib/paths` metrics, resampling, frames, curvature, dashing, offsets, similarity | Convert streamlines into stripe spines, width profiles, interrupted ranges, and future duplicate-path checks |
| Ribbon geometry | `$lib/ribbons` width profiles, spine-to-ribbon geometry, chunks, dots, clipping, triangulation, and width-aware spatial index | Map stripe traits to ribbon profiles/chunks and keep visual material/rendering choices algorithm-owned |
| Randomness | `createRandomRoot`, `RandomStream`, `RngLike` from `$lib/random` | Own orthogonal streams for field, placement, width, color, texture, and rendering |

Field types already available in the shared module include:
`constant`, `perlin`, `curl`, `vortex`, `spiral`, `sinusoidal`, `dipole`, `perlinVortex`, `domainWarp`, `streamFunction`, `ridged`, `cylinder`, `beltrami`, `custom`, `fbm`, `concentricRipples`, `julia`, `nFoldLattice`, `gravitationalLens`, `harmonicSeries`, `phaseField`, `phasePortrait`.

Implication for Stripes: the algorithm should start from `ComputedField` + `generateStreamlines()`, then convert returned `Streamline.points` into stripe spines with `$lib/paths` for arc-length tables, frames, curvature, interruption ranges, and similarity checks. Stripe width and renderable polygon/mesh construction should use `$lib/ribbons`: map each stripe to a `RibbonWidthProfile`, call `buildRibbonGeometry()`, use `buildRibbonChunks()` for interrupted stripes, `clipRibbonSpineToAABB()` / `clipRibbonPolygonToAABB()` for edge bleed behavior, and `triangulateRibbon()` only when a renderer needs mesh output. Canvas/SVG/WebGL material styling remains Stripes-owned.

Recommended RNG ownership:

```typescript
const root = createRandomRoot(seed, { algorithm: 'stripes' });

const fieldRng = root.stream('field');
const placementRng = root.stream('placement');
const widthRng = root.stream('width');
const colorRng = root.stream('color');
const textureRng = root.stream('texture');
```

Changing color, texture, or render sampling should not perturb field/seeding outcomes.

---

## Section 2 — Stripe Geometry

---

### 2.1 `widthScale` — Overall width regime

Sets the `maxHW` range for the whole piece.

| Explore option | Expert maxHW range (design units) | Effect |
|---|---|---|
| Micro | 1 – 3 | Hair-thin lines; extremely dense packing needed for visibility |
| Fine | 3 – 8 | Thin stripes; many fit on canvas; reference image character |
| Medium | 8 – 20 | Clearly visible individual stripes |
| Bold | 20 – 50 | Fat ribbons; few stripes dominate |
| Jumbo | 50 – 120 | Very large, Fidenza-like thick curves |
| Mixed | `widthRng.float(1, 80)` | Wide spread; thin and fat stripes coexist |

Rarity: Fine `★`, Medium `★`, Mixed `★★`, Bold `★★`, Micro `★★★`, Jumbo `★★★`

---

### 2.2 `widthVariation` — Spread between thinnest and fattest stripe

| Explore option | Expert value (0 – 1) | Effect |
|---|---|---|
| Uniform | 0 – 0.05 | All stripes nearly identical width; orderly, structured |
| Low variation | 0.2 – 0.4 | Subtle differences; cohesive but not mechanical |
| High variation | 0.6 – 0.8 | Clearly mixed thin and fat stripes |
| Extreme | 0.9 – 1.0 | Hair-thin stripes next to jumbo ribbons |

Rarity: Low variation `★`, High variation `★`, Uniform `★★`, Extreme `★★★`

---

### 2.3 `taperShape` — Width profile shape along the curve

| Explore option | Expert values | Effect |
|---|---|---|
| Triangle | plateauFraction = 0 | Pointed at both ends; leaf / fish shape |
| Trapezoid | plateauFraction = 0.2 – 0.5 | Flat band with tapered tips; ribbon |
| Long ribbon | plateauFraction = 0.5 – 0.85 | Wide plateau, short tapers; dominates visual space |
| Asymmetric | riseEnd ≪ fallStart | Rises fast, falls slowly (or vice versa); teardrop shape |
| Reverse asymmetric | riseEnd ≫ fallStart | Long rise, abrupt fall |

Rarity: Trapezoid `★`, Triangle `★`, Long ribbon `★★`, Asymmetric `★★`, Reverse `★★★`

The initial implementation should keep rise/fall linear for a clear baseline. The shared `$lib/ribbons` profile model also supports `smoothstep`, `smootherstep`, `sine`, `exponential`, `gaussian`, opacity profiles, and calligraphic modulation; expose those later only when they are visually intentional traits.

---

### 2.4 `plateauBreathing` — Subtle width oscillation within the plateau

Applies only when `taperShape` has a plateau. A gentle cosine oscillation within ±breathingAmount% of maxHW, bounded within the plateau so the monotone taper guarantee is never broken.

| Explore option | Expert value (breathing amplitude, % of maxHW) | Effect |
|---|---|---|
| None | 0 | Perfectly flat plateau |
| Subtle | 5 – 10% | Barely visible organic breathing |
| Moderate | 10 – 20% | Clearly visible pulse; stripe "breathes" |

Rarity: None `★★`, Subtle `★★`, Moderate `★★★`

[?] Should breathing frequency (λ = wavelength as fraction of plateau length) also be exposed?

---

### 2.5 `lengthVariation` — Spread in curve lengths

| Explore option | Expert value (0 – 1) | Effect |
|---|---|---|
| Uniform | 0 – 0.05 | All stripes same length; horizon-line feel |
| Low | 0.3 – 0.5 | Minor length differences; subtle stagger |
| High | 0.7 – 0.9 | Clearly mixed short and long stripes |
| Chaotic | 0.9 – 1.0 | Extreme spread; some barely visible stubs |

Rarity: High `★`, Low `★`, Uniform `★★`, Chaotic `★★★`

---

### 2.6 `growthDirection` — Which direction(s) a curve grows from its seed

| Explore option | Expert value | Effect |
|---|---|---|
| Bidirectional | both | Natural; tip on both sides |
| Forward only | forward | All leading tips on same side; strong directionality |
| Backward only | backward | All trailing tips on same side; reverse sweep |
| Random per curve | random | Each curve independently assigned |

Rarity: Bidirectional `★★`, Forward only `★★`, Random `★★`, Backward only `★★★`

**Forward only** combined with `exitBehavior: bleed` (see 7.2) produces compositions where all stripes have one sharp tip and the other end bleeds off canvas — very striking.

---

### 2.7 `stepSize` — Integration step granularity

| Explore option | Expert value (design units) | Effect |
|---|---|---|
| Smooth | 2 – 4 | Very smooth curves; higher computation |
| Normal | 4 – 8 | Good quality/cost balance |
| Faceted | 12 – 25 | Slightly angular, segmented look |
| Angular | 30 – 60 | Clearly faceted; geometric/crystalline feel |

Rarity: Normal `★`, Smooth `★★`, Faceted `★★★`, Angular `★★★★`

Angular step sizes at high turbulence produce crystalline, fractured compositions — very distinctive.

---

## Section 3 — Width Modulation

These are all modifiers applied on top of the base trapezoid envelope. They can be combined.

---

### 3.1 `divergenceInfluence` — How much flow field divergence affects peak width

Converging field regions = narrower stripes; diverging = wider.

| Explore option | Expert value (0 – 1) | Effect |
|---|---|---|
| Off | 0 | All stripes reach their assigned maxHW |
| Subtle | 0.2 – 0.4 | Slight narrowing in convergent zones |
| Strong | 0.6 – 0.8 | Marked thinning in convergent regions |
| Full | 0.9 – 1.0 | Hairlines in strongly convergent zones |

Rarity: Subtle `★★`, Off `★★`, Strong `★★`, Full `★★★`

---

### 3.2 `curvatureWidth` — Width follows inverse of local curvature

Narrower on tight bends, wider on straight sections. Mimics ink pen / brush physics.

| Explore option | Expert value (curvature sensitivity, 0 – 1) | Effect |
|---|---|---|
| Off | 0 | Width independent of curvature |
| Subtle | 0.2 – 0.4 | Gentle thinning on bends |
| Strong | 0.6 – 1.0 | Dramatic thinning; curves look like bent reeds |

Rarity: Off `★★`, Subtle `★★`, Strong `★★★`

Can be combined with divergence influence. Both apply multiplicatively on top of the trapezoid envelope.

---

### 3.3 `widthModulation` — Secondary noise field driving width independently

A completely independent noise field (derive from `root.stream('width')`, different scale) sampled at each spine point and used to modulate width by ±modulationAmount. Uncorrelated to direction — adds organic texture without distorting field structure.

| Explore option | Expert value (modulation amplitude, 0 – 1) | Effect |
|---|---|---|
| Off | 0 | No independent modulation |
| Low | 0.1 – 0.2 | Subtle organic variation |
| Medium | 0.3 – 0.5 | Clearly visible independent texture |

Rarity: Off `★`, Low `★★`, Medium `★★★`

[?] Smoothing window for this modulation field — should it be exposed, or derived from widthScale?

---

### 3.4 `fmWidth` — Frequency-modulated width oscillation

`width(s) = base + amplitude × sin(s × 2π / λ)` where s is arc length and λ is the oscillation wavelength. Phase-shifted between adjacent curves creates a moiré interference pattern visible across the whole composition.

| Explore option | Expert values | Effect |
|---|---|---|
| Off | amplitude = 0 | No FM |
| Slow pulse | λ = 0.3–0.5 × curveLength | Wide, slow oscillation; gently breathing stripes |
| Medium | λ = 0.1–0.2 × curveLength | Visible rhythmic pulsing |
| Fast ripple | λ = 0.03–0.08 × curveLength | Many tight pulses along each stripe |
| Phase-coherent | inter-stripe phase = 0 | All stripes pulse in sync; wave-like moiré |
| Phase-random | inter-stripe phase from `widthRng` | Independent breathing per stripe |

Rarity: Off `★★`, Slow pulse `★★`, Medium `★★★`, Phase-coherent `★★★★`, Fast ripple `★★★`

Note: FM width applies within the plateau region only if combined with a taper shape. The monotone taper guarantee is maintained by clamping FM to zero within the taper ramps.

---

## Section 4 — Density & Packing / Seeding

---

### 4.1 `density` — Canvas coverage

Controls `dSep`, `dTest`, candidate count, and placement limits in the shared flowfield placement system.

Recommended mapping:
- `dSep` = target minimum distance between neighboring streamline sample points.
- `dTest` = integration stop distance, usually `0.5 × dSep`.
- `candidateCount` = number of initial seeds for generator-driven policies.
- `maxStreamlines` / `maxAttempts` = hard caps for print-time safety.

| Explore option | Expert values | Effect |
|---|---|---|
| Sparse | dSep = maxHW × 4, candidates ≈ 500 | Airy; plenty of negative space |
| Medium | dSep = maxHW × 2.5, candidates ≈ 1500 | Balanced |
| Dense | dSep = maxHW × 1.5, candidates ≈ 3000 | Near-full coverage |
| Packed | dSep = maxHW × 1.0, candidates ≈ 6000 | As dense as geometry allows |

Rarity: Dense `★`, Medium `★`, Sparse `★★`, Packed `★★★`

---

### 4.2 `seeding` — Candidate generation, density signal, placement, post-process

The old single `seedingStrategy` enum should be replaced by a four-part flowfield placement config:

```typescript
seeding: {
  generator: SeedGeneratorConfig;
  importance?: ImportanceMapConfig;
  policy: PlacementPolicyConfig;
  postProcess?: PostProcessConfig;
  rng: RngLike;
}
```

This keeps explore mode simple via presets while expert mode can expose the independent layers.

Use `root.stream('placement')` as the placement RNG. Seed generators may also receive an explicit `rng`, but the shared `StreamlinePlacementConfig.rng` should be the default source so seed generation, placement, and post-process behavior are deterministic and isolated from color/width changes.

#### 4.2.1 `seedGenerator` — Where candidates come from

| Explore option | Effect |
|---|---|
| Random | Uniform random across canvas; some visible clustering |
| Halton | Low-discrepancy sequence; better coverage than random with no rejection cost |
| Poisson disk | Blue noise distribution; natural even spread, no grid artifact, no clustering |
| Variable Poisson | Blue-noise spacing with local radius driven by an importance map |
| Grid jitter | Regular grid + Gaussian jitter; structured but not mechanical |
| Hex grid | Hexagonal lattice; textile / natural packing feel |
| Phyllotaxis | Fibonacci spiral; organic radial compositions |
| Edge biased | Seeds near canvas edges; curves flow inward — emanating compositions |
| Clustered (bundles) | Seeds in tight groups of 3–8; produces fiber bundle effect (see Section 6.1) |
| Along path | Seeds distributed along a Bezier or sine curve; all streamlines start from a shared structural line |
| Contour | Seeds along scalar iso-contours; topographic / geological cross-section aesthetic |
| Critical points | Seeds near analyzed field sources, sinks, saddles, and centers; rare, topology-driven |

Rarity: Poisson disk `★`, Grid jitter `★★`, Random `★★`, Halton `★★`, Hex grid `★★`, Variable Poisson `★★★`, Edge biased `★★★`, Clustered `★★★`, Phyllotaxis `★★★`, Along path `★★★★`, Contour `★★★★`, Critical points `★★★★`

**Poisson disk** is strictly better than random for even coverage. Consider making it the default.

#### 4.2.2 `importanceMap` — What drives variable density

The shared flowfield placement module supports:

| Importance map | Effect |
|---|---|
| None | Uniform density |
| Density map | User-supplied scalar map |
| Speed / inverse speed | More seeds in fast or slow flow regions |
| Vorticity | More seeds in rotating/swirl-heavy areas |
| Divergence / absolute divergence | More seeds in expanding/converging flow |
| Curvature | More seeds where streamlines bend sharply |
| Field coherence | More seeds in locally turbulent / incoherent regions |
| Entropy | More seeds where local direction distribution is complex |
| SDF distance | Prefer open space away from obstacles, or invert for boundary-heavy compositions |
| Custom | Algorithm-provided scalar callback |

High-value Stripes mappings:
- `variablePoissonDisk + fieldCoherence` for organic density without clustering.
- `poissonDisk + none` for clean reference-like coverage.
- `contour + custom/densityMap` for topographic compositions.
- `sdfDistance` with `$lib/geometry` `Shape2D` / SDF helpers once hidden-shape compositions are used.

#### 4.2.3 `placementPolicy` — How streamlines are accepted and grown

| Explore option | Shared policy | Effect |
|---|---|---|
| Overlap | `acceptAll` | No packing constraint; layered/tangled |
| Strict | `randomReject` | Reject seeds near existing streamlines |
| Fast mask | `occupancyMask` | Coarse raster spacing; fast, preview-friendly |
| Best-of-K | `longestOfK` | Try K candidates, keep longest; cleaner than random |
| Even bands | `jobardLefer` | Queue-based evenly spaced streamlines; best reference match |
| Gap seeker | `farthestPoint` | Seeds largest empty spaces first |
| Multi-scale | `hierarchical` | Coarse-to-fine streamline hierarchy |

`jobardLefer` owns candidate generation after the first seed. When this policy is active, `seedGenerator` supplies only the initial seed(s), not every streamline.

#### 4.2.4 `postProcess` — After placement

| Step | Effect |
|---|---|
| `trimShort` | Remove short stubs after generation |
| `gapFill` | Run an additional fill pass into open spaces |
| `mergeNearlyAbutting` | Join aligned streamlines with nearby endpoints |
| `repulsionRelaxation` | Move seeds apart with speed-aware repulsion, then retrace |

Recommended default for Stripes: `trimShort`; add `gapFill` for packed modes.

---

### 4.3 `collisionMode` — How seed rejection interacts with existing curves

This trait should map to `PlacementPolicyConfig` rather than a separate bespoke collision engine.

| Explore option | Effect |
|---|---|
| Strict | `randomReject` or `jobardLefer` with `dSep = density dSep`; clean, no overlap |
| Relaxed | Same policy with `dSep × 0.6`; some overlap of thin stripes |
| None | `acceptAll`; full overlap, layered/tangled compositions |
| Repulsion | `repulsionRelaxation` post-process; seed-level organic spacing, not live CFD deflection |

Rarity: Strict `★★`, Relaxed `★`, None `★★★`, Repulsion `★★★★`

Live CFD-style deflection during growth is not in the shared module yet. The implemented `repulsionRelaxation` is seed-level relaxation followed by retracing.

---

## Section 5 — Color

---

### 5.1 `palette` — Color palette

Same structure as Fidenza palettes. Each palette defines a background color and a weighted set of curve colors.

Suggested palettes (with the Fidenza reference palette `primary` as first):
- `primary` — gold, teal, red, dark blue, orange on warm white
- `warm` — amber, burnt orange, crimson, steel blue on cream
- `cool` — steel blue, teal, purple, navy on pale blue-white
- `mono` — black, charcoal, grey on white (or white on black)
- `pastels` — soft muted versions of primary
- `neon` — saturated electric versions on black
- `earthy` — ochre, terracotta, forest green, dark brown on tan

[?] Should palette also define the turbulence/field character (as Fidenza's palette implicitly suggests certain compositions)? Or kept fully independent?

---

### 5.2 `colorMode` — How colors are assigned to stripes

| Explore option | Effect |
|---|---|
| Random | Each stripe picks independently from palette |
| Grouped | Runs of 1–5 adjacent stripes share a color; most like reference images |
| Direction-to-hue | Hue derived from local flow angle at seed point: `hue = angle × (180/π)`. Makes field structure visible through color. |
| Zone map | Canvas divided into Voronoi or rectangular zones; each zone has a palette color |
| Width-sorted | Wide stripes get dominant palette color; thin stripes get accent colors |
| Gradient (perpendicular) | Color shifts smoothly across the axis perpendicular to flow; rainbow-banded compositions |
| Field-coherent (DNA) | Stripes with similar parent field angles get similar colors; color-coherent regions emerge naturally |

Rarity: Grouped `★`, Random `★★`, Direction-to-hue `★★`, Zone map `★★`, Width-sorted `★★`, Gradient `★★★`, Field-coherent `★★★`

**Direction-to-hue** is technically striking — it makes the vector field itself directly visible as color. Works best with `fieldType: curl` or `domainWarp` where angles vary dramatically.

**Field-coherent** is subtle — same-hue regions emerge from field structure without explicit zone boundaries. Looks organic and intentional simultaneously.

---

### 5.3 `colorOrderStrategy` — Render order relative to color

| Explore option | Effect |
|---|---|
| Draw order | Colors appear in spawn order; random mix |
| Width first | Wide stripes drawn first (background), thin on top |
| Width last | Thin stripes drawn first, wide on top; different depth reading |
| Color sorted | All stripes of same color drawn together; color blocking |

Rarity: Draw order `★`, Width first `★★`, Width last `★★`, Color sorted `★★★`

---

### 5.4 `chromaticSeparation` — Multi-field chromatic offset

Run the field integration three times with slightly offset phase/seed, once per channel (R, G, B). Render with additive blending. Overlapping regions mix colors; separated regions show primaries.

| Explore option | Expert value (offset distance, design units) | Effect |
|---|---|---|
| Off | 0 | Standard single-pass rendering |
| Subtle fringe | 2 – 8 | Slight color fringing at stripe edges; chromatic aberration feel |
| Separated | 15 – 40 | Visible color separation; fields visibly diverge |
| Extreme | 60 – 120 | Three clearly independent flow systems with color identity |

Rarity: Off `★★`, Subtle fringe `★★★`, Separated `★★★★`, Extreme `★★★★`

---

## Section 6 — Structural / Compositional Variations

---

### 6.1 `bundlingMode` — Fiber cluster seeding

Seeds placed in tight groups of 3–8 within a small radius, all sharing a color. Groups grow together, spread, and reconverge — producing the natural fiber bundle look of the reference images.

Implementation mapping: use `SeedGeneratorConfig.type = 'clustered'`. For `clusterSize > 1`, prefer `PlacementPolicyConfig.type = 'randomReject'`; `jobardLefer` is most appropriate when `clusterSize = 1` because it generates its own neighboring streamlines.

| Explore option | Expert values | Effect |
|---|---|---|
| Off | clusterSize = 1 | Standard independent seeding |
| Loose bundles | clusterSize = 2–3, radius = maxHW × 4 | Subtle grouping; pairs and trios |
| Tight bundles | clusterSize = 4–8, radius = maxHW × 2 | Clearly visible fiber bundles |
| Mixed | Random per cluster | Some singles, some bundles |

Rarity: Off `★★`, Loose `★★`, Tight `★★★`, Mixed `★`

This is likely the single most effective way to replicate the reference image character. Highly recommended as an early implementation.

---

### 6.2 `layerCount` — Multi-scale rendering passes

Multiple passes of the full algorithm on the same field. Each pass uses smaller width and higher density.

There are two implementation paths:
- Rendering-level layers: run `generateStreamlines()` separately per visual layer; best when each layer has independent width/color/material choices.
- Placement-level hierarchy: use `PlacementPolicyConfig.type = 'hierarchical'`; best when multi-scale structure should emerge from one shared spacing process.

| Explore option | Expert values | Effect |
|---|---|---|
| Single | 1 pass | Standard |
| Double | 2 passes: large + fine | Fine stripes fill gaps between large ones; depth |
| Triple | 3 passes: large + medium + fine | Richly layered; geological strata feel |

Rarity: Single `★`, Double `★★`, Triple `★★★`

Pass ordering: back-to-front (large first). Each pass inherits the same field but uses forked streams, e.g. `root.stream('layer.0.placement')`, `root.stream('layer.0.color')`, so changing one visual layer does not perturb the others.

[?] Should each layer use the same palette or independent palettes? Independent palettes per layer could be very interesting.

---

### 6.3 `opposingField` — Dual-flow composition

Add a second flow field at a different angle (e.g. baseAngle + π/2) and generate a second set of stripes.

| Explore option | Expert value (angle offset from base) | Effect |
|---|---|---|
| Off | — | Single flow only |
| Cross-hatch (+90°) | π/2 | Two systems perpendicular; woven appearance |
| Contra (+180°) | π | Two systems opposing; complex interlocking |
| Offset (+30°) | π/6 | Close but diverging; subtle interference |

Rarity: Off `★★`, Cross-hatch `★★★`, Offset `★★★`, Contra `★★★★`

The second field uses a separate palette or a subset of the primary palette to distinguish the layers visually.

---

### 6.4 `interruptedStripes` — Segmented / dashed stripes

With probability `p`, break a spine into 2–3 segments with a gap between them. Each segment retains the same color and taper.

| Explore option | Expert values | Effect |
|---|---|---|
| Off | p = 0 | Continuous stripes |
| Occasional | p = 0.10, segments = 2 | 10% of stripes interrupted; subtle |
| Common | p = 0.35, segments = 2–3 | Many interrupted stripes; velocity streaks feel |
| Dominant | p = 0.65, segments = 2–4 | Most stripes segmented; brushstroke / dashed |

Rarity: Off `★★`, Occasional `★★`, Common `★★★`, Dominant `★★★★`

---

### 6.5 `adaptiveStepSize` — Arc-length adaptive integration

Use smaller step size in high-curvature regions, larger in straight ones. Quality improvement, not primarily a visual trait.

| Explore option | Effect |
|---|---|
| Off | Fixed step size |
| On | Automatic step refinement in tight curves; smoother at all scales |

Consider making this always-on for print quality and not exposing it as a trait.

---

## Section 7 — Growth & Termination

---

### 7.1 `minSpineLength` — Minimum accepted curve length

| Explore option | Expert value (fraction of canvas height) | Effect |
|---|---|---|
| Permissive | 0.05 – 0.15 | Short stubs allowed; busier, more random-feeling |
| Normal | 0.20 – 0.40 | Typical minimum; few visible stubs |
| Strict | 0.50 – 0.80 | Only long curves accepted; very clean, open |
| Full span | 0.90+ | Curves must nearly cross the canvas; like continuous strands |

Rarity: Normal `★`, Permissive `★★`, Strict `★★`, Full span `★★★★`

---

### 7.2 `exitBehavior` — What happens when a curve reaches the canvas edge

| Explore option | Effect |
|---|---|
| Stop at edge | Curve terminates and tapers just before the canvas boundary |
| Bleed off | Taper continues past the edge — no visible tip. Looks like a cross-section of infinite stripes. |
| Wrap (experimental) | Curve re-enters from the opposite edge; toroidal topology. Rare, can produce closed loops. |

Rarity: Stop at edge `★★`, Bleed off `★★`, Wrap `★★★★`

**Bleed off + Forward only growth** is a very strong combination: one sharp tip visible, one edge exit. Creates a highly directional, energetic feel.

---

## Section 8 — Experimental / Advanced

These are higher-risk, higher-reward variations. Most are suitable only for rare traits or expert mode only.

---

### 8.1 `curveBirthFromDeath`

When a curve terminates (hits edge or max length), spawn N new seeds at the endpoint, oriented along the terminal direction ± random spread angle.

Effect: branching, recursive flow trees that grow across the canvas. Very different from random seeding. The composition has an internal propagation logic.

Expert params: `birthCount` (1–5), `spreadAngle` (± radians), `generationLimit` (max recursion depth).

Rarity: `★★★★`

Implementation note: not currently in the shared flowfield post-process list. It should likely become a future `PostProcessStep` or placement policy because it depends on `Streamline.termination` and endpoint metadata.

---

### 8.2 `reactionDiffusionField`

Use the gradient of a pre-computed Gray-Scott reaction-diffusion pattern as the flow field. The R-D spots and stripes become attractors/repellers for streamlines.

Effect: curves flow along R-D pattern boundaries. Two visual systems intertwined — the R-D texture and the stripe directions emerge from the same underlying source.

Expert params: `rdFeedRate` (F), `rdKillRate` (k), `rdSteps` (iterations before sampling). Classic spot-forming: F=0.055 k=0.062. Stripe-forming: F=0.022 k=0.051.

Rarity: `★★★★`

Implementation note: not currently in `flowfield`. It requires a scalar precompute lifecycle before conversion to a `FieldSampler` or `ComputedField`.

---

### 8.3 `sdfWarpedField`

Compute the signed distance field (SDF) of a set of shapes (circles, ellipses, arbitrary polygons). Use the SDF gradient to warp the base flow field.

Effect: stripes flow in bands parallel to shape boundaries — "magnetic contour" compositions. The hidden shapes are revealed through stripe behavior without being drawn directly.

Expert params: `sdfShapeType`, `sdfShapeCount` (1–5), `sdfWarpStrength`.

Rarity: `★★★★`

Implementation note: shape/SDF primitives live in `$lib/geometry` (`Shape2D`, `sdfForShape`, `aabbForShape`). Flowfield obstacles consume `Shape2D` through `obstacleFromShape`, and `sdfDistance` exists as an importance map. A full SDF-gradient field variant still needs field-level wiring if Stripes wants the flow itself to follow SDF contours.

---

### 8.4 `phasedFieldBlend`

Blend two completely different field types via a blend factor that is itself a noise field.

```
angle = atan2(sin(A)*w + sin(B)*(1-w), cos(A)*w + cos(B)*(1-w))
where w = noise(p * blendScale)
```

Effect: spatial zones where one field dominates, others where the second does, with smooth transitions. The composition has distinct "regions" of character.

Expert params: `fieldTypeA`, `fieldTypeB`, `blendScale`, `blendBias`.

Rarity: `★★★`

Implementation note: the shared module already supports layered fields and custom formulas. A phased blend can be implemented as either a custom field layer or a Stripes-specific `FieldSampler` before adding a first-class shared field type.

---

### 8.5 `timeReversedMix`

Generate some fraction of curves by integrating backwards through the field (negative step direction). These converge into sources/attractors while forward curves diverge from them.

Effect: mixed fan-in and fan-out structures. Some areas look like stripes converging to a point, others like they radiate from one. Strong directional contrast.

Expert params: `reverseFraction` (0–1).

Rarity: `★★★`

Implementation note: shared `traceStreamline` supports `growthDir: 'forward' | 'backward' | 'both'`. Per-curve random direction can be implemented by splitting generation passes or by tracing selected returned seeds again with a different `TraceConfig`.

---

## Section 9 — Explore Mode Presets

Presets bundle multiple expert parameters into a single named option at the explore level. These are the recommended high-level starting points.

| Preset | What it bundles | Character |
|---|---|---|
| **Brushwork** | Fine width + high density + bundled seeding + grouped color | Dense, painterly; closest to reference images |
| **Landscape** | Domain warp + medium width + horizontal base + fBM turbulence | Geological strata / aerial terrain view |
| **Architecture** | Quantized field + bold width + strict length + uniform color | Hard-edged, structural, crystalline |
| **Watercolor** | Curl noise + fine width + bleed off + additive layering | Fluid, soft, ink-wash character |
| **Blueprint** | Flat field + micro width + packed density + mono palette | Technical drawing, precise parallel lines |
| **Storm** | High turbulence + swirl heavy + fine width + random color | Chaotic, energetic, turbulent |
| **Fiber** | Medium turbulence + tight bundles + trapezoid taper + grouped color | Natural fibers / hair / wood grain |
| **Interference** | FM width + phase-coherent + opposing field +45° | Moiré, optical illusion character |

Suggested flowfield mappings:

| Preset | Generator | Importance | Policy | Post-process |
|---|---|---|---|---|
| Brushwork | `clustered` | `none` | `randomReject` | `trimShort` |
| Landscape | `contour` or `jitteredGrid` | `fieldCoherence` | `hierarchical` | `trimShort` |
| Architecture | `hexGrid` | `none` | `occupancyMask` | `mergeNearlyAbutting` |
| Watercolor | `poissonDisk` | `vorticity` | `longestOfK` | `repulsionRelaxation` |
| Blueprint | `jitteredGrid` | `none` | `jobardLefer` | `trimShort` |
| Storm | `variablePoissonDisk` | `vorticity` | `longestOfK` | `gapFill` |
| Fiber | `clustered` | `fieldCoherence` | `randomReject` | `repulsionRelaxation` |
| Interference | `poissonDisk` | `none` | `randomReject` | `trimShort` |

---

## Section 10 — Suggested Exploration Order

This order is designed to build confidence in the algorithm iteratively, validate each layer independently, and defer complexity until the foundation is stable.

---

### Phase 1 — Foundation (implement now)
**Goal: verify the core loop produces correct, clean output.**

1. Wire Stripes to shared `flowfield`: `buildField()` + `generateStreamlines()` + stripe geometry conversion  
   *Why first: the field/placement loop already exists. Stripes should validate its own rendering layer, not rebuild placement.*

2. `baseAngle` + `fieldType: perlin` + `turbulenceLevel` + `turbulenceStyle`  
   *Why: verifies the field trait mapping into shared `FieldLayer[]`.*

3. `widthScale` + `widthVariation` + `taperShape` via `$lib/ribbons` (trapezoid only, linear)  
   *Why: validates the shared ribbon envelope. Clean taper edges are prerequisite for chunking, dots, clipping, and mesh output.*

4. `density` + `placementPolicy: jobardLefer` + `postProcess: trimShort`  
   *Why: this is the strongest reference-match baseline now available in the shared module.*

5. Shared random streams: `field`, `placement`, `width`, `color`, `texture`  
   *Why: Stripes should be deterministic under orthogonal trait changes. Changing palette must not change the generated curves.*

6. `palette` + `colorMode: grouped`  
   *Why: grouped color is the most visually effective mode and closest to reference. Validate this before exploring other color modes.*

---

### Phase 2 — Core variation (high ROI, low risk)
**Goal: achieve the range of looks shown in the reference images.**

7. `bundlingMode` — `seedGenerator: clustered`  
   *Why: single highest-impact feature for matching reference image character. Implement early.*

8. `lengthVariation` + `growthDirection`  
   *Why: easy to implement, dramatic visual effect, validates bidirectional vs unidirectional composition.*

9. `fieldType: curl` + `fieldType: domainWarp`  
   *Why: once Perlin is validated, curl and domain warp are relatively cheap additions with dramatically different outputs.*

10. `divergenceInfluence` + `curvatureWidth`  
   *Why: width modulation is a key differentiator from other algorithms. Validate these before adding FM or secondary noise.*

11. `exitBehavior: bleed` + `minSpineLength`  
   *Why: bleed-off is a strong visual statement, easy to implement. Length minimum cleans up the composition.*

---

### Phase 3 — Color sophistication
**Goal: explore color as a structural element, not just decoration.**

12. `colorMode: direction-to-hue` + `colorMode: field-coherent`  
    *Why: these are the most technically interesting color modes. Direction-to-hue makes the field structure visible.*

13. `colorMode: gradient (perpendicular)` + `colorOrderStrategy`  
    *Why: gradient color across perpendicular axis is visually clean and works well with bundling.*

14. `chromaticSeparation: subtle fringe`  
    *Why: start with subtle before exploring full separation. Validate at fine width scale first.*

---

### Phase 4 — Structural variations
**Goal: expand the compositional vocabulary.**

15. `layerCount: double` (large + fine pass) or `placementPolicy: hierarchical`  
    *Why: multi-scale layering creates the richest compositions. Start with 2 passes, validate before adding 3.*

16. `fieldSymmetry` (horizontal mirror first)  
    *Why: symmetry is a strong compositional statement. Start with the simplest variant.*

17. `turbulenceStyle: swirl-heavy` + `gravityDrift`  
    *Why: these produce very distinctive spiral and rotational compositions — worth exploring once the core is solid.*

18. `fBM field` with `fbmHurst` variation  
    *Why: fBM is a superset of Perlin. The Hurst exponent gives access to a wide range of characters.*

---

### Phase 5 — Advanced variations (later)
**Goal: rare traits and experimental effects.**

19. `opposingField` (cross-hatch)  
20. `interruptedStripes`  
21. `fieldSymmetry: radial`  
22. `seedGenerator: path` + `edge` + `contour`  
23. `importanceMap: fieldCoherence` + `variablePoissonDisk`  
24. `fmWidth` + `plateauBreathing`  
25. `quantized integration` + `phasedFieldBlend`  
26. `criticalPoints` seeding with `phasePortrait` fields  
27. `curveBirthFromDeath`  
28. `sdfWarpedField`  
29. `reactionDiffusionField`  

---

### Phase 6 — Explore spec + trait definitions
**Goal: define rarity weights, trait names, mapping from continuous to discrete.**

Only do this once the visual parameter space is well understood from Phase 1–5. Writing explore-spec before understanding the visual space produces bad rarity distributions.

---

## Open Questions

- [ ] Should each layer in `layerCount` get its own independent palette, or always inherit from the piece palette?
- [ ] Should multi-scale structure use rendering-level `layerCount`, shared `hierarchical` placement, or both?
- [ ] `plateauBreathing` frequency — exposed parameter or derived from `widthScale`?
- [ ] `widthModulation` secondary noise smoothing window — exposed or derived?
- [ ] Should `palette` have any coupling to `fieldType` (as Fidenza's palette implicitly suggests compositions), or fully independent?
- [ ] Is seed-level `repulsionRelaxation` enough, or do we still need live in-growth CFD-style deflection?
- [ ] For `colorMode: field-coherent (DNA)`: what is the angle similarity threshold that defines a "color family"? How many families?
- [ ] `chromaticSeparation` — render as three independent drawings composited in p5, or implement at pixel level post-render?
- [ ] Should there be a `backgroundTexture` trait (paper grain, canvas weave) as a post-processing step, similar to Fidenza's texture layer?
- [ ] `fieldSymmetry: radial` — apply symmetry to the field grid before integration, or mirror the generated curves after? Field-level symmetry is more accurate; curve-level is cheaper.
- [ ] Should Stripes expose the full expert seeding model (`generator` + `importance` + `policy` + `postProcess`) or only curated presets?
- [ ] Should hidden shape composition use only `$lib/geometry` SDFs and flowfield obstacles, or should Stripes add a first-class SDF-gradient field layer?
- [ ] Which random streams are part of the Stripes reproducibility contract, and should stream labels be centralized in a `random-streams.ts` file like Fidenza/Trichro?
