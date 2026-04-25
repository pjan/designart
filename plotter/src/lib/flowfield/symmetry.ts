import type { ComputedField } from './evaluate.ts';

export type SymmetryMode = 'none' | 'mirrorH' | 'mirrorV' | 'radial4' | 'rotational180';

/**
 * Apply symmetry to a precomputed field grid in-place.
 *
 * Call after buildField(), before any curve integration begins.
 * The source region drives the mirror; it is always the top-left.
 */
export function applySymmetry(field: ComputedField, mode: SymmetryMode): void {
  if (mode === 'none') return;

  const { angleCols: cols, angleRows: rows, angles } = field;

  function idx(c: number, r: number): number {
    return c + r * cols;
  }

  switch (mode) {
    case 'mirrorH':
      // Left half → right half (mirrored horizontally)
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const mirror = cols - 1 - c;
          if (mirror > c) {
            angles[idx(mirror, r)] = angles[idx(c, r)] ?? 0;
          }
        }
      }
      break;

    case 'mirrorV':
      // Top half → bottom half (mirrored vertically)
      for (let r = 0; r < rows; r++) {
        const mirror = rows - 1 - r;
        if (mirror > r) {
          for (let c = 0; c < cols; c++) {
            angles[idx(c, mirror)] = angles[idx(c, r)] ?? 0;
          }
        }
      }
      break;

    case 'rotational180':
      // Top-left half → opposite corner + π (180° rotational symmetry)
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const oppC = cols - 1 - c;
          const oppR = rows - 1 - r;
          // Only write from the top-left triangle to avoid overwriting source
          if (oppR > r || (oppR === r && oppC > c)) {
            angles[idx(oppC, oppR)] = (angles[idx(c, r)] ?? 0) + Math.PI;
          }
        }
      }
      break;

    case 'radial4': {
      // Top-left quadrant → all four quadrants (mirror + rotational)
      // Uses the top-left quadrant as the source.
      const halfC = Math.ceil(cols / 2);
      const halfR = Math.ceil(rows / 2);
      for (let r = 0; r < halfR; r++) {
        for (let c = 0; c < halfC; c++) {
          const src = angles[idx(c, r)] ?? 0;
          // Mirror horizontal: (cols-1-c, r)
          const mc = cols - 1 - c;
          const mr = rows - 1 - r;
          if (mc < cols)  angles[idx(mc, r)]  = src;
          // Mirror vertical: (c, rows-1-r)
          if (mr < rows)  angles[idx(c, mr)]  = src;
          // Mirror both: (cols-1-c, rows-1-r)
          if (mc < cols && mr < rows) angles[idx(mc, mr)] = src;
        }
      }
      break;
    }
  }
}
