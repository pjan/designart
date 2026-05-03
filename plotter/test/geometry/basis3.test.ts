import { describe, expect, it } from 'vitest';
import { basis3FromForward, basis3FromNormal, basis3Normalize, vec3Dot, vec3Length } from '../../src/lib/geometry';

function expectOrthonormal(basis: ReturnType<typeof basis3FromNormal>) {
  expect(vec3Length(basis.right)).toBeCloseTo(1);
  expect(vec3Length(basis.up)).toBeCloseTo(1);
  expect(vec3Length(basis.forward)).toBeCloseTo(1);
  expect(vec3Dot(basis.right, basis.up)).toBeCloseTo(0);
  expect(vec3Dot(basis.right, basis.forward)).toBeCloseTo(0);
  expect(vec3Dot(basis.up, basis.forward)).toBeCloseTo(0);
}

describe('geometry basis3 helpers', () => {
  it('builds a stable orthonormal basis from world-axis normals', () => {
    expectOrthonormal(basis3FromNormal({ x: 0, y: 0, z: 1 }));
    expectOrthonormal(basis3FromNormal({ x: 0, y: 0, z: -1 }));
    expectOrthonormal(basis3FromNormal({ x: 1, y: 0, z: 0 }));
  });

  it('honors up hints when building from forward vectors', () => {
    const basis = basis3FromForward({ x: 0, y: 0, z: 1 }, { x: 0, y: 1, z: 0 });
    expectOrthonormal(basis);
    expect(basis.forward).toEqual({ x: 0, y: 0, z: 1 });
    expect(basis.up.y).toBeGreaterThan(0);
  });

  it('normalizes imperfect basis inputs', () => {
    const basis = basis3Normalize({
      right: { x: 2, y: 0, z: 0 },
      up: { x: 0.2, y: 3, z: 0 },
      forward: { x: 0, y: 0, z: 4 },
    });
    expectOrthonormal(basis);
  });
});
