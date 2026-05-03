import {
  aabbForPolygon,
  aabbToRect,
  pointInPolygon,
  polygonArea,
  type Polygon,
  type Rect,
  type Vec2,
} from '$lib/geometry';
import type {
  PackedCircle,
  PackingResult,
  PackingRuntime,
  PolygonPackingOptions,
} from './types.ts';
import {
  normalizeCirclePackingOptions,
  packWithDomain,
  validateSeedCircle,
} from './circles.ts';

export function packCirclesInPolygon(
  polygon: Polygon,
  options: PolygonPackingOptions,
  runtime: PackingRuntime,
): PackingResult<PackedCircle> {
  validatePolygon(polygon);
  const bounds = aabbToRect(aabbForPolygon(polygon));
  const boundaryCheckPoints = normalizeBoundaryCheckPoints(options.boundaryCheckPoints ?? 16);
  const radiusSampler = options.radiusSampler === 'grow' || options.radiusSampler === undefined
    ? 'uniform'
    : options.radiusSampler;
  const normalized = normalizeCirclePackingOptions({ ...options, bounds, radiusSampler });
  const area = polygonArea(polygon.points);

  return packWithDomain(normalized, runtime, {
    bounds,
    rawDomainDistance(point, targetRadius) {
      if (targetRadius === null) return -Infinity;
      return polygonCircleFits(polygon, point, targetRadius, normalized.spacing, boundaryCheckPoints)
        ? targetRadius + normalized.spacing
        : -Infinity;
    },
    defaultCandidate(rng, domainBounds, centerBias) {
      return defaultPolygonCandidate(rng, domainBounds, centerBias);
    },
    validateSeed(circle, prior, normalizedOptions) {
      if (!polygonCircleFits(polygon, circle.center, circle.radius, normalizedOptions.spacing, boundaryCheckPoints)) {
        throw new Error('seeded circle does not fit polygon domain');
      }
      return validateSeedCircle(circle, circle.radius + normalizedOptions.spacing, prior, normalizedOptions);
    },
  }, area);
}

export function polygonCircleFits(
  polygon: Polygon,
  center: Vec2,
  radius: number,
  spacing: number,
  boundaryCheckPoints: number,
): boolean {
  const points = polygon.points;
  if (!pointInPolygon(center, points)) return false;
  const checkRadius = radius + spacing;
  for (let k = 0; k < boundaryCheckPoints; k++) {
    const angle = (k * Math.PI * 2) / boundaryCheckPoints;
    if (!pointInPolygon({
      x: center.x + Math.cos(angle) * checkRadius,
      y: center.y + Math.sin(angle) * checkRadius,
    }, points)) {
      return false;
    }
  }
  return true;
}

function validatePolygon(polygon: Polygon): void {
  if (polygon.type !== 'polygon' || polygon.points.length < 3) throw new Error('polygon must have at least 3 points');
  for (const point of polygon.points) {
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) throw new Error('polygon points must be finite');
  }
  if (polygonArea(polygon.points) <= 1e-9) throw new Error('polygon area must be positive');
}

function normalizeBoundaryCheckPoints(value: number): number {
  if (!Number.isFinite(value) || value < 3) throw new Error('boundaryCheckPoints must be finite and >= 3');
  return Math.floor(value);
}

function defaultPolygonCandidate(rng: { next(): number }, bounds: Rect, centerBias: number): Vec2 {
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
