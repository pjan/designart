import { describe, expect, it } from 'vitest';
import {
  createModuleLabParams,
  type ModuleLabRasterfxMode,
} from '../../../src/lib/algorithms/module-lab/params.ts';
import { buildRasterfxScene } from '../../../src/lib/algorithms/module-lab/scenes/rasterfx-scene.ts';

describe('module-lab rasterfx scene', () => {
  it.each<ModuleLabRasterfxMode>([
    'displacement',
    'rgbSplit',
    'feedback',
    'pixelSort',
    'pixelate',
    'posterize',
    'blur',
    'morphology',
    'voronoi',
    'analysis',
  ])('builds deterministic rasterfx scene for %s', (mode) => {
    const params = createModuleLabParams();
    params.scene = 'rasterfx';
    params.canvasWidth = 80;
    params.canvasHeight = 64;
    params.rasterfx.mode = mode;

    const first = buildRasterfxScene(params);
    const second = buildRasterfxScene(params);

    expect(first.source.width).toBe(80);
    expect(first.source.height).toBe(64);
    expect(first.output.data.length).toBe(80 * 64 * 4);
    expect(first.stats[0]).toBe(`rasterfx: ${mode}`);
    expect(Array.from(first.output.data.slice(0, 40))).toEqual(Array.from(second.output.data.slice(0, 40)));
  });
});
