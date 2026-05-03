import type { Rect, Vec2 } from '$lib/geometry';
import type { FieldSampler } from './streamline.ts';
import type { FieldSample } from './evaluate.ts';

// ─── Types ────────────────────────────────────────────────────────────────────

export type AttractorFalloff = 'none' | 'inverseDistance' | 'inverseSquare' | 'gaussian' | 'smoothstep';

export interface PointAttractor {
  readonly position: Vec2;
  readonly strength: number;
  readonly radius?: number;
}

export interface PointAttractorFieldOptions {
  readonly attractors: readonly PointAttractor[];
  readonly falloff?: AttractorFalloff;
  readonly normalize?: boolean;
  readonly baseSpeed?: number;
  readonly softening?: number;
}

export interface StrangeAttractorFieldOptions {
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly d: number;
  readonly domain?: Rect;
  readonly scale?: number;
  readonly center?: Vec2;
  readonly normalize?: boolean;
}

export type CliffordAttractorFieldOptions = StrangeAttractorFieldOptions;
export type DeJongAttractorFieldOptions = StrangeAttractorFieldOptions;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function smoothstep01(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

function applyFalloff(
  distance: number,
  radius: number | undefined,
  falloff: AttractorFalloff,
  softening: number,
): number {
  const d = distance + softening;
  switch (falloff) {
    case 'none':
      return 1;
    case 'inverseDistance':
      return 1 / d;
    case 'inverseSquare':
      return 1 / (d * d);
    case 'gaussian': {
      const r = radius ?? 100;
      const sigma = r / 3;
      return Math.exp(-(distance * distance) / (2 * sigma * sigma));
    }
    case 'smoothstep': {
      const r = radius ?? 100;
      if (distance >= r) return 0;
      return 1 - smoothstep01(distance / r);
    }
  }
}

// ─── Point attractor field ────────────────────────────────────────────────────

export function pointAttractorField(options: PointAttractorFieldOptions): FieldSampler {
  const { attractors, normalize = false, baseSpeed = 1, softening = 1 } = options;
  const falloff = options.falloff ?? 'inverseDistance';

  return {
    sample(x: number, y: number): FieldSample {
      let vx = 0;
      let vy = 0;

      for (const attractor of attractors) {
        const dx = attractor.position.x - x;
        const dy = attractor.position.y - y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const weight = attractor.strength * applyFalloff(dist, attractor.radius, falloff, softening);

        if (dist > softening * 0.001) {
          vx += (dx / dist) * weight;
          vy += (dy / dist) * weight;
        }
      }

      const mag = Math.sqrt(vx * vx + vy * vy);
      if (mag < 1e-12) {
        return { angle: 0, speed: 0 };
      }

      const angle = Math.atan2(vy, vx);
      const speed = normalize && mag > 0 ? baseSpeed : mag * baseSpeed;
      return { angle, speed };
    },
  };
}

// ─── Clifford attractor field ─────────────────────────────────────────────────

export function cliffordAttractorField(options: CliffordAttractorFieldOptions): FieldSampler {
  const { a, b, c, d, scale = 0.01, center, normalize = false } = options;
  const cx = center?.x ?? 0;
  const cy = center?.y ?? 0;

  return {
    sample(x: number, y: number): FieldSample {
      const sx = (x - cx) * scale;
      const sy = (y - cy) * scale;

      const vx = Math.sin(a * sy) + c * Math.cos(a * sx);
      const vy = Math.sin(b * sx) + d * Math.cos(b * sy);

      const angle = Math.atan2(vy, vx);
      const mag = Math.sqrt(vx * vx + vy * vy);
      const speed = normalize ? 1 : mag;

      return { angle, speed };
    },
  };
}

// ─── De Jong attractor field ──────────────────────────────────────────────────

export function deJongAttractorField(options: DeJongAttractorFieldOptions): FieldSampler {
  const { a, b, c, d, scale = 0.01, center, normalize = false } = options;
  const cx = center?.x ?? 0;
  const cy = center?.y ?? 0;

  return {
    sample(x: number, y: number): FieldSample {
      const sx = (x - cx) * scale;
      const sy = (y - cy) * scale;

      const dx = Math.sin(a * sy) - Math.cos(b * sx);
      const dy = Math.sin(c * sx) - Math.cos(d * sy);

      const angle = Math.atan2(dy, dx);
      const mag = Math.sqrt(dx * dx + dy * dy);
      const speed = normalize ? 1 : mag;

      return { angle, speed };
    },
  };
}
