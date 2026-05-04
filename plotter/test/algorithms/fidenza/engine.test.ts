import { describe, expect, it } from 'vitest';
import { createFidenzaParams } from '../../../src/lib/algorithms/fidenza/params.ts';
import { createSketch } from '../../../src/lib/algorithms/fidenza/engine.ts';

describe('createSketch', () => {
  it('returns a SketchInstance with required methods', () => {
    // Worker is not available in jsdom — createSketch returns a rejected ready Promise.
    // We verify the interface shape, not the rendering outcome.
    const container = document.createElement('div');
    const params = createFidenzaParams();
    const instance = createSketch(container, params);

    expect(typeof instance.destroy).toBe('function');
    expect(typeof instance.exportSvg).toBe('function');
    // ready is optional on SketchInstance but createSketch always sets it
    expect(instance.ready).toBeDefined();

    // Suppress the unhandled rejection from the missing Worker.
    void instance.ready?.catch(() => undefined);
    instance.destroy();
  });
});
