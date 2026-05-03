import { describe, expect, it } from 'vitest';
import * as paths from '../../src/lib/paths';

describe('paths public API', () => {
  it('exports the stable paths surface', () => {
    expect(typeof paths.polylineLength).toBe('function');
    expect(typeof paths.sampleAtDistance).toBe('function');
    expect(typeof paths.resampleBySpacing).toBe('function');
    expect(typeof paths.frameAtDistance).toBe('function');
    expect(typeof paths.smoothPolyline).toBe('function');
    expect(typeof paths.dashedPolyline).toBe('function');
    expect(typeof paths.fixedWidthEdges).toBe('function');
    expect(typeof paths.interpolatePaths).toBe('function');
    expect(typeof paths.hausdorffDistance).toBe('function');
  });
});

