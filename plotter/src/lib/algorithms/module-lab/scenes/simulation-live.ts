import type { Rect, Segment, Vec2 } from '$lib/geometry';
import { createRandomRoot } from '$lib/random';
import {
  addConstraint,
  addParticle,
  createBoidSystem,
  createCellularGrid,
  createConstraintBuffer,
  createDifferentialGrowthSystem,
  createDlaGrid,
  createDlaWalkers,
  createElementaryCaRow,
  createGrayScottGrid,
  createParticleBuffer,
  createParticleLifeSystem,
  createParticleSystem,
  createPhysarumSystem,
  createSpaceColonizationSystem,
  GRAY_SCOTT_PRESETS,
  gravityForce,
  matrixForce,
  randomizeCellularGrid,
  randomizeElementaryCaRow,
  randomParticleLifeRules,
  radialAttractorForce,
  seedDla,
  seedElementaryCaCenter,
  seedGrayScottPatch,
  solveConstraints,
  spawnDlaWalkers,
  spiralForce,
  stepBedheadAttractor,
  stepBoidSystem,
  stepCliffordAttractor,
  stepDeJongAttractor,
  stepDifferentialGrowth,
  stepDla,
  stepElementaryCa,
  stepFractalDreamAttractor,
  stepGrayScott,
  stepGumowskiMiraAttractor,
  stepHopalongAttractor,
  stepIkedaAttractor,
  stepParticleLife,
  stepParticleSystem,
  stepPhysarum,
  stepSpaceColonization,
  stepSvenssonAttractor,
  stepTinkerbellAttractor,
  vortexForce,
  fieldForce,
  type AttractorParams,
  type AttractorState,
  type BoundaryPolicy,
  type DifferentialGrowthSystem,
  type ElementaryCaRow,
  type GrayScottGrid,
  type LifeLikeRule,
  type ParticleBuffer,
  type ParticleForce,
  type ParticleLifeRules,
  type SimulationRuntime,
  type SpaceColonizationSystem,
} from '$lib/simulation';
import { stepLifeLike } from '$lib/simulation';
import type { ModuleLabParams, ModuleLabSimulationMode } from '../params.ts';

export interface LivePointBuffer {
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly previousX?: Float32Array;
  readonly previousY?: Float32Array;
  readonly active?: Uint8Array;
  readonly count: number;
}

export interface LiveSimulationFrame {
  readonly mode: ModuleLabSimulationMode;
  readonly bounds: Rect;
  readonly step: number;
  readonly points?: LivePointBuffer;
  readonly segments?: readonly Segment[];
  readonly grid?: {
    readonly columns: number;
    readonly rows: number;
    readonly values: Float32Array | Uint8Array;
  };
  readonly stats: readonly string[];
}

export interface SimulationAnimator {
  step(count: number): void;
  frame(): LiveSimulationFrame;
  reset(): void;
  destroy(): void;
}

type Stepper = {
  step(count: number): void;
  frame(): LiveSimulationFrame;
  destroy?(): void;
};

export function createSimulationAnimator(params: Readonly<ModuleLabParams>): SimulationAnimator {
  let stepper = createStepper(params);
  return {
    step(count: number) {
      stepper.step(Math.max(0, Math.floor(count)));
    },
    frame() {
      return stepper.frame();
    },
    reset() {
      stepper.destroy?.();
      stepper = createStepper(params);
    },
    destroy() {
      stepper.destroy?.();
    },
  };
}

function createStepper(params: Readonly<ModuleLabParams>): Stepper {
  const bounds = simulationBounds(params);
  const root = createRandomRoot(params.seed, { algorithm: 'module-lab.simulation.live' });
  const runtime = { rng: root.stream(params.simulation.mode) };
  const count = Math.max(1, Math.floor(params.simulation.count));

  switch (params.simulation.mode) {
    case 'boids':
      return createBoidsStepper(bounds, count, runtime, params);
    case 'particleLife':
      return createParticleLifeStepper(bounds, count, runtime, params);
    case 'cellular':
      return createCellularStepper(bounds, runtime, params);
    case 'elementaryCa':
      return createElementaryCaStepper(bounds, runtime, params);
    case 'dla':
      return createDlaStepper(bounds, count, runtime, params);
    case 'reactionDiffusion':
      return createReactionDiffusionStepper(bounds, params);
    case 'attractors':
      return createAttractorStepper(bounds, count, params);
    case 'physarum':
      return createPhysarumStepper(bounds, count, runtime, params);
    case 'constraints':
      return createConstraintStepper(bounds, params);
    case 'differentialGrowth':
      return createDifferentialGrowthStepper(bounds, runtime, params);
    case 'spaceColonization':
      return createSpaceColonizationStepper(bounds, runtime, params);
    case 'forces':
    case 'field':
    case 'particles':
      return createParticleStepper(params.simulation.mode, bounds, count, runtime, params);
  }
}

function createParticleStepper(
  mode: ModuleLabSimulationMode,
  bounds: Rect,
  count: number,
  runtime: SimulationRuntime,
  params: Readonly<ModuleLabParams>,
): Stepper {
  const system = createParticleSystem({ capacity: count, bounds });
  const particle = params.simulation.particle;
  for (let index = 0; index < count; index++) {
    const point = particleEmitterPoint(index, count, bounds, params, runtime);
    const angle = runtime.rng.float(0, Math.PI * 2);
    const speed = runtime.rng.float(
      Math.min(particle.initialSpeedMin, particle.initialSpeedMax),
      Math.max(particle.initialSpeedMin, particle.initialSpeedMax),
    );
    addParticle(system.particles, {
      x: point.x,
      y: point.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: runtime.rng.float(
        Math.min(particle.radiusMin, particle.radiusMax),
        Math.max(particle.radiusMin, particle.radiusMax),
      ),
    });
  }
  const center = { x: bounds.x + bounds.width * 0.5, y: bounds.y + bounds.height * 0.5 };
  const forces = particleForces(mode, bounds, center, params);
  const boundary = simulationBoundary(params, bounds);

  return {
    step(count) {
      for (let index = 0; index < count; index++) {
        stepParticleSystem(system, {
          dt: positive(params.simulation.dt, 1),
          method: params.simulation.integrationMethod,
          damping: clamp(params.simulation.damping, 0, 1),
          maxSpeed: positive(params.simulation.maxSpeed, 3),
          forces,
          boundary,
        });
      }
    },
    frame() {
      return {
        mode,
        bounds,
        step: system.stepCount,
        points: particlePointView(system.particles),
        segments: params.simulation.showSegments
          ? particleVelocitySegments(system.particles, 9)
          : undefined,
        stats: [`simulation: ${mode}`, `particles: ${system.particles.count}`, `step: ${system.stepCount}`],
      };
    },
  };
}

function createBoidsStepper(
  bounds: Rect,
  count: number,
  runtime: SimulationRuntime,
  params: Readonly<ModuleLabParams>,
): Stepper {
  const boids = params.simulation.boids;
  const system = createBoidSystem(
    {
      count,
      bounds,
      initialSpeed: [
        Math.min(boids.initialSpeedMin, boids.initialSpeedMax),
        Math.max(boids.initialSpeedMin, boids.initialSpeedMax),
      ],
      radius: 2,
      speciesCount: boids.matchSpecies ? 3 : 1,
    },
    runtime,
  );
  const boundary = simulationBoundary(params, bounds);
  let averageNeighborCount = 0;
  return {
    step(count) {
      for (let index = 0; index < count; index++) {
        averageNeighborCount = stepBoidSystem(
          system,
          {
            perceptionRadius: positive(boids.perceptionRadius, 42),
            separationRadius: positive(boids.separationRadius, 18),
            separationWeight: boids.separationWeight,
            alignmentWeight: boids.alignmentWeight,
            cohesionWeight: boids.cohesionWeight,
            targetWeight: boids.targetWeight,
            maxSpeed: positive(boids.maxSpeed, 3),
            maxForce: positive(boids.maxForce, 0.12),
          },
          {
            dt: positive(params.simulation.dt, 1),
            target: { x: bounds.x + bounds.width * 0.5, y: bounds.y + bounds.height * 0.5 },
            boundary,
            matchSpecies: boids.matchSpecies,
          },
        ).averageNeighborCount;
      }
    },
    frame() {
      return {
        mode: 'boids',
        bounds,
        step: system.stepCount,
        points: particlePointView(system.particles),
        segments: params.simulation.showSegments
          ? particleVelocitySegments(system.particles, 11)
          : undefined,
        stats: [
          'simulation: boids',
          `boids: ${system.particles.count}`,
          `avg neighbors: ${averageNeighborCount.toFixed(2)}`,
          `step: ${system.stepCount}`,
        ],
      };
    },
  };
}

function createParticleLifeStepper(
  bounds: Rect,
  count: number,
  runtime: SimulationRuntime,
  params: Readonly<ModuleLabParams>,
): Stepper {
  const life = params.simulation.particleLife;
  const speciesCount = clampInteger(life.speciesCount, 1, 8);
  const system = createParticleLifeSystem(
    { count, bounds, speciesCount, initialSpeed: [0, positive(params.simulation.maxSpeed, 3)] },
    runtime,
  );
  const rules: ParticleLifeRules = {
    ...randomParticleLifeRules(
      {
        speciesCount,
        forceRange: [
          Math.min(life.forceMin, life.forceMax),
          Math.max(life.forceMin, life.forceMax),
        ],
        radiusRange: [
          Math.min(life.radiusMin, life.radiusMax),
          Math.max(life.radiusMin, life.radiusMax),
        ],
        friction: clamp(life.friction, 0, 0.999),
      },
      runtime,
    ),
    maxSpeed: positive(life.maxSpeed, 4),
  };
  const boundary = simulationBoundary(params, bounds);
  let pairChecks = 0;
  return {
    step(count) {
      for (let index = 0; index < count; index++) {
        pairChecks = stepParticleLife(system, rules, {
          dt: positive(params.simulation.dt, 1),
          boundary,
        }).pairChecks;
      }
    },
    frame() {
      return {
        mode: 'particleLife',
        bounds,
        step: system.stepCount,
        points: particlePointView(system.particles),
        segments: params.simulation.showSegments
          ? particleVelocitySegments(system.particles, 8)
          : undefined,
        stats: [
          'simulation: particleLife',
          `particles: ${system.particles.count}`,
          `pair checks: ${pairChecks}`,
          `step: ${system.stepCount}`,
        ],
      };
    },
  };
}

function createCellularStepper(
  bounds: Rect,
  runtime: SimulationRuntime,
  params: Readonly<ModuleLabParams>,
): Stepper {
  const cellular = params.simulation.cellular;
  const grid = createCellularGrid({
    columns: clampInteger(cellular.columns, 8, 192),
    rows: clampInteger(cellular.rows, 8, 192),
  });
  randomizeCellularGrid(grid, clamp(cellular.fill, 0, 1), runtime);
  const rule: LifeLikeRule = {
    birth: parseIntegerList(cellular.birth, [3]),
    survive: parseIntegerList(cellular.survive, [2, 3]),
  };
  return {
    step(count) {
      for (let index = 0; index < count; index++) {
        stepLifeLike(grid, rule, {
          neighborhood: cellular.neighborhood,
          boundary: cellular.boundary,
        });
      }
    },
    frame() {
      return {
        mode: 'cellular',
        bounds,
        step: grid.generation,
        grid: { columns: grid.columns, rows: grid.rows, values: grid.current },
        stats: [
          'simulation: cellular',
          `generation: ${grid.generation}`,
          `alive: ${aliveCells(grid.current)}`,
        ],
      };
    },
  };
}

function createElementaryCaStepper(
  bounds: Rect,
  runtime: SimulationRuntime,
  params: Readonly<ModuleLabParams>,
): Stepper {
  const elementary = params.simulation.elementaryCa;
  const columns = clampInteger(elementary.columns, 16, 256);
  const rows = 128;
  const row = createElementaryCaRow({
    width: columns,
    rule: clampInteger(elementary.rule, 0, 255),
  });
  const values = new Float32Array(columns * rows);
  if (elementary.seedProbability > 0) {
    randomizeElementaryCaRow(row, clamp(elementary.seedProbability, 0, 1), runtime);
  } else {
    seedElementaryCaCenter(row);
  }
  writeElementaryRow(values, row, columns, 0);
  let writtenRows = 1;
  return {
    step(count) {
      for (let index = 0; index < count; index++) {
        stepElementaryCa(row, { boundary: elementary.boundary });
        if (writtenRows >= rows) values.copyWithin(0, columns);
        const targetRow = Math.min(writtenRows, rows - 1);
        writeElementaryRow(values, row, columns, targetRow);
        writtenRows++;
      }
    },
    frame() {
      return {
        mode: 'elementaryCa',
        bounds,
        step: row.generation,
        grid: { columns, rows, values },
        stats: [`simulation: elementaryCa`, `rule: ${row.rule}`, `generation: ${row.generation}`],
      };
    },
  };
}

function createDlaStepper(
  bounds: Rect,
  count: number,
  runtime: SimulationRuntime,
  params: Readonly<ModuleLabParams>,
): Stepper {
  const dla = params.simulation.dla;
  const columns = clampInteger(dla.columns, 16, 192);
  const rows = clampInteger(dla.rows, 16, 192);
  const grid = createDlaGrid({ columns, rows });
  const center = { col: Math.floor(columns / 2), row: Math.floor(rows / 2) };
  seedDla(grid, [center]);
  const walkers = createDlaWalkers(
    Math.max(8, Math.floor(count * positive(dla.walkerFactor, 0.5))),
  );
  const walkerX = new Float32Array(walkers.capacity);
  const walkerY = new Float32Array(walkers.capacity);
  spawnDlaWalkers(
    walkers,
    grid,
    {
      mode: dla.spawnMode,
      center,
      launchRadius: positive(dla.launchRadius, 40),
      count: walkers.capacity,
    },
    runtime,
  );
  const updateWalkerPoints = () => {
    for (let index = 0; index < walkers.count; index++) {
      const col = (walkers.col[index] ?? 0) - grid.originCol;
      const row = (walkers.row[index] ?? 0) - grid.originRow;
      walkerX[index] = bounds.x + ((col + 0.5) / grid.columns) * bounds.width;
      walkerY[index] = bounds.y + ((row + 0.5) / grid.rows) * bounds.height;
    }
  };
  updateWalkerPoints();
  return {
    step(count) {
      for (let index = 0; index < count; index++) {
        stepDla(
          grid,
          walkers,
          {
            neighborhood: dla.neighborhood,
            walkerStepsPerFrame: clampInteger(dla.walkerStepsPerFrame, 1, 128),
            killRadius: positive(dla.killRadius, 52),
            spawn: {
              mode: dla.spawnMode,
              center,
              launchRadius: positive(dla.launchRadius, 40),
              count: clampInteger(dla.spawnCount, 0, 64),
            },
            stickProbability: clamp(dla.stickProbability, 0, 1),
          },
          runtime,
        );
      }
      updateWalkerPoints();
    },
    frame() {
      return {
        mode: 'dla',
        bounds,
        step: grid.generation,
        points: {
          x: walkerX,
          y: walkerY,
          active: walkers.active,
          count: walkers.count,
        },
        grid: { columns: grid.columns, rows: grid.rows, values: grid.occupied },
        stats: [`simulation: dla`, `occupied: ${grid.occupiedCount}`, `walkers: ${walkers.count}`],
      };
    },
  };
}

function createReactionDiffusionStepper(
  bounds: Rect,
  params: Readonly<ModuleLabParams>,
): Stepper {
  const rd = params.simulation.reactionDiffusion;
  const grid = createGrayScottGrid({
    columns: clampInteger(rd.columns, 16, 192),
    rows: clampInteger(rd.rows, 16, 192),
  });
  const values = new Float32Array(grid.columns * grid.rows);
  const seedSize = clampInteger(rd.seedSize, 1, Math.min(grid.columns, grid.rows));
  seedGrayScottPatch(grid, {
    x: Math.floor((grid.columns - seedSize) / 2),
    y: Math.floor((grid.rows - seedSize) / 2),
    width: seedSize,
    height: seedSize,
    a: 0.45,
    b: 1,
  });
  const preset = rd.preset === 'custom' ? undefined : GRAY_SCOTT_PRESETS[rd.preset];
  const reactionParams = preset ?? {
    diffusionA: rd.diffusionA,
    diffusionB: rd.diffusionB,
    feed: rd.feed,
    kill: rd.kill,
    dt: positive(params.simulation.dt, 1),
  };
  grayScottScalarInto(grid, rd.scalarMode, values);
  return {
    step(count) {
      for (let index = 0; index < count; index++) {
        stepGrayScott(grid, reactionParams, { boundary: rd.boundary });
      }
      grayScottScalarInto(grid, rd.scalarMode, values);
    },
    frame() {
      return {
        mode: 'reactionDiffusion',
        bounds,
        step: grid.generation,
        grid: { columns: grid.columns, rows: grid.rows, values },
        stats: [`simulation: reactionDiffusion`, `generation: ${grid.generation}`, `preset: ${rd.preset}`],
      };
    },
  };
}

function createAttractorStepper(
  bounds: Rect,
  count: number,
  params: Readonly<ModuleLabParams>,
): Stepper {
  const attractor = params.simulation.attractors;
  const capacity = Math.max(1000, count * clampInteger(attractor.sampleMultiplier, 1, 64));
  const x = new Float32Array(capacity);
  const y = new Float32Array(capacity);
  const state: AttractorState = { x: 0.1, y: 0 };
  const attractorParameters = attractorParams(attractor.kind, attractor);
  const scale = Math.min(bounds.width, bounds.height) * clamp(attractor.scale, 0.01, 1);
  const offset = { x: bounds.x + bounds.width * 0.5, y: bounds.y + bounds.height * 0.5 };
  let written = 0;
  let cursor = 0;

  for (let index = 0; index < clampInteger(attractor.burnIn, 0, 5000); index++) {
    stepAttractorState(attractor.kind, state, attractorParameters);
  }

  const sample = () => {
    stepAttractorState(attractor.kind, state, attractorParameters);
    if (!Number.isFinite(state.x) || !Number.isFinite(state.y)) return;
    x[cursor] = offset.x + state.x * scale;
    y[cursor] = offset.y + state.y * scale;
    cursor = (cursor + 1) % capacity;
    written = Math.min(capacity, written + 1);
  };
  for (let index = 0; index < Math.min(capacity, count); index++) sample();

  return {
    step(count) {
      for (let index = 0; index < count; index++) sample();
    },
    frame() {
      return {
        mode: 'attractors',
        bounds,
        step: written,
        points: { x, y, count: written },
        stats: [`simulation: attractors`, `samples: ${written}`, `kind: ${attractor.kind}`],
      };
    },
  };
}

function createPhysarumStepper(
  bounds: Rect,
  count: number,
  runtime: SimulationRuntime,
  params: Readonly<ModuleLabParams>,
): Stepper {
  const physarum = params.simulation.physarum;
  const system = createPhysarumSystem(
    {
      agentCount: count,
      gridColumns: clampInteger(physarum.gridColumns, 16, 192),
      gridRows: clampInteger(physarum.gridRows, 16, 192),
      bounds,
    },
    runtime,
  );
  const values = new Float32Array(system.grid.trail.length);
  const boundary = simulationBoundary(params, bounds);
  normalizeInto(system.grid.trail, values);
  return {
    step(count) {
      for (let index = 0; index < count; index++) {
        stepPhysarum(
          system,
          {
            sensorDistance: positive(physarum.sensorDistance, 10),
            sensorAngle: physarum.sensorAngle,
            turnSpeed: physarum.turnSpeed,
            moveSpeed: positive(physarum.moveSpeed, 3),
            depositAmount: positive(physarum.depositAmount, 1),
            decayRate: clamp(physarum.decayRate, 0, 1),
            diffuseRadius: clampInteger(physarum.diffuseRadius, 0, 8),
            diffuseWeight: clamp(physarum.diffuseWeight, 0, 1),
          },
          { dt: positive(params.simulation.dt, 1), boundary },
          runtime,
        );
      }
      normalizeInto(system.grid.trail, values);
    },
    frame() {
      return {
        mode: 'physarum',
        bounds,
        step: system.stepCount,
        points: {
          x: system.agents.x,
          y: system.agents.y,
          active: system.agents.active,
          count: system.agents.count,
        },
        grid: { columns: system.grid.columns, rows: system.grid.rows, values },
        stats: [`simulation: physarum`, `agents: ${system.agents.count}`, `step: ${system.stepCount}`],
      };
    },
  };
}

function createConstraintStepper(bounds: Rect, params: Readonly<ModuleLabParams>): Stepper {
  const settings = params.simulation.constraints;
  const nodeCount = clampInteger(settings.nodeCount, 2, 64);
  const particles = createParticleBuffer(nodeCount);
  const constraints = createConstraintBuffer(nodeCount);
  for (let index = 0; index < nodeCount; index++) {
    const t = nodeCount <= 1 ? 0 : index / (nodeCount - 1);
    addParticle(particles, {
      x: bounds.x + bounds.width * (0.08 + t * 0.84),
      y: bounds.y + bounds.height * (0.5 + Math.sin(index) * settings.waveAmplitude),
    });
    if (index > 0) {
      addConstraint(
        constraints,
        index - 1,
        index,
        bounds.width * positive(settings.restLengthRatio, 0.09),
        clamp(settings.stiffness, 0, 1),
      );
    }
  }
  let solvedSteps = 0;
  return {
    step(count) {
      for (let index = 0; index < count; index++) {
        solveConstraints(constraints, particles, {
          iterations: 1,
        });
        solvedSteps++;
      }
    },
    frame() {
      return {
        mode: 'constraints',
        bounds,
        step: solvedSteps,
        points: particlePointView(particles),
        segments: constraintSegments(particles, constraints),
        stats: [
          'simulation: constraints',
          `constraints: ${constraints.count}`,
          `solve steps: ${solvedSteps}`,
        ],
      };
    },
  };
}

function createDifferentialGrowthStepper(
  bounds: Rect,
  runtime: SimulationRuntime,
  params: Readonly<ModuleLabParams>,
): Stepper {
  const growth = params.simulation.differentialGrowth;
  const points = differentialGrowthInitialPoints(growth, bounds, runtime);
  const initialNodes = points.length;
  const system = createDifferentialGrowthSystem(
    {
      points,
      nodeCapacity: clampInteger(growth.nodeCapacity, initialNodes, 3000),
      closed: growth.closed,
      repulsionRadius: positive(growth.repulsionRadius, 24),
      repulsionStrength: growth.repulsionStrength,
      maxEdgeLength: positive(growth.maxEdgeLength, 26),
      minEdgeLength: positive(growth.minEdgeLength, 6),
      constraintIterations: clampInteger(growth.constraintIterations, 1, 64),
      bounds,
    },
    runtime,
  );
  return {
    step(count) {
      for (let index = 0; index < count; index++) {
        stepDifferentialGrowth(system, { dt: positive(params.simulation.dt, 1), subdivide: true });
      }
    },
    frame() {
      return {
        mode: 'differentialGrowth',
        bounds,
        step: system.stepCount,
        segments: systemSegments(system),
        stats: [
          'simulation: differentialGrowth',
          `fixture: ${growth.fixture}`,
          `nodes: ${system.particles.count}`,
          `step: ${system.stepCount}`,
        ],
      };
    },
  };
}

function createSpaceColonizationStepper(
  bounds: Rect,
  runtime: SimulationRuntime,
  params: Readonly<ModuleLabParams>,
): Stepper {
  const space = params.simulation.spaceColonization;
  const system = createSpaceColonizationSystem(
    {
      nodeCapacity: clampInteger(space.nodeCapacity, 2, 5000),
      attractorCount: clampInteger(space.attractorCount, 1, 5000),
      attractorBounds: bounds,
      rootPositions: [
        {
          x: bounds.x + bounds.width * clamp(space.rootX, 0, 1),
          y: bounds.y + bounds.height * 0.94,
        },
      ],
      perceptionRadius: positive(space.perceptionRadius, 62),
      killDistance: positive(space.killDistance, 11),
      stepLength: positive(space.stepLength, 8),
      branchAngleLimit: clamp(space.branchAngleLimit, 0, Math.PI),
    },
    runtime,
  );
  const activeAttractors = new Uint8Array(system.attractors.count);
  const updateActiveAttractors = () => {
    for (let index = 0; index < activeAttractors.length; index++) {
      activeAttractors[index] = system.attractors.consumed[index] === 1 ? 0 : 1;
    }
  };
  updateActiveAttractors();
  return {
    step(count) {
      for (let index = 0; index < count; index++) {
        stepSpaceColonization(system, { maxGrowth: clampInteger(space.maxGrowth, 1, 512) });
      }
      updateActiveAttractors();
    },
    frame() {
      return {
        mode: 'spaceColonization',
        bounds,
        step: system.stepCount,
        points: {
          x: system.attractors.x,
          y: system.attractors.y,
          active: activeAttractors,
          count: system.attractors.count,
        },
        segments: spaceSegments(system),
        stats: [
          'simulation: spaceColonization',
          `nodes: ${system.tree.nodeCount}`,
          `attractors: ${system.attractors.count}`,
          `step: ${system.stepCount}`,
        ],
      };
    },
  };
}

function simulationBounds(params: Readonly<ModuleLabParams>): Rect {
  const margin = Math.max(64, Math.min(params.canvasWidth, params.canvasHeight) * 0.11);
  return {
    x: margin,
    y: margin,
    width: params.canvasWidth - margin * 2,
    height: params.canvasHeight - margin * 2,
  };
}

function simulationBoundary(
  params: Readonly<ModuleLabParams>,
  bounds: Rect,
): BoundaryPolicy | undefined {
  const mode = params.simulation.boundaryMode;
  if (mode === 'none') return undefined;
  return { mode, bounds, restitution: 0.9 };
}

function particleEmitterPoint(
  index: number,
  count: number,
  bounds: Rect,
  params: Readonly<ModuleLabParams>,
  runtime: SimulationRuntime,
): Vec2 {
  const center = { x: bounds.x + bounds.width * 0.5, y: bounds.y + bounds.height * 0.5 };
  const mode = params.simulation.particle.emitterMode;
  if (mode === 'point') return center;
  if (mode === 'line') {
    const t = count <= 1 ? 0.5 : index / (count - 1);
    return { x: bounds.x + bounds.width * t, y: center.y };
  }
  if (mode === 'circle' || mode === 'ring') {
    const angle = runtime.rng.float(0, Math.PI * 2);
    const outer = Math.min(bounds.width, bounds.height) * 0.38;
    const inner = mode === 'ring' ? outer * 0.72 : 0;
    const radius = Math.sqrt(runtime.rng.next() * (outer * outer - inner * inner) + inner * inner);
    return { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius };
  }
  if (mode === 'grid') {
    const columns = Math.max(1, Math.ceil(Math.sqrt(count)));
    const rows = Math.max(1, Math.ceil(count / columns));
    return {
      x: bounds.x + (((index % columns) + 0.5) / columns) * bounds.width,
      y: bounds.y + ((Math.floor(index / columns) + 0.5) / rows) * bounds.height,
    };
  }
  return {
    x: runtime.rng.float(bounds.x, bounds.x + bounds.width),
    y: runtime.rng.float(bounds.y, bounds.y + bounds.height),
  };
}

function particleForces(
  mode: ModuleLabSimulationMode,
  bounds: Rect,
  center: Vec2,
  params: Readonly<ModuleLabParams>,
): readonly ParticleForce[] {
  const particle = params.simulation.particle;
  const strength = particle.forceStrength;
  const radius = Math.min(bounds.width, bounds.height) * 0.72;
  const forceMode = mode === 'forces' ? particle.forceMode : mode === 'field' ? 'field' : 'gravity';
  if (forceMode === 'attractor') {
    return [radialAttractorForce({ center, strength, falloff: particle.falloff, radius })];
  }
  if (forceMode === 'vortex') {
    return [vortexForce({ center, strength, falloff: particle.falloff, radius })];
  }
  if (forceMode === 'spiral') {
    return [
      spiralForce({
        center,
        radialStrength: strength * 0.55,
        tangentialStrength: strength,
        falloff: particle.falloff,
        radius,
      }),
    ];
  }
  if (forceMode === 'field') {
    const frequency = positive(particle.fieldFrequency, 0.025);
    return [
      fieldForce({
        strength,
        sampler: {
          sample: (x, y, time) => ({
            x: Math.cos(y * frequency + time),
            y: Math.sin(x * frequency - time),
          }),
        },
      }),
    ];
  }
  if (forceMode === 'matrix') {
    return [matrixForce({ a11: 0, a12: -1, a21: 1, a22: 0, strength, origin: center })];
  }
  return [gravityForce(0, strength)];
}

function particlePointView(buffer: ParticleBuffer): LivePointBuffer {
  return {
    x: buffer.x,
    y: buffer.y,
    previousX: buffer.previousX,
    previousY: buffer.previousY,
    active: buffer.active,
    count: buffer.count,
  };
}

function particleVelocitySegments(
  buffer: ParticleBuffer,
  scale: number,
): readonly Segment[] {
  const segments: Segment[] = [];
  for (let index = 0; index < buffer.count; index++) {
    if (buffer.active[index] !== 1) continue;
    const a = { x: buffer.x[index] ?? 0, y: buffer.y[index] ?? 0 };
    segments.push({
      a,
      b: { x: a.x + (buffer.vx[index] ?? 0) * scale, y: a.y + (buffer.vy[index] ?? 0) * scale },
    });
  }
  return segments;
}

function constraintSegments(
  particles: ParticleBuffer,
  constraints: {
    readonly count: number;
    readonly indexA: Uint32Array;
    readonly indexB: Uint32Array;
  },
): readonly Segment[] {
  const segments: Segment[] = [];
  for (let index = 0; index < constraints.count; index++) {
    const aIndex = constraints.indexA[index] ?? 0;
    const bIndex = constraints.indexB[index] ?? 0;
    segments.push({
      a: { x: particles.x[aIndex] ?? 0, y: particles.y[aIndex] ?? 0 },
      b: { x: particles.x[bIndex] ?? 0, y: particles.y[bIndex] ?? 0 },
    });
  }
  return segments;
}

function systemSegments(system: DifferentialGrowthSystem): readonly Segment[] {
  const segments: Segment[] = [];
  let current = system.topology.head;
  for (let guard = 0; current >= 0 && guard < system.particles.capacity; guard++) {
    const next = system.topology.next[current] ?? -1;
    if (next < 0 || (!system.closed && current === system.topology.tail)) break;
    segments.push({
      a: { x: system.particles.x[current] ?? 0, y: system.particles.y[current] ?? 0 },
      b: { x: system.particles.x[next] ?? 0, y: system.particles.y[next] ?? 0 },
    });
    current = next;
    if (system.closed && current === system.topology.head) break;
  }
  return segments;
}

function spaceSegments(system: SpaceColonizationSystem): readonly Segment[] {
  const segments: Segment[] = [];
  for (let index = 0; index < system.tree.nodeCount; index++) {
    const parent = system.tree.parent[index] ?? -1;
    if (parent < 0) continue;
    segments.push({
      a: { x: system.tree.x[parent] ?? 0, y: system.tree.y[parent] ?? 0 },
      b: { x: system.tree.x[index] ?? 0, y: system.tree.y[index] ?? 0 },
    });
  }
  return segments;
}

function writeElementaryRow(
  values: Float32Array,
  row: ElementaryCaRow,
  columns: number,
  targetRow: number,
): void {
  const offset = targetRow * columns;
  values.fill(0, offset, offset + columns);
  for (let col = 0; col < row.width; col++) values[offset + col] = row.current[col] ?? 0;
}

function grayScottScalarInto(
  grid: GrayScottGrid,
  mode: ModuleLabParams['simulation']['reactionDiffusion']['scalarMode'],
  out: Float32Array,
): void {
  for (let index = 0; index < out.length; index++) {
    const a = grid.a[index] ?? 0;
    const b = grid.b[index] ?? 0;
    out[index] = mode === 'a' ? a : mode === 'difference' ? Math.abs(a - b) : mode === 'bMinusA' ? b - a : b;
  }
}

function normalizeInto(values: Float32Array, out: Float32Array): void {
  let max = 0;
  for (const value of values) max = Math.max(max, value);
  if (max <= 0) {
    out.fill(0);
    return;
  }
  for (let index = 0; index < out.length; index++) out[index] = (values[index] ?? 0) / max;
}

function aliveCells(values: Uint8Array): number {
  let total = 0;
  for (const value of values) if (value > 0) total++;
  return total;
}

function differentialGrowthInitialPoints(
  growth: Readonly<ModuleLabParams['simulation']['differentialGrowth']>,
  bounds: Rect,
  runtime: SimulationRuntime,
): Vec2[] {
  const points: Vec2[] = [];
  const center = { x: bounds.x + bounds.width * 0.5, y: bounds.y + bounds.height * 0.5 };
  const shortest = Math.min(bounds.width, bounds.height);
  const radius = shortest * clamp(growth.initialRadiusRatio, 0.04, 0.45);
  const initialNodes = clampInteger(growth.initialNodes, 3, 128);
  const roughness = clamp(growth.jitter, 0, 1);
  const frequency = clampInteger(growth.waveFrequency, 2, 12);
  const phase = runtime.rng.float(0, Math.PI * 2);
  const phase2 = runtime.rng.float(0, Math.PI * 2);

  const perturb = (point: Vec2, scale = 1): Vec2 => {
    if (roughness <= 0) return point;
    const amount = radius * roughness * scale;
    return {
      x: point.x + runtime.rng.float(-amount, amount),
      y: point.y + runtime.rng.float(-amount, amount),
    };
  };

  const addPolarPoint = (angle: number, radialScale: number, xScale = 1, yScale = 1) => {
    points.push(
      perturb({
        x: center.x + Math.cos(angle) * radius * radialScale * xScale,
        y: center.y + Math.sin(angle) * radius * radialScale * yScale,
      }),
    );
  };

  if (growth.fixture === 'line') {
    const length = radius * 2.4;
    for (let index = 0; index < initialNodes; index++) {
      const t = initialNodes <= 1 ? 0 : index / (initialNodes - 1);
      points.push(perturb({ x: center.x - length * 0.5 + t * length, y: center.y }, 0.45));
    }
    return points;
  }

  if (growth.fixture === 'arc') {
    const start = -Math.PI * 0.82;
    const sweep = Math.PI * 1.64;
    for (let index = 0; index < initialNodes; index++) {
      const t = initialNodes <= 1 ? 0 : index / (initialNodes - 1);
      addPolarPoint(start + sweep * t, 1, 1, 0.86);
    }
    return points;
  }

  if (growth.fixture === 'spiral') {
    const turns = 1.65;
    for (let index = 0; index < initialNodes; index++) {
      const t = initialNodes <= 1 ? 0 : index / (initialNodes - 1);
      const angle = -Math.PI * 0.5 + t * Math.PI * 2 * turns;
      addPolarPoint(angle, 0.18 + t * 0.95, 1, 1);
    }
    return points;
  }

  for (let index = 0; index < initialNodes; index++) {
    const angle = (index / initialNodes) * Math.PI * 2;
    if (growth.fixture === 'ellipse') {
      const aspect = clamp(growth.aspectRatio, 0.25, 3);
      addPolarPoint(angle, 1, aspect, 1 / Math.sqrt(aspect));
    } else if (growth.fixture === 'star') {
      const wave = 0.72 + 0.28 * Math.cos(angle * frequency + phase);
      addPolarPoint(angle, wave);
    } else if (growth.fixture === 'noisyLoop') {
      const wave =
        1 +
        roughness *
          (0.34 * Math.sin(angle * frequency + phase) +
            0.18 * Math.sin(angle * (frequency + 2) + phase2));
      addPolarPoint(angle, Math.max(0.25, wave), 1, 1);
    } else {
      addPolarPoint(angle, 1);
    }
  }
  return points;
}

function attractorParams(
  kind: ModuleLabParams['simulation']['attractors']['kind'],
  params: ModuleLabParams['simulation']['attractors'],
): AttractorParams {
  switch (kind) {
    case 'hopalong':
      return { a: params.a, b: params.b, c: params.c };
    case 'bedhead':
    case 'gumowskiMira':
      return { a: params.a, b: params.b };
    case 'ikeda':
      return { u: params.a };
    default:
      return { a: params.a, b: params.b, c: params.c, d: params.d };
  }
}

function stepAttractorState(
  kind: ModuleLabParams['simulation']['attractors']['kind'],
  state: AttractorState,
  params: AttractorParams,
): void {
  const next =
    kind === 'clifford'
      ? stepCliffordAttractor(state, params as Parameters<typeof stepCliffordAttractor>[1])
      : kind === 'dejong'
        ? stepDeJongAttractor(state, params as Parameters<typeof stepDeJongAttractor>[1])
        : kind === 'hopalong'
          ? stepHopalongAttractor(state, params as Parameters<typeof stepHopalongAttractor>[1])
          : kind === 'svensson'
            ? stepSvenssonAttractor(state, params as Parameters<typeof stepSvenssonAttractor>[1])
            : kind === 'bedhead'
              ? stepBedheadAttractor(state, params as Parameters<typeof stepBedheadAttractor>[1])
              : kind === 'fractalDream'
                ? stepFractalDreamAttractor(state, params as Parameters<typeof stepFractalDreamAttractor>[1])
                : kind === 'ikeda'
                  ? stepIkedaAttractor(state, params as Parameters<typeof stepIkedaAttractor>[1])
                  : kind === 'gumowskiMira'
                    ? stepGumowskiMiraAttractor(state, params as Parameters<typeof stepGumowskiMiraAttractor>[1])
                    : stepTinkerbellAttractor(state, params as Parameters<typeof stepTinkerbellAttractor>[1]);
  state.x = next.x;
  state.y = next.y;
}

function parseIntegerList(value: string, fallback: readonly number[]): number[] {
  const parsed = value
    .split(',')
    .map((part) => Number.parseInt(part.trim(), 10))
    .filter((entry) => Number.isInteger(entry) && entry >= 0 && entry <= 24);
  return parsed.length > 0 ? parsed : [...fallback];
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function positive(value: number, fallback: number): number {
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function clampInteger(value: number, min: number, max: number): number {
  return Math.round(clamp(value, min, max));
}
