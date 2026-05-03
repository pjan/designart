import { describe, expect, it } from 'vitest';
import {
  clamp,
  clamp01,
  clamp255,
  clampInt,
  fract,
  mod,
  saturate,
  step,
  wrap,
  wrap01,
} from '../../src/lib/math';

describe('math range helpers', () => {
  it('clamps values with normal and reversed bounds', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(12, 0, 10)).toBe(10);
    expect(clamp(-1, 10, 0)).toBe(0);
    expect(clamp(12, 10, 0)).toBe(10);
  });

  it('clamps normalized values through clamp01 and saturate', () => {
    expect(clamp01(-0.2)).toBe(0);
    expect(clamp01(0.4)).toBe(0.4);
    expect(clamp01(1.2)).toBe(1);
    expect(saturate(-0.2)).toBe(0);
    expect(saturate(1.2)).toBe(1);
  });

  it('clamps and rounds integer helpers', () => {
    expect(clampInt(0.49, 0, 10)).toBe(0);
    expect(clampInt(0.5, 0, 10)).toBe(1);
    expect(clampInt(12.4, 10, 0)).toBe(10);
    expect(clamp255(-1)).toBe(0);
    expect(clamp255(128.5)).toBe(129);
    expect(clamp255(300)).toBe(255);
  });

  it('computes positive fractional parts', () => {
    expect(fract(2.25)).toBeCloseTo(0.25);
    expect(fract(-2.25)).toBeCloseTo(0.75);
  });

  it('uses Euclidean modulo and half-open wrapping', () => {
    expect(mod(-1, 5)).toBe(4);
    expect(mod(6, 5)).toBe(1);
    expect(Number.isNaN(mod(1, 0))).toBe(true);
    expect(wrap(12, 0, 10)).toBe(2);
    expect(wrap(-1, 0, 10)).toBe(9);
    expect(wrap(4, 2, 2)).toBe(2);
    expect(wrap01(1.25)).toBeCloseTo(0.25);
  });

  it('implements GLSL-style step boundaries', () => {
    expect(step(0.5, 0.49)).toBe(0);
    expect(step(0.5, 0.5)).toBe(1);
    expect(step(0.5, 0.51)).toBe(1);
  });
});
