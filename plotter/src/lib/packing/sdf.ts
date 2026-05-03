import type { Circle, Rect, SignedDistanceFn, Vec2 } from '$lib/geometry';
import type {
  CircleContainerPackingOptions,
  PackedCircle,
  PackingResult,
  PackingRuntime,
  SdfBubblePackingOptions,
} from './types.ts';
import {
  normalizeCirclePackingOptions,
  packWithDomain,
  validateSeedCircle,
} from './circles.ts';

export function packCirclesInCircle(
  container: Circle,
  options: CircleContainerPackingOptions,
  runtime: PackingRuntime,
): PackingResult<PackedCircle> {
  if (
    container.type !== 'circle' ||
    !Number.isFinite(container.center.x) ||
    !Number.isFinite(container.center.y) ||
    !Number.isFinite(container.radius) ||
    container.radius <= 0
  ) {
    throw new Error('container circle must be finite with positive radius');
  }
  const bounds: Rect = {
    x: container.center.x - container.radius,
    y: container.center.y - container.radius,
    width: container.radius * 2,
    height: container.radius * 2,
  };
  const normalized = normalizeCirclePackingOptions({ ...options, bounds });
  return packWithDomain(normalized, runtime, {
    bounds,
    rawDomainDistance(point) {
      return container.radius - Math.hypot(point.x - container.center.x, point.y - container.center.y);
    },
    defaultCandidate(rng) {
      const angle = rng.next() * Math.PI * 2;
      const radius = Math.sqrt(rng.next()) * container.radius;
      return {
        x: container.center.x + Math.cos(angle) * radius,
        y: container.center.y + Math.sin(angle) * radius,
      };
    },
    validateSeed(circle, prior, normalizedOptions) {
      const rawDomainDistance = container.radius - Math.hypot(circle.center.x - container.center.x, circle.center.y - container.center.y);
      return validateSeedCircle(circle, rawDomainDistance, prior, normalizedOptions);
    },
  }, Math.PI * container.radius * container.radius);
}

export function sdfBubblePacking(
  sdf: SignedDistanceFn,
  bounds: Rect,
  options: Omit<SdfBubblePackingOptions, 'bounds'>,
  runtime: PackingRuntime,
): PackingResult<PackedCircle> {
  const normalized = normalizeCirclePackingOptions({ ...options, bounds });
  return packWithDomain(normalized, runtime, {
    bounds,
    rawDomainDistance(point) {
      const value = sdf(point.x, point.y);
      return Number.isFinite(value) ? -value : -Infinity;
    },
    defaultCandidate(rng, domainBounds, centerBias) {
      return defaultSdfCandidate(rng, domainBounds, centerBias);
    },
    validateSeed(circle, prior, normalizedOptions) {
      const value = sdf(circle.center.x, circle.center.y);
      if (!Number.isFinite(value)) throw new Error('seeded circle SDF output must be finite');
      return validateSeedCircle(circle, -value, prior, normalizedOptions);
    },
  }, bounds.width * bounds.height);
}

function defaultSdfCandidate(rng: { next(): number }, bounds: Rect, centerBias: number): Vec2 {
  const samples = 1 + Math.floor(Math.max(0, centerBias));
  let x = 0;
  let y = 0;
  for (let i = 0; i < samples; i++) {
    x += rng.next();
    y += rng.next();
  }
  return {
    x: bounds.x + (x / samples) * bounds.width,
    y: bounds.y + (y / samples) * bounds.height,
  };
}
