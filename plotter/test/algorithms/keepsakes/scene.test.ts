import { describe, expect, it } from 'vitest';
import { createKeepsakesParams } from '../../../src/lib/algorithms/keepsakes/params.ts';
import { generateKeepsakesScene, geometrySignature } from '../../../src/lib/algorithms/keepsakes/scene.ts';

function smallParams() {
  const params = createKeepsakesParams();
  params.structure.gridSize = 22;
  params.canvas.width = 400;
  params.canvas.height = 500;
  return params;
}

describe('generateKeepsakesScene', () => {
  it('is deterministic for identical params', () => {
    const params = smallParams();
    params.structure.seed = 123;
    params.condition.seed = 456;
    params.essence.seed = 789;
    params.residue.seed = 101112;
    params.material.seed = 131415;

    const a = generateKeepsakesScene(params);
    const b = generateKeepsakesScene(params);

    expect(a.cells).toEqual(b.cells);
    expect(a.residue).toEqual(b.residue);
  });

  it('changing palette does not alter geometry', () => {
    const a = smallParams();
    const b = smallParams();
    a.palette.activePaletteName = 'Serenity';
    b.palette.activePaletteName = 'Arrakis';

    expect(geometrySignature(generateKeepsakesScene(a))).toBe(
      geometrySignature(generateKeepsakesScene(b)),
    );
  });

  it('changing palette does not alter cells or residue placement', () => {
    const a = smallParams();
    const b = smallParams();
    a.palette.activePaletteName = 'Serenity';
    b.palette.activePaletteName = 'Arrakis';

    const sceneA = generateKeepsakesScene(a);
    const sceneB = generateKeepsakesScene(b);
    expect(sceneB.cells).toEqual(sceneA.cells);
    expect(sceneB.residue).toEqual(sceneA.residue);
  });

  it('changing residue does not alter merged cells', () => {
    const a = smallParams();
    const b = smallParams();
    a.residue.radiation = 'Directed';
    b.residue.radiation = 'Erratic';

    expect(generateKeepsakesScene(a).cells).toEqual(generateKeepsakesScene(b).cells);
  });

  it('changing material does not alter structure or color assignment', () => {
    const a = smallParams();
    const b = smallParams();
    b.material.seed = 999;
    b.material.strokeBlend = 0.1;

    const cellsA = generateKeepsakesScene(a).cells.map((cell) => ({
      x: cell.x,
      y: cell.y,
      z: cell.z,
      sizeY: cell.sizeY,
      colorIndex: cell.colorIndex,
    }));
    const cellsB = generateKeepsakesScene(b).cells.map((cell) => ({
      x: cell.x,
      y: cell.y,
      z: cell.z,
      sizeY: cell.sizeY,
      colorIndex: cell.colorIndex,
    }));

    expect(cellsA).toEqual(cellsB);
  });

  it('generates an expert-only crystal shape', () => {
    const params = smallParams();
    params.structure.shape = 'Crystal';
    params.condition.mode = 'Solid';
    params.condition.excavationCount = 0;

    const scene = generateKeepsakesScene(params);

    expect(scene.cells.length).toBeGreaterThan(0);
    expect(scene.cells.length).toBeLessThan(params.structure.gridSize ** 3);
  });
});
