import {
  evaluatePreparedLayer,
  prepareFieldLayers,
  type FieldEvalContext,
  type FieldSample,
} from './evaluate.ts';
import type { FieldLayer } from './layers.ts';
import type { Obstacle } from './obstacles.ts';

export interface FieldCompositionOptions {
  obstacles?: Obstacle[];
}

function normalizeOptions(options?: FieldCompositionOptions | Obstacle[]): FieldCompositionOptions {
  return Array.isArray(options) ? { obstacles: options } : (options ?? {});
}

function buildBaseLayeredFn(
  layers: FieldLayer[],
  ctx: FieldEvalContext,
): (x: number, y: number) => FieldSample {
  if (layers.length === 0) {
    return (_x, _y) => ({ angle: 0, speed: 1.0 });
  }
  const prepared = prepareFieldLayers(layers, ctx);
  return (x: number, y: number) => {
    let vx = 0;
    let vy = 0;
    let totalWeight = 0;
    let speedSum = 0;
    for (const preparedLayer of prepared.layers) {
      const { layer } = preparedLayer;
      const { angle, speed } = evaluatePreparedLayer(preparedLayer, x, y, ctx);
      vx += Math.cos(angle) * layer.weight;
      vy += Math.sin(angle) * layer.weight;
      speedSum += speed * layer.weight;
      totalWeight += layer.weight;
    }
    const speed = totalWeight > 0 ? speedSum / totalWeight : 1.0;
    return { angle: Math.atan2(vy, vx), speed };
  };
}

function applyObstacles(base: FieldSample, x: number, y: number, obstacles: Obstacle[]): FieldSample {
  const bvx = Math.cos(base.angle);
  const bvy = Math.sin(base.angle);
  let deltaVx = 0;
  let deltaVy = 0;
  let anyInside = false;

  for (const obstacle of obstacles) {
    const dc = Math.hypot(x - obstacle.centroid.x, y - obstacle.centroid.y);
    if (dc > obstacle.boundingRadius + obstacle.influenceDistance) continue;

    const d = obstacle.sdf(x, y);
    if (d <= 0) {
      anyInside = true;
      continue;
    }
    if (d > obstacle.influenceDistance) continue;

    const t = d / obstacle.influenceDistance;
    const t3 = t * t * t;
    const t4 = t3 * t;
    const t5 = t4 * t;
    const weightBase = 1 - (6 * t5 - 15 * t4 + 10 * t3);
    const weightDeflect = weightBase * obstacle.hardness;

    const h = obstacle.boundingRadius * 1e-4 || 1e-3;
    const gx = (obstacle.sdf(x + h, y) - obstacle.sdf(x - h, y)) / (2 * h);
    const gy = (obstacle.sdf(x, y + h) - obstacle.sdf(x, y - h)) / (2 * h);
    const gmag = Math.hypot(gx, gy) || 1;
    const nx = gx / gmag;
    const ny = gy / gmag;

    const dot = bvx * nx + bvy * ny;
    if (dot < 0) {
      deltaVx -= dot * weightDeflect * nx;
      deltaVy -= dot * weightDeflect * ny;
    }

    if (obstacle.spin !== 0) {
      const tx = -bvy;
      const ty = bvx;
      const normalDotFlow = bvx * nx + bvy * ny;
      const spinFactor = obstacle.spin * normalDotFlow * weightBase * (1 - t);
      deltaVx += spinFactor * tx;
      deltaVy += spinFactor * ty;
    }
  }

  if (anyInside) return { angle: base.angle, speed: 0 };

  const rx = bvx + deltaVx;
  const ry = bvy + deltaVy;
  const origMag = Math.hypot(bvx, bvy) || 1;
  const newMag = Math.hypot(rx, ry);
  return { angle: Math.atan2(ry, rx), speed: base.speed * (newMag / origMag) };
}

export function buildLayeredFn(
  layers: FieldLayer[],
  ctx: FieldEvalContext,
  options?: FieldCompositionOptions | Obstacle[],
): (x: number, y: number) => FieldSample {
  const { obstacles = [] } = normalizeOptions(options);
  const baseFn = buildBaseLayeredFn(layers, ctx);
  if (obstacles.length === 0) return baseFn;
  return (x: number, y: number) => applyObstacles(baseFn(x, y), x, y, obstacles);
}
