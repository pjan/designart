import { describe, expect, it } from 'vitest';
import { SpatialHash } from '../../src/lib/flowfield/spatial-hash.ts';
import { aabbForSegment } from '../../src/lib/geometry';

describe('SpatialHash', () => {
  it('rejects invalid cell sizes', () => {
    expect(() => new SpatialHash<string>(0, 100, 100)).toThrow();
    expect(() => new SpatialHash<string>(Number.NaN, 100, 100)).toThrow();
  });

  it('indexes points and bboxes', () => {
    const hash = new SpatialHash<string>(10, 100, 100);
    hash.insertPoint('point', 12, 12);
    hash.insert('segment', aabbForSegment(40, 40, 65, 40));

    expect(hash.queryCandidates(12, 12, 2)).toContain('point');
    expect(hash.queryCandidates(50, 40, 10)).toContain('segment');
    expect(hash.queryCandidates(90, 90, 5)).toEqual([]);
  });

  it('deduplicates multi-cell bbox items and supports queryCandidatesInto', () => {
    const hash = new SpatialHash<string>(10, 100, 100);
    hash.insert('wide', { minX: 0, minY: 0, maxX: 35, maxY: 5 });
    const out = ['stale'];

    hash.queryCandidatesInto(15, 0, 30, out);

    expect(out).toEqual(['wide']);
  });

  it('exposes candidate-query methods', () => {
    const hash = new SpatialHash<string>(10, 100, 100);
    hash.insert('wide', { minX: 0, minY: 0, maxX: 35, maxY: 5 });
    const canonical: string[] = [];

    hash.queryCandidatesInto(15, 0, 30, canonical);

    expect(hash.queryCandidates(15, 0, 30)).toEqual(['wide']);
    expect(canonical).toEqual(['wide']);
    expect(hash.hasCandidate(15, 0, 30)).toBe(true);
  });

  it('clear removes entries and outside-domain coordinates still work', () => {
    const hash = new SpatialHash<string>(10, 100, 100);
    hash.insertPoint('outside', -20, -20);
    expect(hash.queryCandidates(-20, -20, 1)).toContain('outside');
    hash.clear();
    expect(hash.hasCandidate(-20, -20, 1)).toBe(false);
  });
});
