import { describe, expect, it } from 'vitest';
import {
  computeCurvatures,
  computeNormals,
  computeTangents,
  detectCorners,
  frameAtDistance,
  inflectionPoints,
  meanTangent,
} from '../../src/lib/paths';
import { expectPointClose, line } from './helpers';

describe('path frames', () => {
  it('computes tangents and left-hand normals', () => {
    expectPointClose(computeTangents(line)[0]!, { x: 1, y: 0 });
    expectPointClose(computeNormals(line)[0]!, { x: -0, y: 1 });
    expectPointClose(frameAtDistance(line, 4).tangent, { x: 0, y: 1 });
  });

  it('computes signed curvature and corners', () => {
    const curvatures = computeCurvatures(line);
    expect(curvatures[1]).toBeGreaterThan(0);
    expect(detectCorners(line, Math.PI / 4)).toHaveLength(1);
  });

  it('detects inflections and mean tangent', () => {
    const s = [{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 0 }, { x: 3, y: 1 }, { x: 4, y: 0 }];
    expect(inflectionPoints(s).length).toBeGreaterThan(0);
    expectPointClose(meanTangent([{ x: 0, y: 0 }, { x: 10, y: 0 }]), { x: 1, y: 0 });
  });
});
