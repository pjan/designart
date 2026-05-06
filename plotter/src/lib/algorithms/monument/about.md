# Monument

## BLUF

Monument builds a hand-drawn geometric study from a 24 by 18 grid. It renders warm paper first, then pencil construction lines, pigment-mapped painted rectangles, and dark crayon outlines.

## Pipeline

1. Decode Explore traits or read Expert params.
2. Generate one centered row or column of grid rectangles.
3. Apply construction behavior: continuous, gaps, merge, alternating, or symmetry.
4. Apply process behavior: plain, endcaps, or subdivision.
5. Generate the selected tribute palette once, persist that raw palette, cap it, and map colors through the Monument pigment model.
6. Select paint rectangles by size, consecutive run, or scattered placement.
7. Select full or partial outline rectangles.
8. Convert rectangles to deduplicated lines.
9. Generate deterministic pencil, paint, and outline material marks.
10. Render Canvas, PNG, or SVG from the same scene object.

## Trait Domains

| Trait | Domains |
| --- | --- |
| Tribute | Palette only. |
| Orientation | Structure and process geometry. |
| Construction | Structure and process geometry. |
| Process | Structure/process geometry. |
| Color placement | Paint selection only. |
| Outline | Outline selection and outline material only. |
| Surface | Material marks only. |

## Randomness

The port uses independent `$lib/random` domains for structure, process, palette, color placement, outline, and material. Palette changes do not perturb geometry. Surface changes do not perturb rectangle placement, palette assignment, or outline selection.

## Intentional Deviations

The original calls `project.colors()` twice while capping the palette. This port calls the selected tribute palette generator once and uses the persisted raw palette for both length capping and final slicing.

SVG defaults to structural output to keep files practical. Material dot detail is available as an Expert export option.
