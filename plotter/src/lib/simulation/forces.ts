import { smoothstep } from '$lib/math';
import { EPSILON } from './utils.ts';
import type {
  CurlNoiseForceOptions,
  FieldForceOptions,
  ForceFalloff,
  MatrixForceOptions,
  NoiseAngleForceOptions,
  ParticleForce,
  ParticleSystem,
  RadialAttractorForceOptions,
  SpiralForceOptions,
  SpringForceOptions,
  VortexForceOptions,
} from './types.ts';

function eachActive(system: ParticleSystem, fn: (index: number) => void): void {
  const buffer = system.particles;
  for (let index = 0; index < buffer.count; index++) {
    if (buffer.active[index] === 1) fn(index);
  }
}

function falloffValue(distance: number, radius: number | undefined, falloff: ForceFalloff = 'none'): number {
  if (radius !== undefined && radius > 0 && distance > radius) return 0;
  if (falloff === 'none') return 1;
  if (falloff === 'linear') return Math.max(0, 1 - distance / Math.max(radius ?? distance, EPSILON));
  if (falloff === 'inverseDistance') return 1 / Math.max(distance, EPSILON);
  if (falloff === 'inverseSquare') return 1 / Math.max(distance * distance, EPSILON);
  return 1 - smoothstep(0, Math.max(radius ?? distance, EPSILON), distance);
}

export function gravityForce(x: number, y: number): ParticleForce {
  return {
    kind: 'gravity',
    apply(system) {
      eachActive(system, (index) => {
        system.particles.ax[index] = (system.particles.ax[index] ?? 0) + x;
        system.particles.ay[index] = (system.particles.ay[index] ?? 0) + y;
      });
    },
  };
}

export function windForce(x: number, y: number): ParticleForce {
  return { ...gravityForce(x, y), kind: 'wind' };
}

export function dragForce(coefficient: number): ParticleForce {
  return {
    kind: 'drag',
    apply(system) {
      eachActive(system, (index) => {
        system.particles.ax[index] = (system.particles.ax[index] ?? 0) - (system.particles.vx[index] ?? 0) * coefficient;
        system.particles.ay[index] = (system.particles.ay[index] ?? 0) - (system.particles.vy[index] ?? 0) * coefficient;
      });
    },
  };
}

export function radialAttractorForce(options: RadialAttractorForceOptions): ParticleForce {
  return {
    kind: 'radialAttractor',
    apply(system) {
      eachActive(system, (index) => {
        const dx = options.center.x - (system.particles.x[index] ?? 0);
        const dy = options.center.y - (system.particles.y[index] ?? 0);
        const distance = Math.hypot(dx, dy);
        if (distance <= EPSILON) return;
        const f = options.strength * falloffValue(distance, options.radius, options.falloff);
        system.particles.ax[index] = (system.particles.ax[index] ?? 0) + dx / distance * f;
        system.particles.ay[index] = (system.particles.ay[index] ?? 0) + dy / distance * f;
      });
    },
  };
}

export function vortexForce(options: VortexForceOptions): ParticleForce {
  return {
    kind: 'vortex',
    apply(system) {
      eachActive(system, (index) => {
        const dx = options.center.x - (system.particles.x[index] ?? 0);
        const dy = options.center.y - (system.particles.y[index] ?? 0);
        const distance = Math.hypot(dx, dy);
        if (distance <= EPSILON) return;
        const f = options.strength * falloffValue(distance, options.radius, options.falloff);
        system.particles.ax[index] = (system.particles.ax[index] ?? 0) - dy / distance * f;
        system.particles.ay[index] = (system.particles.ay[index] ?? 0) + dx / distance * f;
      });
    },
  };
}

export function spiralForce(options: SpiralForceOptions): ParticleForce {
  return {
    kind: 'spiral',
    apply(system) {
      eachActive(system, (index) => {
        const dx = options.center.x - (system.particles.x[index] ?? 0);
        const dy = options.center.y - (system.particles.y[index] ?? 0);
        const distance = Math.hypot(dx, dy);
        if (distance <= EPSILON) return;
        const radial = options.radialStrength * falloffValue(distance, options.radius, options.falloff);
        const tangential = options.tangentialStrength * falloffValue(distance, options.radius, options.falloff);
        system.particles.ax[index] = (system.particles.ax[index] ?? 0) + dx / distance * radial - dy / distance * tangential;
        system.particles.ay[index] = (system.particles.ay[index] ?? 0) + dy / distance * radial + dx / distance * tangential;
      });
    },
  };
}

export function fieldForce(options: FieldForceOptions): ParticleForce {
  const strength = options.strength ?? 1;
  return {
    kind: 'field',
    apply(system) {
      eachActive(system, (index) => {
        const sample = options.sampler.sample(system.particles.x[index] ?? 0, system.particles.y[index] ?? 0, system.time);
        if (!Number.isFinite(sample.x) || !Number.isFinite(sample.y)) return;
        system.particles.ax[index] = (system.particles.ax[index] ?? 0) + sample.x * strength;
        system.particles.ay[index] = (system.particles.ay[index] ?? 0) + sample.y * strength;
      });
    },
  };
}

export function noiseAngleForce(options: NoiseAngleForceOptions): ParticleForce {
  return {
    kind: 'noiseAngle',
    apply(system) {
      const octaves = Math.max(1, Math.floor(options.octaves ?? 1));
      const lacunarity = options.lacunarity ?? 2;
      const gain = options.gain ?? 0.5;
      eachActive(system, (index) => {
        let fx = 0;
        let fy = 0;
        let amp = 1;
        let freq = 1;
        for (let octave = 0; octave < octaves; octave++) {
          const angle = options.angleAt((system.particles.x[index] ?? 0) * freq, (system.particles.y[index] ?? 0) * freq, system.time);
          fx += Math.cos(angle) * amp;
          fy += Math.sin(angle) * amp;
          amp *= gain;
          freq *= lacunarity;
        }
        system.particles.ax[index] = (system.particles.ax[index] ?? 0) + fx * options.strength;
        system.particles.ay[index] = (system.particles.ay[index] ?? 0) + fy * options.strength;
      });
    },
  };
}

export function curlNoiseForce(options: CurlNoiseForceOptions): ParticleForce {
  const epsilon = options.epsilon ?? 0.001;
  return {
    kind: 'curlNoise',
    apply(system) {
      eachActive(system, (index) => {
        const x = system.particles.x[index] ?? 0;
        const y = system.particles.y[index] ?? 0;
        const vx = (options.noise(x, y + epsilon, system.time) - options.noise(x, y - epsilon, system.time)) / (2 * epsilon);
        const vy = -(options.noise(x + epsilon, y, system.time) - options.noise(x - epsilon, y, system.time)) / (2 * epsilon);
        system.particles.ax[index] = (system.particles.ax[index] ?? 0) + vx * options.strength;
        system.particles.ay[index] = (system.particles.ay[index] ?? 0) + vy * options.strength;
      });
    },
  };
}

export function springForce(options: SpringForceOptions): ParticleForce {
  return {
    kind: 'spring',
    apply(system) {
      eachActive(system, (index) => {
        const dx = (options.targetX[index] ?? 0) - (system.particles.x[index] ?? 0);
        const dy = (options.targetY[index] ?? 0) - (system.particles.y[index] ?? 0);
        system.particles.ax[index] = (system.particles.ax[index] ?? 0) + options.stiffness * dx - (options.damping ?? 0) * (system.particles.vx[index] ?? 0);
        system.particles.ay[index] = (system.particles.ay[index] ?? 0) + options.stiffness * dy - (options.damping ?? 0) * (system.particles.vy[index] ?? 0);
      });
    },
  };
}

export function matrixForce(options: MatrixForceOptions): ParticleForce {
  const strength = options.strength ?? 1;
  const origin = options.origin ?? { x: 0, y: 0 };
  return {
    kind: 'matrix',
    apply(system) {
      eachActive(system, (index) => {
        const rx = (system.particles.x[index] ?? 0) - origin.x;
        const ry = (system.particles.y[index] ?? 0) - origin.y;
        system.particles.ax[index] = (system.particles.ax[index] ?? 0) + (options.a11 * rx + options.a12 * ry) * strength;
        system.particles.ay[index] = (system.particles.ay[index] ?? 0) + (options.a21 * rx + options.a22 * ry) * strength;
      });
    },
  };
}
