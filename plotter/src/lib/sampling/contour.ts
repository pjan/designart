import type { Rect, Vec2 } from '$lib/geometry';
import type { ScalarField } from '$lib/scalarfield';
import type { BoundsOptions } from './types.ts';
import { assertPositiveFinite, inBounds } from './types.ts';
import { polylinePoints } from './path.ts';

export interface ContourPointOptions extends BoundsOptions {
  field: Pick<ScalarField, 'sample'>;
  value?: number;
  cellSize: number;
  spacing?: number;
}

function interpolateContourPoint(a: Vec2, av: number, b: Vec2, bv: number, value: number): Vec2 {
  const denom = bv - av;
  const t = Math.abs(denom) < 1e-9 ? 0.5 : Math.max(0, Math.min(1, (value - av) / denom));
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function addCellSegments(
  field: Pick<ScalarField, 'sample'>,
  bounds: Rect,
  x: number,
  y: number,
  cellSize: number,
  value: number,
  segments: Vec2[][],
): void {
  const x1 = Math.min(bounds.x + bounds.width, x + cellSize);
  const y1 = Math.min(bounds.y + bounds.height, y + cellSize);
  const p00 = { x, y };
  const p10 = { x: x1, y };
  const p11 = { x: x1, y: y1 };
  const p01 = { x, y: y1 };
  const v00 = field.sample(p00.x, p00.y);
  const v10 = field.sample(p10.x, p10.y);
  const v11 = field.sample(p11.x, p11.y);
  const v01 = field.sample(p01.x, p01.y);
  const crossings: Vec2[] = [];

  if (Math.abs(v10 - v00) > 1e-9 && ((v00 <= value && v10 >= value) || (v00 >= value && v10 <= value))) {
    crossings.push(interpolateContourPoint(p00, v00, p10, v10, value));
  }
  if (Math.abs(v11 - v10) > 1e-9 && ((v10 <= value && v11 >= value) || (v10 >= value && v11 <= value))) {
    crossings.push(interpolateContourPoint(p10, v10, p11, v11, value));
  }
  if (Math.abs(v01 - v11) > 1e-9 && ((v11 <= value && v01 >= value) || (v11 >= value && v01 <= value))) {
    crossings.push(interpolateContourPoint(p11, v11, p01, v01, value));
  }
  if (Math.abs(v00 - v01) > 1e-9 && ((v01 <= value && v00 >= value) || (v01 >= value && v00 <= value))) {
    crossings.push(interpolateContourPoint(p01, v01, p00, v00, value));
  }

  if (crossings.length === 2) {
    const a = crossings[0];
    const b = crossings[1];
    if (a && b) segments.push([a, b]);
  } else if (crossings.length === 4) {
    const a = crossings[0];
    const b = crossings[1];
    const c = crossings[2];
    const d = crossings[3];
    if (a && b) segments.push([a, b]);
    if (c && d) segments.push([c, d]);
  }
}

export function contourPoints(options: ContourPointOptions): Vec2[] {
  assertPositiveFinite(options.cellSize, 'cellSize');
  if (options.spacing !== undefined) assertPositiveFinite(options.spacing, 'spacing');
  const value = options.value ?? 0.5;
  const segments: Vec2[][] = [];

  for (let y = options.bounds.y; y < options.bounds.y + options.bounds.height; y += options.cellSize) {
    for (let x = options.bounds.x; x < options.bounds.x + options.bounds.width; x += options.cellSize) {
      addCellSegments(options.field, options.bounds, x, y, options.cellSize, value, segments);
    }
  }

  const points: Vec2[] = [];
  if (options.spacing === undefined) {
    for (const segment of segments) points.push(...segment);
  } else {
    for (const segment of segments) {
      points.push(...polylinePoints({
        path: segment,
        spacing: options.spacing,
        bounds: options.bounds,
        includeEndpoints: true,
      }));
    }
  }
  return points.filter((point) => inBounds(point, options.bounds));
}

