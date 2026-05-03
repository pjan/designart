import { lerpAngle } from '$lib/geometry';
import type { ScalarField, ScalarFieldRuntime } from '$lib/scalarfield';
import { createScalarField, sampleGradient } from '$lib/scalarfield';
import type { FieldLayer, FlowScalarSource } from './layers.ts';
import { evalFormula } from './formula.ts';

// ─── Types ────────────────────────────────────────────────────────────────────

/** Multi-dimensional output from a field evaluation at a single point. */
export interface FieldSample {
  /** Flow direction in radians. Range: (-∞, +∞) before interpolation; bilinear
   *  interpolation operates on the angle grid, so values can exceed [-π, π]. */
  angle: number;
  /** Flow magnitude, normalised so that typical flow = 1.0. */
  speed: number;
}

/** Context an algorithm provides for field evaluation. */
export interface FieldEvalContext {
  canvasW: number;
  canvasH: number;
  /** Default scalar source for scalar-driven vector layers. Expected range is [0, 1]. */
  scalar: ScalarField;
  /** Optional named scalar sources for layer-specific scalar inputs. */
  scalarFields?: ReadonlyMap<string, ScalarField>;
  /** Runtime used only when a layer contains inline ScalarFieldConfig. */
  scalarRuntime?: ScalarFieldRuntime;
  /** Euclidean distance. */
  dist: (x1: number, y1: number, x2: number, y2: number) => number;
}

/** Precomputed field grid (angle + speed), bilinear-samplable. */
export interface ComputedField {
  angleCols: number;
  angleRows: number;
  cellSize: number;
  /** Row-major: index = col + row * angleCols */
  angles: Float32Array;
  /** Row-major: same layout as angles */
  speeds: Float32Array;
}

export interface PreparedLayerScalarSources {
  scalar: ScalarField;
  warpX?: ScalarField;
  warpY?: ScalarField;
}

export interface PreparedFieldLayer {
  layer: FieldLayer;
  scalars: PreparedLayerScalarSources;
}

export interface PreparedFlowFieldContext {
  ctx: FieldEvalContext;
  layers: readonly PreparedFieldLayer[];
}

function resolveScalarSource(source: FlowScalarSource | undefined, ctx: FieldEvalContext): ScalarField {
  if (!source || source.type === 'default') return ctx.scalar;
  if (source.type === 'ref') {
    const field = ctx.scalarFields?.get(source.id);
    if (!field) {
      throw new Error(`Flow scalar source "${source.id}" could not be resolved`);
    }
    return field;
  }
  return createScalarField(source.config, ctx.scalarRuntime);
}

export function prepareFieldLayers(
  layers: readonly FieldLayer[],
  ctx: FieldEvalContext,
): PreparedFlowFieldContext {
  return {
    ctx,
    layers: layers.map((layer) => ({
      layer,
      scalars: {
        scalar: resolveScalarSource(layer.scalarSource, ctx),
        warpX: layer.warpXSource ? resolveScalarSource(layer.warpXSource, ctx) : undefined,
        warpY: layer.warpYSource ? resolveScalarSource(layer.warpYSource, ctx) : undefined,
      },
    })),
  };
}

function sampleScaled(scalar: ScalarField, x: number, y: number, scale: number, z = 0): number {
  return scalar.sample(x * scale, y * scale, z);
}

// ─── Layer evaluation ─────────────────────────────────────────────────────────

export function evaluatePreparedLayer(
  prepared: PreparedFieldLayer,
  x: number,
  y: number,
  ctx: FieldEvalContext,
): FieldSample {
  const { layer } = prepared;
  const { canvasW, canvasH, dist } = ctx;
  const scalar = prepared.scalars.scalar;

  const noiseScale = layer.noiseScale || 0.001;
  const angleMultiplier = layer.angleMultiplier || 2;
  const spiralRamp = layer.spiralRamp ?? 0.001;
  const frequency = layer.frequency ?? 0.001;
  const phaseOffset = layer.phaseOffset ?? 0;
  const cx = (layer.centerX ?? 0.5) * canvasW;
  const cy = (layer.centerY ?? 0.5) * canvasH;
  const cx2 = (layer.centerX2 ?? 0.67) * canvasW;
  const cy2 = (layer.centerY2 ?? 0.5) * canvasH;

  switch (layer.type) {
    case 'constant':
      return { angle: layer.angle ?? 0, speed: 1.0 };

    case 'perlin':
      return {
        angle: sampleScaled(scalar, x, y, noiseScale) * Math.PI * angleMultiplier,
        speed: 1.0,
      };

    case 'curl': {
      const s = noiseScale;
      const e = Math.max(5, Math.min(100, 0.05 / s));
      const gradient = sampleGradient(scalar, x * s, y * s, e * s);
      const mag = Math.sqrt(gradient.x * gradient.x + gradient.y * gradient.y);
      if (mag < 0.0005) return { angle: 0, speed: 1.0 };
      return { angle: Math.atan2(-gradient.x, gradient.y), speed: 1.0 };
    }

    case 'vortex': {
      // Speed ~ 1/distance from centre, normalised so that nominal distance
      // (half the min canvas dimension) gives speed = 1.0.
      const d = dist(x, y, cx, cy);
      const nominal = Math.min(canvasW, canvasH) * 0.5;
      const speed = d > 0 ? nominal / d : 4.0; // cap speed at centre
      return {
        angle: Math.atan2(y - cy, x - cx) + Math.PI / 2,
        speed,
      };
    }

    case 'spiral': {
      const d = dist(x, y, cx, cy);
      const nominal = Math.min(canvasW, canvasH) * 0.5;
      const speed = d > 0 ? nominal / d : 4.0;
      return {
        angle: Math.atan2(y - cy, x - cx) + Math.PI / 2 + d * spiralRamp,
        speed,
      };
    }

    case 'sinusoidal': {
      const freq = frequency * 10;
      const phase = phaseOffset;
      return {
        angle: Math.atan2(Math.sin(x * freq + phase), Math.cos(y * freq * 0.8)),
        speed: 1.0,
      };
    }

    case 'dipole': {
      const a1 = Math.atan2(y - cy, x - cx);
      const r1 = dist(x, y, cx, cy);
      const a2 = Math.atan2(y - cy2, x - cx2);
      const r2 = dist(x, y, cx2, cy2);
      const vx = Math.cos(a1) / (r1 + 1) - Math.cos(a2) / (r2 + 1);
      const vy = Math.sin(a1) / (r1 + 1) - Math.sin(a2) / (r2 + 1);
      // Speed from vector magnitude, normalised to 1.0 at nominal separation
      const separation = dist(cx, cy, cx2, cy2);
      const nominalSpeed = 1 / (separation * 0.5 + 1);
      const rawSpeed = Math.sqrt(vx * vx + vy * vy);
      const speed = nominalSpeed > 0 ? rawSpeed / nominalSpeed : 1.0;
      return { angle: Math.atan2(vy, vx), speed };
    }

    case 'perlinVortex': {
      const noiseAngle = sampleScaled(scalar, x, y, noiseScale) * Math.PI * angleMultiplier;
      const vortexAngle = Math.atan2(y - cy, x - cx) + Math.PI / 2;
      const d = dist(x, y, cx, cy) / (Math.min(canvasW, canvasH) * 0.5);
      const blend = Math.max(0, Math.min(1, d));
      const vx = Math.cos(vortexAngle) * (1 - blend) + Math.cos(noiseAngle) * blend;
      const vy = Math.sin(vortexAngle) * (1 - blend) + Math.sin(noiseAngle) * blend;
      return { angle: Math.atan2(vy, vx), speed: 1.0 };
    }

    case 'domainWarp': {
      const s = noiseScale;
      const w = layer.warpAmount ?? 200;
      const warpX = prepared.scalars.warpX ?? scalar;
      const warpY = prepared.scalars.warpY ?? scalar;
      const wx = warpX.sample(x * s + 1000, y * s) * w;
      const wy = warpY.sample(x * s, y * s + 1000) * w;
      return {
        angle: scalar.sample((x + wx) * s, (y + wy) * s) * Math.PI * angleMultiplier,
        speed: 1.0,
      };
    }

    case 'streamFunction': {
      const s = noiseScale;
      const vx = -Math.sin(x * s) * Math.sin(y * s);
      const vy = -Math.cos(x * s) * Math.cos(y * s);
      if (Math.abs(vx) < 0.001 && Math.abs(vy) < 0.001) return { angle: 0, speed: 1.0 };
      return { angle: Math.atan2(vy, vx), speed: 1.0 };
    }

    case 'ridged': {
      const ridge = 1 - Math.abs(sampleScaled(scalar, x, y, noiseScale) * 2 - 1);
      return { angle: ridge * Math.PI * angleMultiplier, speed: 1.0 };
    }

    case 'cylinder': {
      const R = (layer.obstacleRadius ?? 0.15) * Math.min(canvasW, canvasH);
      const dx = x - cx;
      const dy = y - cy;
      const r2 = dx * dx + dy * dy;
      const R2 = R * R;
      if (r2 < R2 * 1.02) {
        // Inside obstacle: stagnation point
        return { angle: Math.atan2(dy, dx) + Math.PI / 2, speed: 0.0 };
      }
      const r4 = r2 * r2;
      const factor = R2 / r4;
      const vx = 1 - factor * (dx * dx - dy * dy);
      const vy = factor * 2 * dx * dy;
      // Speed from velocity magnitude (far field = 1.0 since vx→1, vy→0)
      const speed = Math.sqrt(vx * vx + vy * vy);
      return { angle: Math.atan2(vy, vx), speed };
    }

    case 'beltrami': {
      const s = noiseScale;
      const B = angleMultiplier;
      const vx = Math.cos(x * s) + B * Math.sin(y * s);
      const vy = B * Math.sin(x * s) + B * Math.cos(y * s);
      if (Math.abs(vx) < 0.001 && Math.abs(vy) < 0.001) return { angle: 0, speed: 1.0 };
      return { angle: Math.atan2(vy, vx), speed: 1.0 };
    }

    case 'custom': {
      if (!layer.formula) return { angle: 0, speed: 1.0 };
      const angle = evalFormula(
        layer.formula,
        x, y,
        (nx, ny, nz) => scalar.sample(nx, ny ?? 0, nz ?? 0),
        dist,
      );
      return { angle: Number.isFinite(angle) ? angle : 0, speed: 1.0 };
    }

    case 'fbm': {
      const octaves = Math.max(1, Math.round(layer.fbmOctaves ?? 4));
      const gain = layer.fbmGain ?? 0.5;
      let angleAcc = 0;
      let amp = 1;
      let totalAmp = 0;
      let scale = noiseScale;
      for (let i = 0; i < octaves; i++) {
        angleAcc += sampleScaled(scalar, x, y, scale) * Math.PI * angleMultiplier * amp;
        totalAmp += amp;
        amp *= gain;
        scale *= 2;
      }
      return { angle: angleAcc / totalAmp, speed: 1.0 };
    }

    case 'concentricRipples': {
      const d = dist(x, y, cx, cy);
      return {
        angle: Math.sin(d * frequency) * Math.PI * angleMultiplier,
        speed: 1.0,
      };
    }

    case 'julia': {
      const scale = Math.min(canvasW, canvasH) * 0.3;
      let zx = (x - cx) / scale;
      let zy = (y - cy) / scale;
      const isMandelbrot = (layer.variant ?? 'julia') === 'mandelbrot';
      const originX = zx;
      const originY = zy;
      const cr = isMandelbrot ? originX : (layer.cReal ?? -0.7);
      const ci = isMandelbrot ? originY : (layer.cImag ?? 0.27);
      const iters = Math.max(1, Math.round(layer.iterations ?? 4));
      for (let i = 0; i < iters; i++) {
        const tx = zx * zx - zy * zy + cr;
        zy = 2 * zx * zy + ci;
        zx = tx;
      }
      return { angle: Math.atan2(zy, zx), speed: 1.0 };
    }

    case 'nFoldLattice': {
      const n = Math.max(1, Math.round(layer.folds ?? 3));
      let sumSin = 0;
      let sumCos = 0;
      for (let k = 0; k < n; k++) {
        const theta = (k * 2 * Math.PI) / n;
        const wave = (x * Math.cos(theta) + y * Math.sin(theta)) * frequency + phaseOffset;
        sumCos += Math.cos(wave);
        sumSin += Math.sin(wave);
      }
      return { angle: Math.atan2(sumSin, sumCos), speed: 1.0 };
    }

    case 'gravitationalLens': {
      const r0 = (layer.obstacleRadius ?? 0.1) * Math.min(canvasW, canvasH);
      const dx = x - cx;
      const dy = y - cy;
      const r = Math.sqrt(dx * dx + dy * dy) + 1;
      const exp = angleMultiplier;
      const warp = (Math.PI / 2) * Math.pow(r0 / r, exp);
      const baseAngle = Math.atan2(dy, dx) + Math.PI / 2;
      // Speed: 1.0 far away, < 1.0 near the mass
      const speed = Math.min(1.0, r / r0);
      return { angle: baseAngle + warp, speed };
    }

    case 'harmonicSeries': {
      const n = Math.max(1, Math.round(layer.harmonics ?? 4));
      let a = 0;
      for (let h = 1; h <= n; h++) {
        a += Math.sin(x * frequency * h) * Math.cos(y * frequency * h) / h;
      }
      return { angle: a * Math.PI * angleMultiplier, speed: 1.0 };
    }

    case 'phaseField': {
      const f1 = frequency;
      const f2 = layer.frequency2 ?? 0.005;
      return {
        angle: Math.atan2(Math.cos(x * f1 + y * f2), Math.sin(x * f1 - y * f2)),
        speed: 1.0,
      };
    }

    case 'phasePortrait': {
      const variant = layer.variant ?? 'vanDerPol';
      const pA = layer.portraitA ?? 1.0;
      const pB = layer.portraitB ?? 1.0;
      // Normalise to [-2, 2] in both axes
      const nx = (x - cx) / canvasW * 4;
      const ny = (y - cy) / canvasH * 4;
      if (variant === 'lorenz2d') {
        // Lorenz 2D projection: sigma=pA, rho=pB
        const lx = pA * (ny - nx);
        const ly = nx * (pB - ny) - ny;
        const rawSpeed = Math.sqrt(lx * lx + ly * ly);
        return { angle: Math.atan2(ly, lx), speed: rawSpeed / 20 };
      } else if (variant === 'lotkaVolterra') {
        // Lotka-Volterra: avoid singularities using abs values with small offset
        const px = Math.abs(nx) + 0.1;
        const py = Math.abs(ny) + 0.1;
        const kvx = pA * px - px * py;
        const kvy = px * py - pB * py;
        return { angle: Math.atan2(kvy, kvx), speed: 1.0 };
      } else {
        // Van der Pol (default): mu = pA
        const dvx = ny;
        const dvy = pA * (1 - nx * nx) * ny - nx;
        const rawSpeed = Math.sqrt(dvx * dvx + dvy * dvy);
        return { angle: Math.atan2(dvy, dvx), speed: rawSpeed / 2 };
      }
    }

    default:
      return { angle: 0, speed: 1.0 };
  }
}

// ─── buildField ───────────────────────────────────────────────────────────────

/**
 * Precompute a grid from a layered function.
 * Grid is row-major: index = col + row * angleCols.
 */
export function buildField(
  fn: (x: number, y: number) => FieldSample,
  canvasW: number,
  canvasH: number,
  cellSize: number,
): ComputedField {
  const angleCols = Math.ceil(canvasW / cellSize) + 1;
  const angleRows = Math.ceil(canvasH / cellSize) + 1;
  const angles = new Float32Array(angleCols * angleRows);
  const speeds = new Float32Array(angleCols * angleRows);

  for (let row = 0; row < angleRows; row++) {
    for (let col = 0; col < angleCols; col++) {
      const x = col * cellSize;
      const y = row * cellSize;
      const sample = fn(x, y);
      const idx = col + row * angleCols;
      angles[idx] = isFinite(sample.angle) ? sample.angle : 0;
      speeds[idx] = isFinite(sample.speed) ? sample.speed : 1.0;
    }
  }

  return { angleCols, angleRows, cellSize, angles, speeds };
}

// ─── sampleField ──────────────────────────────────────────────────────────────

/**
 * Bilinear interpolation sample from a precomputed field grid.
 * Clamps out-of-bounds coordinates to grid edges.
 */
export function sampleField(field: ComputedField, x: number, y: number): FieldSample {
  const { angleCols, angleRows, cellSize, angles, speeds } = field;

  const gx = x / cellSize;
  const gy = y / cellSize;

  const col0 = Math.max(0, Math.min(Math.floor(gx), angleCols - 2));
  const row0 = Math.max(0, Math.min(Math.floor(gy), angleRows - 2));
  const col1 = col0 + 1;
  const row1 = row0 + 1;

  const fx = Math.max(0, Math.min(1, gx - Math.floor(gx)));
  const fy = Math.max(0, Math.min(1, gy - Math.floor(gy)));

  const i00 = col0 + row0 * angleCols;
  const i10 = col1 + row0 * angleCols;
  const i01 = col0 + row1 * angleCols;
  const i11 = col1 + row1 * angleCols;

  const a00 = angles[i00] ?? 0;
  const a10 = angles[i10] ?? 0;
  const a01 = angles[i01] ?? 0;
  const a11 = angles[i11] ?? 0;

  const topAngle = lerpAngle(a00, a10, fx);
  const botAngle = lerpAngle(a01, a11, fx);
  const angle = lerpAngle(topAngle, botAngle, fy);

  // Speed interpolated linearly (no angle wrapping needed)
  const s00 = speeds[i00] ?? 1.0;
  const s10 = speeds[i10] ?? 1.0;
  const s01 = speeds[i01] ?? 1.0;
  const s11 = speeds[i11] ?? 1.0;
  const topSpeed = s00 + (s10 - s00) * fx;
  const botSpeed = s01 + (s11 - s01) * fx;
  const speed = topSpeed + (botSpeed - topSpeed) * fy;

  return { angle, speed };
}

// ─── fieldDivergence ─────────────────────────────────────────────────────────

/**
 * Estimate perpendicular divergence at (x, y) by sampling the angle grid
 * at ±sampleDist along the local perpendicular direction.
 *
 * Positive = field fans outward (diverging); negative = converging.
 * Returns 0 at boundary or when perpendicular direction is undefined.
 */
export function fieldDivergence(
  field: ComputedField,
  x: number,
  y: number,
  sampleDist: number,
): number {
  const centre = sampleField(field, x, y);
  const angle = centre.angle;

  // Perpendicular direction (left normal)
  const nx = -Math.sin(angle);
  const ny = Math.cos(angle);

  const left = sampleField(field, x + nx * sampleDist, y + ny * sampleDist);
  const right = sampleField(field, x - nx * sampleDist, y - ny * sampleDist);

  // Angular divergence: positive when left angles out and right angles in
  return Math.sin(left.angle - angle) + Math.sin(angle - right.angle);
}
