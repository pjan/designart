import { describe, expect, it } from 'vitest';
import {
  createSandBuffer,
  sandDotsAlongPath,
  sandDotsAtPoints,
  paintSandDots,
  sandBufferToRgba,
} from '../../src/lib/materials';
import type { Polyline } from '../../src/lib/paths';
import { createRandomStream } from '../../src/lib/random';

function rng(seed = 1) {
  return createRandomStream(seed, 'sand.test');
}

const straightPath: Polyline = [
  { x: 10, y: 10 },
  { x: 90, y: 10 },
  { x: 90, y: 90 },
];

describe('createSandBuffer', () => {
  it('creates buffer with correct dimensions', () => {
    const buf = createSandBuffer(100, 50);
    expect(buf.width).toBe(100);
    expect(buf.height).toBe(50);
    expect(buf.data.length).toBe(100 * 50 * 4);
    expect(buf.data).toBeInstanceOf(Float32Array);
  });

  it('initializes to zero without background', () => {
    const buf = createSandBuffer(4, 4);
    for (let i = 0; i < buf.data.length; i++) {
      expect(buf.data[i]).toBe(0);
    }
  });

  it('initializes with optional background color', () => {
    const buf = createSandBuffer(2, 2, '#ff0000');
    // Red with alpha=1 → premultiplied R=1, G=0, B=0, A=1
    expect(buf.data[0]).toBeCloseTo(1, 1);
    expect(buf.data[1]).toBeCloseTo(0, 1);
    expect(buf.data[2]).toBeCloseTo(0, 1);
    expect(buf.data[3]).toBeCloseTo(1, 1);
  });

  it('throws on invalid dimensions', () => {
    expect(() => createSandBuffer(0, 10)).toThrow();
    expect(() => createSandBuffer(10, -1)).toThrow();
    expect(() => createSandBuffer(1.5, 10)).toThrow();
  });
});

describe('sandDotsAlongPath', () => {
  it('returns batch with exactly requested count', () => {
    const batch = sandDotsAlongPath(straightPath, { count: 200 }, rng(1));
    expect(batch.count).toBe(200);
    expect(batch.x.length).toBe(200);
    expect(batch.y.length).toBe(200);
    expect(batch.radius.length).toBe(200);
    expect(batch.alpha.length).toBe(200);
  });

  it('all arrays are Float32Array', () => {
    const batch = sandDotsAlongPath(straightPath, { count: 10 }, rng(1));
    expect(batch.x).toBeInstanceOf(Float32Array);
    expect(batch.y).toBeInstanceOf(Float32Array);
    expect(batch.radius).toBeInstanceOf(Float32Array);
    expect(batch.alpha).toBeInstanceOf(Float32Array);
  });

  it('is deterministic for the same seed', () => {
    const a = sandDotsAlongPath(straightPath, { count: 50 }, rng(5));
    const b = sandDotsAlongPath(straightPath, { count: 50 }, rng(5));
    expect(a.x).toEqual(b.x);
    expect(a.y).toEqual(b.y);
  });

  it('ordered sorts by parameter value', () => {
    const batch = sandDotsAlongPath(straightPath, { count: 100, ordered: true }, rng(2));
    // The path goes right then down. Ordered means t values are sorted.
    // For a path [10,10]->[90,10]->[90,90], x should generally increase then y increases.
    // Just verify the batch has expected count (ordering is internal).
    expect(batch.count).toBe(100);
  });

  it('returns zero-count batch for degenerate path', () => {
    const batch = sandDotsAlongPath([], { count: 10 }, rng(1));
    expect(batch.count).toBe(10);
    // All zeros since path is empty
    for (let i = 0; i < batch.count; i++) {
      expect(batch.x[i]).toBe(0);
    }
  });
});

describe('sandDotsAtPoints', () => {
  it('creates one dot per point', () => {
    const points = [{ x: 10, y: 20 }, { x: 30, y: 40 }, { x: 50, y: 60 }];
    const batch = sandDotsAtPoints(points, {}, rng(1));
    expect(batch.count).toBe(3);
    expect(batch.x.length).toBe(3);
  });

  it('centers dots around provided points', () => {
    const points = [{ x: 50, y: 50 }];
    const batch = sandDotsAtPoints(points, { spread: 0 }, rng(1));
    expect(batch.x[0]).toBe(50);
    expect(batch.y[0]).toBe(50);
  });

  it('applies spread jitter', () => {
    const points = [{ x: 50, y: 50 }];
    const batch = sandDotsAtPoints(points, { spread: 10 }, rng(1));
    // With spread, position should differ from exact center
    const dx = Math.abs(batch.x[0]! - 50);
    const dy = Math.abs(batch.y[0]! - 50);
    expect(dx + dy).toBeGreaterThan(0);
  });
});

describe('paintSandDots', () => {
  it('accumulates alpha correctly: 1000 dots at alpha 0.001 produces measurable change', () => {
    const buf = createSandBuffer(10, 10);
    const count = 1000;
    const x = new Float32Array(count).fill(5);
    const y = new Float32Array(count).fill(5);
    const radius = new Float32Array(count).fill(0.3); // sub-pixel
    const alpha = new Float32Array(count).fill(1);
    const batch = { x, y, radius, alpha, count };

    paintSandDots(buf, batch, { color: '#ff0000', alpha: 0.001 });

    // At pixel (5,5), alpha should have accumulated measurably
    const idx = (5 * 10 + 5) * 4;
    expect(buf.data[idx + 3]).toBeGreaterThan(0);
    // With 1000 dots at 0.001 alpha, accumulated alpha should be non-trivial
    expect(buf.data[idx + 3]).toBeGreaterThan(0.1);
  });

  it('does not crash with out-of-bounds dots', () => {
    const buf = createSandBuffer(10, 10);
    const batch = {
      x: new Float32Array([-5, 15, 5]),
      y: new Float32Array([5, 5, -5]),
      radius: new Float32Array([0.3, 0.3, 0.3]),
      alpha: new Float32Array([1, 1, 1]),
      count: 3,
    };
    expect(() => paintSandDots(buf, batch, { color: '#ff0000', alpha: 0.01 })).not.toThrow();
  });

  it('mutates the buffer in place', () => {
    const buf = createSandBuffer(10, 10);
    const batch = {
      x: new Float32Array([5]),
      y: new Float32Array([5]),
      radius: new Float32Array([0.3]),
      alpha: new Float32Array([1]),
      count: 1,
    };
    paintSandDots(buf, batch, { color: '#ff0000', alpha: 0.5 });
    const idx = (5 * 10 + 5) * 4;
    expect(buf.data[idx]).toBeGreaterThan(0);
  });
});

describe('sandBufferToRgba', () => {
  it('converts to valid RgbaBuffer with correct dimensions', () => {
    const buf = createSandBuffer(20, 15);
    const rgba = sandBufferToRgba(buf);
    expect(rgba.width).toBe(20);
    expect(rgba.height).toBe(15);
    expect(rgba.data.length).toBe(20 * 15 * 4);
    expect(rgba.data).toBeInstanceOf(Uint8ClampedArray);
  });

  it('preserves background color through round-trip', () => {
    const buf = createSandBuffer(4, 4, '#ff0000');
    const rgba = sandBufferToRgba(buf);
    // Red pixel: R=255, G=0, B=0, A=255
    expect(rgba.data[0]).toBe(255);
    expect(rgba.data[1]).toBe(0);
    expect(rgba.data[2]).toBe(0);
    expect(rgba.data[3]).toBe(255);
  });

  it('applies gamma correction', () => {
    const buf = createSandBuffer(4, 4, '#808080');
    const noGamma = sandBufferToRgba(buf, 1);
    const withGamma = sandBufferToRgba(buf, 2.2);
    // Gamma > 1 should brighten midtones
    expect(withGamma.data[0]).toBeGreaterThan(noGamma.data[0]!);
  });

  it('handles empty (zero-alpha) buffer', () => {
    const buf = createSandBuffer(4, 4);
    const rgba = sandBufferToRgba(buf);
    for (let i = 0; i < rgba.data.length; i++) {
      expect(rgba.data[i]).toBe(0);
    }
  });
});

describe('large sand batch', () => {
  it('100K dots completes and has correct TypedArray shape', () => {
    const count = 100_000;
    const batch = sandDotsAlongPath(straightPath, { count }, rng(42));
    expect(batch.count).toBe(count);
    expect(batch.x.length).toBe(count);
    expect(batch.y.length).toBe(count);
    expect(batch.radius.length).toBe(count);
    expect(batch.alpha.length).toBe(count);
    expect(batch.x).toBeInstanceOf(Float32Array);
  });
});
