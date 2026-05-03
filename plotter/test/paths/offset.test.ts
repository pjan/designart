import { describe, expect, it } from 'vitest';
import { fixedWidthEdges, offsetPolyline } from '../../src/lib/paths';
import { expectPointClose } from './helpers';

describe('path offsets', () => {
  it('offsets left and right by vertex normals', () => {
    const line = [{ x: 0, y: 0 }, { x: 10, y: 0 }];
    expectPointClose(offsetPolyline(line, { distance: 2 })[0]!, { x: 0, y: 2 });
    expectPointClose(offsetPolyline(line, { distance: 2, side: 'right' })[0]!, { x: 0, y: -2 });
  });

  it('builds fixed width edges and passes normalized arc-length t to offsetFn', () => {
    const seen: number[] = [];
    const edges = fixedWidthEdges([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 20, y: 0 }], 2, {
      offsetFn: (_point, _index, t) => {
        seen.push(t);
        return t;
      },
    });
    expect(seen).toEqual([0, 0.5, 1]);
    expectPointClose(edges.leftEdge[2]!, { x: 20, y: 3 });
    expectPointClose(edges.rightEdge[2]!, { x: 20, y: -3 });
  });

  it('throws for unsupported join types', () => {
    expect(() => offsetPolyline([{ x: 0, y: 0 }, { x: 1, y: 0 }], { distance: 1, joinType: 'round' }))
      .toThrow(/miter/i);
  });
});

