# Trichro

## BLUF

Trichro builds a dense field of extruded geometric blocks on a portrait grid. The image is generated as polygon groups first, then converted into WebGL render layers where color, linework, shading, displacement, and grid overlays are applied.

The pipeline is:

1. Choose trait-driven parameters for palette, scale, structure profile, packing, displacement, color range, shading, directionality, curvature, edge behavior, and border behavior.
2. Build a portrait grid and a seeded 3D value-noise field.
3. Grow polygon groups from frontier cells until the grid reaches a target fill percentage.
4. For each group, choose shape type, width, height, extrusion direction, extrusion length, and step direction.
5. Build front faces and extruded side faces.
6. Add optional echo copies, pruning, replication, and detail flags.
7. Resolve palette variants and per-polygon colors.
8. Convert the scene into compact WebGL render layers.
9. Render those layers with a fragment shader that handles polygon fills, outlines, shading, grid bleed, UV warps, spiralization, wave warps, and palette swaps.

The visual family comes from isometric-looking grid geometry pushed through painterly shader treatment: rigid block construction, controlled crowding, palette-field color assignment, and digital surface distortion.

## The Core Idea

Trichro treats the canvas as a grid of possible construction cells. It repeatedly finds the frontier between occupied and empty space, places a new extruded polygon group there, and updates the occupancy map.

The central loop is:

```ts
while (filledGridPercent < targetFillPercent) {
  frontier = collectFrontierCells(occupiedGrid)
  origin = pickFrontierCell(frontier)
  shape = createShapeConfigAtFrontier(origin, noise)
  polygons = buildShapePolygons(shape)
  groups.push(createGroup(polygons))
  occupiedGrid = collectEmptyGridCells(groups)
}
```

This makes the composition feel packed rather than scattered. New objects grow from existing structure, so the image accumulates like a tiled relief or constructed city rather than a random set of independent shapes.

## Trait And Parameter Flow

Trichro maps high-level traits onto five internal domains: structure, palette, line, displacement, and overlay.

| Trait / Parameter Area | Domain | Role |
| --- | --- | --- |
| Palette | `palette` | Selects authored, generative, or black-and-white color behavior. |
| Line Work | `line` | Enables outlines, stroke borders, and line contrast. |
| Base Scale | `structure` | Sets the grid cell size and therefore the scale of blocks. |
| Genome Base | `structure` and profile defaults | Chooses broad setup profiles such as simplified, illustrative, graphic, or complex warped behavior. |
| Packer Bias | `structure` | Changes how shapes fill, echo, destructure, or sample-and-hold space. |
| Displacement | `displacement` | Enables warp, fluid, advection, spiral, and wave-like screen distortions. |
| Palette Range | `palette` | Controls how many colors are available in palette variants. |
| Shading Depth | `line` and `palette` | Controls lightness contrast, from screenprint-flat to deeper shading. |
| Directionality | `structure` | Controls whether extrusion and step directions are loose, tight, or forced. |
| Generated Palette Bias | `palette` | Biases generative color selection toward calm, assertive, rich, toasty, or chilled palettes. |
| Allowed Curvature | `displacement` | Limits or expands curvature and spiralization behavior. |
| Colour Uniformity | `palette` and `structure` | Controls whether colors stay broad and consistent or vary more locally. |
| Colour Intersection Range | `palette` and `displacement` | Controls how primary and secondary palette variants interact. |
| Edge Mode | `structure` | Decides whether generated groups avoid, allow, or seek the frame. |
| Border Mode | `structure` | Controls whether the composition has no border, a soft border, or a hard border. |

The `genomeBase` profile is important because it fills many defaults at once. Later trait mappings override specific fields, but the profile establishes a coherent base configuration for structure, displacement, overlay, and palette behavior.

## Randomness In Brief

Trichro separates random streams by domain. Structure generation, palette resolution, line-layer decisions, shader uniforms, and material color jitter use independent seeds.

| Change | Preserved |
| --- | --- |
| Palette | Structure, grid occupancy, polygon geometry. |
| Line settings | Structure and palette variant construction. |
| Displacement settings | Polygon groups and assigned color data. |
| Overlay settings | Structure and color assignment. |
| Structure seed or scale | Nothing structural; the grid packing is rebuilt. |

Some coupling is intentional. For example, profile defaults can set both structure and displacement tendencies, because those choices define the broad grammar of a generated image.

## 1. Grid Metrics

The scene is built on a fixed portrait design space:

| Constant | Value |
| --- | --- |
| Width | `2000` |
| Height | `3000` |

`gridCellSize` determines how many columns and rows fit inside that design space. Grid helpers convert between grid coordinates and pixel coordinates:

```ts
gridXToPx(grid, gx)
gridYToPx(grid, gy)
gridWidthToPx(grid, gw)
gridHeightToPx(grid, gh)
```

The grid is the algorithm's structural skeleton. Smaller cells produce denser, finer compositions. Larger cells produce broader architectural blocks.

## 2. Noise Statistics

A seeded `ValueNoise3D` field is created from the structure random stream. The algorithm does not use raw noise values directly. It first samples noise over relevant regions to get min/max statistics, then remaps local samples into meaningful ranges.

For example, shape width and height are derived from separate noise offsets:

```ts
widthNoise = noise.sample(gx / widthNoiseScale, gy / widthNoiseScale, 100)
heightNoise = noise.sample(gx / heightNoiseScale, gy / heightNoiseScale, 1000)
widthCells = remap(widthNoise, minWidthNoise, maxWidthNoise, 1, maxShapeWidthCells)
heightCells = remap(heightNoise, minHeightNoise, maxHeightNoise, 1, maxShapeHeightCells)
```

This gives neighboring cells related dimensions without making the whole grid uniform. The result feels organized because local regions share noise structure.

## 3. Frontier-Based Packing

Trichro maintains an occupancy cache of grid cells covered by polygons. After each batch of groups, it recomputes which cells remain empty.

The next origin is usually selected from frontier cells: empty cells adjacent to occupied cells. This causes the image to grow from its own boundary.

| Packing component | Purpose |
| --- | --- |
| `collectEmptyGridCells` | Samples each grid cell against existing polygons and records occupied cells. |
| `collectFrontierCells` | Finds empty cells neighboring occupied cells. |
| `selectFrontierCell` | Prefers frontier growth, but can fall back to a random cell. |
| `targetFillPercent` | Stops generation after enough of the grid is occupied. |

The useful generative pattern is "occupancy plus frontier." It creates dense compositions without requiring an expensive global packing solver.

## 4. Shape Configuration

At each selected frontier point, Trichro creates a `ShapeConfig`:

| Field | Meaning |
| --- | --- |
| `gx`, `gy` | Origin in grid coordinates. |
| `gw`, `gh` | Width and height in grid cells. |
| `shapeType` | Box, stepped, or cut-corner front face. |
| `extrusionDirection` | Direction used to project side faces. |
| `extrusionLength` | Depth of the extrusion in grid units. |
| `stepDirection` | Diagonal direction used by stepped forms. |
| `stepCount` | Number of stair steps for stepped forms. |

Extrusion direction is chosen from a rotated set of diagonal directions unless a direction is forced. The selected direction is also recorded in a histogram, which later influences label-based lightness offsets.

Shape type is weighted:

```ts
shapeType = weighted([
  boxShapeWeight -> "box",
  steppedShapeWeight -> "stepped",
  cutCornerShapeWeight -> "cutCorner"
])
```

This lets the same packing system produce simple blocks, stair-stepped forms, and clipped-corner shapes.

## 5. Front Faces And Extruded Faces

Trichro builds flat polygon faces first.

| Shape type | Front-face construction |
| --- | --- |
| Box | A rectangular grid-aligned quadrilateral. |
| Cut Corner | A box face with one diagonal corner removed. |
| Stepped | A stair-step polygon built by alternating horizontal and vertical moves. |

If `extrusionLength` is greater than zero, side faces are generated from front-face edges that face the extrusion direction. The side face is the edge plus a translated copy of that edge:

```ts
translatedEdge = translate(edge, extrusionDirection, extrusionLength)
sideFace = [edge.start, edge.end, translatedEnd, translatedStart]
```

This is the mechanism that creates the pseudo-3D block language. It is not a full 3D renderer; it is a 2D polygon construction system that labels faces by direction.

## 6. Groups, Echoes, Pruning, And Replication

Each shape becomes a group of polygon faces. A group also stores a centroid, depth-sort value, optional palette anchor, and whether it uses the secondary palette variant.

After a primary group is created, several structural transformations may occur:

| Transformation | Effect |
| --- | --- |
| Echo copies | Clones a group along a direction at regular cell distances. |
| Pruning | Removes some faces from multi-face groups, creating broken fragments. |
| Grid replication | Repeats groups sampled from an initial tile across the canvas. |
| Frame rejection | Removes groups that cross noisy frame thresholds. |
| Group skip | Randomly removes groups after construction. |

These transformations keep the grid from becoming too mechanically regular. They also explain why some outputs feel like organized tiling while others feel chipped, partial, or disrupted.

## 7. Detail Pass

The detail pass marks selected polygons with a `detail` value. It scans grid cells under each polygon and samples the structure noise field. If the remapped noise exceeds a threshold, the polygon receives detail.

```ts
if (noiseAtCell > 1 - detailNoiseThreshold && polygonCoversCell) {
  polygon.detail = 3
}
```

This flag is passed to the shader as `polygonDetailData`. It lets the renderer add localized surface variation without changing the polygon geometry.

## 8. Palette Resolution

The palette system starts from an authored palette definition: background, line color, stroke color, base colors, and accent colors.

The palette mode changes the source pool:

| Palette mode | Behavior |
| --- | --- |
| Authored | Uses colors from the selected palette. |
| Generative | Builds color pools by finding nearest colors from other palettes and generated pools. |
| B&W | Converts selected colors to grayscale. |

Each palette produces two variants, primary and secondary. A variant is built by picking a percentage of the available color pool. The brightest color is selected first, then the remaining colors are sampled without replacement. The function retries when the result has too few colors or too little lightness variance.

This means color range is not just saturation or hue jitter. It controls how many distinct colors are allowed to participate in the field.

## 9. Color Assignment

Per-polygon color is chosen from the primary or secondary palette variant. The position used for color lookup can be either the polygon centroid or a group-level palette anchor.

The color index is driven by value noise:

```ts
raw = easeInOutSine(noise.sample(x / fieldTension, y / fieldTension, 0))
index = remap(raw, minNoise, maxNoise, 0, variant.length - 1)
color = variant[index]
```

`fieldTension` controls how quickly colors change across space. Low tension changes color rapidly. High tension creates broader color regions.

After base color selection, lightness is modified by:

1. Group-level noise jitter.
2. Face-label offsets, such as lighter upward faces and darker downward faces.
3. Small material jitter.

The face-label offsets are what make extruded 2D polygons read as dimensional blocks.

## 10. Render Data

Before WebGL rendering, the scene is converted into compact render data. Each group becomes one render layer.

| Render field | Meaning |
| --- | --- |
| `backgroundColor` | RGBA background for export and clearing. |
| `backgroundHsl` | HSL background used by the shader. |
| `highlightColor` | Stroke/highlight color. |
| `lineColor` | Linework color. |
| `gridWidth` | Cell width in pixels. |
| `randomValues` | Seeded shader random values. |
| `uvSpiralMap` | Sampled noise map used for spiral UV effects. |
| `layers` | Background layer plus one polygon layer per scene group. |

Each polygon layer stores fixed-size typed arrays:

| Layer field | Meaning |
| --- | --- |
| `polygonVertices` | Flattened vertex coordinates. |
| `polygonIndexData` | Start index and length for each polygon. |
| `polygonColors` | HSL color per polygon. |
| `polygonAltColors` | Alternate HSL color per polygon for palette swapping. |
| `polygonDetailData` | Per-polygon detail flags. |
| `quadVertices` | A bounding quad used to limit shader work. |

The renderer does not triangulate every polygon into CPU-side meshes. Instead, it sends polygon data to the fragment shader and lets the shader decide whether each pixel lies inside a polygon.

## 11. WebGL Polygon Rendering

The renderer draws each layer as a rectangle covering that layer's bounds. The fragment shader receives the polygon vertices and tests pixels against the polygons.

The shader has uniforms for:

| Uniform area | Purpose |
| --- | --- |
| Polygon data | Determine fills and outlines. |
| Color data | Convert HSL colors to RGB and apply alternate colors. |
| Grid data | Draw grid overlays and grid bleed-through. |
| Line data | Stroke borders, outlines, contrast, and thickness. |
| Displacement data | Warp UVs before evaluating color and shape. |
| Random values | Stable shader variation. |
| Detail data | Local material differences. |

This design makes Trichro a hybrid generator: CPU code builds symbolic polygon groups, while GPU code performs surface rendering and distortion.

## 12. Displacement And Palette Swap

Displacement happens in shader space. It can warp the UV coordinates before the pixel is evaluated.

| Displacement | Effect |
| --- | --- |
| Simple warp | Uses layered simplex noise to push UV coordinates. |
| Spiralize | Rotates coordinates around local centers with falloff. |
| Wave warp X/Y | Applies directional wave-like distortion. |
| Off-axis wave | Lets one axis influence the other. |
| Wave noise map | Modulates wave behavior with noise. |
| Palette swap | Uses a separate noise band to switch between primary and alternate polygon colors. |

Because these effects happen after polygon generation, they can make the image fluid or warped without changing the underlying grid packing.

## Rendering The Scene

Trichro renders through a WebGL2 pipeline. When workers are available, scene generation and render-data construction run in a worker, then the main thread receives the render data and draws it.

The render order is:

1. Create the canvas at `2000 x 3000`.
2. Generate the scene or receive render data from a worker.
3. Initialize the WebGL2 renderer.
4. Clear the canvas with the resolved background color.
5. Draw the background layer.
6. Draw each group layer as a bounded quad.
7. Let the fragment shader compute polygon fills, outlines, grid effects, shading, displacement, and palette swaps.

PNG export composites the WebGL canvas over the resolved background color. This keeps exported images compositionally stable even when browser preview scaling differs.

## Why This Algorithm Holds Together

Trichro has many moving parts, but they stay coherent because each stage reinforces the same block-relief language.

| Process | Visual language |
| --- | --- |
| Grid metrics | Architectural order and scale. |
| Frontier packing | Dense accumulated construction. |
| Extruded faces | Pseudo-3D relief and directional light. |
| Echoes and pruning | Repetition, fracture, and visual rhythm. |
| Palette fields | Color territories instead of isolated fills. |
| Face-label shading | Dimensionality without a real 3D model. |
| Shader displacement | Fluidity and surface energy over rigid geometry. |
| Grid overlay | Structural trace of the underlying system. |

The generator works because it separates construction from treatment. The CPU builds a disciplined polygon world; the palette and shader systems make that world feel printed, warped, and alive.
