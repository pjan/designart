import type { Vec2 } from './types.ts';

export interface RegularPolygonOptions {
  readonly center: Vec2;
  readonly radius: number;
  readonly sides: number;
  readonly rotation?: number;
}

export interface StarPolygonOptions {
  readonly center: Vec2;
  readonly outerRadius: number;
  readonly innerRadius: number;
  readonly points: number;
  readonly rotation?: number;
}

export interface IsometricQuadOptions {
  readonly origin: Vec2;
  readonly width: number;
  readonly height: number;
  readonly skewX?: number;
  readonly skewY?: number;
}

export type SteppedPolygonDirection = 'right' | 'left' | 'up' | 'down';

export interface SteppedPolygonOptions {
  readonly origin: Vec2;
  readonly stepWidth: number;
  readonly stepHeight: number;
  readonly steps: number;
  readonly direction?: SteppedPolygonDirection;
  readonly firstStepWidth?: number;
}

function assertFinite(value: number, name: string): void {
  if (!Number.isFinite(value)) throw new Error(`${name} must be finite`);
}

export function regularPolygon(options: RegularPolygonOptions): Vec2[] {
  const sides = Math.round(options.sides);
  if (sides < 3) throw new Error('regularPolygon requires at least 3 sides');
  if (!Number.isFinite(options.radius) || options.radius <= 0) {
    throw new Error('regularPolygon radius must be a positive finite number');
  }
  const rotation = options.rotation ?? 0;
  return Array.from({ length: sides }, (_, index) => {
    const angle = rotation + (index / sides) * Math.PI * 2;
    return {
      x: options.center.x + Math.cos(angle) * options.radius,
      y: options.center.y + Math.sin(angle) * options.radius,
    };
  });
}

export function starPolygon(options: StarPolygonOptions): Vec2[] {
  const points = Math.round(options.points);
  if (points < 2) throw new Error('starPolygon requires at least 2 points');
  if (!Number.isFinite(options.outerRadius) || options.outerRadius < 0) {
    throw new Error('starPolygon outerRadius must be a non-negative finite number');
  }
  if (!Number.isFinite(options.innerRadius) || options.innerRadius < 0) {
    throw new Error('starPolygon innerRadius must be a non-negative finite number');
  }
  const rotation = options.rotation ?? 0;
  return Array.from({ length: points * 2 }, (_, index) => {
    const radius = index % 2 === 0 ? options.outerRadius : options.innerRadius;
    const angle = rotation + (index / (points * 2)) * Math.PI * 2;
    return {
      x: options.center.x + Math.cos(angle) * radius,
      y: options.center.y + Math.sin(angle) * radius,
    };
  });
}

export function isometricQuad(options: IsometricQuadOptions): Vec2[] {
  const skewX = options.skewX ?? 0;
  const skewY = options.skewY ?? 0;
  const dx = skewX * options.width;
  const dy = skewY * options.height;
  const { origin, width, height } = options;
  return [
    { x: origin.x + dx, y: origin.y },
    { x: origin.x + width + dx, y: origin.y + dy },
    { x: origin.x + width, y: origin.y + height + dy },
    { x: origin.x, y: origin.y + height },
  ];
}

export function steppedPolygon(options: SteppedPolygonOptions): Vec2[] {
  const steps = Math.round(options.steps);
  if (steps < 1) throw new Error('steppedPolygon requires at least 1 step');
  assertFinite(options.stepWidth, 'stepWidth');
  assertFinite(options.stepHeight, 'stepHeight');
  const firstStepWidth = options.firstStepWidth ?? options.stepWidth;
  assertFinite(firstStepWidth, 'firstStepWidth');

  const widths = Array.from({ length: steps }, (_, index) =>
    index === 0 ? firstStepWidth : options.stepWidth,
  );
  const profile: Vec2[] = [{ x: 0, y: 0 }];
  let x = 0;
  let y = 0;
  for (const width of widths) {
    x += width;
    profile.push({ x, y });
    y += options.stepHeight;
    profile.push({ x, y });
  }
  profile.push({ x: 0, y });

  const direction = options.direction ?? 'right';
  return profile.map((point) => {
    switch (direction) {
      case 'left':
        return { x: options.origin.x - point.x, y: options.origin.y + point.y };
      case 'up':
        return { x: options.origin.x + point.y, y: options.origin.y - point.x };
      case 'down':
        return { x: options.origin.x + point.y, y: options.origin.y + point.x };
      case 'right':
        return { x: options.origin.x + point.x, y: options.origin.y + point.y };
    }
  });
}
