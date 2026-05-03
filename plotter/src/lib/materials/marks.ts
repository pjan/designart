import type { Vec2 } from '$lib/geometry';
import type {
  DotMaterialMark,
  LineMaterialMark,
  MaterialBlendMode,
  MaterialColor,
  MaterialDrybrushOptions,
  MaterialRuntime,
  ParticleTrailMaterialMark,
  RingMaterialMark,
} from './types.ts';

type Bounds = { readonly minX: number; readonly minY: number; readonly maxX: number; readonly maxY: number };
type Range = readonly [min: number, max: number];

function randRange(range: Range, runtime: MaterialRuntime): number {
  return runtime.rng.float(Math.min(range[0], range[1]), Math.max(range[0], range[1]));
}

function randPoint(bounds: Bounds, runtime: MaterialRuntime): Vec2 {
  return {
    x: runtime.rng.float(bounds.minX, bounds.maxX),
    y: runtime.rng.float(bounds.minY, bounds.maxY),
  };
}

function dryOpacity(base: number, point: Vec2, options: MaterialDrybrushOptions): number {
  if (!options.paperHeightField || options.drybrushThreshold === undefined) return base;
  const threshold = options.drybrushThreshold;
  const softness = options.drybrushSoftness ?? 0.1;
  const h = options.paperHeightField.sample(point.x, point.y);
  const t = Math.max(0, Math.min(1, (h - threshold) / Math.max(1e-9, softness)));
  return base * t * t * (3 - 2 * t);
}

export function speckleMarks(options: {
  readonly bounds: Bounds;
  readonly count: number;
  readonly radius: Range;
  readonly opacity: Range;
  readonly color?: MaterialColor;
} & MaterialDrybrushOptions, runtime: MaterialRuntime): readonly DotMaterialMark[] {
  const out: DotMaterialMark[] = [];
  for (let i = 0; i < options.count; i++) {
    const center = randPoint(options.bounds, runtime);
    out.push({ kind: 'dot', center, radius: randRange(options.radius, runtime), opacity: dryOpacity(randRange(options.opacity, runtime), center, options), color: options.color });
  }
  return out;
}

export function microdotMarks(options: {
  readonly bounds: Bounds;
  readonly count: number;
  readonly radius: Range;
  readonly opacity: Range;
  readonly color?: MaterialColor;
  readonly blendMode?: MaterialBlendMode;
} & MaterialDrybrushOptions, runtime: MaterialRuntime): readonly DotMaterialMark[] {
  return speckleMarks(options, runtime).map((mark) => ({ ...mark, blendMode: options.blendMode }));
}

export function sparkleMarks(options: {
  readonly bounds: Bounds;
  readonly count: number;
  readonly radius: Range;
  readonly opacity: Range;
  readonly clusterSize?: Range;
  readonly color?: MaterialColor;
} & MaterialDrybrushOptions, runtime: MaterialRuntime): readonly DotMaterialMark[] {
  const out: DotMaterialMark[] = [];
  for (let i = 0; i < options.count; i++) {
    const origin = randPoint(options.bounds, runtime);
    const cluster = Math.max(1, Math.round(randRange(options.clusterSize ?? [1, 3], runtime)));
    for (let j = 0; j < cluster; j++) {
      const center = {
        x: origin.x + runtime.rng.float(-4, 4),
        y: origin.y + runtime.rng.float(-4, 4),
      };
      out.push({ kind: 'dot', center, radius: randRange(options.radius, runtime), opacity: dryOpacity(randRange(options.opacity, runtime), center, options), color: options.color });
    }
  }
  return out;
}

export function scratchMarks(options: {
  readonly bounds: Bounds;
  readonly count: number;
  readonly length: Range;
  readonly width: Range;
  readonly angle?: number;
  readonly angleJitter?: number;
  readonly opacity: Range;
  readonly color?: MaterialColor;
} & MaterialDrybrushOptions, runtime: MaterialRuntime): readonly LineMaterialMark[] {
  const out: LineMaterialMark[] = [];
  for (let i = 0; i < options.count; i++) {
    const a = randPoint(options.bounds, runtime);
    const angle = (options.angle ?? runtime.rng.float(0, Math.PI * 2)) + runtime.rng.float(-(options.angleJitter ?? 0), options.angleJitter ?? 0);
    const len = randRange(options.length, runtime);
    const b = { x: a.x + Math.cos(angle) * len, y: a.y + Math.sin(angle) * len };
    out.push({ kind: 'scratch', a, b, width: randRange(options.width, runtime), opacity: dryOpacity(randRange(options.opacity, runtime), a, options), color: options.color });
  }
  return out;
}

export function pigmentDotsAlongSegment(options: {
  readonly a: Vec2;
  readonly b: Vec2;
  readonly count: number;
  readonly offset: Range;
  readonly radius: Range;
  readonly opacity: Range;
  readonly color?: MaterialColor;
} & MaterialDrybrushOptions, runtime: MaterialRuntime): readonly DotMaterialMark[] {
  const dx = options.b.x - options.a.x;
  const dy = options.b.y - options.a.y;
  const len = Math.max(1e-9, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  const out: DotMaterialMark[] = [];
  for (let i = 0; i < options.count; i++) {
    const t = runtime.rng.next();
    const off = randRange(options.offset, runtime) * (runtime.rng.bool() ? 1 : -1);
    const center = { x: options.a.x + dx * t + nx * off, y: options.a.y + dy * t + ny * off };
    out.push({ kind: 'dot', center, radius: randRange(options.radius, runtime), opacity: dryOpacity(randRange(options.opacity, runtime), center, options), color: options.color });
  }
  return out;
}

export function brushStreaksInAABB(options: {
  readonly bounds: Bounds;
  readonly count: number;
  readonly width: Range;
  readonly length: Range;
  readonly orientation?: 'horizontal' | 'vertical' | 'mixed';
  readonly color?: MaterialColor;
  readonly background?: MaterialColor;
} & MaterialDrybrushOptions, runtime: MaterialRuntime): readonly LineMaterialMark[] {
  const out: LineMaterialMark[] = [];
  for (let i = 0; i < options.count; i++) {
    const a = randPoint(options.bounds, runtime);
    const orientation = options.orientation === 'mixed' || !options.orientation ? (runtime.rng.bool() ? 'horizontal' : 'vertical') : options.orientation;
    const len = randRange(options.length, runtime);
    const b = orientation === 'horizontal' ? { x: Math.min(options.bounds.maxX, a.x + len), y: a.y } : { x: a.x, y: Math.min(options.bounds.maxY, a.y + len) };
    out.push({ kind: 'streak', a, b, width: randRange(options.width, runtime), opacity: dryOpacity(runtime.rng.float(0.04, 0.24), a, options), color: options.color });
  }
  return out;
}

export function ringTextureMarks(options: {
  readonly bounds: Bounds;
  readonly count: number;
  readonly rx: Range;
  readonly ry: Range;
  readonly strokeWidth: Range;
  readonly opacity: Range;
  readonly color?: MaterialColor;
} & MaterialDrybrushOptions, runtime: MaterialRuntime): readonly RingMaterialMark[] {
  const out: RingMaterialMark[] = [];
  for (let i = 0; i < options.count; i++) {
    const center = randPoint(options.bounds, runtime);
    out.push({
      kind: 'ring',
      center,
      rx: randRange(options.rx, runtime),
      ry: randRange(options.ry, runtime),
      strokeWidth: randRange(options.strokeWidth, runtime),
      rotation: runtime.rng.float(0, Math.PI),
      opacity: dryOpacity(randRange(options.opacity, runtime), center, options),
      color: options.color,
    });
  }
  return out;
}

export function particleTrailMarks(options: {
  readonly starts: readonly Vec2[];
  readonly direction: number;
  readonly length: Range;
  readonly steps: Range;
  readonly radius: Range;
  readonly opacity: readonly [start: number, end: number];
  readonly color?: MaterialColor;
} & MaterialDrybrushOptions, runtime: MaterialRuntime): readonly ParticleTrailMaterialMark[] {
  return options.starts.map((start) => {
    const steps = Math.max(2, Math.round(randRange(options.steps, runtime)));
    const length = randRange(options.length, runtime);
    const points: Vec2[] = [];
    for (let i = 0; i < steps; i++) {
      const t = i / Math.max(1, steps - 1);
      points.push({
        x: start.x + Math.cos(options.direction) * length * t,
        y: start.y + Math.sin(options.direction) * length * t,
      });
    }
    return { kind: 'particleTrail', points, radius: randRange(options.radius, runtime), opacity: dryOpacity(options.opacity[0], start, options), fade: options.opacity, color: options.color };
  });
}
