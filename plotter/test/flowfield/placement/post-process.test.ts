import { describe, expect, it } from 'vitest';
import { applyPostProcess } from '../../../src/lib/flowfield/placement/post-process.ts';
import type { FieldSampler, Streamline } from '../../../src/lib/flowfield/streamline.ts';

const sampler: FieldSampler = { sample: () => ({ angle: 0, speed: 1 }) };
const traceConfig = {
  bounds: { x: 0, y: 0, width: 100, height: 100 },
  growthDir: 'forward' as const,
  stepSize: 10,
  maxLength: 10,
};

function line(id: number, x1: number, x2: number, length: number): Streamline {
  return {
    id,
    seed: { x: x1, y: 0 },
    points: [
      { x: x1, y: 0, angle: 0, speed: 1, distance: 0 },
      { x: x2, y: 0, angle: 0, speed: 1, distance: length, travelAngle: 0, stepSize: length },
    ],
    seedIndex: 0,
    length,
    termination: { forward: 'maxLength' },
  };
}

function line2d(id: number, points: Array<[number, number]>): Streamline {
  const streamlinePoints = points.map(([x, y], index) => ({
    x,
    y,
    angle: 0,
    speed: 1,
    distance: index,
  }));
  return {
    id,
    seed: { x: points[0]?.[0] ?? 0, y: points[0]?.[1] ?? 0 },
    points: streamlinePoints,
    seedIndex: 0,
    length: Math.max(0, points.length - 1),
    termination: { forward: 'maxLength' },
  };
}

describe('applyPostProcess', () => {
  it('trims short streamlines', () => {
    const result = applyPostProcess([line(0, 0, 5, 5), line(1, 0, 20, 20)], sampler, {
      steps: ['trimShort'],
      trimShortMinLength: 10,
    }, traceConfig);
    expect(result.map((item) => item.id)).toEqual([1]);
  });

  it('merges nearly abutting aligned streamlines', () => {
    const result = applyPostProcess([line(0, 0, 10, 10), line(1, 11, 20, 9)], sampler, {
      steps: ['mergeNearlyAbutting'],
      mergeAbutDistThreshold: 2,
    }, traceConfig);
    expect(result).toHaveLength(1);
    expect(result[0]?.points.length).toBe(3);
  });

  it('merges nearly abutting streamlines across all endpoint orientations', () => {
    const cases: Array<[Streamline, Streamline, Array<[number, number]>]> = [
      [line2d(0, [[0, 0], [10, 0]]), line2d(1, [[11, 0], [20, 0]]), [[0, 0], [10, 0], [20, 0]]],
      [line2d(0, [[10, 0], [20, 0]]), line2d(1, [[0, 0], [9, 0]]), [[0, 0], [9, 0], [20, 0]]],
      [line2d(0, [[10, 0], [20, 0]]), line2d(1, [[9, 0], [0, 0]]), [[0, 0], [9, 0], [20, 0]]],
      [line2d(0, [[0, 0], [10, 0]]), line2d(1, [[20, 0], [11, 0]]), [[0, 0], [10, 0], [20, 0]]],
    ];

    for (const [a, b, expected] of cases) {
      const result = applyPostProcess([a, b], sampler, {
        steps: ['mergeNearlyAbutting'],
        mergeAbutDistThreshold: 2,
        mergeAngleThreshold: Math.PI / 6,
      }, traceConfig);
      expect(result).toHaveLength(1);
      expect(result[0]?.points.map((point) => [point.x, point.y])).toEqual(expected);
    }
  });

  it('runs deterministic seed relaxation', () => {
    const result = applyPostProcess([line(0, 10, 20, 10), line(1, 11, 21, 10)], sampler, {
      steps: ['repulsionRelaxation'],
      relaxationIterations: 1,
      relaxationStrength: 1,
    }, traceConfig);
    expect(result).toHaveLength(2);
    expect(result[0]?.seed.x).not.toBe(10);
  });

  it('fills gaps with an additional placement pass', () => {
    const result = applyPostProcess([line(0, 0, 10, 10)], sampler, {
      steps: ['gapFill'],
      gapFillDSep: 30,
    }, {
      ...traceConfig,
      bounds: { x: 0, y: 0, width: 100, height: 40 },
      maxLength: 40,
    });
    expect(result.length).toBeGreaterThan(1);
  });

  it('caps gap-fill additions', () => {
    const result = applyPostProcess([], sampler, {
      steps: ['gapFill'],
      gapFillDSep: 20,
      gapFillMaxStreamlines: 2,
    }, {
      ...traceConfig,
      bounds: { x: 0, y: 0, width: 100, height: 100 },
      maxLength: 20,
    });
    expect(result).toHaveLength(2);
  });
});
