import { angleDifference } from '$lib/math';
import type { SimulationRuntime, SpaceColonizationAttractors, SpaceColonizationOptions, SpaceColonizationStepOptions, SpaceColonizationStepResult, SpaceColonizationSystem, SpaceColonizationTree, Vec2 } from './types.ts';

export function createSpaceColonizationSystem(
  options: SpaceColonizationOptions,
  runtime: SimulationRuntime,
): SpaceColonizationSystem {
  const tree: SpaceColonizationTree = {
    nodeCapacity: options.nodeCapacity,
    nodeCount: 0,
    x: new Float32Array(options.nodeCapacity),
    y: new Float32Array(options.nodeCapacity),
    parent: new Int32Array(options.nodeCapacity),
    depth: new Uint16Array(options.nodeCapacity),
    active: new Uint8Array(options.nodeCapacity),
  };
  tree.parent.fill(-1);
  for (const root of options.rootPositions) {
    if (tree.nodeCount >= tree.nodeCapacity) break;
    const index = tree.nodeCount++;
    tree.x[index] = root.x;
    tree.y[index] = root.y;
    tree.active[index] = 1;
  }
  const attractors: SpaceColonizationAttractors = {
    capacity: options.attractorCount,
    count: options.attractorCount,
    x: new Float32Array(options.attractorCount),
    y: new Float32Array(options.attractorCount),
    consumed: new Uint8Array(options.attractorCount),
  };
  for (let index = 0; index < options.attractorCount; index++) {
    attractors.x[index] = runtime.rng.float(options.attractorBounds.x, options.attractorBounds.x + options.attractorBounds.width);
    attractors.y[index] = runtime.rng.float(options.attractorBounds.y, options.attractorBounds.y + options.attractorBounds.height);
  }
  return {
    tree,
    attractors,
    perceptionRadius: options.perceptionRadius,
    killDistance: options.killDistance,
    stepLength: options.stepLength,
    branchAngleLimit: options.branchAngleLimit ?? Math.PI / 3,
    time: 0,
    stepCount: 0,
  };
}

export function stepSpaceColonization(
  system: SpaceColonizationSystem,
  options: SpaceColonizationStepOptions = {},
): SpaceColonizationStepResult {
  const maxGrowth = options.maxGrowth ?? Infinity;
  const dirX = new Float32Array(system.tree.nodeCapacity);
  const dirY = new Float32Array(system.tree.nodeCapacity);
  const counts = new Uint16Array(system.tree.nodeCapacity);
  let activeAttractors = 0;
  for (let attractor = 0; attractor < system.attractors.count; attractor++) {
    if (system.attractors.consumed[attractor] === 1) continue;
    activeAttractors++;
    let nearest = -1;
    let nearestDistance = Infinity;
    for (let node = 0; node < system.tree.nodeCount; node++) {
      if (system.tree.active[node] !== 1) continue;
      const dx = (system.attractors.x[attractor] ?? 0) - (system.tree.x[node] ?? 0);
      const dy = (system.attractors.y[attractor] ?? 0) - (system.tree.y[node] ?? 0);
      const d = Math.hypot(dx, dy);
      if (d < system.killDistance) {
        system.attractors.consumed[attractor] = 1;
        activeAttractors--;
        nearest = -1;
        break;
      }
      if (d < system.perceptionRadius && d < nearestDistance) {
        nearest = node;
        nearestDistance = d;
      }
    }
    if (nearest >= 0 && nearestDistance > 0) {
      dirX[nearest] = (dirX[nearest] ?? 0) + ((system.attractors.x[attractor] ?? 0) - (system.tree.x[nearest] ?? 0)) / nearestDistance;
      dirY[nearest] = (dirY[nearest] ?? 0) + ((system.attractors.y[attractor] ?? 0) - (system.tree.y[nearest] ?? 0)) / nearestDistance;
      counts[nearest] = (counts[nearest] ?? 0) + 1;
    }
  }
  let grown = 0;
  for (let node = 0; node < system.tree.nodeCount && grown < maxGrowth; node++) {
    const count = counts[node] ?? 0;
    if (count === 0 || system.tree.nodeCount >= system.tree.nodeCapacity) continue;
    let dx = (dirX[node] ?? 0) / count;
    let dy = (dirY[node] ?? 0) / count;
    const length = Math.hypot(dx, dy);
    if (length <= 1e-9) continue;
    dx /= length;
    dy /= length;
    const parent = system.tree.parent[node] ?? -1;
    if (parent >= 0) {
      const currentAngle = Math.atan2((system.tree.y[node] ?? 0) - (system.tree.y[parent] ?? 0), (system.tree.x[node] ?? 0) - (system.tree.x[parent] ?? 0));
      const targetAngle = Math.atan2(dy, dx);
      const delta = angleDifference(currentAngle, targetAngle);
      const angle = currentAngle + Math.max(-system.branchAngleLimit, Math.min(system.branchAngleLimit, delta));
      dx = Math.cos(angle);
      dy = Math.sin(angle);
    }
    const next = system.tree.nodeCount++;
    system.tree.x[next] = (system.tree.x[node] ?? 0) + dx * system.stepLength;
    system.tree.y[next] = (system.tree.y[node] ?? 0) + dy * system.stepLength;
    system.tree.parent[next] = node;
    system.tree.depth[next] = (system.tree.depth[node] ?? 0) + 1;
    system.tree.active[next] = 1;
    grown++;
  }
  system.stepCount++;
  return { grown, consumed: system.attractors.count - activeAttractors, activeAttractors, activeTips: grown };
}

export function spaceColonizationBranches(
  system: SpaceColonizationSystem,
): readonly { readonly from: Vec2; readonly to: Vec2; readonly depth: number }[] {
  const branches = [];
  for (let index = 0; index < system.tree.nodeCount; index++) {
    const parent = system.tree.parent[index] ?? -1;
    if (parent < 0) continue;
    branches.push({
      from: { x: system.tree.x[parent] ?? 0, y: system.tree.y[parent] ?? 0 },
      to: { x: system.tree.x[index] ?? 0, y: system.tree.y[index] ?? 0 },
      depth: system.tree.depth[index] ?? 0,
    });
  }
  return branches;
}

export function spaceColonizationPaths(
  system: SpaceColonizationSystem,
): readonly { readonly points: readonly Vec2[]; readonly depths: readonly number[] }[] {
  return spaceColonizationBranches(system).map((branch) => ({
    points: [branch.from, branch.to],
    depths: [Math.max(0, branch.depth - 1), branch.depth],
  }));
}
