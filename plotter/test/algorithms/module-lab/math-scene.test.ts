import { describe, expect, it } from 'vitest';
import {
  createModuleLabParams,
  type ModuleLabMathCurve,
} from '../../../src/lib/algorithms/module-lab/params.ts';
import { buildMathScene } from '../../../src/lib/algorithms/module-lab/scenes/math-scene.ts';

describe('module-lab math scene', () => {
  const curves: readonly ModuleLabMathCurve[] = [
    'linear',
    'smoothstep',
    'smootherstep',
    'easeByPower',
    'easeInSine',
    'easeOutSine',
    'easeInOutSine',
    'easeInQuad',
    'easeOutQuad',
    'easeInOutQuad',
    'easeInCubic',
    'easeOutCubic',
    'easeInOutCubic',
    'easeInExpo',
    'easeOutExpo',
    'easeInOutExpo',
    'easeInCirc',
    'easeOutCirc',
    'easeInOutCirc',
  ];

  it.each(curves)('builds finite scene data for %s', (curveKind) => {
    const params = createModuleLabParams();
    params.scene = 'math';
    params.math.curveKind = curveKind;
    params.math.sampleCount = 33;

    const scene = buildMathScene(params);

    expect(scene.curveKind).toBe(curveKind);
    expect(scene.samples).toHaveLength(33);
    expect(scene.samples.every((sample) => Number.isFinite(sample.t) && Number.isFinite(sample.value))).toBe(true);
    expect(scene.stats.length).toBeGreaterThan(0);
  });

  it('includes range and angle edge-case rows', () => {
    const params = createModuleLabParams();
    params.scene = 'math';
    params.math.rangeInput = 1.25;
    params.math.angleA = -0.25;
    params.math.angleB = Math.PI * 2 + 0.5;

    const scene = buildMathScene(params);

    expect(scene.rangeRows.some((row) => row.label === 'step(0.5, x)')).toBe(true);
    expect(scene.angleRows.some((row) => row.label === 'lerpAngle(a,b,0)')).toBe(true);
    expect(scene.angleRows.some((row) => row.label === 'lerpAngle(a,b,1)')).toBe(true);
  });
});
