import { describe, expect, it } from 'vitest';
import {
  vec3,
  vec3Add,
  vec3AngleBetween,
  vec3ClampLength,
  vec3Clone,
  vec3Cross,
  vec3Dist,
  vec3DistSq,
  vec3Dot,
  vec3Equals,
  vec3Length,
  vec3LengthSq,
  vec3Lerp,
  vec3Negate,
  vec3Normalize,
  vec3Project,
  vec3Reflect,
  vec3Reject,
  vec3RotateAroundAxis,
  vec3Scale,
  vec3SetLength,
  vec3Sub,
} from '../../src/lib/geometry';

describe('geometry vec3 helpers', () => {
  it('constructs, clones, and never mutates inputs', () => {
    const a = { x: 2, y: 3, z: 4 };
    const b = { x: -4, y: 5, z: -6 };
    const clone = vec3Clone(a);

    expect(vec3(1, 2, 3)).toEqual({ x: 1, y: 2, z: 3 });
    expect(clone).toEqual(a);
    expect(clone).not.toBe(a);

    vec3Add(a, b);
    vec3Sub(a, b);
    vec3Scale(a, 3);
    vec3Lerp(a, b, 0.25);

    expect(a).toEqual({ x: 2, y: 3, z: 4 });
    expect(b).toEqual({ x: -4, y: 5, z: -6 });
  });

  it('performs core arithmetic', () => {
    expect(vec3Add({ x: 2, y: 3, z: 4 }, { x: -4, y: 5, z: -6 })).toEqual({ x: -2, y: 8, z: -2 });
    expect(vec3Sub({ x: 2, y: 3, z: 4 }, { x: -4, y: 5, z: -6 })).toEqual({ x: 6, y: -2, z: 10 });
    expect(vec3Scale({ x: 2, y: -3, z: 4 }, 4)).toEqual({ x: 8, y: -12, z: 16 });
    expect(vec3Negate({ x: 2, y: -3, z: 4 })).toEqual({ x: -2, y: 3, z: -4 });
    expect(vec3Lerp({ x: 0, y: 10, z: 20 }, { x: 10, y: 20, z: 40 }, 0.25)).toEqual({ x: 2.5, y: 12.5, z: 25 });
  });

  it('computes length, distance, and products', () => {
    expect(vec3Length({ x: 2, y: 3, z: 6 })).toBe(7);
    expect(vec3LengthSq({ x: 2, y: 3, z: 6 })).toBe(49);
    expect(vec3Dist({ x: 1, y: 2, z: 3 }, { x: 3, y: 6, z: 9 })).toBeCloseTo(Math.sqrt(56));
    expect(vec3DistSq({ x: 1, y: 2, z: 3 }, { x: 3, y: 6, z: 9 })).toBe(56);
    expect(vec3Dot({ x: 1, y: 2, z: 3 }, { x: 4, y: 5, z: 6 })).toBe(32);
    expect(vec3Cross({ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 })).toEqual({ x: 0, y: 0, z: 1 });
  });

  it('normalizes, sets length, projects, rejects, and reflects', () => {
    expect(vec3Normalize({ x: 2, y: 0, z: 0 })).toEqual({ x: 1, y: 0, z: 0 });
    expect(vec3Normalize({ x: 0, y: 0, z: 0 })).toEqual({ x: 0, y: 0, z: 0 });
    expect(vec3SetLength({ x: 2, y: 0, z: 0 }, 5)).toEqual({ x: 5, y: 0, z: 0 });
    expect(vec3SetLength({ x: 0, y: 0, z: 0 }, 5)).toEqual({ x: 0, y: 0, z: 0 });

    expect(vec3Project({ x: 3, y: 4, z: 5 }, { x: 1, y: 0, z: 0 })).toEqual({ x: 3, y: 0, z: 0 });
    expect(vec3Project({ x: 3, y: 4, z: 5 }, { x: 0, y: 0, z: 0 })).toEqual({ x: 0, y: 0, z: 0 });
    expect(vec3Reject({ x: 3, y: 4, z: 5 }, { x: 1, y: 0, z: 0 })).toEqual({ x: 0, y: 4, z: 5 });
    expect(vec3Reflect({ x: 1, y: -1, z: 2 }, { x: 0, y: 2, z: 0 })).toEqual({ x: 1, y: 1, z: 2 });
  });

  it('computes angles, clamps length, rotates around axes, and compares with epsilon', () => {
    expect(vec3AngleBetween({ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 })).toBeCloseTo(Math.PI / 2);
    expect(Number.isNaN(vec3AngleBetween({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }))).toBe(true);

    const clamped = vec3ClampLength({ x: 2, y: 0, z: 0 }, 1);
    expect(clamped).toEqual({ x: 1, y: 0, z: 0 });
    expect(vec3ClampLength({ x: 2, y: 0, z: 0 }, -1)).toEqual({ x: 0, y: 0, z: 0 });

    const rotated = vec3RotateAroundAxis({ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }, Math.PI / 2);
    expect(rotated.x).toBeCloseTo(0);
    expect(rotated.y).toBeCloseTo(1);
    expect(rotated.z).toBeCloseTo(0);
    expect(vec3RotateAroundAxis({ x: 1, y: 2, z: 3 }, { x: 0, y: 0, z: 0 }, 1)).toEqual({ x: 1, y: 2, z: 3 });

    expect(vec3Equals({ x: 1, y: 1, z: 1 }, { x: 1 + 1e-8, y: 1 - 1e-8, z: 1 }, 1e-7)).toBe(true);
  });
});
