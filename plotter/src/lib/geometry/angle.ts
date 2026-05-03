import {
  angleDifference,
  angleDistance,
  lerpAngle,
  normalizeAngle,
  normalizeAngleSigned,
} from '$lib/math';

export { angleDifference, angleDistance, lerpAngle };

export function angleNormalize(angle: number): number {
  return normalizeAngle(angle);
}

export function angleNormalizeSigned(angle: number): number {
  return normalizeAngleSigned(angle);
}

export function angleWithin(a: number, b: number, threshold: number): boolean {
  return angleDistance(a, b) <= Math.max(0, threshold);
}

export function angleCounterClockwiseDistance(a: number, b: number): number {
  return normalizeAngle(b - a);
}

export function angleClockwiseDistance(a: number, b: number): number {
  return normalizeAngle(a - b);
}
