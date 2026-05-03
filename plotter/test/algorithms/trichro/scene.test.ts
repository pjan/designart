import { describe, expect, it } from 'vitest';
import { createTrichroParams } from '../../../src/lib/algorithms/trichro/params.ts';
import { generateScene } from '../../../src/lib/algorithms/trichro/scene.ts';

const SCENE_TEST_TIMEOUT_MS = 20_000;
const RUN_SLOW_TRICHRO = process.env.RUN_SLOW_TRICHRO === '1';

describe.skipIf(!RUN_SLOW_TRICHRO)('generateScene', () => {
  it('is deterministic for the same params', () => {
    const params = createTrichroParams();
    params.structure.seed = 13579;
    params.structure.gridCellSize = 74;

    const sceneA = generateScene(params);
    const sceneB = generateScene(params);

    expect(JSON.stringify(sceneA.groups)).toEqual(JSON.stringify(sceneB.groups));
    expect(sceneA.paletteState).toEqual(sceneB.paletteState);
  }, SCENE_TEST_TIMEOUT_MS);

  it('creates at least one polygon group', () => {
    const params = createTrichroParams();
    params.structure.seed = 24680;
    const scene = generateScene(params);
    expect(scene.groups.length).toBeGreaterThan(0);
    expect(scene.groups[0]!.polygons.length).toBeGreaterThan(0);
  }, SCENE_TEST_TIMEOUT_MS);

  it('reflects palette mode changes in the resolved palette state', () => {
    const params = createTrichroParams();
    params.palette.paletteMode = 'bw';
    const scene = generateScene(params);
    expect(scene.paletteState.mode).toBe('bw');
    expect(scene.paletteState.primaryVariant.every((color) => /^#([0-9a-f]{2})\1\1$/i.test(color))).toBe(
      true,
    );
  }, SCENE_TEST_TIMEOUT_MS);
});
