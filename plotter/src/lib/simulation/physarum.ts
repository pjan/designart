import { wrapValue } from './utils.ts';
import type { PhysarumGrid, PhysarumRules, PhysarumStepOptions, PhysarumStepResult, PhysarumSystem, PhysarumSystemOptions, SimulationRuntime } from './types.ts';

export function createPhysarumSystem(options: PhysarumSystemOptions, runtime: SimulationRuntime): PhysarumSystem {
  const grid: PhysarumGrid = {
    columns: options.gridColumns,
    rows: options.gridRows,
    trail: new Float32Array(options.gridColumns * options.gridRows),
    nextTrail: new Float32Array(options.gridColumns * options.gridRows),
  };
  const agents = {
    capacity: options.agentCount,
    count: options.agentCount,
    x: new Float32Array(options.agentCount),
    y: new Float32Array(options.agentCount),
    heading: new Float32Array(options.agentCount),
    species: new Uint8Array(options.agentCount),
    active: new Uint8Array(options.agentCount),
  };
  agents.active.fill(1);
  for (let index = 0; index < options.agentCount; index++) {
    agents.x[index] = runtime.rng.float(options.bounds.x, options.bounds.x + options.bounds.width);
    agents.y[index] = runtime.rng.float(options.bounds.y, options.bounds.y + options.bounds.height);
    agents.heading[index] = runtime.rng.float(0, Math.PI * 2);
    agents.species[index] = options.speciesCount ? index % options.speciesCount : 0;
  }
  return { agents, grid, bounds: options.bounds, time: 0, stepCount: 0 };
}

function gridIndex(system: PhysarumSystem, x: number, y: number): number {
  const u = (x - system.bounds.x) / system.bounds.width;
  const v = (y - system.bounds.y) / system.bounds.height;
  const col = Math.max(0, Math.min(system.grid.columns - 1, Math.floor(u * system.grid.columns)));
  const row = Math.max(0, Math.min(system.grid.rows - 1, Math.floor(v * system.grid.rows)));
  return row * system.grid.columns + col;
}

function sense(system: PhysarumSystem, x: number, y: number): number {
  return system.grid.trail[gridIndex(system, x, y)] ?? 0;
}

function diffuse(grid: PhysarumGrid, rules: PhysarumRules): void {
  const radius = Math.max(1, Math.floor(rules.diffuseRadius));
  for (let row = 0; row < grid.rows; row++) {
    for (let col = 0; col < grid.columns; col++) {
      let sum = 0;
      let count = 0;
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const c = ((col + dx) % grid.columns + grid.columns) % grid.columns;
          const r = ((row + dy) % grid.rows + grid.rows) % grid.rows;
          sum += grid.trail[r * grid.columns + c] ?? 0;
          count++;
        }
      }
      const index = row * grid.columns + col;
      const blurred = sum / count;
      grid.nextTrail[index] = ((grid.trail[index] ?? 0) * (1 - rules.diffuseWeight) + blurred * rules.diffuseWeight) * (1 - rules.decayRate);
    }
  }
  const trail = grid.trail;
  grid.trail = grid.nextTrail;
  grid.nextTrail = trail;
}

export function stepPhysarum(system: PhysarumSystem, rules: PhysarumRules, options: PhysarumStepOptions, runtime: SimulationRuntime): PhysarumStepResult {
  let deposited = 0;
  for (let index = 0; index < system.agents.count; index++) {
    if (system.agents.active[index] !== 1) continue;
    const x = system.agents.x[index] ?? 0;
    const y = system.agents.y[index] ?? 0;
    const heading = system.agents.heading[index] ?? 0;
    const left = sense(system, x + Math.cos(heading - rules.sensorAngle) * rules.sensorDistance, y + Math.sin(heading - rules.sensorAngle) * rules.sensorDistance);
    const center = sense(system, x + Math.cos(heading) * rules.sensorDistance, y + Math.sin(heading) * rules.sensorDistance);
    const right = sense(system, x + Math.cos(heading + rules.sensorAngle) * rules.sensorDistance, y + Math.sin(heading + rules.sensorAngle) * rules.sensorDistance);
    if (left > center && left > right) system.agents.heading[index] = heading - rules.turnSpeed * options.dt;
    else if (right > center && right > left) system.agents.heading[index] = heading + rules.turnSpeed * options.dt;
    else if (left > center && right > center) system.agents.heading[index] = heading + (runtime.rng.bool() ? -1 : 1) * rules.turnSpeed * options.dt;
    const nextHeading = system.agents.heading[index] ?? heading;
    system.agents.x[index] = wrapValue(x + Math.cos(nextHeading) * rules.moveSpeed * options.dt, system.bounds.x, system.bounds.x + system.bounds.width);
    system.agents.y[index] = wrapValue(y + Math.sin(nextHeading) * rules.moveSpeed * options.dt, system.bounds.y, system.bounds.y + system.bounds.height);
    const depositIndex = gridIndex(system, system.agents.x[index] ?? 0, system.agents.y[index] ?? 0);
    system.grid.trail[depositIndex] = (system.grid.trail[depositIndex] ?? 0) + rules.depositAmount;
    deposited++;
  }
  diffuse(system.grid, rules);
  system.time += options.dt;
  system.stepCount++;
  return { alive: system.agents.count, deposited };
}

export function physarumScalar(grid: PhysarumGrid): Float32Array {
  const out = new Float32Array(grid.trail.length);
  let max = 0;
  for (const value of grid.trail) max = Math.max(max, value);
  if (max <= 0) return out;
  for (let index = 0; index < out.length; index++) out[index] = (grid.trail[index] ?? 0) / max;
  return out;
}

export function clearPhysarumGrid(grid: PhysarumGrid): void {
  grid.trail.fill(0);
  grid.nextTrail.fill(0);
}
