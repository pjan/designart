import type { Rect, Segment, Vec2 } from '$lib/geometry';
import { createRandomRoot } from '$lib/random';
import {
  addConstraint,
  addParticle,
  cellularAliveCells,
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
  elementaryCaAliveCells,
  fieldForce,
  GRAY_SCOTT_PRESETS,
  gravityForce,
  grayScottScalar,
  matrixForce,
  randomizeCellularGrid,
  randomizeElementaryCaRow,
  randomParticleLifeRules,
  radialAttractorForce,
  sampleAttractorTrajectory,
  seedDla,
  seedElementaryCaCenter,
  seedGrayScottPatch,
  solveConstraints,
  spawnDlaWalkers,
  stepBoidSystem,
  stepDifferentialGrowth,
  stepDla,
  stepElementaryCa,
  stepGrayScott,
  stepLifeLike,
  stepParticleLife,
  stepParticleSystem,
  stepPhysarum,
  stepSpaceColonization,
  vortexForce,
  spiralForce,
  type AttractorParams,
  type BoundaryPolicy,
  type LifeLikeRule,
  type ParticleForce,
  type SimulationRuntime,
} from '$lib/simulation';
import type { ModuleLabParams, ModuleLabSimulationMode } from '../params.ts';

export interface SimulationSceneGrid {
  readonly columns: number;
  readonly rows: number;
  readonly values: Float32Array;
}

export interface SimulationSceneData {
  readonly mode: ModuleLabSimulationMode;
  readonly bounds: Rect;
  readonly points: readonly Vec2[];
  readonly segments: readonly Segment[];
  readonly grid?: SimulationSceneGrid;
  readonly stats: readonly string[];
}

export function buildSimulationScene(params: Readonly<ModuleLabParams>): SimulationSceneData {
  const bounds = simulationBounds(params);
  const root = createRandomRoot(params.seed, { algorithm: 'module-lab.simulation' });
  const runtime = { rng: root.stream(params.simulation.mode) };
  const steps = Math.max(1, Math.floor(params.simulation.steps));
  const count = Math.max(1, Math.floor(params.simulation.count));

  switch (params.simulation.mode) {
    case 'boids':
      return buildBoidsScene(params.simulation.mode, bounds, count, steps, runtime, params);
    case 'particleLife':
      return buildParticleLifeScene(params.simulation.mode, bounds, count, steps, runtime, params);
    case 'cellular':
      return buildCellularScene(params.simulation.mode, bounds, steps, runtime, params);
    case 'elementaryCa':
      return buildElementaryCaScene(params.simulation.mode, bounds, steps, runtime, params);
    case 'dla':
      return buildDlaScene(params.simulation.mode, bounds, count, steps, runtime, params);
    case 'reactionDiffusion':
      return buildReactionDiffusionScene(params.simulation.mode, bounds, steps, params);
    case 'attractors':
      return buildAttractorScene(params.simulation.mode, bounds, count, params);
    case 'physarum':
      return buildPhysarumScene(params.simulation.mode, bounds, count, steps, runtime, params);
    case 'constraints':
      return buildConstraintScene(params.simulation.mode, bounds, params);
    case 'differentialGrowth':
      return buildDifferentialGrowthScene(params.simulation.mode, bounds, steps, runtime, params);
    case 'spaceColonization':
      return buildSpaceColonizationScene(params.simulation.mode, bounds, steps, runtime, params);
    case 'forces':
    case 'field':
    case 'particles':
      return buildParticleScene(params.simulation.mode, bounds, count, steps, runtime, params);
  }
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

function buildParticleScene(
  mode: ModuleLabSimulationMode,
  bounds: Rect,
  count: number,
  steps: number,
  runtime: SimulationRuntime,
  params: Readonly<ModuleLabParams>,
): SimulationSceneData {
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
  for (let step = 0; step < steps; step++) {
    stepParticleSystem(system, {
      dt: positive(params.simulation.dt, 1),
      method: params.simulation.integrationMethod,
      damping: clamp(params.simulation.damping, 0, 1),
      maxSpeed: positive(params.simulation.maxSpeed, 3),
      forces,
      boundary,
    });
  }
  return {
    mode,
    bounds,
    points: particlePoints(system.particles),
    segments: particleVelocitySegments(system.particles, 9),
    stats: [`simulation: ${mode}`, `particles: ${system.particles.count}`, `steps: ${steps}`],
  };
}

function buildBoidsScene(
  mode: ModuleLabSimulationMode,
  bounds: Rect,
  count: number,
  steps: number,
  runtime: SimulationRuntime,
  params: Readonly<ModuleLabParams>,
): SimulationSceneData {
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
  let averageNeighborCount = 0;
  const boundary = simulationBoundary(params, bounds);
  for (let step = 0; step < steps; step++) {
    const result = stepBoidSystem(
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
    );
    averageNeighborCount = result.averageNeighborCount;
  }
  return {
    mode,
    bounds,
    points: particlePoints(system.particles),
    segments: particleVelocitySegments(system.particles, 11),
    stats: [
      `simulation: ${mode}`,
      `boids: ${system.particles.count}`,
      `avg neighbors: ${averageNeighborCount.toFixed(2)}`,
    ],
  };
}

function buildParticleLifeScene(
  mode: ModuleLabSimulationMode,
  bounds: Rect,
  count: number,
  steps: number,
  runtime: SimulationRuntime,
  params: Readonly<ModuleLabParams>,
): SimulationSceneData {
  const life = params.simulation.particleLife;
  const speciesCount = clampInteger(life.speciesCount, 1, 8);
  const system = createParticleLifeSystem(
    { count, bounds, speciesCount, initialSpeed: [0, positive(params.simulation.maxSpeed, 3)] },
    runtime,
  );
  const rules = {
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
  for (let step = 0; step < steps; step++) {
    pairChecks = stepParticleLife(system, rules, {
      dt: positive(params.simulation.dt, 1),
      boundary,
    }).pairChecks;
  }
  return {
    mode,
    bounds,
    points: particlePoints(system.particles),
    segments: particleVelocitySegments(system.particles, 8),
    stats: [
      `simulation: ${mode}`,
      `particles: ${system.particles.count}`,
      `pair checks: ${pairChecks}`,
    ],
  };
}

function buildCellularScene(
  mode: ModuleLabSimulationMode,
  bounds: Rect,
  steps: number,
  runtime: SimulationRuntime,
  params: Readonly<ModuleLabParams>,
): SimulationSceneData {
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
  for (let step = 0; step < steps; step++) {
    stepLifeLike(grid, rule, {
      neighborhood: cellular.neighborhood,
      boundary: cellular.boundary,
    });
  }
  const values = new Float32Array(grid.current.length);
  values.set(grid.current);
  return {
    mode,
    bounds,
    points: [],
    segments: [],
    grid: { columns: grid.columns, rows: grid.rows, values },
    stats: [
      `simulation: ${mode}`,
      `generation: ${grid.generation}`,
      `alive: ${cellularAliveCells(grid).length}`,
    ],
  };
}

function buildElementaryCaScene(
  mode: ModuleLabSimulationMode,
  bounds: Rect,
  steps: number,
  runtime: SimulationRuntime,
  params: Readonly<ModuleLabParams>,
): SimulationSceneData {
  const elementary = params.simulation.elementaryCa;
  const columns = clampInteger(elementary.columns, 16, 256);
  const rows = Math.min(128, Math.max(8, steps));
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
  for (let r = 0; r < rows; r++) {
    for (const col of elementaryCaAliveCells(row)) values[r * columns + col] = 1;
    stepElementaryCa(row, { boundary: elementary.boundary });
  }
  return {
    mode,
    bounds,
    points: [],
    segments: [],
    grid: { columns, rows, values },
    stats: [`simulation: ${mode}`, `rule: ${row.rule}`, `rows: ${rows}`],
  };
}

function buildDlaScene(
  mode: ModuleLabSimulationMode,
  bounds: Rect,
  count: number,
  steps: number,
  runtime: SimulationRuntime,
  params: Readonly<ModuleLabParams>,
): SimulationSceneData {
  const dla = params.simulation.dla;
  const columns = clampInteger(dla.columns, 16, 192);
  const rows = clampInteger(dla.rows, 16, 192);
  const grid = createDlaGrid({ columns, rows });
  const center = { col: Math.floor(columns / 2), row: Math.floor(rows / 2) };
  seedDla(grid, [center]);
  const walkers = createDlaWalkers(
    Math.max(8, Math.floor(count * positive(dla.walkerFactor, 0.5))),
  );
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
  for (let step = 0; step < steps; step++) {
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
  const values = new Float32Array(grid.occupied.length);
  values.set(grid.occupied);
  return {
    mode,
    bounds,
    points: [],
    segments: [],
    grid: { columns, rows, values },
    stats: [`simulation: ${mode}`, `occupied: ${grid.occupiedCount}`, `walkers: ${walkers.count}`],
  };
}

function buildReactionDiffusionScene(
  mode: ModuleLabSimulationMode,
  bounds: Rect,
  steps: number,
  params: Readonly<ModuleLabParams>,
): SimulationSceneData {
  const rd = params.simulation.reactionDiffusion;
  const grid = createGrayScottGrid({
    columns: clampInteger(rd.columns, 16, 192),
    rows: clampInteger(rd.rows, 16, 192),
  });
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
  for (let step = 0; step < steps; step++) {
    stepGrayScott(grid, reactionParams, { boundary: rd.boundary });
  }
  const values = grayScottScalar(grid, rd.scalarMode);
  return {
    mode,
    bounds,
    points: [],
    segments: [],
    grid: { columns: grid.columns, rows: grid.rows, values },
    stats: [`simulation: ${mode}`, `generation: ${grid.generation}`, `preset: ${rd.preset}`],
  };
}

function buildAttractorScene(
  mode: ModuleLabSimulationMode,
  bounds: Rect,
  count: number,
  params: Readonly<ModuleLabParams>,
): SimulationSceneData {
  const attractor = params.simulation.attractors;
  const points = sampleAttractorTrajectory(
    attractor.kind,
    { x: 0.1, y: 0 },
    attractorParams(attractor.kind, attractor),
    {
      count: Math.max(1000, count * clampInteger(attractor.sampleMultiplier, 1, 64)),
      burnIn: clampInteger(attractor.burnIn, 0, 5000),
      scale: Math.min(bounds.width, bounds.height) * clamp(attractor.scale, 0.01, 1),
      offset: { x: bounds.x + bounds.width * 0.5, y: bounds.y + bounds.height * 0.5 },
    },
  );
  return {
    mode,
    bounds,
    points,
    segments: [],
    stats: [`simulation: ${mode}`, `samples: ${points.length}`, `kind: ${attractor.kind}`],
  };
}

function buildPhysarumScene(
  mode: ModuleLabSimulationMode,
  bounds: Rect,
  count: number,
  steps: number,
  runtime: SimulationRuntime,
  params: Readonly<ModuleLabParams>,
): SimulationSceneData {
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
  const boundary = simulationBoundary(params, bounds);
  for (let step = 0; step < steps; step++) {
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
  return {
    mode,
    bounds,
    points: particleLikePoints(system.agents.x, system.agents.y, system.agents.count),
    segments: [],
    grid: { columns: system.grid.columns, rows: system.grid.rows, values: system.grid.trail },
    stats: [`simulation: ${mode}`, `agents: ${system.agents.count}`, `steps: ${steps}`],
  };
}

function buildConstraintScene(
  mode: ModuleLabSimulationMode,
  bounds: Rect,
  params: Readonly<ModuleLabParams>,
): SimulationSceneData {
  const settings = params.simulation.constraints;
  const nodeCount = clampInteger(settings.nodeCount, 2, 64);
  const particles = createParticleBuffer(nodeCount);
  const constraints = createConstraintBuffer(nodeCount);
  for (let i = 0; i < nodeCount; i++) {
    const t = nodeCount <= 1 ? 0 : i / (nodeCount - 1);
    addParticle(particles, {
      x: bounds.x + bounds.width * (0.08 + t * 0.84),
      y: bounds.y + bounds.height * (0.5 + Math.sin(i) * settings.waveAmplitude),
    });
    if (i > 0) {
      addConstraint(
        constraints,
        i - 1,
        i,
        bounds.width * positive(settings.restLengthRatio, 0.09),
        clamp(settings.stiffness, 0, 1),
      );
    }
  }
  solveConstraints(constraints, particles, {
    iterations: clampInteger(settings.iterations, 1, 128),
  });
  return {
    mode,
    bounds,
    points: particlePoints(particles),
    segments: constraintSegments(particles, constraints),
    stats: [
      `simulation: ${mode}`,
      `constraints: ${constraints.count}`,
      'solver: positional distance',
    ],
  };
}

function buildDifferentialGrowthScene(
  mode: ModuleLabSimulationMode,
  bounds: Rect,
  steps: number,
  runtime: SimulationRuntime,
  params: Readonly<ModuleLabParams>,
): SimulationSceneData {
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
    },
    runtime,
  );
  for (let step = 0; step < steps; step++) {
    stepDifferentialGrowth(system, { dt: positive(params.simulation.dt, 1), subdivide: true });
  }
  return {
    mode,
    bounds,
    points: [],
    segments: systemSegments(system),
    stats: [
      `simulation: ${mode}`,
      `fixture: ${growth.fixture}`,
      `nodes: ${system.particles.count}`,
      `steps: ${steps}`,
    ],
  };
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
    for (let i = 0; i < initialNodes; i++) {
      const t = initialNodes <= 1 ? 0 : i / (initialNodes - 1);
      points.push(perturb({ x: center.x - length * 0.5 + t * length, y: center.y }, 0.45));
    }
    return points;
  }

  if (growth.fixture === 'arc') {
    const start = -Math.PI * 0.82;
    const sweep = Math.PI * 1.64;
    for (let i = 0; i < initialNodes; i++) {
      const t = initialNodes <= 1 ? 0 : i / (initialNodes - 1);
      addPolarPoint(start + sweep * t, 1, 1, 0.86);
    }
    return points;
  }

  if (growth.fixture === 'spiral') {
    const turns = 1.65;
    for (let i = 0; i < initialNodes; i++) {
      const t = initialNodes <= 1 ? 0 : i / (initialNodes - 1);
      const angle = -Math.PI * 0.5 + t * Math.PI * 2 * turns;
      addPolarPoint(angle, 0.18 + t * 0.95, 1, 1);
    }
    return points;
  }

  for (let i = 0; i < initialNodes; i++) {
    const angle = (i / initialNodes) * Math.PI * 2;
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

function buildSpaceColonizationScene(
  mode: ModuleLabSimulationMode,
  bounds: Rect,
  steps: number,
  runtime: SimulationRuntime,
  params: Readonly<ModuleLabParams>,
): SimulationSceneData {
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
  for (let step = 0; step < steps; step++) {
    stepSpaceColonization(system, { maxGrowth: clampInteger(space.maxGrowth, 1, 512) });
  }
  return {
    mode,
    bounds,
    points: particleLikePoints(
      system.attractors.x,
      system.attractors.y,
      system.attractors.count,
    ).filter((_, index) => system.attractors.consumed[index] !== 1),
    segments: spaceSegments(system),
    stats: [
      `simulation: ${mode}`,
      `nodes: ${system.tree.nodeCount}`,
      `attractors: ${system.attractors.count}`,
    ],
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

function particlePoints(buffer: {
  readonly count: number;
  readonly active: Uint8Array;
  readonly x: Float32Array;
  readonly y: Float32Array;
}): readonly Vec2[] {
  const points: Vec2[] = [];
  for (let index = 0; index < buffer.count; index++) {
    if (buffer.active[index] !== 1) continue;
    points.push({ x: buffer.x[index] ?? 0, y: buffer.y[index] ?? 0 });
  }
  return points;
}

function particleLikePoints(x: Float32Array, y: Float32Array, count: number): readonly Vec2[] {
  const points: Vec2[] = [];
  for (let index = 0; index < count; index++) points.push({ x: x[index] ?? 0, y: y[index] ?? 0 });
  return points;
}

function particleVelocitySegments(
  buffer: {
    readonly count: number;
    readonly active: Uint8Array;
    readonly x: Float32Array;
    readonly y: Float32Array;
    readonly vx: Float32Array;
    readonly vy: Float32Array;
  },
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
  particles: { readonly x: Float32Array; readonly y: Float32Array },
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

function systemSegments(
  system: ReturnType<typeof createDifferentialGrowthSystem>,
): readonly Segment[] {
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

function spaceSegments(
  system: ReturnType<typeof createSpaceColonizationSystem>,
): readonly Segment[] {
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
