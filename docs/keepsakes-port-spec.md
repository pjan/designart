# Keepsakes Port Spec

The port targets recognizable-family similarity, not exact parity. It must not use `tokenData`, the original hash PRNG, p5 random/noise state, or sequential hash slicing as the generation source of truth. Explore mode is required and uses the original collection trait vocabulary. Randomness is split into named orthogonal domains with `$lib/random`, shared plotter modules are used where practical, reusable gaps are elevated to `$lib` if warranted, work is TDD, and the port is not complete until `npm run test`, `npm run check`, and `npm run lint` are green.

## 1. Visual-Family Summary

- Keepsakes is a portrait-format, framed, central-object work: a single excavated relic or monolith built from dense voxels, read through an oblique orthographic view.
- The family identity comes from weathered volumetric silhouettes, sedimentary color deposits, softened stroke variation, and vapor-like edge residue.
- The feel is archaeological/mineral rather than graphic-flat: carved mass, layered deposits, surface wear, restrained but vivid palettes.

## 2. Original Algorithm Anatomy

- Builds a `95 x 95 x 95` voxel volume, then carves it with one of seven reachable shape families. `shape=6` is reachable because the original `exinteger()` overshoots its nominal max.
- Shape families: excavated noisy sphere, noisy cube, noisy cylinder, pointed tetra/wedge relic, smoother sphere, monolith box, composite diamond-plus-cylinders cluster.
- Applies `Condition` as isotropic chipping, directional/striated chipping, or effectively no erosion. In source, the no-erosion path is an implicit quirk; the port must make it explicit.
- Applies color by noisy plane bands across the volume, with optional reversal and mirrored distribution.
- Merges vertical voxel runs before drawing to reduce boxes.
- Adds vapor marks only on exposed colored top/bottom edges.
- Renders in orthographic p5 `WEBGL` with slight camera jitter and a dark frame.

## 3. Essential Identity Elements

- Singular centered relic with generous frame.
- Voxel/cuboid read must remain visible; do not smooth into organic meshes.
- Noisy excavation and brittle missing chunks are core, not optional garnish.
- Color must read as deposits or strata through the object, not arbitrary fills.
- Residue/vapor must feel like escaping dust or mineral bloom from exposed faces.
- Portrait ratio and matte frame remain default.

## 4. Param Domains

- `structure`: seed, shape, grid resolution, cell size, volume extents, primitive orientation, merge axis, camera rotation.
- `condition`: seed, condition mode, erosion noise scales, threshold, excavation count/radius.
- `essence`: seed, deposit style, band normal, normal jitter, layer sizes, band noise.
- `palette`: seed, palette name, exact palette selection, accent order reversal, frame/background mapping.
- `residue`: seed, density, intensity, radiation, start offset, reversal rules, per-cell emission.
- `material`: seed, stroke blend, stroke-weight variation, paper/grain preset, subtle post texture.
- `canvas`: width, height, border, export settings.

## 5. Approved Explore Traits

Use the original collection trait names in Explore. Do not replace them with the earlier proposed `Form`, `Fracture`, `Deposit`, `Residue`, `Symmetry`, or `Palette Family` names.

- `Shape`: controls silhouette and massing. Values from curated token metadata: `Block` 6, `Uncut` 3, `Pylon` 2, `Wedge` 2, `Cut` 1, `Orb` 1, `Sculpted` 1.
- `Density`: controls residue emission spacing. Values: `Medium` 7, `High` 6, `Low` 3.
- `Essence`: controls how color strata traverse the volume. Values: `Banded` 5, `Warped` 4, `Axial` 3, `Compressed` 2, `Coaxial` 1, `Sheared` 1.
- `Palette`: controls the curated palette family/name. Values: `Amarr`, `Arrakis`, `Auberon`, `Barbapiccola`, `Caldari`, `Cinder King`, `Event Horizon`, `Genestealer`, `Ghostblood`, `Grey Area`, `Heon`, `Nostromo`, `Serenity`, `Solaris`, `Sulaco`, `Sylphrena`, each appearing once in the curated set. Explore uses multi-accent palettes only; single-accent/monochrome palettes are Expert-only.
- `Condition`: controls erosion/chipping. Values: `Chipped` 11, `Brittle` 4, `Solid` 1.
- `Intensity`: controls residue length. Values: `High` 15, `Medium` 1.
- `Radiation`: controls residue scatter. Values: `Directed` 5, `Erratic` 5, `Scattered` 4, `Polarized` 2.
- `Distribution`: controls one-sided versus mirrored strata. Values: `Layered` 13, `Encapsulated` 3.

The 16 curated token metadata records are the approved trait vocabulary source. Counts above are curated collection frequencies and can be used as default Explore weights unless fidelity review suggests using source-code long-form probabilities instead.

Metadata source pattern: `https://token.artblocks.io/1/0x96a83b48de94e130cf2aa81b28391c28ee33d253/<tokenID>` for token IDs `4000000` through `4000015`.

Curated token feature table:

| Token | Shape | Density | Essence | Palette | Condition | Intensity | Radiation | Distribution |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `4000000` | Wedge | Medium | Axial | Serenity | Chipped | Medium | Scattered | Layered |
| `4000001` | Pylon | High | Compressed | Nostromo | Chipped | High | Erratic | Layered |
| `4000002` | Wedge | High | Banded | Sulaco | Chipped | High | Polarized | Layered |
| `4000003` | Pylon | Medium | Warped | Caldari | Chipped | High | Directed | Layered |
| `4000004` | Orb | Medium | Coaxial | Ghostblood | Chipped | High | Erratic | Encapsulated |
| `4000005` | Block | High | Warped | Solaris | Brittle | High | Directed | Layered |
| `4000006` | Block | Low | Axial | Genestealer | Chipped | High | Erratic | Layered |
| `4000007` | Block | Low | Banded | Cinder King | Chipped | High | Scattered | Encapsulated |
| `4000008` | Sculpted | High | Banded | Sylphrena | Brittle | High | Scattered | Layered |
| `4000009` | Uncut | High | Warped | Auberon | Brittle | High | Directed | Layered |
| `4000010` | Block | Medium | Axial | Event Horizon | Solid | High | Directed | Layered |
| `4000011` | Uncut | Medium | Sheared | Amarr | Chipped | High | Erratic | Layered |
| `4000012` | Block | Medium | Warped | Barbapiccola | Chipped | High | Scattered | Layered |
| `4000013` | Cut | Medium | Banded | Grey Area | Chipped | High | Erratic | Layered |
| `4000014` | Block | High | Banded | Arrakis | Brittle | High | Directed | Layered |
| `4000015` | Uncut | Low | Compressed | Heon | Chipped | High | Polarized | Encapsulated |

## 6. Trait-to-Param Mapping

- `Shape` maps to `structure.shape` plus family-specific shape defaults. Preserve public labels while mapping to source families: `Orb` to excavated noisy sphere, `Block` to noisy cube, `Pylon` to noisy cylinder, `Wedge` to pointed tetra relic, `Uncut` to smoother sphere, `Cut` to monolith box, and `Sculpted` to composite diamond-plus-cylinders cluster.
- `Condition` maps to `condition.mode`: `Solid` disables erosion, `Chipped` uses isotropic brittle erosion, and `Brittle` uses directional/striated erosion.
- `Essence` maps to `essence.style`, including band noise scale, normal jitter, layer-size multiplier, edge fade, and dominant band orientation.
- `Density` maps to residue gap/emission frequency: `High` is densest, `Medium` is the default middle setting, and `Low` is sparsest.
- `Intensity` maps to residue length: `High` uses the long source plume range and `Medium` uses the shorter source plume range.
- `Radiation` maps to residue scatter: `Directed` is tightest, `Scattered` is moderate, `Polarized` is high/axis-biased, and `Erratic` is widest.
- `Distribution` maps to `essence.distribution`: `Layered` is one-sided source-style layering, and `Encapsulated` maps to mirrored source distribution.
- `Palette` maps to curated multi-accent palette groups in Explore. Expert mode can expose exact palette entries, including single-accent palettes.

## 7. Explore Seed Encoding / Normalization

- Use mixed-radix encoding rather than bit packing. It fits uneven trait cardinalities and is easier to extend safely.
- `exploreSeed = encodedTraits + entropy * product(cardinalities)`, with `entropy` in `[0, 2047]`, `version=0`.
- `Condition` with no erosion forces erosion params to neutral values.
- Any zero-residue Expert setting forces zero residue emission.
- Explore excludes single-accent palettes, so `Distribution` does not need a symmetry fallback.
- Expert edits are stable overrides and do not hide additional randomization behind controls.

## 8. Randomness / Domain Independence Plan

- Use `deriveOwnedSeeds(exploreSeed, KEEPSAKES_RANDOM_SEED_LABELS)` for Explore mode.
- Seed labels: `structure`, `condition`, `essence`, `palette`, `residue`, `material`.
- Stream labels: `structure.shape`, `structure.mask`, `structure.camera`, `condition.erosion`, `condition.excavation`, `essence.layers`, `essence.assignment`, `palette.select`, `palette.order`, `residue.emit`, `residue.scatter`, `material.stroke`, `material.surface`.
- Palette changes must not alter geometry, erosion, or residue placement.
- Residue changes must not alter core cells.
- Material changes must not alter structure or color assignment.
- A deliberate deviation from source: residue points are generated during scene synthesis, not during draw, so preview/export/render batching cannot perturb output.

## 9. Shared `$lib` Module Mapping

- `$lib/random`: all seeds, streams, weighted picks, shuffles.
- `$lib/scalarfield`: `createSimplexNoise3D` or `createValueNoise3D` for masks/erosion/bands.
- `$lib/color`: palette definitions, conversion, jitter, role helpers.
- `$lib/materials`: grain, texture overlay, subtle print/paper treatment.
- `$lib/rasterfx`: optional post texture only if the raw render feels too clean.
- `$lib/geometry`: 2D helpers and any reusable projected-face helpers if extracted.
- Algorithm-local modules are still likely for 3D half-space masks and voxel scene synthesis.

## 10. Library Gaps

- No mandatory shared gap is obvious before coding.
- Likely reusable candidates if the implementation grows:
  - 3D plane / half-space helpers in `$lib/geometry`.
  - Projected cuboid-face helper for axonometric/orthographic voxel ports.
  - Merged voxel-run utility if another volume-based port appears.

## 11. Rendering / Export Strategy

- Use p5 instance-mode `WEBGL` for v1, but generation stays fully outside p5 randomness.
- Precompute a scene IR: merged cells, per-cell styling, residue marks, frame.
- Use p5 only as rasterizer; render can be single-pass static rather than source-style progressive.
- `exportPng()` is required.
- `exportSvg()` is not recommended for v1; the family is more naturally raster/WebGL and SVG would either be huge or lose the surface feel.

## 12. Serialization Strategy

- Match existing house pattern with versioned LZString payloads and `toJSON()`.
- Store nested domain state plus `exploreSeed`.
- Prefer delta serialization against the Explore baseline when `exploreSeed` exists; otherwise full payload.
- Invalid payloads return defaults, never throw on route load.

## 13. Test Plan

- Explore encode/decode round-trip.
- Trait normalization behavior.
- Serialization round-trip and invalid-payload fallback.
- Deterministic scene synthesis for identical params.
- Domain independence tests:
  - Palette change does not alter cell geometry.
  - Residue change does not alter merged cells.
  - Material change does not alter structure or palette assignment.
- Unit tests for shape-mask helpers, erosion helpers, color-band assignment, voxel-run merging, residue generation.

## 14. Implementation Phases

1. Create `params.ts`, `random-streams.ts`, `explore-spec.ts`, palette catalog, and tests for seed/trait/serialization.
2. Build scene-generation core: shape masks, erosion, essence/strata assignment, residue generation, merged-cell IR.
3. Add p5 `WEBGL` engine rendering and PNG export.
4. Add `ExpertPanel`, `ExplorePanel`, `Icon`, registration, and route import.
5. Run fidelity pass against curated originals.
6. Run full verification and fix failures.

## 15. Resolved Decisions

- Explore must use the original trait axes: `Shape`, `Density`, `Essence`, `Palette`, `Condition`, `Intensity`, `Radiation`, `Distribution`.
- Keep single-accent/monochrome palettes Expert-only.
- Use p5 `WEBGL` for v1.
- Keep the original `95 x 95 x 95` grid as the default, with grid density tweakable in Expert mode.
