import { describe, expect, it } from 'vitest';
import { dashRanges, dashedPolyline, simplifyPolyline, sliceByDistance, splitAtDistances } from '../../src/lib/paths';
import { expectPointClose, line } from './helpers';

describe('path segmentation', () => {
  it('slices by distance with interpolated endpoints and preserved vertices', () => {
    const sliced = sliceByDistance(line, { startDistance: 1, endDistance: 5 });
    expectPointClose(sliced[0]!, { x: 1, y: 0 });
    expect(sliced).toContainEqual({ x: 3, y: 0 });
    expectPointClose(sliced[sliced.length - 1]!, { x: 3, y: 2 });
  });

  it('splits and dashes paths with phase in design units', () => {
    expect(splitAtDistances(line, [3])).toHaveLength(2);
    expect(dashRanges(10, { on: 2, off: 2, phase: 1 })).toEqual([
      { startDistance: 0, endDistance: 1 },
      { startDistance: 3, endDistance: 5 },
      { startDistance: 7, endDistance: 9 },
    ]);
    expect(dashedPolyline(line, { on: 2, off: 2 })).toHaveLength(2);
  });

  it('simplifies with RDP and Visvalingam', () => {
    const noisy = [{ x: 0, y: 0 }, { x: 1, y: 0.01 }, { x: 2, y: 0 }, { x: 3, y: 3 }];
    expect(simplifyPolyline(noisy, { algorithm: 'rdp', tolerance: 0.1 }).length).toBeLessThan(noisy.length);
    expect(simplifyPolyline(noisy, { algorithm: 'visvalingam', tolerance: 0.1 }).length).toBeLessThan(noisy.length);
  });
});

