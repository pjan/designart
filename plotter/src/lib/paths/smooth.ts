/* eslint-disable @typescript-eslint/no-non-null-assertion --
   Smoothing kernels clamp indices and guard short paths before access. */
import type { Polyline, SmoothOptions } from './types.ts';
import { clonePoint, lerpPoint } from './types.ts';

function angleDiff(a: number, b: number): number {
  const diff = Math.abs(a - b) % (Math.PI * 2);
  return diff > Math.PI ? Math.PI * 2 - diff : diff;
}

function segmentAngle(points: Polyline, index: number): number {
  const a = points[index];
  const b = points[index + 1];
  if (!a || !b) return 0;
  return Math.atan2(b.y - a.y, b.x - a.x);
}

function trimSharpEnds(points: Polyline, threshold: number): Polyline {
  if (points.length < 5) return points;
  let start = 0;
  let end = points.length - 1;
  while (start + 2 < end) {
    if (angleDiff(segmentAngle(points, start), segmentAngle(points, start + 1)) > threshold) start++;
    else break;
  }
  while (end - 2 > start) {
    if (angleDiff(segmentAngle(points, end - 2), segmentAngle(points, end - 1)) > threshold) end--;
    else break;
  }
  return points.slice(start, end + 1);
}

function fidenza9(points: Polyline) {
  if (points.length < 3) return points.map(clonePoint);
  const clamp = (index: number) => points[Math.max(0, Math.min(points.length - 1, index))]!;
  return points.map((_, index) => ({
    x: (clamp(index - 2).x + clamp(index - 1).x * 2 + clamp(index).x * 3 + clamp(index + 1).x * 2 + clamp(index + 2).x) / 9,
    y: (clamp(index - 2).y + clamp(index - 1).y * 2 + clamp(index).y * 3 + clamp(index + 1).y * 2 + clamp(index + 2).y) / 9,
  }));
}

function chaikin(points: Polyline) {
  if (points.length < 2) return points.map(clonePoint);
  const out = [clonePoint(points[0]!)];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]!;
    const b = points[i + 1]!;
    out.push(lerpPoint(a, b, 0.25), lerpPoint(a, b, 0.75));
  }
  out.push(clonePoint(points[points.length - 1]!));
  return out;
}

function laplacian(points: Polyline) {
  if (points.length < 3) return points.map(clonePoint);
  return points.map((point, index) => {
    if (index === 0 || index === points.length - 1) return clonePoint(point);
    const prev = points[index - 1]!;
    const next = points[index + 1]!;
    return { x: (prev.x + point.x + next.x) / 3, y: (prev.y + point.y + next.y) / 3 };
  });
}

function gaussian(points: Polyline, sigma: number) {
  if (points.length < 3) return points.map(clonePoint);
  const radius = Math.max(1, Math.ceil(sigma * 2));
  const weights = Array.from({ length: radius * 2 + 1 }, (_, index) => {
    const x = index - radius;
    return Math.exp(-(x * x) / (2 * sigma * sigma));
  });
  const weightSum = weights.reduce((sum, weight) => sum + weight, 0);
  return points.map((_, index) => {
    let x = 0;
    let y = 0;
    for (let wi = 0; wi < weights.length; wi++) {
      const point = points[Math.max(0, Math.min(points.length - 1, index + wi - radius))]!;
      const weight = (weights[wi] ?? 0) / weightSum;
      x += point.x * weight;
      y += point.y * weight;
    }
    return { x, y };
  });
}

export function smoothPolyline(points: Polyline, options: SmoothOptions = {}) {
  let current = options.trimSharpEnds
    ? trimSharpEnds(points, options.trimThresholdRadians ?? Math.PI / 4).map(clonePoint)
    : points.map(clonePoint);
  const iterations = options.iterations ?? 1;
  for (let i = 0; i < iterations; i++) {
    switch (options.kernel ?? 'fidenza9') {
      case 'fidenza9':
        current = fidenza9(current);
        break;
      case 'chaikin':
        current = chaikin(current);
        break;
      case 'laplacian':
        current = laplacian(current);
        break;
      case 'gaussian':
        current = gaussian(current, options.gaussianSigma ?? 1);
        break;
    }
  }
  return current;
}
