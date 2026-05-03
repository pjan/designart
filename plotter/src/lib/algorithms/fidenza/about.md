# Fidenza

## BLUF

Fidenza builds an image from thick ribbons that grow through a 2D flow field. Each ribbon starts from a seeded point, follows the local field direction forward and backward, avoids other ribbons, then becomes a filled, segmented, outlined, or brushed shape.

The pipeline is:

1. Choose trait-driven parameters for scale, turbulence, angle style, rendering, spiral behavior, margins, collision, and palette.
2. Build a layered flow field over the canvas.
3. Repeatedly choose candidate start points and ribbon widths.
4. Test whether each candidate can grow into a viable curve.
5. Grow accepted curves forward and backward through the field.
6. Use a spatial hash to reject collisions and keep spacing legible.
7. Smooth each curve and turn its centerline into ribbon edges.
8. Split ribbons into color ranges.
9. Resolve palette colors and render the ribbons.
10. Add optional border and texture treatments.

The visual family comes from the interaction between smooth flow-field motion and hard packing constraints. The field wants curves to travel freely; collision and margin tests force them to negotiate space.

## The Core Idea

Fidenza treats the canvas as a navigable vector field. A curve is not drawn by choosing arbitrary control points. It is traced by repeatedly sampling a direction at the current point and stepping forward:

```ts
angle = sampleFlowField(x, y)
x += cos(angle) * stepLength
y += sin(angle) * stepLength
```

Each traced centerline later becomes a ribbon with width, color segments, and material. This separation is important: first the algorithm solves where forms can exist, then it decides how those forms are rendered.

## Trait And Parameter Flow

The top-level traits map onto four internal domains: shape, segmentation, rendering, and appearance.

| Trait / Parameter Area | Domain | Role |
| --- | --- | --- |
| Scale | `shape` | Sets ribbon width ranges and indirectly affects density by changing spawn attempts and generation time. |
| Turbulence | `shape.fieldLayers` | Chooses constant directional flow or Perlin-driven flow at low, medium, or high noise scale. |
| Angles | `rendering.angleDivisor` | Keeps curves continuous or quantizes field angles into sharper 36 degree increments. |
| Rendering | `rendering` and `segmentation` | Chooses solid ribbons, single-body super blocks, brush-like soft shapes, or outlines. |
| Spiral | `shape.fieldLayers` | Replaces the main field with a spiral field centered near the upper middle of the canvas. |
| Margin | `shape.borderWidth` | Adds a protected border region and later paints that border with the background color. |
| Collision | `shape.collisionMode` | Controls how strictly ribbons avoid one another. |
| Palette | `appearance` | Selects background and ribbon color logic. |
| Texture | `appearance.texture` | Applies optional raster material transforms after rendering. |

Scale deliberately couples size and density. Larger ribbons need fewer successful placements; tiny uniform ribbons need far more attempts and a longer generation budget.

## Randomness In Brief

Fidenza uses independent seed domains for shape, segmentation, rendering, and appearance. The domains are separated so that visual edits stay localized.

| Change | Preserved |
| --- | --- |
| Palette | Flow field, curve placement, ribbon widths, segmentation ranges. |
| Segmentation | Flow field and curve placement. |
| Rendering material | Flow field, curve placement, and color samples. |
| Shape seed or flow parameters | Nothing structural; curves are regenerated. |

There is one intentional coupling: scale affects both ribbon width and placement density. This keeps the collection from becoming either sparse tiny marks or overcrowded giant ribbons.

## 1. Flow Field Construction

The flow field is a sampled angle field over the canvas. It is built from one or more `FieldLayer` objects using the shared flowfield library.

Each layer can describe a different directional source, such as Perlin noise, a constant angle, or a spiral. Layers are combined into a single function, sampled into a grid, and optionally symmetrized:

```ts
layeredFn = buildLayeredFn(fieldLayers, context)
field = buildField(layeredFn, canvasWidth, canvasHeight, cellSize)
if (symmetryMode !== 'none') applySymmetry(field, symmetryMode)
```

The most common field is Perlin noise. Turbulence changes its noise scale:

| Turbulence | Field behavior |
| --- | --- |
| None | A constant directional field chosen from a small set of base angles. |
| Low | Slow directional change across the canvas. |
| Medium | Balanced field variation. |
| High | Fast directional change and more turbulent curves. |

The Spiral trait replaces the field with a spiral layer. This creates curves that orbit or curl around a central attractor rather than drifting through noise.

## 2. Candidate Widths And Spawn Points

Curve generation starts by repeatedly choosing a width and a start point.

Widths are sampled from the active scale preset. Non-uniform presets use a skewed random distribution:

```ts
t = random() ** pow(11, -widthSkew)
width = minWidth + t * (maxWidth - minWidth)
```

The skew changes whether widths cluster toward the narrow or wide end of the range. Uniform presets bypass the distribution and use a fixed width.

After choosing a width, the algorithm computes safe bounds. The safe bounds account for canvas size, border width, margin inset, edge bleed, step length, and half the curve width. A start point is sampled only inside that safe area, so the ribbon has enough room to exist without immediately clipping through the border.

## 3. Viability Testing

Before a candidate becomes a full curve, it must prove that it can grow for at least `minCurveLength` steps.

The test rejects candidates when:

| Rejection reason | Why it matters |
| --- | --- |
| The point leaves safe bounds. | Prevents malformed ribbons at the canvas edge. |
| The local field is incoherent. | Avoids singularities and tight numerical traps. |
| The turn angle is too abrupt. | Prevents centerlines from folding sharply back on themselves. |
| The trial segment collides. | Preserves spacing before committing to a curve. |

The field coherence check samples nearby directions around the point. If neighboring directions disagree too much, the candidate is likely near a singularity or discontinuity and is rejected.

## 4. Bidirectional Curve Growth

Accepted curves grow in both directions from their starting point.

Forward growth samples the field angle at the last point. Backward growth samples the same field at the first point but steps in the opposite direction. This makes the seed point land inside the curve rather than always at one end.

Each growth step performs several checks:

1. Sample the local field angle.
2. Propose the next point one `stepLength` away.
3. Stop if the point leaves safe bounds.
4. Stop if the field becomes incoherent.
5. Stop if the travel direction disagrees too strongly with the sampled field.
6. Stop if the bend radius would be tighter than half the ribbon width.
7. Stop if the new segment collides with existing segments.
8. Otherwise append or prepend the point.

The bend-radius check is a small but important geometric guard:

```ts
turn = angleDifference(previousSegment, nextSegment)
radius = stepLength / turn
reject if radius < width / 2
```

It prevents wide ribbons from making turns that their own width cannot physically support.

## 5. Collision With A Spatial Hash

Every accepted segment is inserted into a spatial hash. New segments query nearby candidates instead of checking against every segment in the drawing.

The collision test combines several ideas:

| Collision component | Purpose |
| --- | --- |
| Segment intersection | Immediately catches true crossings. |
| Segment-to-segment distance | Catches near misses that would visually overlap. |
| Half-width sum | Accounts for actual ribbon thickness. |
| Collision margin | Adds extra spacing in strict mode. |
| Cross factor | Requires more clearance when segments meet at stronger angles. |

The collision mode changes how strict this is:

| Collision | Behavior |
| --- | --- |
| No Overlap | Uses full spacing rules. |
| Relaxed | Removes the extra margin but still respects ribbon width. |
| Anywhere Goes | Disables collision rejection. |

The generator also allows nearby segments from the same curve when they are close along the curve sequence or traveling in a compatible direction. This prevents a ribbon from rejecting its own natural continuity.

## 6. Smoothing And Ribbon Geometry

Raw field integration produces a polyline. Before rendering, each curve trims abrupt end artifacts and applies a weighted smoothing pass:

```ts
smoothed[i] =
  (p[i-2] + 2*p[i-1] + 3*p[i] + 2*p[i+1] + p[i+2]) / 9
```

The smoothed centerline is passed to `buildRibbonGeometry`, which computes left and right edges for a constant-width ribbon. Optional edge displacement adds boil: a small noise-driven offset along the ribbon edge.

The useful pattern is centerline-first geometry. The algorithm can reason about flow and collision using simple line segments, then create filled shapes only after the path is stable.

## 7. Segmentation And Color Samples

Curves are split into segment ranges before rendering. The segmentation system receives the curve points, width, step length, and segmentation parameters, then returns ranges along the point list.

| Segmentation setting | Effect |
| --- | --- |
| Standard | Creates multiple color regions along a ribbon. |
| Single Body | Gives the whole ribbon one color body. |
| Segment count and span | Control how many colored regions appear and how long they are. |
| Center body bias | Favors larger central regions. |
| Segment symmetry | Mirrors or balances segment placement across a ribbon. |

Fidenza captures random color samples for each segment range before resolving actual colors. That matters for deterministic export: the same stored samples can be replayed through palette logic later.

```ts
samples = captureColorSamples(palette, random)
color = resolveColorFromSamples(palette, samples, background, width)
```

This also handles generative palettes whose color picker consumes multiple random values per color.

## 8. Palette And Background

Palette definitions store weighted HSL colors and a background picker. Some backgrounds depend on scale; large ribbons can receive different background distributions than small ribbons.

Wide ribbons also use an anti-background guard. If a selected ribbon color is too close to the background, the picker retries so broad shapes do not disappear.

The palette process is separate from curve generation:

| Palette stage | Purpose |
| --- | --- |
| Pick background | Establishes the paper or field color. |
| Capture segment samples | Records random decisions per segment. |
| Resolve samples | Converts stored samples into concrete HSL colors. |
| Apply anti-background guard | Keeps large ribbons visible. |

## 9. Rendering Variants

Each curve can be rendered in several ways after the same underlying geometry is generated.

| Render mode | Method |
| --- | --- |
| Solid | Builds polygon chunks between top and bottom ribbon edges. |
| Outline | Draws ribbon chunk outlines with no fill. |
| Brush / Soft Shapes | Draws many thin paths interpolated between ribbon edges. |
| Strands | Draws parallel strands offset along curve normals. |
| Dots | Places circles along the centerline at width-sized intervals. |
| Flow Field | Draws sampled field arrows for debugging the field itself. |

The brush-like method is especially instructive. It creates many paths across the ribbon width and gives each path Gaussian start and end cutoffs, so the shape reads as a soft bundle rather than a filled polygon:

```ts
tStart = gaussian(2 * spread, spread)
tEnd = gaussian(1 - 2 * spread, spread)
point = lerp(topEdgeAt(a), bottomEdgeAt(a), crossSectionT)
```

The same centerline can therefore become a hard graphic shape, a delicate bundle of lines, or a sparse dotted trace.

## 10. Texture And Border

After all curves are drawn, the appearance pass can add a border and optional texture.

The border is not a layout object. It is painted last with the background color, covering the edges and making the composition feel cropped inside a clean margin.

Textures are raster transforms applied to the pixel buffer:

| Texture | Transform |
| --- | --- |
| Paper | Monochrome grain. |
| Canvas | Woven displacement and contrast. |
| Film grain | Clustered noise. |
| Halftone | Dot-cell modulation. |
| Vignette | Radial darkening. |
| Worn | Luminance speckle. |
| Concrete / Risograph / Watercolor | Shared material presets. |

These transforms operate after geometry and color. They change surface feel, not the underlying curve layout.

## Rendering The Scene

The renderer is p5-based and runs the full generation once during setup.

| Runtime object | Meaning |
| --- | --- |
| `computedField` | Sampled flow-field grid used by curve integration. |
| `curves` | Generated centerlines with width, id, segment ranges, and color samples. |
| `spatialHash` | Acceleration structure for collision testing. |
| `currentPalette` | Active palette definition and color picker. |
| `currentBgHsl` | Resolved background color, used by color visibility guards. |

The render order is:

1. Resolve palette and background.
2. Paint the background.
3. Compute the flow field.
4. Generate curves.
5. Build segmentation and color samples.
6. Draw each curve using the active render method.
7. Paint the border.
8. Apply texture.
9. Stop the p5 draw loop.

SVG export reuses the generated curves and color samples where possible. Solid, outline, brush, and strand renderings are converted into SVG polygons or polylines; raster texture effects are not part of the SVG output.

## Why This Algorithm Holds Together

Fidenza combines several independent systems, but they are all organized around the same premise: flow produces movement, width produces bodies, and collision produces composition.

| Process | Visual language |
| --- | --- |
| Flow field | Directional motion and graceful curvature. |
| Width sampling | Variation between delicate strands and heavy bodies. |
| Collision | Packed composition and negative space. |
| Segmentation | Rhythmic color blocks along each form. |
| Palette logic | Collection-level mood and contrast control. |
| Texture | Paper, ink, and print surface. |

The result stays coherent because every later step respects the centerline structure established by the flow field. Color, rendering, and material can vary widely, but they all wrap around the same grown ribbons.
