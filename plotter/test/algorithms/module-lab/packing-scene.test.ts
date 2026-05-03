import { describe, expect, it } from 'vitest';
import {
  createModuleLabParams,
  deserializeModuleLabParams,
  serializeModuleLabParams,
  type ModuleLabPackingMode,
} from '../../../src/lib/algorithms/module-lab/params.ts';
import { createPackingAnimator } from '../../../src/lib/algorithms/module-lab/scenes/packing-live.ts';
import { buildPackingScene } from '../../../src/lib/algorithms/module-lab/scenes/packing-scene.ts';

describe('module-lab packing scene', () => {
  const modes: readonly ModuleLabPackingMode[] = [
    'rectCircles',
    'circleContainer',
    'sdfBubbles',
    'polygonCircles',
    'siblings',
  ];

  it.each(modes)('builds deterministic packing data for %s', (mode) => {
    const params = createModuleLabParams();
    params.scene = 'packing';
    params.seed = 7171;
    params.canvasWidth = 320;
    params.canvasHeight = 320;
    params.packing.mode = mode;
    params.packing.count = 18;
    params.packing.maxAttempts = 3000;
    params.packing.maxConsecutiveRejects = 1000;
    params.packing.siblingsCount = 12;

    const first = buildPackingScene(params);
    const second = buildPackingScene(params);

    expect(first.mode).toBe(mode);
    expect(first.bounds).toEqual(second.bounds);
    expect(first.circle).toEqual(second.circle);
    expect(first.polygon).toEqual(second.polygon);
    expect(first.circles).toEqual(second.circles);
    expect(first.result).toEqual(second.result);
    expect(first.siblings).toEqual(second.siblings);
    if (mode === 'siblings') expect(first.siblings?.circles.length).toBe(12);
    else expect(first.circles.length).toBeGreaterThan(0);
  });

  it('exercises candidate sampler and seeded circle fixtures through public packing APIs', () => {
    const params = createModuleLabParams();
    params.scene = 'packing';
    params.packing.mode = 'rectCircles';
    params.packing.count = 8;
    params.packing.candidateSamplerFixture = 'leftBand';
    params.packing.seededCirclesFixture = 'center';

    const scene = buildPackingScene(params);

    expect(scene.result?.items.some((circle) => circle.fixed)).toBe(true);
    expect(scene.circles.length).toBeGreaterThan(1);
  });

  it('filters seeded circle fixtures that do not fit the active polygon domain', () => {
    const params = createModuleLabParams();
    params.scene = 'packing';
    params.packing.mode = 'polygonCircles';
    params.packing.count = 120;
    params.packing.minRadius = 4;
    params.packing.maxRadius = 4;
    params.packing.spacing = 0.5;
    params.packing.maxAttempts = 30000;
    params.packing.maxConsecutiveRejects = 10000;
    params.packing.centerBias = 8;
    params.packing.radiusSampler = 'logUniform';
    params.packing.candidateSamplerFixture = 'default';
    params.packing.seededCirclesFixture = 'corners';
    params.packing.polygonFixture = 'star';

    const scene = buildPackingScene(params);

    expect(scene.mode).toBe('polygonCircles');
    expect(scene.circles.length).toBeGreaterThan(0);
    expect(scene.result?.items.some((circle) => circle.fixed)).toBe(false);
    expect(scene.result?.items.length).toBeGreaterThanOrEqual(120);
    expect(scene.result?.terminatedBy).toBe('count');
  });

  it('uses coverage candidates for dense SDF packing without invalid center seeds', () => {
    const params = createModuleLabParams();
    params.scene = 'packing';
    params.packing.mode = 'sdfBubbles';
    params.packing.count = 700;
    params.packing.minRadius = 3;
    params.packing.maxRadius = 3;
    params.packing.spacing = 0.5;
    params.packing.maxAttempts = 30000;
    params.packing.maxConsecutiveRejects = 10000;
    params.packing.radiusSampler = 'uniform';
    params.packing.candidateSamplerFixture = 'default';
    params.packing.seededCirclesFixture = 'center';
    params.packing.sdfFixture = 'ring';

    const scene = buildPackingScene(params);

    expect(scene.mode).toBe('sdfBubbles');
    expect(scene.result?.items.some((circle) => circle.fixed)).toBe(false);
    expect(scene.result?.items.length).toBeGreaterThanOrEqual(700);
    expect(scene.result?.terminatedBy).toBe('count');
  });

  it('uses the internal center-biased sampler when the candidate fixture is default', () => {
    const params = createModuleLabParams();
    params.scene = 'packing';
    params.packing.mode = 'rectCircles';
    params.packing.count = 24;
    params.packing.minRadius = 2;
    params.packing.maxRadius = 4;
    params.packing.maxAttempts = 4000;
    params.packing.centerBias = 8;
    params.packing.candidateSamplerFixture = 'default';

    const scene = buildPackingScene(params);

    expect(scene.result?.items.length).toBeGreaterThan(0);
    expect(
      scene.result?.items.every(
        (circle) => circle.x >= scene.bounds.x && circle.x <= scene.bounds.x + scene.bounds.width,
      ),
    ).toBe(true);
  });

  it.each(['uniform', 'r2', 'halton', 'jitteredGrid', 'edge', 'corners', 'bestClearance'] as const)(
    'builds deterministic rect packing for %s candidates',
    (candidateSamplerFixture) => {
      const params = createModuleLabParams();
      params.scene = 'packing';
      params.packing.mode = 'rectCircles';
      params.packing.count = 30;
      params.packing.minRadius = 2;
      params.packing.maxRadius = 8;
      params.packing.candidateSamplerFixture = candidateSamplerFixture;
      params.packing.candidatesPerAttempt = 8;

      const first = buildPackingScene(params);
      const second = buildPackingScene(params);

      expect(first.result?.items.length).toBeGreaterThan(0);
      expect(first.result).toEqual(second.result);
    },
  );

  it('filters SDF candidates inside the active SDF domain', () => {
    const params = createModuleLabParams();
    params.scene = 'packing';
    params.packing.mode = 'sdfBubbles';
    params.packing.sdfFixture = 'ring';
    params.packing.count = 120;
    params.packing.minRadius = 1;
    params.packing.maxRadius = 6;
    params.packing.radiusSampler = 'exponential';
    params.packing.candidateSamplerFixture = 'halton';
    params.packing.shrinkToFit = true;

    const scene = buildPackingScene(params);

    expect(scene.result?.items.length).toBeGreaterThan(0);
    expect(scene.circles.every((circle) => (scene.sdf?.(circle.x, circle.y) ?? 1) <= 0)).toBe(true);
  });

  it('round-trips expanded packing exploration params through URL serialization', () => {
    const params = createModuleLabParams();
    params.scene = 'packing';
    params.packing.boundsMarginRatio = 0.18;
    params.packing.circleRadiusRatio = 0.33;
    params.packing.candidateDomainRetries = 123;
    params.packing.edgeInsetRatio = 0.16;
    params.packing.cornerJitterRatio = 0.27;
    params.packing.diagonalBandRatio = 0.31;
    params.packing.ringInnerRatio = 0.12;
    params.packing.ringOuterRatio = 0.44;
    params.packing.seededRadiusRatio = 0.08;
    params.packing.seededCornerInset = 0.19;
    params.packing.sdfPolygonFixture = 'convex';
    params.packing.sdfRingInnerRatio = 0.61;
    params.packing.sdfBlobOffsetRatio = 0.34;
    params.packing.sdfBlobLeftRadiusRatio = 0.8;
    params.packing.sdfBlobRightRadiusRatio = 0.72;
    params.packing.showCircles = false;
    params.packing.showSeededCircles = false;
    params.packing.showClearance = true;
    params.packing.animation.order = 'clearanceDesc';
    params.packing.animation.itemsPerFrame = 7;
    params.packing.animation.speed = 1.5;
    params.packing.animation.loop = true;
    params.packing.animation.growRadius = false;

    const restored = deserializeModuleLabParams(serializeModuleLabParams(params));

    expect(restored.packing.boundsMarginRatio).toBe(0.18);
    expect(restored.packing.circleRadiusRatio).toBe(0.33);
    expect(restored.packing.candidateDomainRetries).toBe(123);
    expect(restored.packing.edgeInsetRatio).toBe(0.16);
    expect(restored.packing.cornerJitterRatio).toBe(0.27);
    expect(restored.packing.diagonalBandRatio).toBe(0.31);
    expect(restored.packing.ringInnerRatio).toBe(0.12);
    expect(restored.packing.ringOuterRatio).toBe(0.44);
    expect(restored.packing.seededRadiusRatio).toBe(0.08);
    expect(restored.packing.seededCornerInset).toBe(0.19);
    expect(restored.packing.sdfPolygonFixture).toBe('convex');
    expect(restored.packing.sdfRingInnerRatio).toBe(0.61);
    expect(restored.packing.sdfBlobOffsetRatio).toBe(0.34);
    expect(restored.packing.sdfBlobLeftRadiusRatio).toBe(0.8);
    expect(restored.packing.sdfBlobRightRadiusRatio).toBe(0.72);
    expect(restored.packing.showCircles).toBe(false);
    expect(restored.packing.showSeededCircles).toBe(false);
    expect(restored.packing.showClearance).toBe(true);
    expect(restored.packing.animation.order).toBe('clearanceDesc');
    expect(restored.packing.animation.itemsPerFrame).toBe(7);
    expect(restored.packing.animation.speed).toBe(1.5);
    expect(restored.packing.animation.loop).toBe(true);
    expect(restored.packing.animation.growRadius).toBe(false);
  });

  it('uses packing domain geometry controls when building scenes', () => {
    const params = createModuleLabParams();
    params.scene = 'packing';
    params.canvasWidth = 500;
    params.canvasHeight = 400;
    params.packing.mode = 'circleContainer';
    params.packing.boundsMarginRatio = 0.2;
    params.packing.circleRadiusRatio = 0.25;

    const scene = buildPackingScene(params);

    expect(scene.bounds.x).toBeCloseTo(80);
    expect(scene.bounds.width).toBeCloseTo(340);
    expect(scene.circle.radius).toBeCloseTo(60);
  });

  it('uses candidate fixture shape controls', () => {
    const base = createModuleLabParams();
    base.scene = 'packing';
    base.packing.mode = 'rectCircles';
    base.packing.count = 20;
    base.packing.minRadius = 2;
    base.packing.maxRadius = 40;
    base.packing.candidateSamplerFixture = 'edge';

    const narrow = createModuleLabParams();
    Object.assign(narrow.packing, base.packing);
    narrow.scene = 'packing';
    narrow.packing.edgeInsetRatio = 0.02;

    const wide = createModuleLabParams();
    Object.assign(wide.packing, base.packing);
    wide.scene = 'packing';
    wide.packing.edgeInsetRatio = 0.25;

    expect(buildPackingScene(narrow).circles).not.toEqual(buildPackingScene(wide).circles);
  });

  it('reveals generated packing circles without rerunning the scene per frame', () => {
    const params = createModuleLabParams();
    params.scene = 'packing';
    params.seed = 31337;
    params.packing.mode = 'rectCircles';
    params.packing.count = 12;
    params.packing.minRadius = 2;
    params.packing.maxRadius = 8;
    params.packing.seededCirclesFixture = 'center';
    params.packing.animation.order = 'attempt';
    params.packing.animation.itemsPerFrame = 2;
    params.packing.animation.growRadius = true;

    const animator = createPackingAnimator(params);
    const initial = animator.frame();

    expect(initial.progress).toBe(0);
    expect(initial.total).toBeGreaterThan(0);
    expect(initial.visibleCircles.every((circle) => circle.fixed)).toBe(true);

    animator.step(1.5);
    const growing = animator.frame();

    expect(growing.progress).toBe(2);
    expect(growing.activeCircle).toBeDefined();
    expect(growing.activeRadiusScale).toBeCloseTo(0.5);
    expect(growing.visibleCircles.filter((circle) => !circle.fixed)).toHaveLength(2);

    animator.step(10_000);
    const complete = animator.frame();

    expect(complete.complete).toBe(true);
    expect(complete.progress).toBe(complete.total);
    expect(complete.visibleCircles.filter((circle) => !circle.fixed)).toHaveLength(complete.total);

    animator.reset();
    expect(animator.frame().progress).toBe(0);
  });

  it('orders packing reveal by radius and clearance deterministically', () => {
    const base = createModuleLabParams();
    base.scene = 'packing';
    base.seed = 4242;
    base.packing.mode = 'rectCircles';
    base.packing.count = 16;
    base.packing.minRadius = 2;
    base.packing.maxRadius = 18;

    const byRadius = createModuleLabParams();
    Object.assign(byRadius.packing, base.packing);
    byRadius.scene = 'packing';
    byRadius.seed = base.seed;
    byRadius.packing.animation = { ...base.packing.animation, order: 'radiusDesc' };
    const radiusAnimator = createPackingAnimator(byRadius);
    radiusAnimator.step(4);
    const radiusFrame = radiusAnimator.frame();
    const radiusValues = radiusFrame.visibleCircles
      .filter((circle) => !circle.fixed)
      .map((circle) => circle.radius);
    expect(radiusValues).toEqual([...radiusValues].sort((a, b) => b - a));

    const byClearance = createModuleLabParams();
    Object.assign(byClearance.packing, base.packing);
    byClearance.scene = 'packing';
    byClearance.seed = base.seed;
    byClearance.packing.animation = { ...base.packing.animation, order: 'clearanceDesc' };
    const clearanceAnimator = createPackingAnimator(byClearance);
    clearanceAnimator.step(4);
    const clearanceFrame = clearanceAnimator.frame();
    const clearanceValues = clearanceFrame.visibleCircles
      .filter((circle) => !circle.fixed)
      .map((circle) => circle.clearance);
    expect(clearanceValues).toEqual([...clearanceValues].sort((a, b) => b - a));
  });
});
