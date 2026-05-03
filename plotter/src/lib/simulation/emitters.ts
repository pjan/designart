import { addParticle } from './particles.ts';
import { rangeValue } from './utils.ts';
import type {
  BaseEmitterOptions,
  CircleEmitterOptions,
  GridEmitterOptions,
  LineEmitterOptions,
  ParticleBuffer,
  ParticleEmitter,
  ParticleInit,
  PathEmitterOptions,
  PointEmitterOptions,
  RectEmitterOptions,
  RingEmitterOptions,
  SdfEmitterOptions,
  SimulationRuntime,
  Vec2,
} from './types.ts';

interface EmitterPosition {
  readonly x: number;
  readonly y: number;
}

function particleInit(base: BaseEmitterOptions, x: number, y: number, runtime: SimulationRuntime, center?: Vec2): ParticleInit {
  let vx = 0;
  let vy = 0;
  const velocity = base.velocity;
  if (velocity?.mode === 'fixed') {
    vx = velocity.vx;
    vy = velocity.vy;
  } else if (velocity) {
    const speed = rangeValue(velocity.speed, 0, runtime);
    let angle = runtime.rng.float(0, Math.PI * 2);
    if ((velocity.mode === 'radial' || velocity.mode === 'tangential') && center) {
      angle = Math.atan2(y - center.y, x - center.x);
      if (velocity.mode === 'tangential') angle += Math.PI * 0.5;
    }
    vx = Math.cos(angle) * speed;
    vy = Math.sin(angle) * speed;
  }
  return {
    x,
    y,
    vx,
    vy,
    life: rangeValue(base.life, 0, runtime),
    radius: rangeValue(base.radius, 1, runtime),
    species: base.species,
    colorIndex: base.colorIndex,
    alpha: base.alpha,
    flags: base.flags,
  };
}

function emitLoop(buffer: ParticleBuffer, count: number, runtime: SimulationRuntime, options: BaseEmitterOptions, sample: (i: number) => { x: number; y: number; center?: Vec2 } | null): number {
  const target = options.burst ? buffer.capacity : count;
  let emitted = 0;
  for (let i = 0; i < target; i++) {
    const next = sample(i);
    if (!next) continue;
    if (addParticle(buffer, particleInit(options, next.x, next.y, runtime, next.center)) < 0) break;
    emitted++;
  }
  return emitted;
}

export function pointEmitter(options: PointEmitterOptions): ParticleEmitter {
  return {
    kind: 'point',
    emit(buffer, count, runtime) {
      return emitLoop(buffer, count, runtime, options, () => ({ ...options.point, center: options.point }));
    },
  };
}

export function lineEmitter(options: LineEmitterOptions): ParticleEmitter {
  return {
    kind: 'line',
    emit(buffer, count, runtime) {
      return emitLoop(buffer, count, runtime, options, () => {
        const t = runtime.rng.next();
        return {
          x: options.a.x + (options.b.x - options.a.x) * t,
          y: options.a.y + (options.b.y - options.a.y) * t,
        };
      });
    },
  };
}

export function rectEmitter(options: RectEmitterOptions): ParticleEmitter {
  return {
    kind: 'rect',
    emit(buffer, count, runtime) {
      return emitLoop(buffer, count, runtime, options, () => ({
        x: runtime.rng.float(options.bounds.x, options.bounds.x + options.bounds.width),
        y: runtime.rng.float(options.bounds.y, options.bounds.y + options.bounds.height),
      }));
    },
  };
}

export function circleEmitter(options: CircleEmitterOptions): ParticleEmitter {
  return {
    kind: 'circle',
    emit(buffer, count, runtime) {
      return emitLoop(buffer, count, runtime, options, () => {
        const angle = runtime.rng.float(0, Math.PI * 2);
        const radius = Math.sqrt(runtime.rng.next()) * options.radius;
        return {
          x: options.center.x + Math.cos(angle) * radius,
          y: options.center.y + Math.sin(angle) * radius,
          center: options.center,
        };
      });
    },
  };
}

export function ringEmitter(options: RingEmitterOptions): ParticleEmitter {
  return {
    kind: 'ring',
    emit(buffer, count, runtime) {
      return emitLoop(buffer, count, runtime, options, () => {
        const angle = runtime.rng.float(0, Math.PI * 2);
        const radius = options.radius + runtime.rng.float(-(options.thickness ?? 0) * 0.5, (options.thickness ?? 0) * 0.5);
        return {
          x: options.center.x + Math.cos(angle) * radius,
          y: options.center.y + Math.sin(angle) * radius,
          center: options.center,
        };
      });
    },
  };
}

export function pathEmitter(options: PathEmitterOptions): ParticleEmitter {
  return {
    kind: 'path',
    emit(buffer, count, runtime) {
      return emitLoop(buffer, count, runtime, options, () => {
        if (options.points.length === 0) return null;
        const point = options.points[runtime.rng.int(0, options.points.length - 1)] ?? options.points[0];
        if (!point) return null;
        const jitter = options.jitter ?? 0;
        return {
          x: point.x + runtime.rng.float(-jitter, jitter),
          y: point.y + runtime.rng.float(-jitter, jitter),
        };
      });
    },
  };
}

export function sdfEmitter(options: SdfEmitterOptions): ParticleEmitter {
  return {
    kind: 'sdf',
    emit(buffer, count, runtime) {
      const target = options.burst ? buffer.capacity : count;
      let emitted = 0;
      let attempts = 0;
      const maxAttempts = options.maxAttempts ?? target * 20;
      while (emitted < target && attempts++ < maxAttempts) {
        const x = runtime.rng.float(options.bounds.x, options.bounds.x + options.bounds.width);
        const y = runtime.rng.float(options.bounds.y, options.bounds.y + options.bounds.height);
        if (options.sdf(x, y) > 0) continue;
        if (addParticle(buffer, particleInit(options, x, y, runtime)) < 0) break;
        emitted++;
      }
      return emitted;
    },
  };
}

export function gridEmitter(options: GridEmitterOptions): ParticleEmitter {
  return {
    kind: 'grid',
    emit(buffer, count, runtime) {
      const positions: EmitterPosition[] = [];
      const cols = Math.max(1, Math.floor(options.columns));
      const rows = Math.max(1, Math.floor(options.rows));
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const x = options.bounds.x + (cols === 1 ? 0.5 : col / (cols - 1)) * options.bounds.width;
          const y = options.bounds.y + (rows === 1 ? 0.5 : row / (rows - 1)) * options.bounds.height;
          positions.push({ x, y });
        }
      }
      return emitLoop(buffer, count, runtime, options, (i) => {
        const point = positions[i % positions.length];
        if (!point) return null;
        const jitter = options.jitter ?? 0;
        return { x: point.x + runtime.rng.float(-jitter, jitter), y: point.y + runtime.rng.float(-jitter, jitter) };
      });
    },
  };
}
