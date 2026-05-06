import { describe, expect, it } from 'vitest';
import { sceneToSvg } from '../../../src/lib/algorithms/monument/engine.ts';
import { decodeSeed, traitsToParams } from '../../../src/lib/algorithms/monument/explore-spec.ts';
import {
  generateTributePalette,
  MONUMENT_TRIBUTE_TITLES,
} from '../../../src/lib/algorithms/monument/palettes.ts';
import { createMonumentParams } from '../../../src/lib/algorithms/monument/params.ts';
import {
  convertToLines,
  generateMonumentScene,
} from '../../../src/lib/algorithms/monument/scene.ts';
import { createRandomStream } from '../../../src/lib/random/index.ts';

describe('generateMonumentScene', () => {
  it('deduplicates rectangle lines', () => {
    expect(convertToLines([
      { x: 0, y: 0, width: 1, height: 1 },
      { x: 1, y: 0, width: 1, height: 1 },
    ])).toEqual([
      { x1: 0, y1: 0, x2: 2, y2: 0 },
      { x1: 0, y1: 1, x2: 2, y2: 1 },
      { x1: 0, y1: 0, x2: 0, y2: 1 },
      { x1: 1, y1: 0, x2: 1, y2: 1 },
      { x1: 2, y1: 0, x2: 2, y2: 1 },
    ]);
  });

  it('is deterministic for identical params', () => {
    const params = createMonumentParams();
    params.structure.seed = 123;
    params.process.seed = 456;
    params.palette.seed = 789;
    params.colorPlacement.seed = 101112;
    params.outline.seed = 131415;
    params.surface.seed = 161718;

    expect(generateMonumentScene(params)).toEqual(generateMonumentScene(params));
  });

  it('changing tribute preserves geometry while allowing original palette length to affect paint placement', () => {
    const a = createMonumentParams();
    const b = createMonumentParams();
    a.palette.tributeTitle = 'Fidenza';
    b.palette.tributeTitle = 'Ringers';

    const sceneA = generateMonumentScene(a);
    const sceneB = generateMonumentScene(b);
    expect(sceneB.signatures.geometrySignature).toBe(sceneA.signatures.geometrySignature);
    expect(sceneB.signatures.paletteSignature).not.toBe(sceneA.signatures.paletteSignature);
  });

  it('changing color placement preserves geometry', () => {
    const a = createMonumentParams();
    const b = createMonumentParams();
    a.colorPlacement.mode = 'By size';
    b.colorPlacement.mode = 'Scattered';

    expect(generateMonumentScene(b).signatures.geometrySignature).toBe(
      generateMonumentScene(a).signatures.geometrySignature,
    );
  });

  it('changing surface preserves structure, palette, paint placement, and outline selection', () => {
    const a = createMonumentParams();
    const b = createMonumentParams();
    a.surface.surface = 'Light';
    a.surface.pencilDensityScale = 0.5;
    a.surface.outlineDensityScale = 0.5;
    b.surface.surface = 'Worked';
    b.surface.pencilDensityScale = 1.5;
    b.surface.outlineDensityScale = 1.5;

    const sceneA = generateMonumentScene(a);
    const sceneB = generateMonumentScene(b);
    expect(sceneB.signatures.geometrySignature).toBe(sceneA.signatures.geometrySignature);
    expect(sceneB.signatures.paletteSignature).toBe(sceneA.signatures.paletteSignature);
    expect(sceneB.signatures.paintPlacementSignature).toBe(sceneA.signatures.paintPlacementSignature);
    expect(sceneB.signatures.outlineSignature).toBe(sceneA.signatures.outlineSignature);
    expect(sceneB.signatures.materialSignature).not.toBe(sceneA.signatures.materialSignature);
  });

  it('keeps large rectangles unpainted', () => {
    const params = createMonumentParams();
    params.structure.construction = 'Merged';
    params.structure.rectangleCount = 12;
    params.colorPlacement.largeRectAreaThreshold = 40;
    const scene = generateMonumentScene(params);
    expect(scene.paint.every((rect) => rect.width * rect.height < 40)).toBe(true);
  });

  it('keeps paint strokes inside painted rectangles', () => {
    const params = createMonumentParams();
    const exploreParams = traitsToParams(decodeSeed(50310518));
    Object.assign(params.structure, exploreParams.structure);
    Object.assign(params.process, exploreParams.process);
    Object.assign(params.palette, exploreParams.palette);
    Object.assign(params.colorPlacement, exploreParams.colorPlacement);
    Object.assign(params.outline, exploreParams.outline);
    Object.assign(params.surface, exploreParams.surface);
    const scene = generateMonumentScene(params);

    for (const stroke of scene.material.paintStrokes) {
      const owner = scene.paint.find((rect) => {
        const minX = rect.x - 0.001;
        const maxX = rect.x + rect.width + 0.001;
        const minY = rect.y - 0.001;
        const maxY = rect.y + rect.height + 0.001;
        return (
          stroke.x1 >= minX &&
          stroke.x1 <= maxX &&
          stroke.x2 >= minX &&
          stroke.x2 <= maxX &&
          stroke.y1 >= minY &&
          stroke.y1 <= maxY &&
          stroke.y2 >= minY &&
          stroke.y2 <= maxY
        );
      });
      expect(owner, `expected stroke ${JSON.stringify(stroke)} to stay inside a painted rect`).toBeDefined();
    }
  });

  it('keeps paint strokes as subtle fill-color variants, not paper streaks', () => {
    const params = createMonumentParams();
    const exploreParams = traitsToParams(decodeSeed(110270908));
    Object.assign(params.structure, exploreParams.structure);
    Object.assign(params.process, exploreParams.process);
    Object.assign(params.palette, exploreParams.palette);
    Object.assign(params.colorPlacement, exploreParams.colorPlacement);
    Object.assign(params.outline, exploreParams.outline);
    Object.assign(params.surface, exploreParams.surface);
    const scene = generateMonumentScene(params);

    expect(scene.material.paintStrokes.length).toBeGreaterThan(0);
    expect(scene.material.paintStrokes.some((stroke) => stroke.color === scene.canvas.backgroundHex)).toBe(false);
    expect(scene.material.paintStrokes.every((stroke) => stroke.alpha === 1)).toBe(true);
  });

  it('uses rendered pixel length for material dot density', () => {
    const params = createMonumentParams();
    const scene = generateMonumentScene(params);
    const scaleX = params.canvas.width / scene.grid.width;
    const scaleY = params.canvas.height / scene.grid.height;
    const expectedPencilDots = scene.material.pencilStrokes.reduce((total, line) => {
      const pixelLength = Math.hypot((line.x2 - line.x1) * scaleX, (line.y2 - line.y1) * scaleY);
      return total + Math.floor(pixelLength * 0.8 * params.surface.pencilDensityScale);
    }, 0);
    const expectedOutlineDots = scene.material.outlineStrokes.reduce((total, line) => {
      const pixelLength = Math.hypot((line.x2 - line.x1) * scaleX, (line.y2 - line.y1) * scaleY);
      return total + Math.floor(pixelLength * 4 * params.surface.outlineDensityScale);
    }, 0);

    expect(scene.material.pencilDots).toHaveLength(expectedPencilDots);
    expect(scene.material.outlineDots).toHaveLength(expectedOutlineDots);
  });

  it('scales material dot density with canvas geometry', () => {
    const base = createMonumentParams();
    const enlarged = createMonumentParams();
    enlarged.canvas.width = base.canvas.width * 2;
    enlarged.canvas.height = base.canvas.height * 2;

    const baseScene = generateMonumentScene(base);
    const enlargedScene = generateMonumentScene(enlarged);

    expect(enlargedScene.signatures.geometrySignature).toBe(baseScene.signatures.geometrySignature);
    expect(enlargedScene.material.pencilDots.length).toBeGreaterThan(baseScene.material.pencilDots.length * 1.9);
    expect(enlargedScene.material.pencilDots.length).toBeLessThan(baseScene.material.pencilDots.length * 2.1);
    expect(enlargedScene.material.outlineDots.length).toBeGreaterThan(baseScene.material.outlineDots.length * 1.9);
    expect(enlargedScene.material.outlineDots.length).toBeLessThan(baseScene.material.outlineDots.length * 2.1);
  });

  it('stores material dot dimensions as canvas radii matching original p5 diameters', () => {
    const params = createMonumentParams();
    const scene = generateMonumentScene(params);
    const tu = 1 / 40;

    expect(scene.material.pencilDots.length).toBeGreaterThan(0);
    expect(scene.material.outlineDots.length).toBeGreaterThan(0);
    expect(scene.material.pencilDots.every((dot) => dot.rx >= 0.15 * tu && dot.rx <= 0.5 * tu)).toBe(true);
    expect(scene.material.pencilDots.every((dot) => dot.ry >= 0.15 * tu && dot.ry <= 0.5 * tu)).toBe(true);
    expect(scene.material.outlineDots.every((dot) => dot.rx >= 0.15 * tu && dot.rx <= 0.35 * tu)).toBe(true);
    expect(scene.material.outlineDots.every((dot) => dot.ry >= 0.15 * tu && dot.ry <= 0.35 * tu)).toBe(true);
  });

  it('uses the original two-pass tribute cap behavior and persists the capped palette', () => {
    const params = createMonumentParams();
    params.palette.tributeTitle = 'Chromie Squiggle';
    params.palette.paletteSize = 5;
    const scene = generateMonumentScene(params);
    expect(scene.tribute.rawHsb.length).toBeGreaterThan(0);
    expect(scene.tribute.rawHsb.length).toBeLessThanOrEqual(5);
    expect(scene.tribute.paintHex).toHaveLength(scene.tribute.rawHsb.length);
  });

  it('renders original tribute palettes that depend on hsbToRgb helpers', () => {
    const params = createMonumentParams();
    params.palette.tributeTitle = 'Memories of Digital Data';
    const scene = generateMonumentScene(params);
    expect(scene.tribute.rawHsb.length).toBeGreaterThan(0);
    expect(scene.tribute.paintHex).toHaveLength(scene.tribute.rawHsb.length);
  });

  it('can generate every original tribute palette in module scope', () => {
    for (const title of MONUMENT_TRIBUTE_TITLES) {
      const colors = generateTributePalette(title, createRandomStream(12345, `monument.${title}`));
      expect(colors.length, title).toBeGreaterThan(0);
    }
  });

  it('exports structural SVG by default and material details optionally', () => {
    const params = createMonumentParams();
    const scene = generateMonumentScene(params);
    const structural = sceneToSvg(scene, 'Structural');
    const material = sceneToSvg(scene, 'Material');
    expect(structural).toContain('<svg');
    expect(structural).toContain('<rect');
    expect(structural).toContain('<line');
    expect(structural).not.toContain('<ellipse');
    expect(material).toContain('<ellipse');
  });
});
