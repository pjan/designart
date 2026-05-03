import { describe, expect, it } from 'vitest';
import { buildRibbonGeometry } from '../../src/lib/ribbons/geometry.ts';
import { capPoints } from '../../src/lib/ribbons/caps.ts';

describe('capPoints', () => {
  it('returns edge endpoints for butt caps', () => {
    const ribbon = buildRibbonGeometry(
      [{ x: 0, y: 0 }, { x: 10, y: 0 }],
      { width: { type: 'constant', width: 4 } },
    );
    const cap = capPoints(ribbon.leftEdge[0]!, ribbon.rightEdge[0]!, ribbon.frames[0]!, 'butt');
    expect(cap).toHaveLength(2);
    expect(cap[0]!.y).toBeCloseTo(2);
    expect(cap[1]!.y).toBeCloseTo(-2);
  });

  it('builds round cap points', () => {
    const ribbon = buildRibbonGeometry(
      [{ x: 0, y: 0 }, { x: 10, y: 0 }],
      { width: { type: 'constant', width: 4 } },
    );
    const cap = capPoints(ribbon.leftEdge[0]!, ribbon.rightEdge[0]!, ribbon.frames[0]!, 'round', {
      roundSegments: 4,
    });
    expect(cap).toHaveLength(5);
  });
});
