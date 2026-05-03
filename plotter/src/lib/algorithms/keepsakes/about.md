# Keepsakes

## BLUF

Keepsakes builds a portrait-format archaeological relic from a dense 3D voxel volume. The image is not drawn stroke-by-stroke from the start; it is first synthesized as a complete scene description, then rendered.

The pipeline is:

1. Choose trait-driven parameters.
2. Fill a cubic voxel grid.
3. Carve the grid into a relic silhouette.
4. Remove additional voxels with excavation and erosion.
5. Push noisy color strata through the remaining volume.
6. Merge adjacent voxel runs into larger cuboids.
7. Add material variation and vapor-like residue.
8. Render the scene with orthographic p5 `WEBGL`.

The visual family comes from the tension between a rigid voxel lattice and geological processes: half-space carving, noisy erosion, sedimentary color bands, and exposed-face residue.

## The Core Idea

Keepsakes treats the artwork as a small synthetic sculpture. Instead of drawing a 2D composition directly, it creates a 3D boolean volume and repeatedly asks:

```ts
should this voxel remain part of the object?
if it remains, which mineral layer does it belong to?
if it is exposed, does it emit residue?
```

This is useful generative-art pattern: build an intermediate world model first, then render that model. The intermediate representation makes it easier to separate structure, color, material, and rendering decisions.

## Trait And Parameter Flow

Keepsakes exposes a compact set of traits and parameters. The traits describe the visual result, while the internal domains hold the variables used by the generator.

| Trait or variable area | Domain | Role |
| --- | --- | --- |
| Shape | `structure` | Selects the primary relic family: block, pylon, wedge, orb, cut form, or composite sculpted object. |
| Condition | `condition` | Chooses whether the object remains solid, chips broadly, or fractures directionally. |
| Essence | `essence` | Changes the noise field used to disturb the color bands. |
| Distribution | `essence` | Chooses a one-way layered stack or an encapsulated mirrored stack. |
| Palette | `palette` | Selects the color system used after logical color indices are assigned. |
| Density | `residue` | Controls how frequently exposed faces emit residue marks. |
| Intensity | `residue` | Controls how far those marks travel. |
| Radiation | `residue` | Controls the directional scatter of residue. |
| Material variables | `material` | Control stroke blending, stroke weight, and surface grain. |
| Canvas variables | `canvas` | Control output size, border, and pixel density. |

## Randomness In Brief

Keepsakes uses independent random domains instead of replaying the original token hash or p5 random state. Palette changes should not rebuild geometry, and material changes should not move the object.

The practical consequence is simple:

| Change | Preserved |
| --- | --- |
| Palette | Shape, erosion, merged cuboids, residue positions. |
| Residue | Shape, erosion, and color-band assignment. |
| Material | Shape and color assignment. |

## 1. Voxel Volume

The scene starts as a full cube of voxels, usually `95 x 95 x 95`. Each grid cell has a center point in object space and two main pieces of state:

| State | Meaning |
| --- | --- |
| `enabled` | Whether the voxel is part of the relic. |
| `colorIndex` | The logical mineral layer assigned later. |

At this stage every voxel is enabled. The rest of the algorithm is mostly subtraction and classification.

The grid gives the work its cuboid language. Even when the silhouette is round or eroded, it remains built from small rectilinear decisions.

## 2. Carving With Distance And Half-Spaces

The Shape trait chooses the first carving rule. Keepsakes uses two broad geometric strategies.

Some forms are distance fields. A noisy orb keeps voxels whose distance to the center is less than a radius displaced by scalar noise:

```ts
radiusOffset = noise(point * scale) * amount
enabled = distance(point, center) <= radius + radiusOffset
```

Other forms are intersections of half-spaces. A plane divides space into inside and outside. A voxel remains if it is on the inside of every plane:

```ts
inside = dot(plane.normal, point - plane.point) >= threshold
```

That one test can produce many families:

| Form | Plane setup |
| --- | --- |
| Block | Six oriented cube planes. |
| Pylon | Cylinder caps plus radial side planes. |
| Wedge | Tetrahedral planes pointed toward a target. |
| Cut | Clean box planes with little or no surface noise. |
| Sculpted | A union of diamond and cylinder plane sets. |

The useful trick is that "primitive geometry" does not have to mean smooth geometry. By adding noise to the plane threshold, the same mathematical primitive becomes chipped stone.

## 3. Shape-Specific Character

The shape families are not just labels; they change how the volume feels.

| Shape | Visual behavior |
| --- | --- |
| Orb | Reads as excavated mineral mass because the boundary is radial but noisy. |
| Uncut | Uses a quieter sphere, closer to an intact stone or pearl. |
| Block | Produces a hewn object with broad planar faces. |
| Pylon | Creates a standing column or pillar-like fragment. |
| Wedge | Uses a pointed tetrahedral relic form. |
| Cut | Keeps the cuboid primitive cleaner and more monolithic. |
| Sculpted | Combines multiple primitives, so the object reads as assembled or ceremonial. |

This gives the generator constrained variety. Outputs differ strongly, but they still belong to a recognizable family because every form is interpreted through the same voxel, erosion, strata, and residue systems.

## 4. Excavation And Erosion

After the primary shape is carved, Condition removes more mass.

Excavation is a large noisy subtraction. It chooses a direction, places an invisible sphere partly into the object, and removes voxels inside that sphere after noise displacement. This creates a "dug out" feeling rather than just surface roughness.

Erosion then removes voxels according to a normalized 3D noise field:

```ts
value = normalizedNoise(x * sx, y * sy, z * sz)
removeVoxel = value * value > erosionThreshold
```

The condition modes change the noise scale:

| Condition | Noise scale behavior | Result |
| --- | --- | --- |
| Solid | Erosion is disabled. | The primitive reads cleanly. |
| Chipped | Similar scale on x, y, and z. | Missing chunks appear in many directions. |
| Brittle | One axis has a much larger scale. | Breakage forms directional striations. |

This is a compact way to create different kinds of age. The algorithm does not need a physical fracture simulation; anisotropic noise is enough to suggest a directional material grain.

## 5. Essence As Noisy Sedimentary Bands

Color assignment happens after structure and erosion. This matters because color should feel embedded in the material, not painted on top afterward.

Keepsakes builds a sequence of 3D layer slabs. Each layer has:

| Layer property | Role |
| --- | --- |
| Plane point | Where the layer begins. |
| Plane normal | Which direction the layer travels. |
| Layer size | Thickness of the band. |
| Noise amount | How much the band edge warps. |

For each enabled voxel, the algorithm checks whether the point falls inside a noisy band interval:

```ts
planeDistance = dot(layer.normal, point - layer.point)
noisyStart = noise(point * scale) * amount
noisyEnd = noisyStart + layer.size
insideBand = planeDistance >= noisyStart && planeDistance <= noisyEnd
```

The Essence trait changes the noise scale, which changes how the strata behave.

| Essence | Interpretation |
| --- | --- |
| Banded | Stable mineral layers. |
| Compressed | Tight, quieter deposits. |
| Warped | Broad turbulence through the bands. |
| Axial | Distortion emphasizes one axis. |
| Coaxial | Distortion emphasizes a different pair of axes. |
| Sheared | Bands feel laterally pulled or faulted. |

Distribution changes the layer sequence. Layered distribution sends colors through the object in one broad run. Encapsulated distribution mirrors the sequence so the color structure can feel wrapped or nested.

## 6. Logical Color Slots

The generator assigns logical color indices before it applies the actual palette. This is a subtle but important design decision.

The color-band algorithm works with a fixed set of logical slots. Later, those slots are mapped to whichever palette is active:

```ts
logicalColorIndex -> activePalette.accents[index % accentCount]
```

Because of this separation, the shape and band placement can stay stable while the visible colors change. This is the same broad principle used in many mature generative systems: compute structure first, then apply a color assignment strategy to the completed structure.

## 7. Run Merging

A raw `95 x 95 x 95` grid can contain hundreds of thousands of voxels. Drawing each voxel separately would be expensive and visually too granular.

Keepsakes compresses the scene by merging adjacent vertical runs:

1. Walk through the grid in draw order.
2. Start a run when an enabled voxel appears.
3. Continue the run while adjacent voxels stay enabled and share a color index.
4. Flush the run when a gap or color change appears.
5. Replace the run with one taller cuboid.

The result is still voxel-based, but it becomes a set of larger cuboid strokes. This is why the object can read as both dense and carved without requiring a mesh.

## 8. Material Pass

After merging, each cuboid receives material variation. This pass does not change geometry. It only changes how each cuboid is drawn.

| Material field | Effect |
| --- | --- |
| `strokeBlend` | Mixes between the palette stroke color and fill color. |
| `strokeWeight` | Varies the outline weight per cuboid. |
| `surfaceGrain` | Blends broad surface noise with finer grain noise. |

This keeps the image from becoming a stack of flat, identical boxes. The material pass makes the object feel printed, worn, and imperfect without hiding the voxel construction.

## 9. Residue From Exposed Faces

Residue marks are generated only from exposed colored top or bottom faces. This is what makes them feel like dust, vapor, or mineral bloom escaping from the object rather than random decoration.

For each merged cuboid, the algorithm checks neighboring cells in draw order:

```ts
emitsTop = noNextCell || cell.y > nextCell.y
emitsBottom = noPreviousCell || cell.y < previousCell.y
```

If a face is exposed, the residue domain emits small cuboids away from that face. The probability decays along the plume, so marks are denser near the object and thinner at the edge.

| Trait | Residue behavior |
| --- | --- |
| Density | Changes the spacing between emitted marks. |
| Intensity | Changes the plume length. |
| Radiation | Changes scatter: directed, scattered, polarized, or erratic. |

Residue is part of scene synthesis, not drawing. Rendering the same scene twice produces the same residue.

## 10. Rendering The Scene

The renderer receives a complete scene IR:

| Scene field | Meaning |
| --- | --- |
| `cells` | Merged cuboids with position, size, color index, and material style. |
| `residue` | Tiny cuboids emitted from exposed faces. |
| `palette` | Background, frame, main color, and accent colors. |
| `rotation` | Orthographic camera rotation in radians. |
| `canvas` | Portrait dimensions, border, and pixel density. |

p5 is used as a rasterizer rather than a source of generative randomness. The renderer:

1. Creates a p5 `WEBGL` canvas.
2. Sets an orthographic projection.
3. Rotates the object into an oblique view.
4. Draws merged cuboids.
5. Draws residue cuboids.
6. Paints the flat frame on top.

The frame is deliberately simple. It stabilizes the composition and makes the object feel like a mounted specimen.

## Why This Algorithm Holds Together

Keepsakes gets variety from multiple independent processes, but each process speaks the same visual language:

| Process | Visual language |
| --- | --- |
| Shape carving | Monument, relic, artifact. |
| Erosion | Age, fracture, excavation. |
| Color strata | Mineral deposits and sediment. |
| Run merging | Voxel mass without excessive noise. |
| Material | Surface wear and print variation. |
| Residue | Dust, bloom, atmosphere. |

The lesson is that a generator can be modular without feeling fragmented. The modules work because they are ordered around a shared fiction: a colored mineral object was carved out of a dense volume, weathered, and then viewed as a specimen.
