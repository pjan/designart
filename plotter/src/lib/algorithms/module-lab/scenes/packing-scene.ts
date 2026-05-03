import type { Circle, Polygon, Rect, SignedDistanceFn } from '$lib/geometry';
import { pointInPolygon, sdfCircle, sdfPolygon } from '$lib/geometry';
import {
  packCircleSiblings,
  packCircles,
  packCirclesInCircle,
  packCirclesInPolygon,
  sdfBubblePacking,
  type CandidateSamplerFn,
  type PackedCircle,
  type PackedSiblingCircle,
  type PackingResult,
} from '$lib/packing';
import { createRandomRoot } from '$lib/random';
import { halton, r2Point } from '$lib/sampling';
import type { ModuleLabParams, ModuleLabPackingMode } from '../params.ts';

export interface PackingSceneData {
  readonly mode: ModuleLabPackingMode;
  readonly bounds: Rect;
  readonly circle: Circle;
  readonly polygon: Polygon;
  readonly sdfPolygon: Polygon;
  readonly sdf?: SignedDistanceFn;
  readonly circles: readonly PackedCircle[];
  readonly result?: PackingResult<PackedCircle>;
  readonly siblings?: {
    readonly circles: readonly PackedSiblingCircle[];
    readonly enclosingRadius: number;
  };
}

export function buildPackingScene(params: Readonly<ModuleLabParams>): PackingSceneData {
  const bounds = packingBounds(params);
  const circle: Circle = {
    type: 'circle',
    center: { x: bounds.x + bounds.width * 0.5, y: bounds.y + bounds.height * 0.5 },
    radius:
      Math.min(bounds.width, bounds.height) * clamp(params.packing.circleRadiusRatio, 0.05, 0.49),
  };
  const polygon = polygonFixture(params, bounds);
  const sdfPoly = polygonFixture(
    { ...params, packing: { ...params.packing, polygonFixture: params.packing.sdfPolygonFixture } },
    bounds,
  );
  const root = createRandomRoot(params.seed, { algorithm: 'module-lab.packing' });
  const runtime = { rng: root.stream('packing') };
  const baseOptions = {
    count: Math.max(0, Math.floor(params.packing.count)),
    minRadius: Math.max(1, params.packing.minRadius),
    maxRadius: Math.max(params.packing.minRadius, params.packing.maxRadius),
    spacing: Math.max(0, params.packing.spacing),
    maxAttempts: Math.max(0, Math.floor(params.packing.maxAttempts)),
    maxConsecutiveRejects: Math.max(0, Math.floor(params.packing.maxConsecutiveRejects)),
    centerBias: Math.max(0, params.packing.centerBias),
    overlapProbability: Math.min(1, Math.max(0, params.packing.overlapProbability)),
    radiusSampler:
      params.packing.mode === 'polygonCircles' && params.packing.radiusSampler === 'grow'
        ? ('uniform' as const)
        : params.packing.radiusSampler,
    candidateSelection:
      params.packing.candidateSamplerFixture === 'bestClearance'
        ? ('bestClearance' as const)
        : ('first' as const),
    candidatesPerAttempt: Math.max(1, Math.floor(params.packing.candidatesPerAttempt)),
    shrinkToFit: params.packing.shrinkToFit,
  };

  switch (params.packing.mode) {
    case 'rectCircles': {
      const options = {
        ...baseOptions,
        candidateSampler: candidateSamplerFixture(params),
        seededCircles: seededCircleFixture(params, bounds, (seed) =>
          rectSeedFits(seed, bounds, baseOptions.spacing),
        ),
      };
      const result = packCircles({ ...options, bounds }, runtime);
      return {
        mode: params.packing.mode,
        bounds,
        circle,
        polygon,
        sdfPolygon: sdfPoly,
        circles: result.items,
        result,
      };
    }
    case 'circleContainer': {
      const options = {
        ...baseOptions,
        candidateSampler: candidateSamplerFixture(
          params,
          (point) =>
            Math.hypot(point.x - circle.center.x, point.y - circle.center.y) <= circle.radius,
        ),
        seededCircles: seededCircleFixture(params, bounds, (seed) =>
          circleSeedFits(seed, circle, baseOptions.spacing),
        ),
      };
      const result = packCirclesInCircle(circle, options, runtime);
      return {
        mode: params.packing.mode,
        bounds,
        circle,
        polygon,
        sdfPolygon: sdfPoly,
        circles: result.items,
        result,
      };
    }
    case 'sdfBubbles': {
      const sdf = sdfFixture(params, circle, sdfPoly);
      const options = {
        ...baseOptions,
        candidateSampler: candidateSamplerFixture(params, (point) => sdf(point.x, point.y) <= 0),
        seededCircles: seededCircleFixture(params, bounds, (seed) =>
          sdfSeedFits(seed, sdf, baseOptions.spacing),
        ),
      };
      const result = sdfBubblePacking(sdf, bounds, options, runtime);
      return {
        mode: params.packing.mode,
        bounds,
        circle,
        polygon,
        sdfPolygon: sdfPoly,
        sdf,
        circles: result.items,
        result,
      };
    }
    case 'polygonCircles': {
      const boundaryCheckPoints = Math.max(3, Math.floor(params.packing.boundaryCheckPoints));
      const options = {
        ...baseOptions,
        candidateSampler: candidateSamplerFixture(params, (point) =>
          pointInPolygon(point, polygon.points),
        ),
        seededCircles: seededCircleFixture(params, bounds, (seed) =>
          polygonSeedFits(seed, polygon, baseOptions.spacing, boundaryCheckPoints),
        ),
      };
      const result = packCirclesInPolygon(
        polygon,
        {
          ...options,
          boundaryCheckPoints,
        },
        runtime,
      );
      return {
        mode: params.packing.mode,
        bounds,
        circle,
        polygon,
        sdfPolygon: sdfPoly,
        circles: result.items,
        result,
      };
    }
    case 'siblings': {
      const radii = siblingRadii(params);
      const siblings = packCircleSiblings(
        radii,
        { shuffle: params.packing.siblingsShuffle },
        runtime,
      );
      return {
        mode: params.packing.mode,
        bounds,
        circle,
        polygon,
        sdfPolygon: sdfPoly,
        circles: [],
        siblings,
      };
    }
  }
}

function packingBounds(params: Readonly<ModuleLabParams>): Rect {
  const margin = Math.max(
    8,
    Math.min(params.canvasWidth, params.canvasHeight) *
      clamp(params.packing.boundsMarginRatio, 0, 0.35),
  );
  return {
    x: margin,
    y: margin,
    width: params.canvasWidth - margin * 2,
    height: params.canvasHeight - margin * 2,
  };
}

function candidateSamplerFixture(
  params: Readonly<ModuleLabParams>,
  domainFilter?: (point: { x: number; y: number }) => boolean,
): CandidateSamplerFn | undefined {
  const sampler = rawCandidateSamplerFixture(params);
  const maxRetries = Math.max(1, Math.floor(params.packing.candidateDomainRetries));
  if (!domainFilter) return sampler;
  return (rng, bounds) => {
    if (!sampler) {
      for (let attempt = 0; attempt < maxRetries; attempt++) {
        const point = defaultCandidate(rng, bounds, params.packing.centerBias);
        if (domainFilter(point)) return point;
      }
      return defaultCandidate(rng, bounds, params.packing.centerBias);
    }

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      const point = sampler(rng, bounds);
      if (domainFilter(point)) return point;
    }
    return sampler(rng, bounds);
  };
}

function rawCandidateSamplerFixture(
  params: Readonly<ModuleLabParams>,
): CandidateSamplerFn | undefined {
  let index = 0;
  let offsetX: number | null = null;
  let offsetY: number | null = null;

  switch (params.packing.candidateSamplerFixture) {
    case 'default':
    case 'bestClearance':
      return undefined;
    case 'uniform':
      return (rng, bounds) => ({
        x: bounds.x + rng.next() * bounds.width,
        y: bounds.y + rng.next() * bounds.height,
      });
    case 'r2':
      return (rng, bounds) => {
        offsetX ??= rng.next();
        offsetY ??= rng.next();
        index++;
        const point = r2Point(index);
        return {
          x: bounds.x + fraction(point.x + offsetX) * bounds.width,
          y: bounds.y + fraction(point.y + offsetY) * bounds.height,
        };
      };
    case 'halton':
      return (rng, bounds) => {
        offsetX ??= rng.next();
        offsetY ??= rng.next();
        index++;
        return {
          x: bounds.x + fraction(halton(index, 2) + offsetX) * bounds.width,
          y: bounds.y + fraction(halton(index, 3) + offsetY) * bounds.height,
        };
      };
    case 'jitteredGrid':
      return (rng, bounds) => {
        const targetCount = Math.max(1, Math.floor(params.packing.count));
        const columns = Math.max(1, Math.ceil(Math.sqrt(targetCount)));
        const rows = Math.max(1, Math.ceil(targetCount / columns));
        const cell = index % (columns * rows);
        index++;
        return {
          x: bounds.x + (((cell % columns) + rng.next()) / columns) * bounds.width,
          y: bounds.y + ((Math.floor(cell / columns) + rng.next()) / rows) * bounds.height,
        };
      };
    case 'edge':
      return (rng, bounds) => {
        const edge = Math.floor(rng.next() * 4);
        const t = rng.next();
        const inset = Math.min(
          Math.min(bounds.width, bounds.height) * 0.2,
          Math.max(
            params.packing.minRadius,
            Math.min(
              params.packing.maxRadius,
              Math.min(bounds.width, bounds.height) * clamp(params.packing.edgeInsetRatio, 0, 0.4),
            ),
          ),
        );
        if (edge === 0) return { x: bounds.x + t * bounds.width, y: bounds.y + inset };
        if (edge === 1)
          return { x: bounds.x + bounds.width - inset, y: bounds.y + t * bounds.height };
        if (edge === 2)
          return { x: bounds.x + t * bounds.width, y: bounds.y + bounds.height - inset };
        return { x: bounds.x + inset, y: bounds.y + t * bounds.height };
      };
    case 'corners':
      return (rng, bounds) => {
        const corner = Math.floor(rng.next() * 4);
        const jitter =
          Math.min(bounds.width, bounds.height) * clamp(params.packing.cornerJitterRatio, 0, 0.5);
        const x = corner === 1 || corner === 2 ? bounds.x + bounds.width : bounds.x;
        const y = corner >= 2 ? bounds.y + bounds.height : bounds.y;
        return {
          x: Math.max(bounds.x, Math.min(bounds.x + bounds.width, x + (rng.next() - 0.5) * jitter)),
          y: Math.max(
            bounds.y,
            Math.min(bounds.y + bounds.height, y + (rng.next() - 0.5) * jitter),
          ),
        };
      };
    case 'leftBand':
      return (rng, bounds) => ({
        x: bounds.x + (rng.next() * bounds.width) / 3,
        y: bounds.y + rng.next() * bounds.height,
      });
    case 'diagonal':
      return (rng, bounds) => {
        const t = rng.next();
        const band =
          (rng.next() - 0.5) *
          Math.min(bounds.width, bounds.height) *
          clamp(params.packing.diagonalBandRatio, 0, 0.8);
        return {
          x: bounds.x + t * bounds.width + band,
          y: bounds.y + t * bounds.height - band,
        };
      };
    case 'ring':
      return (rng, bounds) => {
        const angle = rng.next() * Math.PI * 2;
        const inner =
          Math.min(bounds.width, bounds.height) * clamp(params.packing.ringInnerRatio, 0, 0.49);
        const outer =
          Math.min(bounds.width, bounds.height) *
          Math.max(
            clamp(params.packing.ringOuterRatio, 0.01, 0.5),
            clamp(params.packing.ringInnerRatio, 0, 0.49),
          );
        const radius = Math.sqrt(rng.next() * (outer * outer - inner * inner) + inner * inner);
        return {
          x: bounds.x + bounds.width * 0.5 + Math.cos(angle) * radius,
          y: bounds.y + bounds.height * 0.5 + Math.sin(angle) * radius,
        };
      };
  }
}

function defaultCandidate(
  rng: { next(): number },
  bounds: Rect,
  centerBias: number,
): { x: number; y: number } {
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

function fraction(value: number): number {
  return ((value % 1) + 1) % 1;
}

function seededCircleFixture(
  params: Readonly<ModuleLabParams>,
  bounds: Rect,
  fitsDomain: (circle: Circle) => boolean,
): Circle[] {
  const radius = Math.min(
    params.packing.maxRadius,
    Math.max(
      params.packing.minRadius,
      Math.min(bounds.width, bounds.height) * clamp(params.packing.seededRadiusRatio, 0.005, 0.25),
    ),
  );
  const spacing = Math.max(0, params.packing.spacing);
  const inset = clamp(params.packing.seededCornerInset, 0.02, 0.48);
  const candidates: Circle[] = (() => {
    switch (params.packing.seededCirclesFixture) {
      case 'none':
        return [];
      case 'center':
        return [
          {
            type: 'circle',
            center: { x: bounds.x + bounds.width * 0.5, y: bounds.y + bounds.height * 0.5 },
            radius,
          },
        ];
      case 'corners':
        return [
          {
            type: 'circle',
            center: { x: bounds.x + bounds.width * inset, y: bounds.y + bounds.height * inset },
            radius,
          },
          {
            type: 'circle',
            center: {
              x: bounds.x + bounds.width * (1 - inset),
              y: bounds.y + bounds.height * inset,
            },
            radius,
          },
          {
            type: 'circle',
            center: {
              x: bounds.x + bounds.width * inset,
              y: bounds.y + bounds.height * (1 - inset),
            },
            radius,
          },
          {
            type: 'circle',
            center: {
              x: bounds.x + bounds.width * (1 - inset),
              y: bounds.y + bounds.height * (1 - inset),
            },
            radius,
          },
        ];
    }
  })();
  const accepted: Circle[] = [];
  for (const candidate of candidates) {
    if (!fitsDomain(candidate)) continue;
    if (accepted.some((prior) => circlesOverlap(candidate, prior, spacing))) continue;
    accepted.push(candidate);
  }
  return accepted;
}

function rectSeedFits(seed: Circle, bounds: Rect, spacing: number): boolean {
  return (
    Math.min(
      seed.center.x - bounds.x,
      bounds.x + bounds.width - seed.center.x,
      seed.center.y - bounds.y,
      bounds.y + bounds.height - seed.center.y,
    ) >=
    seed.radius + spacing
  );
}

function circleSeedFits(seed: Circle, container: Circle, spacing: number): boolean {
  return (
    Math.hypot(seed.center.x - container.center.x, seed.center.y - container.center.y) +
      seed.radius +
      spacing <=
    container.radius
  );
}

function sdfSeedFits(seed: Circle, sdf: SignedDistanceFn, spacing: number): boolean {
  const value = sdf(seed.center.x, seed.center.y);
  return Number.isFinite(value) && -value >= seed.radius + spacing;
}

function polygonSeedFits(
  seed: Circle,
  polygon: Polygon,
  spacing: number,
  boundaryCheckPoints: number,
): boolean {
  if (!pointInPolygon(seed.center, polygon.points)) return false;
  const radius = seed.radius + spacing;
  for (let index = 0; index < boundaryCheckPoints; index++) {
    const angle = (index * Math.PI * 2) / boundaryCheckPoints;
    if (
      !pointInPolygon(
        {
          x: seed.center.x + Math.cos(angle) * radius,
          y: seed.center.y + Math.sin(angle) * radius,
        },
        polygon.points,
      )
    ) {
      return false;
    }
  }
  return true;
}

function circlesOverlap(a: Circle, b: Circle, spacing: number): boolean {
  return (
    Math.hypot(a.center.x - b.center.x, a.center.y - b.center.y) < a.radius + b.radius + spacing
  );
}

function polygonFixture(params: Readonly<ModuleLabParams>, bounds: Rect): Polygon {
  switch (params.packing.polygonFixture) {
    case 'convex':
      return {
        type: 'polygon',
        points: [
          { x: bounds.x + bounds.width * 0.5, y: bounds.y + bounds.height * 0.08 },
          { x: bounds.x + bounds.width * 0.88, y: bounds.y + bounds.height * 0.34 },
          { x: bounds.x + bounds.width * 0.74, y: bounds.y + bounds.height * 0.84 },
          { x: bounds.x + bounds.width * 0.22, y: bounds.y + bounds.height * 0.78 },
          { x: bounds.x + bounds.width * 0.12, y: bounds.y + bounds.height * 0.28 },
        ],
      };
    case 'concave':
      return {
        type: 'polygon',
        points: [
          { x: bounds.x + bounds.width * 0.1, y: bounds.y + bounds.height * 0.18 },
          { x: bounds.x + bounds.width * 0.88, y: bounds.y + bounds.height * 0.14 },
          { x: bounds.x + bounds.width * 0.68, y: bounds.y + bounds.height * 0.48 },
          { x: bounds.x + bounds.width * 0.9, y: bounds.y + bounds.height * 0.84 },
          { x: bounds.x + bounds.width * 0.18, y: bounds.y + bounds.height * 0.76 },
          { x: bounds.x + bounds.width * 0.36, y: bounds.y + bounds.height * 0.46 },
        ],
      };
    case 'star': {
      const center = { x: bounds.x + bounds.width * 0.5, y: bounds.y + bounds.height * 0.5 };
      const outer = Math.min(bounds.width, bounds.height) * 0.42;
      const inner = outer * 0.48;
      return {
        type: 'polygon',
        points: Array.from({ length: 10 }, (_, index) => {
          const angle = -Math.PI / 2 + (index * Math.PI * 2) / 10;
          const radius = index % 2 === 0 ? outer : inner;
          return { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius };
        }),
      };
    }
  }
}

function sdfFixture(
  params: Readonly<ModuleLabParams>,
  circle: Circle,
  polygon: Polygon,
): SignedDistanceFn {
  switch (params.packing.sdfFixture) {
    case 'circle':
      return sdfCircle(circle);
    case 'polygon':
      return sdfPolygon(polygon);
    case 'ring': {
      const outer = sdfCircle(circle);
      const inner = sdfCircle({
        ...circle,
        radius: circle.radius * clamp(params.packing.sdfRingInnerRatio, 0.05, 0.95),
      });
      return (x, y) => Math.max(outer(x, y), -inner(x, y));
    }
    case 'blobs': {
      const offset = circle.radius * clamp(params.packing.sdfBlobOffsetRatio, 0, 1);
      const left = sdfCircle({
        type: 'circle',
        center: { x: circle.center.x - offset, y: circle.center.y },
        radius: circle.radius * clamp(params.packing.sdfBlobLeftRadiusRatio, 0.05, 1.5),
      });
      const right = sdfCircle({
        type: 'circle',
        center: {
          x: circle.center.x + offset,
          y: circle.center.y + circle.radius * 0.05,
        },
        radius: circle.radius * clamp(params.packing.sdfBlobRightRadiusRatio, 0.05, 1.5),
      });
      return (x, y) => Math.min(left(x, y), right(x, y));
    }
  }
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function siblingRadii(params: Readonly<ModuleLabParams>): number[] {
  const count = Math.max(1, Math.floor(params.packing.siblingsCount));
  const min = Math.max(1, params.packing.siblingsMinRadius);
  const max = Math.max(min, params.packing.siblingsMaxRadius);
  return Array.from({ length: count }, (_, index) => {
    const t = count <= 1 ? 0 : index / (count - 1);
    return max * Math.pow(min / max, t);
  });
}
