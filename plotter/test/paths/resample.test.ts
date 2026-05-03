import { describe, expect, it } from 'vitest';
import { resampleByCount, resampleBySpacing } from '../../src/lib/paths';
import { expectPointClose, line } from './helpers';

describe('path resampling', () => {
  it('resamples by spacing across segment boundaries', () => {
    const points = resampleBySpacing(line, { spacing: 2, includeEnd: true });
    expect(points).toHaveLength(5);
    expectPointClose(points[2]!, { x: 3, y: 1 });
    expectPointClose(points[4]!, { x: 3, y: 4 });
  });

  it('resamples by count including endpoints', () => {
    const points = resampleByCount(line, { count: 3 });
    expectPointClose(points[0]!, { x: 0, y: 0 });
    expectPointClose(points[1]!, { x: 3, y: 0.5 });
    expectPointClose(points[2]!, { x: 3, y: 4 });
  });

  it('rejects invalid count and spacing', () => {
    expect(() => resampleBySpacing(line, { spacing: 0 })).toThrow(/spacing/i);
    expect(() => resampleByCount(line, { count: -1 })).toThrow(/count/i);
  });
});

