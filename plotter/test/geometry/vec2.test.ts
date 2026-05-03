import { describe, expect, it } from 'vitest';
import {
  vec2,
  vec2Add,
  vec2Angle,
  vec2AngleBetween,
  vec2Clamp,
  vec2ClampLength,
  vec2Clone,
  vec2Cross,
  vec2Dist,
  vec2DistSq,
  vec2Dot,
  vec2Equals,
  vec2FromAngle,
  vec2Length,
  vec2LengthSq,
  vec2Lerp,
  vec2Negate,
  vec2Normalize,
  vec2Perpendicular,
  vec2Project,
  vec2Reflect,
  vec2Rotate,
  vec2Scale,
  vec2Sub,
} from '../../src/lib/geometry';

describe('geometry vec2 helpers', () => {
  it('constructs, clones, and never mutates inputs', () => {
    const a = { x: 2, y: 3 };
    const b = { x: -4, y: 5 };
    const clone = vec2Clone(a);

    expect(vec2(1, 2)).toEqual({ x: 1, y: 2 });
    expect(clone).toEqual(a);
    expect(clone).not.toBe(a);

    vec2Add(a, b);
    vec2Sub(a, b);
    vec2Scale(a, 3);
    vec2Lerp(a, b, 0.25);

    expect(a).toEqual({ x: 2, y: 3 });
    expect(b).toEqual({ x: -4, y: 5 });
  });

  it('performs core arithmetic', () => {
    expect(vec2Add({ x: 2, y: 3 }, { x: -4, y: 5 })).toEqual({ x: -2, y: 8 });
    expect(vec2Sub({ x: 2, y: 3 }, { x: -4, y: 5 })).toEqual({ x: 6, y: -2 });
    expect(vec2Scale({ x: 2, y: -3 }, 4)).toEqual({ x: 8, y: -12 });
    expect(vec2Negate({ x: 2, y: -3 })).toEqual({ x: -2, y: 3 });
    expect(vec2Lerp({ x: 0, y: 10 }, { x: 10, y: 20 }, 0.25)).toEqual({ x: 2.5, y: 12.5 });
    expect(vec2Lerp({ x: 0, y: 10 }, { x: 10, y: 20 }, 2)).toEqual({ x: 20, y: 30 });
  });

  it('computes length, distance, products, and orientation', () => {
    expect(vec2Length({ x: 3, y: 4 })).toBe(5);
    expect(vec2LengthSq({ x: 3, y: 4 })).toBe(25);
    expect(vec2Dist({ x: 1, y: 2 }, { x: 4, y: 6 })).toBe(5);
    expect(vec2DistSq({ x: 1, y: 2 }, { x: 4, y: 6 })).toBe(25);
    expect(vec2Dot({ x: 1, y: 2 }, { x: 3, y: 4 })).toBe(11);
    expect(vec2Cross({ x: 1, y: 0 }, { x: 0, y: 1 })).toBe(1);
    expect(vec2Angle({ x: 0, y: 1 })).toBeCloseTo(Math.PI / 2);
    expect(vec2Angle({ x: 0, y: 0 })).toBe(0);
    expect(vec2FromAngle(Math.PI / 2, 2).x).toBeCloseTo(0);
    expect(vec2FromAngle(Math.PI / 2, 2).y).toBeCloseTo(2);
  });

  it('computes angle between vectors and reports zero-vector input as undefined', () => {
    expect(vec2AngleBetween({ x: 1, y: 0 }, { x: 2, y: 0 })).toBeCloseTo(0);
    expect(vec2AngleBetween({ x: 1, y: 0 }, { x: 0, y: 1 })).toBeCloseTo(Math.PI / 2);
    expect(vec2AngleBetween({ x: 1, y: 0 }, { x: -1, y: 0 })).toBeCloseTo(Math.PI);
    expect(Number.isNaN(vec2AngleBetween({ x: 0, y: 0 }, { x: 1, y: 0 }))).toBe(true);
  });

  it('normalizes, rotates, and builds perpendiculars', () => {
    expect(vec2Normalize({ x: 3, y: 4 })).toEqual({ x: 0.6, y: 0.8 });
    expect(vec2Normalize({ x: 0, y: 0 })).toEqual({ x: 0, y: 0 });

    const perpendicular = vec2Perpendicular({ x: 2, y: 3 });
    expect(perpendicular).toEqual({ x: -3, y: 2 });
    expect(vec2Dot({ x: 2, y: 3 }, perpendicular)).toBe(0);

    expect(vec2Rotate({ x: 1, y: 0 }, Math.PI / 2).x).toBeCloseTo(0);
    expect(vec2Rotate({ x: 1, y: 0 }, Math.PI / 2).y).toBeCloseTo(1);
    expect(vec2Rotate({ x: 2, y: 1 }, Math.PI / 2, { x: 1, y: 1 }).x).toBeCloseTo(1);
    expect(vec2Rotate({ x: 2, y: 1 }, Math.PI / 2, { x: 1, y: 1 }).y).toBeCloseTo(2);
  });

  it('projects and reflects with explicit zero-vector behavior', () => {
    expect(vec2Project({ x: 3, y: 4 }, { x: 1, y: 0 })).toEqual({ x: 3, y: 0 });
    expect(vec2Project({ x: 3, y: 4 }, { x: 0, y: 0 })).toEqual({ x: 0, y: 0 });

    expect(vec2Reflect({ x: 1, y: -1 }, { x: 0, y: 1 })).toEqual({ x: 1, y: 1 });
    expect(vec2Reflect({ x: 1, y: -1 }, { x: 0, y: 2 })).toEqual({ x: 1, y: 1 });

    const original = { x: 1, y: -1 };
    const reflected = vec2Reflect(original, { x: 0, y: 0 });
    expect(reflected).toEqual(original);
    expect(reflected).not.toBe(original);
  });

  it('clamps components, length, and equality with documented edge cases', () => {
    expect(vec2Clamp({ x: -2, y: 12 }, { x: 0, y: 10 }, { x: 10, y: 0 })).toEqual({ x: 0, y: 10 });
    expect(vec2ClampLength({ x: 3, y: 4 }, 10)).toEqual({ x: 3, y: 4 });
    const clamped = vec2ClampLength({ x: 3, y: 4 }, 2);
    expect(clamped.x).toBeCloseTo(1.2);
    expect(clamped.y).toBeCloseTo(1.6);
    expect(vec2ClampLength({ x: 3, y: 4 }, 0)).toEqual({ x: 0, y: 0 });
    expect(vec2ClampLength({ x: 3, y: 4 }, -1)).toEqual({ x: 0, y: 0 });
    expect(vec2ClampLength({ x: 0, y: 0 }, 2)).toEqual({ x: 0, y: 0 });
    expect(vec2Equals({ x: 1, y: 1 }, { x: 1 + 1e-8, y: 1 - 1e-8 }, 1e-7)).toBe(true);
    expect(vec2Equals({ x: 1, y: 1 }, { x: 1.01, y: 1 }, 1e-7)).toBe(false);
  });
});
