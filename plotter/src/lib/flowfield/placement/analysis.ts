import { sampleField, type ComputedField } from '../evaluate.ts';
import { samplerFromComputedField, type FieldSampler } from '../streamline.ts';
import type { Rect } from '$lib/geometry';
import type { CriticalPoint } from './types.ts';

function isComputedField(value: ComputedField | FieldSampler): value is ComputedField {
  return (
    typeof (value as ComputedField).angleCols === 'number' &&
    (value as ComputedField).angles instanceof Float32Array
  );
}

function asSampler(field: ComputedField | FieldSampler): FieldSampler {
  return isComputedField(field) ? samplerFromComputedField(field) : field;
}

export function analyzeDominantFlow(field: ComputedField | FieldSampler, bounds?: Rect): number {
  let sx = 0;
  let sy = 0;
  if (isComputedField(field) && !bounds) {
    for (const angle of field.angles) {
      sx += Math.cos(angle);
      sy += Math.sin(angle);
    }
  } else {
    const sampler = asSampler(field);
    const b = bounds ?? { x: 0, y: 0, width: 100, height: 100 };
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const sample = sampler.sample(b.x + (x / 15) * b.width, b.y + (y / 15) * b.height);
        sx += Math.cos(sample.angle);
        sy += Math.sin(sample.angle);
      }
    }
  }
  return Math.atan2(sy, sx);
}

export function analyzeCriticalPoints(
  field: ComputedField | FieldSampler,
  bounds: Rect,
  cols: number,
  rows: number,
): CriticalPoint[] {
  const sampler = asSampler(field);
  const points: CriticalPoint[] = [];
  const dx = bounds.width / Math.max(1, cols - 1);
  const dy = bounds.height / Math.max(1, rows - 1);
  const vectorAt = (x: number, y: number): { u: number; v: number; speed: number } => {
    const sample = isComputedField(field) ? sampleField(field, x, y) : sampler.sample(x, y);
    return {
      u: Math.cos(sample.angle) * sample.speed,
      v: Math.sin(sample.angle) * sample.speed,
      speed: sample.speed,
    };
  };
  const classify = (x: number, y: number): CriticalPoint['type'] => {
    const left = vectorAt(x - dx, y);
    const right = vectorAt(x + dx, y);
    const up = vectorAt(x, y - dy);
    const down = vectorAt(x, y + dy);
    const duDx = (right.u - left.u) / (2 * dx);
    const dvDx = (right.v - left.v) / (2 * dx);
    const duDy = (down.u - up.u) / (2 * dy);
    const dvDy = (down.v - up.v) / (2 * dy);
    const trace = duDx + dvDy;
    const det = duDx * dvDy - duDy * dvDx;
    const discriminant = trace * trace - 4 * det;
    if (det < 0) return 'saddle';
    if (discriminant < 0) return 'center';
    if (trace > 1e-6) return 'source';
    if (trace < -1e-6) return 'sink';
    return 'center';
  };

  for (let row = 1; row < rows - 1; row++) {
    for (let col = 1; col < cols - 1; col++) {
      const x = bounds.x + col * dx;
      const y = bounds.y + row * dy;
      const center = vectorAt(x, y);
      const speed = center.speed;
      const neighbours = [
        vectorAt(x - dx, y).speed,
        vectorAt(x + dx, y).speed,
        vectorAt(x, y - dy).speed,
        vectorAt(x, y + dy).speed,
      ];
      if (speed <= Math.min(...neighbours) && speed < 0.2) {
        points.push({ x, y, type: classify(x, y) });
      }
    }
  }
  return points;
}
