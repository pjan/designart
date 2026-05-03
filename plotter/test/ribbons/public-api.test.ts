import { describe, expect, it } from 'vitest';
import {
  buildRibbonChunks,
  buildRibbonEdges,
  buildRibbonGeometry,
  buildRibbonSpatialIndex,
  normalizeWidthProfile,
  sampleRibbonWidths,
  triangulateRibbon,
  widthAtT,
} from '../../src/lib/ribbons/index.ts';

describe('ribbons public API', () => {
  it('exports width profiles, geometry builders, chunking, triangulation, and indexing', () => {
    expect(typeof normalizeWidthProfile).toBe('function');
    expect(typeof sampleRibbonWidths).toBe('function');
    expect(typeof widthAtT).toBe('function');
    expect(typeof buildRibbonEdges).toBe('function');
    expect(typeof buildRibbonGeometry).toBe('function');
    expect(typeof buildRibbonChunks).toBe('function');
    expect(typeof triangulateRibbon).toBe('function');
    expect(typeof buildRibbonSpatialIndex).toBe('function');
  });
});
