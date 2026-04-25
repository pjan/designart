/**
 * Phase 5: applySymmetry tests
 */
import { describe, expect, it } from 'vitest';
import { applySymmetry } from '../../src/lib/flowfield/symmetry.ts';
import type { ComputedField } from '../../src/lib/flowfield/evaluate.ts';

// ─── Test helpers ─────────────────────────────────────────────────────────────

function makeField(cols: number, rows: number, fillFn: (col: number, row: number) => number): ComputedField {
  const angles = new Float32Array(cols * rows);
  const speeds = new Float32Array(cols * rows).fill(1.0);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      angles[c + r * cols] = fillFn(c, r);
    }
  }
  return { angleCols: cols, angleRows: rows, cellSize: 10, angles, speeds };
}

function getAngle(field: ComputedField, col: number, row: number): number {
  return field.angles[col + row * field.angleCols] ?? 0;
}

function normalizeAngle(a: number): number {
  // Normalise to [0, 2π) for comparison
  while (a < 0) a += Math.PI * 2;
  while (a >= Math.PI * 2) a -= Math.PI * 2;
  return a;
}

const COLS = 10;
const ROWS = 8;

// ─── none ─────────────────────────────────────────────────────────────────────

describe('applySymmetry: none', () => {
  it('does not modify the field', () => {
    const field = makeField(COLS, ROWS, (c, r) => c * 0.1 + r * 0.05);
    const before = Array.from(field.angles);
    applySymmetry(field, 'none');
    expect(Array.from(field.angles)).toEqual(before);
  });
});

// ─── mirrorH ─────────────────────────────────────────────────────────────────

describe('applySymmetry: mirrorH', () => {
  it('right half mirrors the left half', () => {
    const field = makeField(COLS, ROWS, (c, r) => c * 0.3 + r * 0.1);
    applySymmetry(field, 'mirrorH');

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const mirror = COLS - 1 - c;
        expect(getAngle(field, c, r)).toBeCloseTo(getAngle(field, mirror, r), 4);
      }
    }
  });

  it('left half is unchanged (source drives the mirror)', () => {
    const field = makeField(COLS, ROWS, (c, _r) => c * 0.3);
    applySymmetry(field, 'mirrorH');
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < Math.floor(COLS / 2); c++) {
        // Left half should still equal the original fill value
        expect(getAngle(field, c, r)).toBeCloseTo(c * 0.3, 4);
      }
    }
  });
});

// ─── mirrorV ─────────────────────────────────────────────────────────────────

describe('applySymmetry: mirrorV', () => {
  it('bottom half mirrors the top half', () => {
    const field = makeField(COLS, ROWS, (c, r) => c * 0.2 + r * 0.4);
    applySymmetry(field, 'mirrorV');

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const mirror = ROWS - 1 - r;
        expect(getAngle(field, c, r)).toBeCloseTo(getAngle(field, c, mirror), 4);
      }
    }
  });
});

// ─── rotational180 ───────────────────────────────────────────────────────────

describe('applySymmetry: rotational180', () => {
  it('angle at (col, row) equals angle at opposite corner + PI', () => {
    const field = makeField(COLS, ROWS, (c, r) => c * 0.15 + r * 0.22);
    applySymmetry(field, 'rotational180');

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const oppC = COLS - 1 - c;
        const oppR = ROWS - 1 - r;
        const a = normalizeAngle(getAngle(field, c, r));
        const b = normalizeAngle(getAngle(field, oppC, oppR) + Math.PI);
        // Allow wrapping: difference should be ~0 or ~2π
        const diff = Math.abs(a - b);
        expect(Math.min(diff, Math.PI * 2 - diff)).toBeLessThan(0.001);
      }
    }
  });
});

// ─── radial4 ─────────────────────────────────────────────────────────────────

describe('applySymmetry: radial4', () => {
  it('field has 4-fold symmetry after apply', () => {
    // Use a square grid for clean 4-fold testing
    const N = 8;
    const field = makeField(N, N, (c, r) => (c + r) * 0.2);
    applySymmetry(field, 'radial4');

    // Each quadrant should match after reflection
    const half = Math.floor(N / 2);
    for (let r = 0; r < half; r++) {
      for (let c = 0; c < half; c++) {
        const a = getAngle(field, c, r);
        const b = getAngle(field, N - 1 - c, r);
        const d = getAngle(field, c, N - 1 - r);
        const e = getAngle(field, N - 1 - c, N - 1 - r);
        // All four corners should have equal angle
        expect(a).toBeCloseTo(b, 3);
        expect(a).toBeCloseTo(d, 3);
        expect(a).toBeCloseTo(e, 3);
      }
    }
  });
});
