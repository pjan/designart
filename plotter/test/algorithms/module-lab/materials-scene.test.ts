import { describe, expect, it } from 'vitest';
import {
  createModuleLabParams,
  type ModuleLabMaterialMarkType,
  type ModuleLabMaterialMode,
} from '../../../src/lib/algorithms/module-lab/params.ts';
import { buildMaterialsScene } from '../../../src/lib/algorithms/module-lab/scenes/materials-scene.ts';

describe('module-lab materials scene', () => {
  it.each<ModuleLabMaterialMode>([
    'preset',
    'buffer',
    'grain',
    'filmGrain',
    'luminanceSpeckle',
    'mezzotint',
    'textureOverlay',
    'colorRamp',
    'canvasWeave',
    'vignette',
    'emboss',
    'bokashiGradient',
    'scanlines',
    'registrationOffset',
    'halftone',
    'dither',
    'glaze',
    'neighborWash',
    'masks',
    'marks',
    'assignment',
  ])('builds material scene data for mode %s', (mode) => {
    const params = createModuleLabParams();
    params.scene = 'materials';
    params.canvasWidth = 120;
    params.canvasHeight = 96;
    params.materials.mode = mode;
    params.materials.count = 48;

    const first = buildMaterialsScene(params);
    const second = buildMaterialsScene(params);

    expect(first.output.width).toBe(120);
    expect(first.output.height).toBe(96);
    expect(first.mask.values.length).toBe(120 * 96);
    expect(first.stats.length).toBeGreaterThan(3);
    expect(signature(first)).toEqual(signature(second));
  });

  it.each<ModuleLabMaterialMarkType>([
    'speckle',
    'microdot',
    'sparkle',
    'scratch',
    'streak',
    'ring',
    'particleTrail',
    'pigment',
  ])('exposes mark generator %s', (markType) => {
    const params = createModuleLabParams();
    params.scene = 'materials';
    params.canvasWidth = 140;
    params.canvasHeight = 100;
    params.materials.mode = 'marks';
    params.materials.markType = markType;
    params.materials.count = 64;

    const scene = buildMaterialsScene(params);

    expect(scene.marks.length).toBeGreaterThan(0);
  });
});

function signature(scene: ReturnType<typeof buildMaterialsScene>) {
  return {
    output: Array.from(scene.output.data.slice(0, 32)),
    mask: Array.from(scene.mask.values.slice(0, 8)).map((value) => Number(value.toFixed(4))),
    marks: scene.marks.slice(0, 5).map((mark) => mark.kind),
    assignments: scene.assignmentSamples.slice(0, 4).map((sample) => [
      sample.label,
      Number(sample.color[0].toFixed(4)),
      Number(sample.normalizedNoise.toFixed(4)),
    ]),
  };
}
