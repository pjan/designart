import { describe, expect, it } from 'vitest';
import { createRandomStream } from '../../src/lib/random/index.ts';
import {
  addConstraint,
  addParticle,
  cellularAliveCells,
  createCellularGrid,
  createConstraintBuffer,
  createDifferentialGrowthSystem,
  createDlaGrid,
  createDlaWalkers,
  createGrayScottGrid,
  createParticleBuffer,
  createParticleSystem,
  createPhysarumSystem,
  createSpaceColonizationSystem,
  gravityForce,
  gridEmitter,
  matrixForce,
  pointEmitter,
  radialAttractorForce,
  sampleAttractorTrajectory,
  seedCellularCells,
  seedDla,
  seedGrayScottPatch,
  solveConstraints,
  spawnDlaWalkers,
  spiralForce,
  stepDifferentialGrowth,
  stepDla,
  stepGrayScott,
  stepLifeLike,
  stepParticleSystem,
  stepPhysarum,
  stepSpaceColonization,
  wrapParticleBounds,
} from '../../src/lib/simulation/index.ts';

function runtime(seed = 123) {
  return { rng: createRandomStream(seed, 'simulation-test') };
}

describe('simulation particles', () => {
  it('reuses inactive slots while count remains a high-water mark', () => {
    const buffer = createParticleBuffer(3);
    const a = addParticle(buffer, { x: 1, y: 2 });
    const b = addParticle(buffer, { x: 3, y: 4 });

    buffer.active[a] = 0;
    const c = addParticle(buffer, { x: 5, y: 6 });

    expect(b).toBe(1);
    expect(c).toBe(a);
    expect(buffer.count).toBe(2);
    expect(buffer.x[c]).toBe(5);
  });

  it('keeps Verlet previous positions before advancing', () => {
    const system = createParticleSystem({ capacity: 1 });
    const index = addParticle(system.particles, { x: 2, y: 0 });
    system.particles.previousX[index] = 1;

    stepParticleSystem(system, { dt: 1, method: 'verlet', forces: [], clearAcceleration: true });

    expect(system.particles.x[index]).toBeCloseTo(3);
    expect(system.particles.previousX[index]).toBeCloseTo(2);
    expect(system.particles.vx[index]).toBeCloseTo(1);
  });

  it('applies forces and boundary policies through the system step', () => {
    const system = createParticleSystem({ capacity: 2 });
    addParticle(system.particles, { x: 9, y: 5, vx: 3, vy: 0 });

    const result = stepParticleSystem(system, {
      dt: 1,
      forces: [gravityForce(0, 1)],
      boundary: { mode: 'wrap', bounds: { x: 0, y: 0, width: 10, height: 10 } },
    });

    expect(result.wrapped).toBe(1);
    expect(system.particles.y[0]).toBe(6);
    expect(system.particles.vy[0]).toBe(1);
  });
});

describe('simulation forces and emitters', () => {
  it('computes radial, spiral, and matrix forces without creating nested force objects', () => {
    const system = createParticleSystem({ capacity: 3 });
    addParticle(system.particles, { x: 1, y: 0 });

    radialAttractorForce({ center: { x: 0, y: 0 }, strength: 2 }).apply(system, 1);
    expect(system.particles.ax[0]).toBeCloseTo(-2);
    expect(system.particles.ay[0]).toBeCloseTo(0);

    system.particles.ax[0] = 0;
    system.particles.ay[0] = 0;
    spiralForce({ center: { x: 0, y: 0 }, radialStrength: 1, tangentialStrength: 2 }).apply(system, 1);
    expect(system.particles.ax[0]).toBeCloseTo(-1);
    expect(system.particles.ay[0]).toBeCloseTo(-2);

    system.particles.ax[0] = 0;
    system.particles.ay[0] = 0;
    matrixForce({ a11: 0, a12: -1, a21: 1, a22: 0 }).apply(system, 1);
    expect(system.particles.ax[0]).toBeCloseTo(0);
    expect(system.particles.ay[0]).toBeCloseTo(1);
  });

  it('emits deterministic points and grid samples into particle buffers', () => {
    const buffer = createParticleBuffer(5);
    const emittedPoint = pointEmitter({ point: { x: 2, y: 3 }, velocity: { mode: 'fixed', vx: 1, vy: -1 }, life: 4 }).emit(buffer, 1, runtime());
    const emittedGrid = gridEmitter({ bounds: { x: 0, y: 0, width: 10, height: 10 }, columns: 2, rows: 2 }).emit(buffer, 4, runtime());

    expect(emittedPoint).toBe(1);
    expect(emittedGrid).toBe(4);
    expect(buffer.count).toBe(5);
    expect(buffer.x[0]).toBe(2);
    expect(buffer.vx[0]).toBe(1);
    expect(buffer.life[0]).toBe(4);
  });
});

describe('simulation automata and fields', () => {
  it('steps Conway Life blinker with explicit buffer swapping', () => {
    const grid = createCellularGrid({ columns: 5, rows: 5 });
    seedCellularCells(grid, [{ col: 2, row: 1 }, { col: 2, row: 2 }, { col: 2, row: 3 }]);

    stepLifeLike(grid);

    expect(cellularAliveCells(grid)).toEqual([{ col: 1, row: 2 }, { col: 2, row: 2 }, { col: 3, row: 2 }]);
    expect(grid.generation).toBe(1);
  });

  it('mutates Gray-Scott buffers and exposes scalar fields', () => {
    const grid = createGrayScottGrid({ columns: 5, rows: 5 });
    const initialA = grid.a;
    seedGrayScottPatch(grid, { x: 2, y: 2, width: 1, height: 1, a: 0.5, b: 1 });

    stepGrayScott(grid, { diffusionA: 1, diffusionB: 0.5, feed: 0.055, kill: 0.062, dt: 1 }, { boundary: 'wrap' });

    expect(grid.generation).toBe(1);
    expect(grid.a).not.toBe(initialA);
    expect(grid.b[12]).toBeLessThan(1);
  });

  it('samples chaotic attractors after burn-in', () => {
    const points = sampleAttractorTrajectory('clifford', { x: 0, y: 0 }, { a: -1.4, b: 1.6, c: 1, d: 0.7 }, { count: 16, burnIn: 4, scale: 10 });

    expect(points).toHaveLength(16);
    expect(points.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y))).toBe(true);
  });
});

describe('simulation growth systems', () => {
  it('moves biased DLA walkers and sticks to occupied neighbors', () => {
    const grid = createDlaGrid({ columns: 9, rows: 9 });
    const walkers = createDlaWalkers(4);
    seedDla(grid, [{ col: 4, row: 4 }]);
    spawnDlaWalkers(walkers, grid, { mode: 'circle', center: { col: 4, row: 4 }, launchRadius: 1, count: 2 }, runtime(7));

    const result = stepDla(grid, walkers, { neighborhood: '8', walkerStepsPerFrame: 10, bias: { x: 1, y: 0 }, stickProbability: 1 }, runtime(8));

    expect(result.moved).toBeGreaterThan(0);
    expect(grid.occupiedCount).toBeGreaterThanOrEqual(1);
  });

  it('solves distance constraints toward rest length', () => {
    const particles = createParticleBuffer(2);
    addParticle(particles, { x: 0, y: 0 });
    addParticle(particles, { x: 10, y: 0 });
    const constraints = createConstraintBuffer(1);
    addConstraint(constraints, 0, 1, 4, 1);

    solveConstraints(constraints, particles, { iterations: 1 });

    expect(particles.x[0]).toBeCloseTo(3);
    expect(particles.x[1]).toBeCloseTo(7);
  });

  it('uses stored differential-growth options for subdivision', () => {
    const system = createDifferentialGrowthSystem({
      points: [{ x: 0, y: 0 }, { x: 40, y: 0 }],
      nodeCapacity: 8,
      repulsionRadius: 5,
      repulsionStrength: 0.5,
      maxEdgeLength: 20,
      constraintIterations: 2,
    }, runtime());

    const result = stepDifferentialGrowth(system, { dt: 1, subdivide: true });

    expect(result.subdivided).toBe(1);
    expect(result.constraintIterations).toBe(2);
    expect(system.particles.count).toBe(3);
  });

  it('uses stored space-colonization radii and step length', () => {
    const system = createSpaceColonizationSystem({
      nodeCapacity: 4,
      attractorCount: 1,
      attractorBounds: { x: 10, y: 0, width: 0, height: 0 },
      rootPositions: [{ x: 0, y: 0 }],
      perceptionRadius: 20,
      killDistance: 1,
      stepLength: 5,
      branchAngleLimit: Math.PI,
    }, runtime());

    const result = stepSpaceColonization(system, { maxGrowth: 1 });

    expect(result.grown).toBe(1);
    expect(system.tree.x[1]).toBeCloseTo(5);
    expect(system.tree.y[1]).toBeCloseTo(0);
  });

  it('steps physarum agents and normalizes deposited trails', () => {
    const system = createPhysarumSystem({
      agentCount: 4,
      gridColumns: 8,
      gridRows: 8,
      bounds: { x: 0, y: 0, width: 8, height: 8 },
    }, runtime());

    const result = stepPhysarum(system, {
      sensorDistance: 1,
      sensorAngle: Math.PI / 4,
      turnSpeed: 1,
      moveSpeed: 1,
      depositAmount: 1,
      decayRate: 0,
      diffuseRadius: 1,
      diffuseWeight: 0.25,
    }, { dt: 1 }, runtime());

    expect(result.deposited).toBe(4);
    expect(Math.max(...system.grid.trail)).toBeGreaterThan(0);
  });

  it('wraps bounds in-place for raw particle buffers', () => {
    const buffer = createParticleBuffer(1);
    addParticle(buffer, { x: 11, y: -1 });

    const wrapped = wrapParticleBounds(buffer, { x: 0, y: 0, width: 10, height: 10 });

    expect(wrapped).toBe(1);
    expect(buffer.x[0]).toBeGreaterThanOrEqual(0);
    expect(buffer.y[0]).toBeGreaterThanOrEqual(0);
  });
});
