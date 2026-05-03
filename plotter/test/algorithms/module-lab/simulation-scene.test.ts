import { describe, expect, it } from 'vitest';
import {
  createModuleLabParams,
  deserializeModuleLabParams,
  serializeModuleLabParams,
  type ModuleLabSimulationMode,
} from '../../../src/lib/algorithms/module-lab/params.ts';
import { createSimulationAnimator } from '../../../src/lib/algorithms/module-lab/scenes/simulation-live.ts';
import { buildSimulationScene } from '../../../src/lib/algorithms/module-lab/scenes/simulation-scene.ts';
import { simulationSupportsTrails } from '../../../src/lib/algorithms/module-lab/animation-controls.ts';

const MODES: readonly ModuleLabSimulationMode[] = [
  'particles',
  'forces',
  'field',
  'boids',
  'particleLife',
  'cellular',
  'elementaryCa',
  'dla',
  'reactionDiffusion',
  'attractors',
  'physarum',
  'constraints',
  'differentialGrowth',
  'spaceColonization',
];

describe('module-lab simulation scene', () => {
  it('builds every simulation mode with renderable artifacts', () => {
    for (const mode of MODES) {
      const params = createModuleLabParams();
      params.scene = 'simulation';
      params.simulation.mode = mode;
      params.simulation.count = 48;
      params.simulation.steps = 8;

      const scene = buildSimulationScene(params);

      expect(scene.mode).toBe(mode);
      expect(scene.stats.length).toBeGreaterThan(0);
      expect(
        scene.points.length + scene.segments.length + (scene.grid?.values.length ?? 0),
      ).toBeGreaterThan(0);
    }
  });

  it('round-trips simulation params through URL serialization', () => {
    const params = createModuleLabParams();
    params.scene = 'simulation';
    params.simulation.mode = 'physarum';
    params.simulation.count = 333;
    params.simulation.steps = 44;
    params.simulation.showGrid = false;
    params.simulation.showPoints = false;
    params.simulation.boundaryMode = 'reflect';
    params.simulation.boids.perceptionRadius = 77;
    params.simulation.reactionDiffusion.preset = 'custom';
    params.simulation.reactionDiffusion.feed = 0.041;
    params.simulation.attractors.kind = 'dejong';
    params.simulation.spaceColonization.maxGrowth = 41;

    const restored = deserializeModuleLabParams(serializeModuleLabParams(params));

    expect(restored.scene).toBe('simulation');
    expect(restored.simulation.mode).toBe('physarum');
    expect(restored.simulation.count).toBe(333);
    expect(restored.simulation.steps).toBe(44);
    expect(restored.simulation.showGrid).toBe(false);
    expect(restored.simulation.showPoints).toBe(false);
    expect(restored.simulation.boundaryMode).toBe('reflect');
    expect(restored.simulation.boids.perceptionRadius).toBe(77);
    expect(restored.simulation.reactionDiffusion.preset).toBe('custom');
    expect(restored.simulation.reactionDiffusion.feed).toBe(0.041);
    expect(restored.simulation.attractors.kind).toBe('dejong');
    expect(restored.simulation.spaceColonization.maxGrowth).toBe(41);
  });

  it('uses simulation controls to change mode-specific output', () => {
    const defaultParams = createModuleLabParams();
    defaultParams.scene = 'simulation';
    defaultParams.simulation.mode = 'reactionDiffusion';
    defaultParams.simulation.steps = 12;

    const customParams = createModuleLabParams();
    customParams.scene = 'simulation';
    customParams.simulation.mode = 'reactionDiffusion';
    customParams.simulation.steps = 12;
    customParams.simulation.reactionDiffusion.preset = 'custom';
    customParams.simulation.reactionDiffusion.feed = 0.0367;
    customParams.simulation.reactionDiffusion.kill = 0.0649;
    customParams.simulation.reactionDiffusion.scalarMode = 'difference';

    const defaultScene = buildSimulationScene(defaultParams);
    const customScene = buildSimulationScene(customParams);

    expect(defaultScene.grid?.values[defaultScene.grid.values.length >> 1]).not.toBe(
      customScene.grid?.values[customScene.grid.values.length >> 1],
    );
    expect(customScene.stats).toContain('preset: custom');
  });

  it('applies attractor kind and coefficient controls', () => {
    const params = createModuleLabParams();
    params.scene = 'simulation';
    params.simulation.mode = 'attractors';
    params.simulation.count = 80;
    params.simulation.attractors.kind = 'hopalong';
    params.simulation.attractors.a = 1;
    params.simulation.attractors.b = 0.5;
    params.simulation.attractors.c = 2;

    const scene = buildSimulationScene(params);

    expect(scene.points.length).toBeGreaterThan(1000);
    expect(scene.stats).toContain('kind: hopalong');
  });

  it('uses a seeded non-circular default fixture for differential growth', () => {
    const params = createModuleLabParams();
    params.scene = 'simulation';
    params.simulation.mode = 'differentialGrowth';
    params.simulation.steps = 2;

    const scene = buildSimulationScene(params);
    const center = {
      x: scene.bounds.x + scene.bounds.width * 0.5,
      y: scene.bounds.y + scene.bounds.height * 0.5,
    };
    const radii = scene.segments.map((segment) =>
      Math.hypot(segment.a.x - center.x, segment.a.y - center.y),
    );

    expect(scene.stats).toContain('fixture: noisyLoop');
    expect(Math.max(...radii) - Math.min(...radii)).toBeGreaterThan(scene.bounds.width * 0.02);
  });

  it('animates constraint relaxation over live steps', () => {
    const params = createModuleLabParams();
    params.scene = 'simulation';
    params.simulation.mode = 'constraints';
    params.simulation.constraints.iterations = 24;

    const animator = createSimulationAnimator(params);
    const initial = animator.frame();
    const initialY = initial.points?.y[1] ?? 0;

    animator.step(1);
    const first = animator.frame();
    const firstY = first.points?.y[1] ?? 0;

    animator.step(1);
    const second = animator.frame();
    const secondY = second.points?.y[1] ?? 0;

    expect(first.step).toBe(1);
    expect(second.step).toBe(2);
    expect(firstY).not.toBeCloseTo(initialY);
    expect(secondY).not.toBeCloseTo(firstY);
  });

  it('changes drawable live output for every animated simulation mode', () => {
    for (const mode of MODES) {
      const params = createModuleLabParams();
      params.scene = 'simulation';
      params.simulation.mode = mode;
      params.simulation.count = 72;
      params.simulation.steps = 0;

      const animator = createSimulationAnimator(params);
      const before = liveFrameSignature(animator.frame());

      animator.step(4);
      const after = liveFrameSignature(animator.frame());

      expect(after, mode).not.toBe(before);
    }
  });

  it('only exposes playback trails for non-grid motion modes', () => {
    expect(simulationSupportsTrails('particles')).toBe(true);
    expect(simulationSupportsTrails('boids')).toBe(true);
    expect(simulationSupportsTrails('particleLife')).toBe(true);
    expect(simulationSupportsTrails('physarum')).toBe(false);
    expect(simulationSupportsTrails('reactionDiffusion')).toBe(false);
    expect(simulationSupportsTrails('dla')).toBe(false);
  });

  it('exposes previous positions for particle-mode live trails', () => {
    const params = createModuleLabParams();
    params.scene = 'simulation';
    params.simulation.mode = 'forces';

    const animator = createSimulationAnimator(params);
    animator.step(1);
    const frame = animator.frame();

    expect(frame.points?.previousX).toBeDefined();
    expect(frame.points?.previousY).toBeDefined();
    expect(frame.points?.previousX?.[0]).not.toBeCloseTo(frame.points?.x[0] ?? 0);
  });
});

function liveFrameSignature(frame: ReturnType<ReturnType<typeof createSimulationAnimator>['frame']>): string {
  let pointSum = 0;
  if (frame.points) {
    for (let index = 0; index < frame.points.count; index++) {
      if (frame.points.active && frame.points.active[index] !== 1) continue;
      pointSum +=
        (frame.points.x[index] ?? 0) * (index + 1) +
        (frame.points.y[index] ?? 0) * (index + 3);
    }
  }

  let segmentSum = 0;
  if (frame.segments) {
    for (let index = 0; index < frame.segments.length; index++) {
      const segment = frame.segments[index];
      if (!segment) continue;
      segmentSum +=
        segment.a.x * (index + 1) +
        segment.a.y * (index + 3) +
        segment.b.x * (index + 5) +
        segment.b.y * (index + 7);
    }
  }

  let gridSum = 0;
  if (frame.grid) {
    for (let index = 0; index < frame.grid.values.length; index++) {
      gridSum += (frame.grid.values[index] ?? 0) * ((index % 17) + 1);
    }
  }

  return `${pointSum.toFixed(3)}:${segmentSum.toFixed(3)}:${gridSum.toFixed(3)}`;
}
