# Plotter Algorithm Info Prompt

Use this prompt to generate `about.md` documentation for algorithms in this
repository.

```md
You are documenting a generative art algorithm.

First inspect the algorithm folder, especially `params.ts`, `explore-spec.ts`,
`scene.ts`, `engine.ts`, renderer files, and tests. Base the document on the
actual implementation. If you are unsure about a detail, inspect the
implementation instead of guessing.

Store the result as `about.md` in the algorithm folder:

`plotter/src/lib/algorithms/<algorithm-id>/about.md`

Audience:
- Curious users who want to understand how the image is built.
- Engineers and AI agents who may later inspect this document to learn reusable
  generative-art techniques.
- The tone should be clear, instructive, and concrete. Avoid marketing copy.

Goal:
Explain the algorithm deeply enough that a reader understands the actual
generation pipeline, the major data structures, the order of operations, and the
artistic reason each step exists.

The document should describe the algorithm itself. It should not describe the
Plotter UI, panels, tabs, modes, or editing workflow.

Do not include:
- A "what to try next" section.
- Generic filler about randomness.
- Unverified claims about the original artist's intent.
- Long source-code dumps.
- References to Expert mode, Explore mode, Expert panels, Explore panels, UI
  controls, sidebars, or app workflow.

Required structure:

# <Algorithm Name>

## BLUF

Start with 1-2 short paragraphs explaining the core idea of the algorithm.

Then list the generation pipeline as ordered steps, from traits/params through
final rendering.

## The Core Idea

Explain the central generative concept. Use plain language, but be technically
specific.

Examples:
- "This algorithm treats the image as a packed set of growing paths."
- "This algorithm builds a 3D boolean volume, then colors exposed structure."
- "This algorithm traces streamlines through a vector field."

Include a short pseudo-code or code fragment only if it clarifies a clever or
important mechanism.

## Trait And Parameter Flow

Explain how traits, parameters, variables, and arguments map into the algorithm.
Use implementation concepts, not UI concepts.

Include a table:

| Trait / Parameter Area | Domain | Role |
| --- | --- | --- |
| ... | ... | ... |

Use the algorithm's real trait names, parameter names, variable names, and domain
names. Do not mention whether those values are edited through a particular UI
mode or panel.

## Randomness In Brief

Keep this short. Explain only what matters for this algorithm.

Mention:
- Which domains have independent seeds or random streams.
- Which changes should not perturb unrelated parts of the image.
- Any intentional coupling, if present.

Prefer a compact table:

| Change | Preserved |
| --- | --- |
| Palette | Geometry, layout, ... |
| Material | Structure, ... |

## 1. <First Major Generation Step>

Explain the first meaningful construction step in detail.

Use concrete implementation terms:
- data structures
- coordinate spaces
- geometric primitives
- fields/noise/SDFs/paths/voxels/particles/etc.
- important thresholds or tests
- why this step matters visually

## 2. <Next Major Generation Step>

Continue through the pipeline in actual execution order.

Each section should explain:
- What the step receives.
- What transformation it performs.
- What it outputs.
- Why it matters visually.

Use tables where they clarify variants, modes, traits, or algorithms.

## Additional Step Sections

Add as many numbered sections as needed. Typical sections might be:

- Layout / Structure
- Shape Generation
- Field Construction
- Path Tracing
- Collision / Packing
- Color Assignment
- Material Pass
- Texture / Raster Effects
- Rendering / Export

Do not force these names. Use names that match the algorithm.

## Rendering The Scene

Explain how the final scene is rendered.

Include:
- Canvas/SVG/WebGL/p5 details where relevant.
- Whether generation is precomputed as an IR.
- What gets drawn first, next, and last.
- Export constraints or intentional limitations.

Include a table if there is a scene/render IR:

| Scene field | Meaning |
| --- | --- |
| ... | ... |

## Why This Algorithm Holds Together

End with a concise synthesis.

Explain why the parts produce a coherent visual family rather than unrelated
effects.

Use a table if helpful:

| Process | Visual language |
| --- | --- |
| ... | ... |

Style requirements:
- Markdown only.
- Use a sans-serif friendly reading structure: short paragraphs, clear headings,
  tables.
- Prefer concrete mechanism over vague visual adjectives.
- Include short code snippets only when they explain an important generative
  trick.
- Avoid nested bullet lists.
- Avoid promotional language.
- Do not include "What To Try Next."
- Make the document useful both to humans and AI agents.
- If you are unsure about a detail, inspect the implementation instead of
  guessing.
```
