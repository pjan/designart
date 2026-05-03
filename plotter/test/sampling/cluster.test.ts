import { describe, expect, it } from 'vitest';
import { clusteredPoints } from '../../src/lib/sampling';
import { TestRng, bounds, expectInBounds } from './helpers';

describe('clusteredPoints', () => {
  it('creates deterministic clustered points around explicit centers', () => {
    const centers = [{ x: 25, y: 25 }, { x: 75, y: 75 }];
    const a = clusteredPoints({ bounds, count: 6, centers, clusterSize: 3, radius: 10 }, { rng: new TestRng(6) });
    const b = clusteredPoints({ bounds, count: 6, centers, clusterSize: 3, radius: 10 }, { rng: new TestRng(6) });
    expect(a).toEqual(b);
    expect(a).toHaveLength(6);
    a.forEach(expectInBounds);
  });
});

