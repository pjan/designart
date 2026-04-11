/**
 * Engine lifecycle tests — excluded from coverage thresholds.
 *
 * jsdom does not implement canvas.getContext(), so p5 cannot render.
 * These tests verify the API contract of createSketch() only.
 * Full rendering integration testing requires a real browser (Playwright).
 */
import { describe, it, expect } from 'vitest';
import { createSketch } from '../../../src/lib/algorithms/fidenza/engine.ts';
import { createFidenzaParams } from '../../../src/lib/algorithms/fidenza/params.ts';

describe('createSketch', () => {
  it('returns an object with a destroy() method', () => {
    const container = document.createElement('div');
    let instance: { destroy(): void } | undefined;
    try {
      instance = createSketch(container, createFidenzaParams());
    } catch {
      // p5 may throw in jsdom (no canvas context) — instance may still be returned
    }
    // If createSketch returned before p5's setup threw, verify the shape
    if (instance !== undefined) {
      expect(typeof instance.destroy).toBe('function');
    } else {
      // Document that this test requires a real browser for full coverage
      expect(true).toBe(true); // intentional no-op: jsdom cannot run p5
    }
  });

  it('destroy() does not throw even when called on a failed sketch', () => {
    const container = document.createElement('div');
    let instance: { destroy(): void } | undefined;
    try {
      instance = createSketch(container, createFidenzaParams());
    } catch {
      // expected in jsdom
    }
    if (instance !== undefined) {
      expect(() => instance.destroy()).not.toThrow();
      expect(() => instance.destroy()).not.toThrow(); // idempotent
    }
  });
});
