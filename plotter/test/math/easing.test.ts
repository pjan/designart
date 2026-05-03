import { describe, expect, it } from 'vitest';
import {
  easeByPower,
  easeInCirc,
  easeInCubic,
  easeInExpo,
  easeInSine,
  easeInOutCirc,
  easeInOutCubic,
  easeInOutExpo,
  easeInOutQuad,
  easeInOutSine,
  easeInQuad,
  easeOutCirc,
  easeOutCubic,
  easeOutExpo,
  easeOutQuad,
  easeOutSine,
  linear,
  sampleMathCurve,
  smootherstep,
  smoothstep,
  type MathCurveKind,
} from '../../src/lib/math';

const curves: Array<[MathCurveKind, (t: number) => number]> = [
  ['linear', linear],
  ['smoothstep', (t) => smoothstep(0, 1, t)],
  ['smootherstep', (t) => smootherstep(0, 1, t)],
  ['easeByPower', (t) => easeByPower(t, 2)],
  ['easeInSine', easeInSine],
  ['easeOutSine', easeOutSine],
  ['easeInOutSine', easeInOutSine],
  ['easeInQuad', easeInQuad],
  ['easeOutQuad', easeOutQuad],
  ['easeInOutQuad', easeInOutQuad],
  ['easeInCubic', easeInCubic],
  ['easeOutCubic', easeOutCubic],
  ['easeInOutCubic', easeInOutCubic],
  ['easeInExpo', easeInExpo],
  ['easeOutExpo', easeOutExpo],
  ['easeInOutExpo', easeInOutExpo],
  ['easeInCirc', easeInCirc],
  ['easeOutCirc', easeOutCirc],
  ['easeInOutCirc', easeInOutCirc],
];

describe('math easing helpers', () => {
  it.each(curves)('%s has exact normalized endpoints', (_name, fn) => {
    expect(fn(0)).toBe(0);
    expect(fn(1)).toBe(1);
  });

  it.each(curves)('%s is monotonic across sampled increments', (_name, fn) => {
    let previous = fn(0);
    for (let i = 1; i <= 32; i++) {
      const value = fn(i / 32);
      expect(value).toBeGreaterThanOrEqual(previous - 1e-12);
      previous = value;
    }
  });

  it('matches known midpoint values', () => {
    expect(linear(0.5)).toBe(0.5);
    expect(smoothstep(0, 1, 0.5)).toBe(0.5);
    expect(smootherstep(0, 1, 0.5)).toBe(0.5);
    expect(easeInOutSine(0.5)).toBeCloseTo(0.5);
    expect(easeInQuad(0.5)).toBe(0.25);
    expect(easeOutQuad(0.5)).toBe(0.75);
    expect(easeInOutCubic(0.5)).toBe(0.5);
  });

  it('uses degenerate smooth curves as a step function', () => {
    expect(smoothstep(2, 2, 1.99)).toBe(0);
    expect(smoothstep(2, 2, 2)).toBe(1);
    expect(smootherstep(2, 2, 1.99)).toBe(0);
    expect(smootherstep(2, 2, 2)).toBe(1);
  });

  it('guards expo boundaries exactly', () => {
    expect(easeInExpo(0)).toBe(0);
    expect(easeOutExpo(1)).toBe(1);
    expect(easeInOutExpo(0)).toBe(0);
    expect(easeInOutExpo(1)).toBe(1);
  });

  it('clamps circ inputs to avoid NaN drift', () => {
    expect(easeInCirc(0)).toBe(0);
    expect(easeInCirc(1)).toBe(1);
    expect(easeOutCirc(0)).toBe(0);
    expect(easeOutCirc(1)).toBe(1);
    expect(easeInOutCirc(-1e-12)).toBe(0);
    expect(easeInOutCirc(1 + 1e-12)).toBe(1);
    expect(Number.isNaN(easeInCirc(1 + 1e-12))).toBe(false);
  });

  it('evaluates compact power curves', () => {
    expect(easeByPower(0.5, 1)).toBe(0.5);
    expect(easeByPower(0.5, 2)).toBe(0.25);
    expect(easeByPower(0.5, 3)).toBe(0.125);
  });

  it('samples named curves deterministically', () => {
    const samples = sampleMathCurve('easeInOutSine', 5);
    expect(samples).toEqual([
      { t: 0, value: 0 },
      { t: 0.25, value: easeInOutSine(0.25) },
      { t: 0.5, value: easeInOutSine(0.5) },
      { t: 0.75, value: easeInOutSine(0.75) },
      { t: 1, value: 1 },
    ]);
  });
});
