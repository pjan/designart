import { describe, expect, it } from 'vitest';
import {
  SpatialHash,
  applyIntegrationModifiers,
  buildField,
  buildLayeredFn,
  createDefaultLayer,
  createSeeds,
  generateStreamlines,
  traceStreamline,
} from '../../src/lib/flowfield/index.ts';
import {
  buildImportanceMap,
  placeStreamlines,
} from '../../src/lib/flowfield/placement/index.ts';

describe('flowfield public API', () => {
  it('exports the stable root barrel surface', () => {
    expect(typeof createDefaultLayer).toBe('function');
    expect(typeof buildLayeredFn).toBe('function');
    expect(typeof buildField).toBe('function');
    expect(typeof applyIntegrationModifiers).toBe('function');
    expect(typeof traceStreamline).toBe('function');
    expect(typeof generateStreamlines).toBe('function');
    expect(typeof SpatialHash).toBe('function');
  });

  it('exports the advanced placement barrel surface', () => {
    expect(typeof createSeeds).toBe('function');
    expect(typeof buildImportanceMap).toBe('function');
    expect(typeof placeStreamlines).toBe('function');
  });
});
