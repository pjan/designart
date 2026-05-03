import { describe, expect, it } from 'vitest';
import { buildArcLengthTable, pointAtT, sampleAtDistance, stampPositions } from '../../src/lib/paths';
import { expectPointClose, line } from './helpers';

describe('path sampling', () => {
  it('samples by distance and normalized t with clamping', () => {
    expectPointClose(sampleAtDistance(line, 4).point, { x: 3, y: 1 });
    expectPointClose(pointAtT(line, 1), { x: 3, y: 4 });
    expectPointClose(pointAtT(line, -1), { x: 0, y: 0 });
  });

  it('handles empty and single-point paths', () => {
    expect(sampleAtDistance([], 10).segmentIndex).toBe(-1);
    expect(sampleAtDistance([{ x: 2, y: 3 }], 10).point).toEqual({ x: 2, y: 3 });
  });

  it('returns frames for stamp positions with unit phase', () => {
    const table = buildArcLengthTable(line);
    const frames = stampPositions(table, { spacing: 2, phase: 1, includeStart: false, includeEnd: true });
    expect(frames.map((frame) => frame.distance)).toEqual([1, 3, 5, 7]);
    expectPointClose(frames[0]!.normal, { x: -0, y: 1 });
  });
});

