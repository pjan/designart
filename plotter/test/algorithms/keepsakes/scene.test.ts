import { describe, expect, it } from 'vitest';
import {
  createKeepsakesParams,
  KEEPSAKES_ESSENCES,
  KEEPSAKES_RADIATIONS,
  KEEPSAKES_SHAPES,
} from '../../../src/lib/algorithms/keepsakes/params.ts';
import {
  generateScene,
  geometrySignature,
} from '../../../src/lib/algorithms/keepsakes/scene.ts';

function smallParams() {
  const params = createKeepsakesParams();
  params.structure.gridSize = 22;
  params.canvas.width = 400;
  params.canvas.height = 500;
  return params;
}

describe('generateScene', () => {
  it('is deterministic for identical params', () => {
    const params = smallParams();
    params.structure.seed = 123;
    params.condition.seed = 456;
    params.essence.seed = 789;
    params.residue.seed = 101112;
    params.material.seed = 131415;

    const a = generateScene(params);
    const b = generateScene(params);

    expect(a.cells).toEqual(b.cells);
    expect(a.residue).toEqual(b.residue);
  });

  it('changing palette does not alter geometry', () => {
    const a = smallParams();
    const b = smallParams();
    a.palette.activePaletteName = 'Serenity';
    b.palette.activePaletteName = 'Arrakis';

    expect(geometrySignature(generateScene(a))).toBe(
      geometrySignature(generateScene(b)),
    );
  });

  it('changing palette does not alter cells or residue placement', () => {
    const a = smallParams();
    const b = smallParams();
    a.palette.activePaletteName = 'Serenity';
    b.palette.activePaletteName = 'Arrakis';

    const sceneA = generateScene(a);
    const sceneB = generateScene(b);
    expect(sceneB.cells).toEqual(sceneA.cells);
    expect(sceneB.residue).toEqual(sceneA.residue);
  });

  it('changing residue does not alter merged cells', () => {
    const a = smallParams();
    const b = smallParams();
    a.residue.radiation = 'Directed';
    b.residue.radiation = 'Orbit';

    expect(generateScene(a).cells).toEqual(generateScene(b).cells);
  });

  it.each(['Orbit', 'Corona', 'Flare', 'Halo', 'Fallout', 'Radial'] as const)(
    'supports %s residue in expert mode',
    (radiation) => {
      const params = smallParams();
      params.residue.radiation = radiation;
      params.residue.enabled = true;
      params.residue.density = 'High';
      params.residue.intensity = 'High';

      const scene = generateScene(params);

      expect(scene.residue.length).toBeGreaterThan(0);
    },
  );

  it('emits Radial residue past the horizontal silhouette', () => {
    const params = smallParams();
    params.residue.radiation = 'Radial';
    params.residue.enabled = true;
    params.residue.density = 'High';
    params.residue.intensity = 'High';

    const scene = generateScene(params);
    const horizontalCellExtent = Math.max(
      ...scene.cells.flatMap((cell) => [
        Math.abs(cell.x) + cell.sizeX * 0.5,
        Math.abs(cell.z) + cell.sizeZ * 0.5,
      ]),
    );
    const horizontalResidueExtent = Math.max(
      ...scene.residue.map((mark) => Math.max(Math.abs(mark.x), Math.abs(mark.z))),
    );

    expect(horizontalResidueExtent).toBeGreaterThan(horizontalCellExtent);
  });

  it('changing material does not alter structure or color assignment', () => {
    const a = smallParams();
    const b = smallParams();
    b.material.seed = 999;
    b.material.strokeBlend = 0.1;

    const cellsA = generateScene(a).cells.map((cell) => ({
      x: cell.x,
      y: cell.y,
      z: cell.z,
      sizeY: cell.sizeY,
      colorIndex: cell.colorIndex,
    }));
    const cellsB = generateScene(b).cells.map((cell) => ({
      x: cell.x,
      y: cell.y,
      z: cell.z,
      sizeY: cell.sizeY,
      colorIndex: cell.colorIndex,
    }));

    expect(cellsA).toEqual(cellsB);
  });

  it('generates a rotatable USDC plate using the selected palette', () => {
    const params = smallParams();
    params.structure.gridSize = 96;
    params.structure.shape = 'USDC Plate';
    params.structure.cameraRotateX = 35;
    params.structure.cameraRotateY = -35;
    params.structure.cameraRotateZ = 20;
    params.condition.mode = 'Solid';
    params.condition.excavationCount = 4;
    params.residue.enabled = false;
    params.palette.activePaletteName = 'Arrakis';

    const scene = generateScene(params);

    expect(scene.cells.length).toBeGreaterThan(0);
    expect(scene.rotation.x).toBeCloseTo((35 * Math.PI) / 180);
    expect(scene.rotation.y).toBeCloseTo((-35 * Math.PI) / 180);
    expect(scene.rotation.z).toBeCloseTo((20 * Math.PI) / 180);
    expect(scene.palette.name).toBe('Arrakis');
  });

  it('enforces a minimum grid size for USDC Plate', () => {
    const params = smallParams();
    params.structure.gridSize = 64;
    params.structure.shape = 'USDC Plate';
    params.condition.mode = 'Solid';
    params.residue.enabled = false;

    const scene = generateScene(params);

    expect(scene.cells.length).toBeGreaterThan(0);
  });

  it('drawFromZPlane produces a deterministic, non-empty scene', () => {
    const params = smallParams();
    params.structure.seed = 42;
    params.structure.drawFromZPlane = true;
    params.condition.mode = 'Solid';
    params.condition.excavationCount = 0;
    params.residue.enabled = false;

    const a = generateScene(params);
    const b = generateScene(params);

    expect(a.cells.length).toBeGreaterThan(0);
    expect(geometrySignature(a)).toBe(geometrySignature(b));
  });

  it('drawFromZPlane and default mode produce different cell orderings for same seed', () => {
    const params = smallParams();
    params.structure.seed = 42;
    params.condition.mode = 'Solid';
    params.condition.excavationCount = 0;
    params.residue.enabled = false;

    const zPlane = { ...params, structure: { ...params.structure, drawFromZPlane: true } };
    const normal = { ...params, structure: { ...params.structure, drawFromZPlane: false } };

    expect(geometrySignature(generateScene(zPlane))).not.toBe(
      geometrySignature(generateScene(normal)),
    );
  });

  it.each(KEEPSAKES_SHAPES)('generates a valid scene for shape %s', (shape) => {
    const params = smallParams();
    params.structure.shape = shape;
    if (shape === 'USDC Plate') params.structure.gridSize = 96;
    params.condition.mode = 'Solid';
    params.condition.excavationCount = 0;
    params.residue.enabled = false;

    const a = generateScene(params);
    const b = generateScene(params);

    expect(a.cells.length).toBeGreaterThan(0);
    expect(geometrySignature(a)).toBe(geometrySignature(b));
    expect(a.cells.every((c) => Number.isFinite(c.x) && Number.isFinite(c.y) && Number.isFinite(c.z))).toBe(true);
  });

  it.each(KEEPSAKES_ESSENCES)('generates a valid scene for essence style %s', (style) => {
    const params = smallParams();
    params.essence.style = style;
    params.condition.mode = 'Solid';
    params.condition.excavationCount = 0;
    params.residue.enabled = false;

    const scene = generateScene(params);

    expect(scene.cells.length).toBeGreaterThan(0);
    expect(scene.cells.every((c) => Number.isFinite(c.x) && Number.isFinite(c.y) && Number.isFinite(c.z))).toBe(true);
  });

  it.each(KEEPSAKES_RADIATIONS)('generates valid residue for radiation mode %s', (radiation) => {
    const params = smallParams();
    params.residue.radiation = radiation;
    params.residue.enabled = true;
    params.residue.density = 'High';
    params.residue.intensity = 'High';
    params.condition.mode = 'Solid';
    params.condition.excavationCount = 0;

    const scene = generateScene(params);

    expect(Array.isArray(scene.residue)).toBe(true);
    expect(scene.residue.every((m) => Number.isFinite(m.x) && Number.isFinite(m.y) && Number.isFinite(m.z))).toBe(true);
  });
});
