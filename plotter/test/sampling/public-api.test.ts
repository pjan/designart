import { describe, expect, it } from 'vitest';
import * as sampling from '../../src/lib/sampling';

describe('sampling public API', () => {
  it('exports core sampling functions', () => {
    expect(typeof sampling.randomPointInRect).toBe('function');
    expect(typeof sampling.haltonPoints).toBe('function');
    expect(typeof sampling.r2Points).toBe('function');
    expect(typeof sampling.jitteredR2Points).toBe('function');
    expect(typeof sampling.gridPoints).toBe('function');
    expect(typeof sampling.weightedRejectionPoints).toBe('function');
    expect(typeof sampling.concentricRingPoints).toBe('function');
    expect(typeof sampling.equalAreaRadii).toBe('function');
    expect(typeof sampling.polarGridPoints).toBe('function');
    expect(typeof sampling.spiralPoints).toBe('function');
    expect(typeof sampling.latticePoints).toBe('function');
    expect(typeof sampling.sampleRasterMask).toBe('function');
    expect(typeof sampling.poissonDiskPoints).toBe('function');
    expect(typeof sampling.bestCandidatePoints).toBe('function');
    expect(typeof sampling.polylinePoints).toBe('function');
    expect(typeof sampling.contourPoints).toBe('function');
    expect(typeof sampling.voronoiDiagram).toBe('function');
    expect(typeof sampling.voronoiCells).toBe('function');
    expect(typeof sampling.lloydRelaxation).toBe('function');
    expect(typeof sampling.PointProximityHash).toBe('function');
  });
});
