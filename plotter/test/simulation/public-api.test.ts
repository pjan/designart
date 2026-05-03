import { describe, expect, it } from 'vitest';
import {
  addParticle,
  circleEmitter,
  createBoidSystem,
  createCellularGrid,
  createDlaGrid,
  createGrayScottGrid,
  createParticleBuffer,
  createParticleSystem,
  gravityForce,
  pointEmitter,
  stepParticleSystem,
} from '../../src/lib/simulation/index.ts';

describe('simulation public API', () => {
  it('exports particle, force, emitter, agent, grid, and reaction-diffusion entry points', () => {
    expect(typeof createParticleBuffer).toBe('function');
    expect(typeof addParticle).toBe('function');
    expect(typeof createParticleSystem).toBe('function');
    expect(typeof stepParticleSystem).toBe('function');
    expect(typeof gravityForce).toBe('function');
    expect(typeof pointEmitter).toBe('function');
    expect(typeof circleEmitter).toBe('function');
    expect(typeof createBoidSystem).toBe('function');
    expect(typeof createCellularGrid).toBe('function');
    expect(typeof createDlaGrid).toBe('function');
    expect(typeof createGrayScottGrid).toBe('function');
  });
});
