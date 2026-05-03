import type {
  SketchAnimationSettings,
  SketchCreateContext,
  SketchInstance,
} from '$algorithms/types.ts';
import type {
  AABB,
  PolygonSet,
  Rect,
  Segment,
  SignedDistanceFn,
  TriangleMesh,
  Vec2,
} from '$lib/geometry';
import { pointInPolygon, polygonArea } from '$lib/geometry';
import { hsl01ToRgb01 } from '$lib/color';
import { colorToRgba01, type MaterialMark, type RgbaBuffer } from '$lib/materials';
import type { RasterScalarFieldData, ScalarFieldStats } from '$lib/scalarfield';
import type { ModuleLabColorRamp, ModuleLabParams } from './params.ts';
import {
  buildFlowfieldScene,
  flowBounds,
  normalizePoint,
  obstacleShapeForParams,
  type FlowfieldSceneData,
} from './scenes/flowfield-scene.ts';
import { buildPathsScene, type PathsSceneData } from './scenes/paths-scene.ts';
import { buildMaterialsScene, type MaterialsSceneData } from './scenes/materials-scene.ts';
import { buildFillsScene, type FillsSceneData } from './scenes/fills-scene.ts';
import { buildGeometryScene, type GeometrySceneData } from './scenes/geometry-scene.ts';
import { buildLayoutScene, type LayoutSceneData } from './scenes/layout-scene.ts';
import { buildMathScene, type MathSceneData } from './scenes/math-scene.ts';
import { buildPackingScene, type PackingSceneData } from './scenes/packing-scene.ts';
import {
  createPackingAnimator,
  type PackingAnimationFrame,
} from './scenes/packing-live.ts';
import { buildRandomScene, type RandomLabSceneData } from './scenes/random-scene.ts';
import { buildRasterfxScene, type RasterfxSceneData } from './scenes/rasterfx-scene.ts';
import { buildRibbonsScene, type RibbonsSceneData } from './scenes/ribbons-scene.ts';
import { buildSamplingScene, type SamplingLabSceneData } from './scenes/sampling-scene.ts';
import { buildScalarfieldScene, type ScalarfieldSceneData } from './scenes/scalarfield-scene.ts';
import { buildSimulationScene, type SimulationSceneData } from './scenes/simulation-scene.ts';
import {
  createSimulationAnimator,
  type LivePointBuffer,
  type LiveSimulationFrame,
} from './scenes/simulation-live.ts';

export function createSketch(
  container: HTMLElement,
  params: Readonly<ModuleLabParams>,
  context: SketchCreateContext = {},
): SketchInstance {
  const canvas = container.ownerDocument.createElement('canvas');
  canvas.width = params.canvasWidth;
  canvas.height = params.canvasHeight;
  canvas.style.width = 'auto';
  canvas.style.height = 'auto';
  canvas.style.maxWidth = '100%';
  canvas.style.maxHeight = '100%';
  canvas.setAttribute('aria-label', 'Module Lab canvas');
  container.replaceChildren(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { destroy: () => releaseCanvas(canvas), exportPng: () => canvas };
  }

  if (params.scene === 'flowfield') {
    renderFlowfieldScene(ctx, buildFlowfieldScene(params), params);
    const destroyInteractions = setupFlowfieldInteractions(canvas, ctx, params);
    let destroyed = false;
    return {
      destroy() {
        if (destroyed) return;
        destroyed = true;
        destroyInteractions();
        releaseCanvas(canvas);
      },
      exportPng() {
        return canvas;
      },
    };
  }

  if (params.scene === 'ribbons') {
    renderRibbonsScene(ctx, buildRibbonsScene(params), params);
  } else if (params.scene === 'rasterfx') {
    renderRasterfxScene(ctx, buildRasterfxScene(params), params);
  } else if (params.scene === 'materials') {
    renderMaterialsScene(ctx, buildMaterialsScene(params), params);
  } else if (params.scene === 'fills') {
    renderFillsScene(ctx, buildFillsScene(params), params);
  } else if (params.scene === 'layout') {
    renderLayoutScene(ctx, buildLayoutScene(params), params);
  } else if (params.scene === 'packing') {
    if (context.renderMode === 'animated' && params.packing.mode !== 'siblings') {
      return createAnimatedPackingSketch(canvas, ctx, params);
    }
    renderPackingScene(ctx, buildPackingScene(params), params);
  } else if (params.scene === 'simulation') {
    if (context.renderMode === 'animated') {
      return createAnimatedSimulationSketch(canvas, ctx, params);
    }
    renderSimulationScene(ctx, buildSimulationScene(params), params);
  } else if (params.scene === 'geometry') {
    renderGeometryScene(ctx, buildGeometryScene(params), params);
  } else if (params.scene === 'math') {
    renderMathScene(ctx, buildMathScene(params), params);
  } else if (params.scene === 'paths') {
    renderPathsScene(ctx, buildPathsScene(params), params);
  } else if (params.scene === 'sampling') {
    renderSamplingScene(ctx, buildSamplingScene(params), params);
  } else if (params.scene === 'random') {
    renderRandomScene(ctx, buildRandomScene(params), params);
  } else {
    renderScalarfieldScene(ctx, buildScalarfieldScene(params), params);
  }

  let destroyed = false;
  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      releaseCanvas(canvas);
    },
    exportPng() {
      return canvas;
    },
  };
}

function createAnimatedSimulationSketch(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  sourceParams: Readonly<ModuleLabParams>,
): SketchInstance {
  const params = cloneModuleLabParams(sourceParams);
  const animator = createSimulationAnimator(params);
  const liveRenderer = createLiveSimulationRenderer(ctx, params);
  const startStep = Math.max(0, Math.floor(params.simulation.steps));
  const logicalTickMs = 1000 / 60;
  const maxTicksPerRaf = 5;
  const win = canvas.ownerDocument.defaultView;
  const request =
    win?.requestAnimationFrame.bind(win) ?? globalThis.requestAnimationFrame.bind(globalThis);
  const cancel = win?.cancelAnimationFrame.bind(win) ?? globalThis.cancelAnimationFrame.bind(globalThis);

  let playing = false;
  let destroyed = false;
  let raf = 0;
  let last = 0;
  let tickAccumulator = 0;
  let stepAccumulator = 0;
  let frame = 0;
  let fps = 0;
  let frameSamples = 0;
  let fpsStartedAt = 0;
  let stepMs = 0;
  let renderMs = 0;

  const renderFrame = () => {
    if (destroyed) return;
    const renderStartedAt = performance.now();
    liveRenderer.render(animator.frame());
    renderMs = performance.now() - renderStartedAt;
    frameSamples++;
  };

  const stepsPerFrame = () => Math.max(1, Math.floor(params.simulation.animation.stepsPerFrame));
  const speed = () => Math.max(0.1, Math.min(4, params.simulation.animation.speed));

  const schedule = () => {
    if (destroyed || raf) return;
    raf = request(loop);
  };

  const loop = (time: number) => {
    raf = 0;
    if (destroyed || !playing) return;
    if (!last) last = time;
    tickAccumulator += Math.min(time - last, logicalTickMs * maxTicksPerRaf);
    last = time;

    let ticks = 0;
    while (tickAccumulator >= logicalTickMs && ticks < maxTicksPerRaf) {
      tickAccumulator -= logicalTickMs;
      stepAccumulator += stepsPerFrame() * speed();
      ticks += 1;
    }

    const wholeSteps = Math.floor(stepAccumulator);
    if (wholeSteps > 0) {
      const stepStartedAt = performance.now();
      animator.step(wholeSteps);
      stepMs = performance.now() - stepStartedAt;
      frame = animator.frame().step;
      stepAccumulator -= wholeSteps;
      renderFrame();
    }

    if (!fpsStartedAt) fpsStartedAt = time;
    if (time - fpsStartedAt >= 500) {
      fps = (frameSamples * 1000) / Math.max(1, time - fpsStartedAt);
      frameSamples = 0;
      fpsStartedAt = time;
    }

    schedule();
  };

  if (startStep > 0) {
    animator.step(startStep);
    frame = animator.frame().step;
  }
  renderFrame();

  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (raf) {
        cancel(raf);
        raf = 0;
      }
      animator.destroy();
      liveRenderer.destroy();
      releaseCanvas(canvas);
    },
    exportPng() {
      return canvas;
    },
    play() {
      if (destroyed || playing) return;
      playing = true;
      last = 0;
      schedule();
    },
    pause() {
      playing = false;
      if (raf) {
        cancel(raf);
        raf = 0;
      }
    },
    reset() {
      if (destroyed) return;
      animator.reset();
      if (startStep > 0) animator.step(startStep);
      liveRenderer.reset();
      frame = 0;
      tickAccumulator = 0;
      stepAccumulator = 0;
      last = 0;
      fps = 0;
      frameSamples = 0;
      fpsStartedAt = 0;
      frame = animator.frame().step;
      renderFrame();
      if (playing) schedule();
    },
    stepOnce() {
      if (destroyed) return;
      const stepStartedAt = performance.now();
      animator.step(stepsPerFrame());
      stepMs = performance.now() - stepStartedAt;
      frame = animator.frame().step;
      renderFrame();
    },
    updateAnimationSettings(settings: SketchAnimationSettings) {
      if (settings.stepsPerFrame !== undefined) {
        params.simulation.animation.stepsPerFrame = settings.stepsPerFrame;
      }
      if (settings.speed !== undefined) params.simulation.animation.speed = settings.speed;
      if (settings.showTrails !== undefined) {
        params.simulation.animation.showTrails = settings.showTrails;
        if (!settings.showTrails) liveRenderer.reset();
      }
      if (settings.trailFade !== undefined) params.simulation.animation.trailFade = settings.trailFade;
      renderFrame();
    },
    getAnimationState() {
      return {
        supported: true,
        playing,
        frame,
        fps,
        stepMs,
        renderMs,
      };
    },
  };
}

function createAnimatedPackingSketch(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  sourceParams: Readonly<ModuleLabParams>,
): SketchInstance {
  const params = cloneModuleLabParams(sourceParams);
  let animator = createPackingAnimator(params);
  const logicalTickMs = 1000 / 60;
  const maxTicksPerRaf = 5;
  const win = canvas.ownerDocument.defaultView;
  const request =
    win?.requestAnimationFrame.bind(win) ?? globalThis.requestAnimationFrame.bind(globalThis);
  const cancel = win?.cancelAnimationFrame.bind(win) ?? globalThis.cancelAnimationFrame.bind(globalThis);

  let playing = false;
  let destroyed = false;
  let raf = 0;
  let last = 0;
  let tickAccumulator = 0;
  let itemAccumulator = 0;
  let latestFrame = animator.frame();
  let fps = 0;
  let frameSamples = 0;
  let fpsStartedAt = 0;
  let stepMs = 0;
  let renderMs = 0;

  const renderFrame = () => {
    if (destroyed) return;
    latestFrame = animator.frame();
    const renderStartedAt = performance.now();
    renderPackingAnimationFrame(ctx, latestFrame, params);
    renderMs = performance.now() - renderStartedAt;
    frameSamples++;
  };

  const itemsPerFrame = () => Math.max(1, Math.floor(params.packing.animation.itemsPerFrame));
  const speed = () => Math.max(0.1, Math.min(4, params.packing.animation.speed));

  const schedule = () => {
    if (destroyed || raf || !playing) return;
    raf = request(loop);
  };

  const loop = (time: number) => {
    raf = 0;
    if (destroyed || !playing) return;
    if (!last) last = time;
    tickAccumulator += Math.min(time - last, logicalTickMs * maxTicksPerRaf);
    last = time;

    let ticks = 0;
    while (tickAccumulator >= logicalTickMs && ticks < maxTicksPerRaf) {
      tickAccumulator -= logicalTickMs;
      itemAccumulator += itemsPerFrame() * speed();
      ticks++;
    }

    const wholeItems = Math.floor(itemAccumulator);
    if (wholeItems > 0) {
      const stepStartedAt = performance.now();
      animator.step(wholeItems);
      stepMs = performance.now() - stepStartedAt;
      itemAccumulator -= wholeItems;
      renderFrame();
      if (latestFrame.complete && !params.packing.animation.loop) {
        playing = false;
        last = 0;
      }
    }

    if (!fpsStartedAt) fpsStartedAt = time;
    if (time - fpsStartedAt >= 500) {
      fps = (frameSamples * 1000) / Math.max(1, time - fpsStartedAt);
      frameSamples = 0;
      fpsStartedAt = time;
    }

    schedule();
  };

  renderFrame();

  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (raf) {
        cancel(raf);
        raf = 0;
      }
      animator.destroy();
      releaseCanvas(canvas);
    },
    exportPng() {
      return canvas;
    },
    play() {
      if (destroyed || playing || (latestFrame.complete && !params.packing.animation.loop)) return;
      playing = true;
      last = 0;
      schedule();
    },
    pause() {
      playing = false;
      if (raf) {
        cancel(raf);
        raf = 0;
      }
    },
    reset() {
      if (destroyed) return;
      animator.reset();
      tickAccumulator = 0;
      itemAccumulator = 0;
      last = 0;
      fps = 0;
      frameSamples = 0;
      fpsStartedAt = 0;
      renderFrame();
      if (playing) schedule();
    },
    stepOnce() {
      if (destroyed || playing) return;
      const stepStartedAt = performance.now();
      animator.step(itemsPerFrame());
      stepMs = performance.now() - stepStartedAt;
      renderFrame();
    },
    updateAnimationSettings(settings: SketchAnimationSettings) {
      if (settings.itemsPerFrame !== undefined) {
        params.packing.animation.itemsPerFrame = settings.itemsPerFrame;
      }
      if (settings.speed !== undefined) params.packing.animation.speed = settings.speed;
      if (settings.loop !== undefined) params.packing.animation.loop = settings.loop;
      if (settings.growRadius !== undefined) params.packing.animation.growRadius = settings.growRadius;
      if (settings.order !== undefined && settings.order !== params.packing.animation.order) {
        params.packing.animation.order =
          settings.order === 'radiusDesc' || settings.order === 'clearanceDesc'
            ? settings.order
            : 'attempt';
        animator.destroy();
        animator = createPackingAnimator(params);
        tickAccumulator = 0;
        itemAccumulator = 0;
        latestFrame = animator.frame();
      }
      renderFrame();
    },
    getAnimationState() {
      return {
        supported: true,
        playing,
        frame: latestFrame.progress,
        label: latestFrame.label,
        progress: latestFrame.progress,
        total: latestFrame.total,
        fps,
        stepMs,
        renderMs,
      };
    },
  };
}

function releaseCanvas(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  ctx?.clearRect(0, 0, canvas.width, canvas.height);
  canvas.remove();
  // Resetting dimensions releases the canvas backing store in browsers.
  canvas.width = 0;
  canvas.height = 0;
}

function cloneModuleLabParams(params: Readonly<ModuleLabParams>): ModuleLabParams {
  return JSON.parse(JSON.stringify(params.toJSON())) as ModuleLabParams;
}

function renderGeometryScene(
  ctx: CanvasRenderingContext2D,
  scene: GeometrySceneData,
  params: Readonly<ModuleLabParams>,
): void {
  const { canvas } = ctx;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#11140f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawGeometryFrame(ctx, scene, params);
  if (scene.mode === 'angle' && scene.angle) {
    drawGeometryAngle(ctx, scene);
    if (params.geometry.showStats) drawGeometryRows(ctx, scene);
    if (params.overlays.bounds) drawRectOutline(ctx, scene.bounds, 'rgba(244, 237, 216, 0.26)');
    return;
  }
  if (scene.mode === 'vec3' && scene.vec3) {
    drawGeometryVec3(ctx, scene);
    if (params.geometry.showStats) drawGeometryRows(ctx, scene);
    if (params.overlays.bounds) drawRectOutline(ctx, scene.bounds, 'rgba(244, 237, 216, 0.26)');
    return;
  }
  if (scene.mode === 'bezier' && scene.bezier) {
    drawGeometryBezier(ctx, scene);
    if (params.geometry.showStats) drawGeometryRows(ctx, scene);
    if (params.overlays.bounds) drawRectOutline(ctx, scene.bounds, 'rgba(244, 237, 216, 0.26)');
    return;
  }
  if (scene.mode === 'boolean' && scene.boolean) {
    drawGeometryBoolean(ctx, scene, params);
    if (params.geometry.showStats) drawGeometryRows(ctx, scene);
    if (params.overlays.bounds) drawRectOutline(ctx, scene.bounds, 'rgba(244, 237, 216, 0.26)');
    return;
  }
  if (scene.mode === 'triangulation' && scene.triangulation) {
    drawGeometryTriangulation(ctx, scene, params);
    if (params.geometry.showStats) drawGeometryRows(ctx, scene);
    if (params.overlays.bounds) drawRectOutline(ctx, scene.bounds, 'rgba(244, 237, 216, 0.26)');
    return;
  }
  if (scene.mode === 'polygon' && scene.polygon) {
    drawGeometryPolygon(ctx, scene);
    if (params.geometry.showStats) drawGeometryRows(ctx, scene);
    if (params.overlays.bounds) drawRectOutline(ctx, scene.bounds, 'rgba(244, 237, 216, 0.26)');
    return;
  }
  if (scene.mode === 'construction' && scene.construction) {
    drawGeometryConstruction(ctx, scene);
    if (params.geometry.showStats) drawGeometryRows(ctx, scene);
    if (params.overlays.bounds) drawRectOutline(ctx, scene.bounds, 'rgba(244, 237, 216, 0.26)');
    return;
  }
  if (scene.mode === 'offset' && scene.offset) {
    drawGeometryOffset(ctx, scene);
    if (params.geometry.showStats) drawGeometryRows(ctx, scene);
    if (params.overlays.bounds) drawRectOutline(ctx, scene.bounds, 'rgba(244, 237, 216, 0.26)');
    return;
  }
  if (scene.mode === 'intersection' && scene.intersection) {
    drawGeometryIntersections(ctx, scene);
    if (params.geometry.showStats) drawGeometryRows(ctx, scene);
    if (params.overlays.bounds) drawRectOutline(ctx, scene.bounds, 'rgba(244, 237, 216, 0.26)');
    return;
  }
  drawGeometryVector(ctx, scene.origin, scene.vectorAEnd, '#ee9b00', 'a');
  drawGeometryVector(ctx, scene.origin, scene.vectorBEnd, '#94d2bd', 'b');
  drawGeometryVector(
    ctx,
    scene.origin,
    scene.normalizedAEnd,
    'rgba(244, 237, 216, 0.48)',
    'normalize(a)',
  );
  drawGeometryVector(
    ctx,
    scene.origin,
    scene.perpendicularAEnd,
    'rgba(202, 103, 2, 0.72)',
    'perp(a)',
  );
  if (params.geometry.showProjection)
    drawGeometryVector(ctx, scene.origin, scene.projectionEnd, '#0a9396', 'project(a,b)');
  if (params.geometry.showReflection)
    drawGeometryVector(ctx, scene.origin, scene.reflectionEnd, '#ca6702', 'reflect(a,b)');
  drawGeometryVector(ctx, scene.origin, scene.rotatedEnd, '#e9d8a6', 'rotate(a)');
  drawGeometryVector(ctx, scene.origin, scene.clampedEnd, '#ae2012', 'clampLength(a)');
  drawHandle(ctx, scene.origin, 5);
  if (params.geometry.showStats) drawGeometryRows(ctx, scene);
  if (params.overlays.bounds) drawRectOutline(ctx, scene.bounds, 'rgba(244, 237, 216, 0.26)');
}

function drawGeometryAngle(ctx: CanvasRenderingContext2D, scene: GeometrySceneData): void {
  const angle = scene.angle;
  if (!angle) return;
  drawGeometryVector(ctx, scene.origin, angle.angleAEnd, '#ee9b00', 'angleA');
  drawGeometryVector(ctx, scene.origin, angle.angleBEnd, '#94d2bd', 'angleB');
  drawHandle(ctx, scene.origin, 5);
}

function drawGeometryVec3(ctx: CanvasRenderingContext2D, scene: GeometrySceneData): void {
  const data = scene.vec3;
  if (!data) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(246, 240, 221, 0.24)';
  ctx.lineWidth = 1.1;
  for (const [a, b] of data.boxEdges) {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
  drawGeometryVector(ctx, scene.origin, data.vectorAEnd, '#ee9b00', 'a3');
  drawGeometryVector(ctx, scene.origin, data.vectorBEnd, '#94d2bd', 'b3');
  drawGeometryVector(ctx, scene.origin, data.crossEnd, '#ca6702', 'cross');
  drawGeometryVector(ctx, scene.origin, data.projectedBasis.right, 'rgba(238, 155, 0, 0.8)', 'right');
  drawGeometryVector(ctx, scene.origin, data.projectedBasis.up, 'rgba(148, 210, 189, 0.8)', 'up');
  drawGeometryVector(ctx, scene.origin, data.projectedBasis.forward, 'rgba(10, 147, 150, 0.8)', 'forward');
  drawPathLine(ctx, [data.rayStart, data.rayEnd], false, 'rgba(246, 240, 221, 0.72)', 1.6);
  for (const point of data.rayBoxPoints) drawHandle(ctx, point, 5);
  drawHandle(ctx, scene.origin, 5);
}

function drawGeometryBezier(ctx: CanvasRenderingContext2D, scene: GeometrySceneData): void {
  const bezier = scene.bezier;
  if (!bezier) return;
  drawPathLine(ctx, bezier.controlPoints, false, 'rgba(246, 240, 221, 0.24)', 1.4);
  drawPathLine(ctx, bezier.fixedPolyline, false, 'rgba(148, 210, 189, 0.42)', 1.2);
  drawPathLine(ctx, bezier.adaptivePolyline, false, '#ee9b00', 3);
  drawRectOutline(ctx, bezier.curveBounds, 'rgba(10, 147, 150, 0.72)');
  drawGeometryVector(ctx, bezier.samplePoint, bezier.sampleTangentEnd, '#e9d8a6', 'tangent');
  drawGeometryVector(ctx, bezier.samplePoint, bezier.sampleNormalEnd, '#ca6702', 'normal');
  for (const point of bezier.controlPoints) drawHandle(ctx, point, 4);
  drawHandle(ctx, bezier.samplePoint, 6);
}

function drawGeometryBoolean(
  ctx: CanvasRenderingContext2D,
  scene: GeometrySceneData,
  params: Readonly<ModuleLabParams>,
): void {
  const data = scene.boolean;
  if (!data) return;
  if (params.geometry.showBooleanInputs) {
    drawPolygonSet(
      ctx,
      data.inputA,
      'rgba(238, 155, 0, 0.18)',
      'rgba(238, 155, 0, 0.72)',
      params.geometry.showBooleanHoles,
    );
    drawPolygonSet(
      ctx,
      data.inputB,
      'rgba(148, 210, 189, 0.16)',
      'rgba(148, 210, 189, 0.72)',
      params.geometry.showBooleanHoles,
    );
  }
  if (params.geometry.showBooleanOutput) {
    drawPolygonSet(
      ctx,
      data.output,
      'rgba(10, 147, 150, 0.42)',
      '#0a9396',
      params.geometry.showBooleanHoles,
    );
    drawRectOutline(ctx, data.outputBounds, 'rgba(10, 147, 150, 0.72)');
  }
  drawHandle(ctx, data.probe, data.containsProbe ? 7 : 5);
}

function drawGeometryTriangulation(
  ctx: CanvasRenderingContext2D,
  scene: GeometrySceneData,
  params: Readonly<ModuleLabParams>,
): void {
  const data = scene.triangulation;
  if (!data) return;
  if (params.geometry.showTriangulationInput && data.polygonInput) {
    drawPolygonSet(
      ctx,
      data.polygonInput,
      'rgba(238, 155, 0, 0.14)',
      'rgba(238, 155, 0, 0.58)',
      params.geometry.showTriangulationHoles,
    );
  }
  if (params.geometry.showTriangulationTriangles) {
    drawTriangleMesh(ctx, data.mesh, 'rgba(10, 147, 150, 0.18)', 'rgba(10, 147, 150, 0.72)');
  }
  if (params.geometry.showTriangulationHull && data.delaunay) {
    const hull = data.delaunay.hull
      .map((index) => data.delaunay?.vertices[index])
      .filter((point): point is Vec2 => Boolean(point));
    drawPathLine(ctx, hull, true, 'rgba(238, 155, 0, 0.9)', 2.4);
  }
  if (params.geometry.showTriangulationHalfedges && data.delaunay) {
    drawDelaunayHalfedges(ctx, data.delaunay);
  }
  if (params.geometry.showTriangulationVertices) {
    const points = data.kind === 'delaunay' ? data.points : data.mesh.vertices;
    for (const point of points) drawHandle(ctx, point, 3.5);
  }
  drawRectOutline(ctx, data.meshBounds, 'rgba(246, 240, 221, 0.22)');
}

function drawGeometryPolygon(ctx: CanvasRenderingContext2D, scene: GeometrySceneData): void {
  const data = scene.polygon;
  if (!data) return;
  drawFilledPolygon(ctx, data.hull, 'rgba(10, 147, 150, 0.24)', '#0a9396', 2.4);
  for (const point of data.points) drawHandle(ctx, point, 2.6);
  drawPathLine(ctx, [data.probe, data.closestPoint], false, 'rgba(238, 155, 0, 0.88)', 2);
  drawHandle(ctx, data.probe, 6);
  drawHandle(ctx, data.closestPoint, 5);
}

function drawGeometryConstruction(ctx: CanvasRenderingContext2D, scene: GeometrySceneData): void {
  const data = scene.construction;
  if (!data) return;
  drawFilledPolygon(ctx, data.regular, 'rgba(238, 155, 0, 0.18)', '#ee9b00', 2.2);
  drawFilledPolygon(ctx, data.star, 'rgba(148, 210, 189, 0.16)', '#94d2bd', 2.2);
  drawFilledPolygon(ctx, data.isometric, 'rgba(10, 147, 150, 0.16)', '#0a9396', 2);
  drawFilledPolygon(ctx, data.stepped, 'rgba(202, 103, 2, 0.18)', '#ca6702', 2);
}

function drawGeometryOffset(ctx: CanvasRenderingContext2D, scene: GeometrySceneData): void {
  const data = scene.offset;
  if (!data) return;
  drawFilledPolygon(ctx, data.expanded, 'rgba(10, 147, 150, 0.14)', 'rgba(10, 147, 150, 0.72)', 2);
  drawFilledPolygon(ctx, data.shrunk, 'rgba(155, 34, 38, 0.18)', '#9b2226', 2);
  drawPathLine(ctx, data.base, true, 'rgba(246, 240, 221, 0.78)', 2.6);
  drawPathLine(ctx, data.rounded, true, '#ee9b00', 3);
}

function drawGeometryIntersections(ctx: CanvasRenderingContext2D, scene: GeometrySceneData): void {
  const data = scene.intersection;
  if (!data) return;
  drawGeometryCircle(ctx, data.circle.center, data.circle.radius, 'rgba(10, 147, 150, 0.12)', '#0a9396');
  drawGeometryCircle(ctx, data.otherCircle.center, data.otherCircle.radius, 'rgba(238, 155, 0, 0.1)', '#ee9b00');
  drawRectOutline(ctx, data.box, 'rgba(148, 210, 189, 0.72)');
  drawPathLine(ctx, [data.ray.origin, data.rayEnd], false, 'rgba(246, 240, 221, 0.7)', 2);
  for (const point of data.rayCirclePoints) drawHandle(ctx, point, 5);
  for (const point of data.rayBoxPoints) drawHandle(ctx, point, 5);
  for (const point of data.circleCirclePoints) drawHandle(ctx, point, 6);
}

function drawFilledPolygon(
  ctx: CanvasRenderingContext2D,
  points: readonly Vec2[],
  fill: string,
  stroke: string,
  width: number,
): void {
  if (points.length < 3) return;
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  drawRingPath(ctx, points);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawGeometryCircle(
  ctx: CanvasRenderingContext2D,
  center: Vec2,
  radius: number,
  fill: string,
  stroke: string,
): void {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawTriangleMesh(
  ctx: CanvasRenderingContext2D,
  mesh: TriangleMesh,
  fill: string,
  stroke: string,
): void {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.1;
  for (let i = 0; i + 2 < mesh.triangles.length; i += 3) {
    const a = mesh.vertices[mesh.triangles[i] ?? -1];
    const b = mesh.vertices[mesh.triangles[i + 1] ?? -1];
    const c = mesh.vertices[mesh.triangles[i + 2] ?? -1];
    if (!a || !b || !c) continue;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawDelaunayHalfedges(
  ctx: CanvasRenderingContext2D,
  mesh: TriangleMesh & { readonly halfedges: readonly number[] },
): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(202, 103, 2, 0.58)';
  ctx.lineWidth = 0.9;
  for (let edge = 0; edge < mesh.halfedges.length; edge++) {
    const twin = mesh.halfedges[edge];
    if (twin === undefined) continue;
    if (twin < 0 || twin < edge) continue;
    const a = edgeMidpoint(mesh, edge);
    const b = edgeMidpoint(mesh, twin);
    if (!a || !b) continue;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
}

function edgeMidpoint(mesh: TriangleMesh, edge: number): Vec2 | null {
  const triStart = edge - (edge % 3);
  const next = triStart + ((edge + 1) % 3);
  const a = mesh.vertices[mesh.triangles[edge] ?? -1];
  const b = mesh.vertices[mesh.triangles[next] ?? -1];
  if (!a || !b) return null;
  return { x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 };
}

function drawPolygonSet(
  ctx: CanvasRenderingContext2D,
  set: PolygonSet,
  fill: string,
  stroke: string,
  showHoles: boolean,
): void {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  for (const region of set.regions) {
    drawRingPath(ctx, region.outer);
    ctx.fill();
    ctx.stroke();
    if (showHoles) {
      for (const hole of region.holes ?? []) {
        drawRingPath(ctx, hole);
        ctx.fillStyle = 'rgba(17, 20, 15, 0.72)';
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = fill;
      }
    }
  }
  ctx.restore();
}

function drawRingPath(ctx: CanvasRenderingContext2D, ring: readonly Vec2[]): void {
  const first = ring[0];
  if (!first) return;
  ctx.beginPath();
  ctx.moveTo(first.x, first.y);
  for (let i = 1; i < ring.length; i++) {
    const point = ring[i];
    if (!point) continue;
    ctx.lineTo(point.x, point.y);
  }
  ctx.closePath();
}

function drawGeometryFrame(
  ctx: CanvasRenderingContext2D,
  scene: GeometrySceneData,
  params: Readonly<ModuleLabParams>,
): void {
  const { bounds, origin } = scene;
  ctx.save();
  ctx.fillStyle = 'rgba(246, 240, 221, 0.035)';
  ctx.strokeStyle = 'rgba(246, 240, 221, 0.18)';
  ctx.lineWidth = 1;
  ctx.fillRect(bounds.x, bounds.y, bounds.width, bounds.height);
  ctx.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);
  if (params.geometry.showBasis) {
    ctx.strokeStyle = 'rgba(246, 240, 221, 0.13)';
    ctx.beginPath();
    ctx.moveTo(bounds.x, origin.y);
    ctx.lineTo(bounds.x + bounds.width, origin.y);
    ctx.moveTo(origin.x, bounds.y);
    ctx.lineTo(origin.x, bounds.y + bounds.height);
    ctx.stroke();
  }
  ctx.fillStyle = '#f4edd8';
  ctx.font = '18px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(`geometry / ${scene.mode}`, bounds.x, bounds.y - 22);
  ctx.restore();
}

function drawGeometryVector(
  ctx: CanvasRenderingContext2D,
  origin: Vec2,
  end: Vec2,
  color: string,
  label: string,
): void {
  const angle = Math.atan2(end.y - origin.y, end.x - origin.x);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(origin.x, origin.y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(end.x, end.y);
  ctx.lineTo(end.x - Math.cos(angle - 0.45) * 12, end.y - Math.sin(angle - 0.45) * 12);
  ctx.lineTo(end.x - Math.cos(angle + 0.45) * 12, end.y - Math.sin(angle + 0.45) * 12);
  ctx.closePath();
  ctx.fill();
  ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(label, end.x + 8, end.y - 8);
  ctx.restore();
}

function drawGeometryRows(ctx: CanvasRenderingContext2D, scene: GeometrySceneData): void {
  const x = scene.bounds.x;
  const y = scene.bounds.y + scene.bounds.height + 38;
  ctx.save();
  ctx.font = '13px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(16, 19, 15, 0.82)';
  ctx.fillRect(x - 12, y - 12, 500, 34 + scene.rows.length * 18);
  ctx.fillStyle = '#f6f0dd';
  ctx.fillText(scene.mode, x, y);
  ctx.fillStyle = 'rgba(246, 240, 221, 0.76)';
  for (let i = 0; i < scene.rows.length; i++) {
    const row = scene.rows[i];
    if (!row) continue;
    ctx.fillText(`${row.label}: ${formatGeometryValue(row.value)}`, x, y + 24 + i * 18);
  }
  ctx.restore();
}

function formatGeometryValue(value: number): string {
  if (Number.isNaN(value)) return 'NaN';
  if (!Number.isFinite(value)) return String(value);
  return Math.abs(value) >= 100 ? value.toFixed(2) : value.toFixed(4);
}

function renderLayoutScene(
  ctx: CanvasRenderingContext2D,
  scene: LayoutSceneData,
  params: Readonly<ModuleLabParams>,
): void {
  const { canvas } = ctx;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#11130e';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (params.layout.showOccupancy) drawLayoutOccupancy(ctx, scene);
  if (params.layout.showRects) drawLayoutRects(ctx, scene);
  if (params.layout.showGrid) drawLayoutGrid(ctx, scene);
  if (params.layout.showAdjacency) drawLayoutAdjacency(ctx, scene);
  if (params.layout.showFrontier) drawLayoutFrontier(ctx, scene);
  if (params.layout.showOutlines) drawLayoutOutlines(ctx, scene);
  if (params.overlays.bounds) drawRectOutline(ctx, scene.bounds, 'rgba(244, 237, 216, 0.26)');
  if (params.overlays.stats) drawLayoutStats(ctx, scene);
}

function renderMathScene(
  ctx: CanvasRenderingContext2D,
  scene: MathSceneData,
  params: Readonly<ModuleLabParams>,
): void {
  const { canvas } = ctx;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#11140f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (params.math.showCurve) drawMathCurve(ctx, scene);
  if (params.math.showRangeTable)
    drawMathRows(ctx, 'range', scene.rangeRows, 54, scene.bounds.y + scene.bounds.height + 42);
  if (params.math.showAngleTable)
    drawMathRows(
      ctx,
      'angle',
      scene.angleRows,
      canvas.width * 0.52,
      scene.bounds.y + scene.bounds.height + 42,
    );
  if (params.overlays.bounds) drawRectOutline(ctx, scene.bounds, 'rgba(244, 237, 216, 0.26)');
  if (params.overlays.stats) drawMathStats(ctx, scene);
}

function drawMathCurve(ctx: CanvasRenderingContext2D, scene: MathSceneData): void {
  const { bounds, samples } = scene;
  ctx.save();
  ctx.fillStyle = 'rgba(246, 240, 221, 0.035)';
  ctx.strokeStyle = 'rgba(246, 240, 221, 0.18)';
  ctx.lineWidth = 1;
  ctx.fillRect(bounds.x, bounds.y, bounds.width, bounds.height);
  ctx.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);

  ctx.strokeStyle = 'rgba(246, 240, 221, 0.12)';
  ctx.beginPath();
  ctx.moveTo(bounds.x, bounds.y + bounds.height);
  ctx.lineTo(bounds.x + bounds.width, bounds.y + bounds.height);
  ctx.moveTo(bounds.x, bounds.y);
  ctx.lineTo(bounds.x, bounds.y + bounds.height);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(238, 155, 0, 0.92)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < samples.length; i++) {
    const sample = samples[i];
    if (!sample) continue;
    const x = bounds.x + sample.t * bounds.width;
    const y = bounds.y + (1 - sample.value) * bounds.height;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  ctx.fillStyle = '#f4edd8';
  ctx.font = '18px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(scene.curveKind, bounds.x, bounds.y - 22);
  ctx.restore();
}

function drawMathRows(
  ctx: CanvasRenderingContext2D,
  title: string,
  rows: readonly { readonly label: string; readonly value: number }[],
  x: number,
  y: number,
): void {
  ctx.save();
  ctx.font = '13px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(16, 19, 15, 0.82)';
  ctx.fillRect(x - 12, y - 12, 430, 32 + rows.length * 18);
  ctx.fillStyle = '#f6f0dd';
  ctx.fillText(title, x, y);
  ctx.fillStyle = 'rgba(246, 240, 221, 0.76)';
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!row) continue;
    ctx.fillText(`${row.label}: ${formatMathValue(row.value)}`, x, y + 24 + i * 18);
  }
  ctx.restore();
}

function drawMathStats(ctx: CanvasRenderingContext2D, scene: MathSceneData): void {
  ctx.save();
  ctx.font = '14px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(16, 19, 15, 0.82)';
  ctx.fillRect(18, 18, 430, 28 + scene.stats.length * 19);
  ctx.fillStyle = '#f6f0dd';
  for (let i = 0; i < scene.stats.length; i++) ctx.fillText(scene.stats[i] ?? '', 32, 32 + i * 19);
  ctx.restore();
}

function formatMathValue(value: number): string {
  if (Number.isNaN(value)) return 'NaN';
  if (!Number.isFinite(value)) return String(value);
  return Math.abs(value) >= 100 ? value.toFixed(2) : value.toFixed(4);
}

function drawLayoutGrid(ctx: CanvasRenderingContext2D, scene: LayoutSceneData): void {
  const { frame } = scene;
  const left = frame.bounds.x + frame.marginX;
  const top = frame.bounds.y + frame.marginY;
  const width = frame.columns * frame.cellWidth;
  const height = frame.rows * frame.cellHeight;
  ctx.save();
  ctx.strokeStyle = 'rgba(246, 240, 221, 0.12)';
  ctx.lineWidth = 1;
  for (let col = 0; col <= frame.columns; col++) {
    const x = left + col * frame.cellWidth;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, top + height);
    ctx.stroke();
  }
  for (let row = 0; row <= frame.rows; row++) {
    const y = top + row * frame.cellHeight;
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(left + width, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLayoutOccupancy(ctx: CanvasRenderingContext2D, scene: LayoutSceneData): void {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 147, 150, 0.13)';
  for (const rect of scene.canvasRects) {
    ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
  }
  ctx.restore();
}

function drawLayoutRects(ctx: CanvasRenderingContext2D, scene: LayoutSceneData): void {
  ctx.save();
  const fills = [
    'rgba(0, 95, 115, 0.36)',
    'rgba(202, 103, 2, 0.28)',
    'rgba(155, 34, 38, 0.28)',
    'rgba(148, 210, 189, 0.24)',
  ];
  for (let i = 0; i < scene.canvasRects.length; i++) {
    const rect = scene.canvasRects[i];
    if (!rect) continue;
    ctx.fillStyle = fills[i % fills.length] ?? 'rgba(0, 95, 115, 0.36)';
    ctx.strokeStyle = 'rgba(246, 240, 221, 0.42)';
    ctx.lineWidth = 1.2;
    ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
    ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);
  }
  ctx.restore();
}

function drawLayoutAdjacency(ctx: CanvasRenderingContext2D, scene: LayoutSceneData): void {
  const byId = new Map(scene.canvasRects.map((rect, index) => [rect.id ?? String(index), rect]));
  ctx.save();
  ctx.strokeStyle = 'rgba(238, 155, 0, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([5, 5]);
  for (const edge of scene.adjacency.edges) {
    const a = byId.get(edge.a);
    const b = byId.get(edge.b);
    if (!a || !b) continue;
    ctx.beginPath();
    ctx.moveTo(a.x + a.width * 0.5, a.y + a.height * 0.5);
    ctx.lineTo(b.x + b.width * 0.5, b.y + b.height * 0.5);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLayoutFrontier(ctx: CanvasRenderingContext2D, scene: LayoutSceneData): void {
  ctx.save();
  ctx.fillStyle = 'rgba(233, 216, 166, 0.78)';
  for (const frontier of scene.frontier) {
    const rect = gridCellRectForScene(scene, frontier.coord.col, frontier.coord.row);
    ctx.beginPath();
    ctx.arc(
      rect.x + rect.width * 0.5,
      rect.y + rect.height * 0.5,
      Math.max(2, Math.min(rect.width, rect.height) * 0.16),
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(174, 32, 18, 0.76)';
  for (const coord of scene.boundary) {
    const rect = gridCellRectForScene(scene, coord.col, coord.row);
    ctx.fillRect(
      rect.x + rect.width * 0.35,
      rect.y + rect.height * 0.35,
      rect.width * 0.3,
      rect.height * 0.3,
    );
  }
  ctx.restore();
}

function gridCellRectForScene(scene: LayoutSceneData, col: number, row: number): Rect {
  const frame = scene.frame;
  return {
    x: frame.bounds.x + frame.marginX + (col - frame.originCol) * frame.cellWidth,
    y: frame.bounds.y + frame.marginY + (row - frame.originRow) * frame.cellHeight,
    width: frame.cellWidth,
    height: frame.cellHeight,
  };
}

function drawLayoutOutlines(ctx: CanvasRenderingContext2D, scene: LayoutSceneData): void {
  ctx.save();
  ctx.lineCap = 'square';
  for (const segment of scene.canvasOutlineSegments) {
    ctx.strokeStyle =
      segment.kind === 'extended'
        ? 'rgba(238, 155, 0, 0.92)'
        : segment.kind === 'interior'
          ? 'rgba(148, 210, 189, 0.42)'
          : 'rgba(246, 240, 221, 0.82)';
    ctx.lineWidth = segment.kind === 'extended' ? 2.4 : 1.7;
    ctx.beginPath();
    ctx.moveTo(segment.x1, segment.y1);
    ctx.lineTo(segment.x2, segment.y2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLayoutStats(ctx: CanvasRenderingContext2D, scene: LayoutSceneData): void {
  ctx.save();
  ctx.font = '14px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(17, 19, 14, 0.82)';
  ctx.fillRect(18, 18, 560, 28 + scene.stats.length * 19);
  ctx.fillStyle = '#f6f0dd';
  for (let i = 0; i < scene.stats.length; i++) ctx.fillText(scene.stats[i] ?? '', 32, 32 + i * 19);
  ctx.restore();
}

function renderPathsScene(
  ctx: CanvasRenderingContext2D,
  scene: PathsSceneData,
  params: Readonly<ModuleLabParams>,
): void {
  const { canvas } = ctx;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#10130f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (params.paths.showSimilarityTarget)
    drawPathLine(ctx, scene.target, false, 'rgba(148, 210, 189, 0.36)', 2);
  if (params.paths.showOffsets) {
    drawPathLine(ctx, scene.offsetLeft, params.paths.closed, 'rgba(238, 155, 0, 0.68)', 1.5);
    drawPathLine(ctx, scene.offsetRight, params.paths.closed, 'rgba(238, 155, 0, 0.68)', 1.5);
  }
  if (params.paths.showFixedWidth)
    drawPathRibbon(ctx, scene.fixedEdges.leftEdge, scene.fixedEdges.rightEdge);
  if (params.paths.showDashes) {
    for (const dash of scene.dashes) drawPathLine(ctx, dash, false, 'rgba(174, 32, 18, 0.9)', 4);
  }
  if (params.paths.showSlice) drawPathLine(ctx, scene.slice, false, 'rgba(202, 103, 2, 0.95)', 6);
  if (params.paths.showSmoothed)
    drawPathLine(ctx, scene.smoothed, params.paths.closed, 'rgba(148, 210, 189, 0.88)', 3);
  if (params.paths.showMorph)
    drawPathLine(ctx, scene.morph, params.paths.closed, 'rgba(233, 216, 166, 0.86)', 3);
  if (params.paths.showSimplified)
    drawPathLine(ctx, scene.simplified, params.paths.closed, 'rgba(155, 34, 38, 0.85)', 2.5);
  if (params.paths.showOriginal)
    drawPathLine(ctx, scene.source, params.paths.closed, 'rgba(246, 240, 221, 0.72)', 1.6);
  if (params.paths.showResampled)
    drawPathPoints(ctx, scene.resampledSpacing, 'rgba(94, 182, 170, 0.92)', 3.2);
  if (params.paths.showFrames || params.paths.showNormals) drawPathFrames(ctx, scene, params);
  if (params.paths.showStamps) drawPathStamps(ctx, scene);
  drawPathAnalysisPoints(ctx, scene);
  drawHandle(ctx, scene.samplePoint, 6);
  drawPathsStats(ctx, scene, params);
  if (params.overlays.bounds) drawRectOutline(ctx, scene.bounds, 'rgba(244, 237, 216, 0.28)');
}

function drawPathLine(
  ctx: CanvasRenderingContext2D,
  points: readonly Vec2[],
  closed: boolean,
  stroke: string,
  width: number,
): void {
  if (points.length < 2) return;
  ctx.save();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  drawPolyline(ctx, points, closed);
  ctx.restore();
}

function drawPathRibbon(
  ctx: CanvasRenderingContext2D,
  left: readonly Vec2[],
  right: readonly Vec2[],
): void {
  if (left.length < 2 || right.length < 2) return;
  const first = left[0];
  if (!first) return;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 147, 150, 0.18)';
  ctx.strokeStyle = 'rgba(10, 147, 150, 0.42)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(first.x, first.y);
  for (let i = 1; i < left.length; i++) {
    const point = left[i];
    if (point) ctx.lineTo(point.x, point.y);
  }
  for (let i = right.length - 1; i >= 0; i--) {
    const point = right[i];
    if (point) ctx.lineTo(point.x, point.y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawPathPoints(
  ctx: CanvasRenderingContext2D,
  points: readonly Vec2[],
  fill: string,
  radius: number,
): void {
  ctx.save();
  ctx.fillStyle = fill;
  for (const point of points) {
    ctx.beginPath();
    ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPathFrames(
  ctx: CanvasRenderingContext2D,
  scene: PathsSceneData,
  params: Readonly<ModuleLabParams>,
): void {
  ctx.save();
  for (const frame of scene.frames) {
    if (params.paths.showFrames) {
      ctx.strokeStyle = 'rgba(233, 216, 166, 0.58)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(frame.point.x, frame.point.y);
      ctx.lineTo(frame.point.x + frame.tangent.x * 24, frame.point.y + frame.tangent.y * 24);
      ctx.stroke();
    }
    if (params.paths.showNormals) {
      ctx.strokeStyle = frame.curvature >= 0 ? 'rgba(0, 95, 115, 0.75)' : 'rgba(187, 62, 3, 0.75)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(frame.point.x, frame.point.y);
      ctx.lineTo(frame.point.x + frame.normal.x * 30, frame.point.y + frame.normal.y * 30);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawPathStamps(ctx: CanvasRenderingContext2D, scene: PathsSceneData): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(244, 237, 216, 0.76)';
  ctx.fillStyle = 'rgba(244, 237, 216, 0.18)';
  ctx.lineWidth = 1;
  for (const stamp of scene.stamps) {
    ctx.save();
    ctx.translate(stamp.point.x, stamp.point.y);
    ctx.rotate(Math.atan2(stamp.tangent.y, stamp.tangent.x));
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawPathAnalysisPoints(ctx: CanvasRenderingContext2D, scene: PathsSceneData): void {
  drawPathPoints(
    ctx,
    scene.inflections.map((sample) => sample.point),
    'rgba(174, 32, 18, 0.95)',
    5,
  );
  drawPathPoints(
    ctx,
    scene.corners.map((sample) => sample.point),
    'rgba(238, 155, 0, 0.95)',
    5,
  );
  drawPathPoints(
    ctx,
    scene.containedVertexSamples.map((sample) => sample.point),
    'rgba(148, 210, 189, 0.9)',
    4,
  );
}

function drawPathsStats(
  ctx: CanvasRenderingContext2D,
  scene: PathsSceneData,
  params: Readonly<ModuleLabParams>,
): void {
  const lines = [
    `paths: ${params.paths.source}${params.paths.closed ? ' (closed)' : ''}`,
    `length: ${scene.metrics.length.toFixed(1)} | points: ${scene.source.length}`,
    `area: ${scene.metrics.area.toFixed(1)} | winding: ${scene.metrics.winding}`,
    `resampled: ${scene.resampledSpacing.length}/${scene.resampledCount.length} | simplified: ${scene.simplified.length}`,
    `corners/inflections: ${scene.corners.length}/${scene.inflections.length}`,
    `hausdorff/frechet: ${scene.metrics.hausdorff.toFixed(1)} / ${scene.metrics.frechet.toFixed(1)}`,
    scene.metrics.offsetError
      ? `offset: ${scene.metrics.offsetError}`
      : `offset join: ${params.paths.joinType}`,
  ];
  ctx.save();
  ctx.font = '14px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(16, 19, 15, 0.78)';
  ctx.fillRect(18, 18, 560, 28 + lines.length * 19);
  ctx.fillStyle = '#f6f0dd';
  for (let i = 0; i < lines.length; i++) ctx.fillText(lines[i] ?? '', 32, 32 + i * 19);
  ctx.restore();
}

function renderRibbonsScene(
  ctx: CanvasRenderingContext2D,
  scene: RibbonsSceneData,
  params: Readonly<ModuleLabParams>,
): void {
  const { canvas } = ctx;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#0d120f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (params.ribbons.showSafeBounds)
    drawAabbOutline(ctx, scene.safeBounds, 'rgba(238, 155, 0, 0.42)', [8, 7]);
  if (params.ribbons.showClipped)
    drawAabbOutline(ctx, scene.clipBox, 'rgba(148, 210, 189, 0.34)', [5, 6]);
  if (params.ribbons.showPolygon) {
    fillRibbonPolygon(
      ctx,
      scene.geometry.points,
      'rgba(10, 147, 150, 0.18)',
      'rgba(148, 210, 189, 0.42)',
      1.2,
    );
  }
  if (params.ribbons.showChunks) drawRibbonChunks(ctx, scene);
  if (params.ribbons.showMesh) drawRibbonMesh(ctx, scene, params);
  if (params.ribbons.showSimplified) {
    fillRibbonPolygon(
      ctx,
      scene.simplified.points,
      'rgba(174, 32, 18, 0.12)',
      'rgba(174, 32, 18, 0.72)',
      1.4,
    );
  }
  if (params.ribbons.showClipped) {
    fillRibbonPolygon(
      ctx,
      scene.clippedPolygon,
      'rgba(233, 216, 166, 0.14)',
      'rgba(233, 216, 166, 0.75)',
      1.4,
    );
    for (const fragment of scene.clippedSpines)
      drawPathLine(ctx, fragment, false, 'rgba(233, 216, 166, 0.86)', 2.3);
  }
  if (params.ribbons.showEdges) {
    drawPathLine(ctx, scene.geometry.leftEdge, false, 'rgba(238, 155, 0, 0.92)', 1.4);
    drawPathLine(ctx, scene.geometry.rightEdge, false, 'rgba(238, 155, 0, 0.92)', 1.4);
  }
  if (params.ribbons.showSpine)
    drawPathLine(
      ctx,
      scene.spine,
      params.ribbons.source === 'loop',
      'rgba(246, 240, 221, 0.86)',
      1.8,
    );
  if (params.ribbons.showCaps) drawRibbonCaps(ctx, scene);
  if (params.ribbons.showDots) drawRibbonDots(ctx, scene);
  if (params.ribbons.showVertices) drawRibbonVertices(ctx, scene);
  if (params.ribbons.showSpatialProbe) drawRibbonProbe(ctx, scene);
  drawRibbonsStats(ctx, scene, params);
  if (params.overlays.bounds) drawRectOutline(ctx, scene.bounds, 'rgba(244, 237, 216, 0.24)');
}

function renderMaterialsScene(
  ctx: CanvasRenderingContext2D,
  scene: MaterialsSceneData,
  params: Readonly<ModuleLabParams>,
): void {
  const { canvas } = ctx;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#10130f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawRgbaBuffer(ctx, scene.output, 0, 0, canvas.width, canvas.height);
  if (params.materials.showBase)
    drawMaterialInsetBuffer(ctx, scene.base, 'base', 22, canvas.height - 190);
  if (params.materials.showMask) drawMaterialMask(ctx, scene);
  if (params.materials.showMarks) drawMaterialMarks(ctx, scene.marks);
  if (params.materials.mode === 'assignment') drawMaterialAssignments(ctx, scene);
  if (params.materials.showCatalog) drawMaterialCatalog(ctx, scene);
  drawMaterialsStats(ctx, scene);
  if (params.overlays.bounds) drawAabbOutline(ctx, scene.bounds, 'rgba(244, 237, 216, 0.22)');
}

function renderRasterfxScene(
  ctx: CanvasRenderingContext2D,
  scene: RasterfxSceneData,
  params: Readonly<ModuleLabParams>,
): void {
  const { canvas } = ctx;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#10130f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (params.rasterfx.showSource) {
    const gap = 18;
    const panelWidth = (canvas.width - gap * 3) / 2;
    const panelHeight = canvas.height - gap * 2;
    drawRgbaBuffer(ctx, scene.source, gap, gap, panelWidth, panelHeight);
    drawRgbaBuffer(ctx, scene.output, gap * 2 + panelWidth, gap, panelWidth, panelHeight);
    drawRasterfxPanelLabel(ctx, 'source', gap + 12, gap + 12);
    drawRasterfxPanelLabel(ctx, 'output', gap * 2 + panelWidth + 12, gap + 12);
  } else {
    drawRgbaBuffer(ctx, scene.output, 0, 0, canvas.width, canvas.height);
  }
  if (params.rasterfx.showStats) drawRasterfxStats(ctx, scene);
  if (params.overlays.bounds) drawBounds(ctx, params);
}

function drawRasterfxStats(ctx: CanvasRenderingContext2D, scene: RasterfxSceneData): void {
  ctx.save();
  ctx.font = '14px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(16, 19, 15, 0.8)';
  ctx.fillRect(18, 18, 560, 28 + scene.stats.length * 19);
  ctx.fillStyle = '#f6f0dd';
  for (let i = 0; i < scene.stats.length; i++) ctx.fillText(scene.stats[i] ?? '', 32, 32 + i * 19);
  ctx.restore();
}

function drawRasterfxPanelLabel(ctx: CanvasRenderingContext2D, label: string, x: number, y: number): void {
  ctx.save();
  ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(16, 19, 15, 0.72)';
  ctx.fillRect(x - 6, y - 4, 74, 22);
  ctx.fillStyle = '#f6f0dd';
  ctx.fillText(label, x, y);
  ctx.restore();
}

function renderFillsScene(
  ctx: CanvasRenderingContext2D,
  scene: FillsSceneData,
  params: Readonly<ModuleLabParams>,
): void {
  const { canvas } = ctx;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#10130f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (params.fills.showDensity) drawFillsDensity(ctx, scene);
  if (params.fills.showRegion) drawFillsRegion(ctx, scene, params);
  if (params.fills.showLines) drawFillsLines(ctx, scene);
  if (params.fills.showPoints) drawFillsPoints(ctx, scene);
  if (params.fills.showTiles) drawFillsTiles(ctx, scene);
  if (params.fills.showMarks) drawMaterialMarks(ctx, scene.result.marks);
  if (params.fills.showOrientation) drawFillsOrientation(ctx, scene);
  if (params.fills.showRecipe) drawFillsRecipe(ctx, scene);
  drawFillsStats(ctx, scene);
  if (params.overlays.bounds) drawAabbOutline(ctx, scene.bounds, 'rgba(244, 237, 216, 0.22)');
}

function drawFillsDensity(ctx: CanvasRenderingContext2D, scene: FillsSceneData): void {
  const { densityRaster } = scene;
  const cellW = densityRaster.domain.width / densityRaster.width;
  const cellH = densityRaster.domain.height / densityRaster.height;
  ctx.save();
  for (let row = 0; row < densityRaster.height; row += 2) {
    for (let col = 0; col < densityRaster.width; col += 2) {
      const value = clamp01(densityRaster.values[row * densityRaster.width + col] ?? 0);
      const [r, g, b] = colorRamp('ink', value);
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.08 + value * 0.24})`;
      ctx.fillRect(
        densityRaster.domain.x + col * cellW,
        densityRaster.domain.y + row * cellH,
        cellW * 2 + 1,
        cellH * 2 + 1,
      );
    }
  }
  ctx.restore();
}

function drawFillsRegion(
  ctx: CanvasRenderingContext2D,
  scene: FillsSceneData,
  params: Readonly<ModuleLabParams>,
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(246, 240, 221, 0.035)';
  ctx.strokeStyle =
    params.fills.regionKind === 'scalarMask'
      ? 'rgba(10, 147, 150, 0.72)'
      : 'rgba(246, 240, 221, 0.48)';
  ctx.lineWidth = 2;
  drawPolyline(ctx, scene.regionOutline, true);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawFillsLines(ctx: CanvasRenderingContext2D, scene: FillsSceneData): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < scene.result.lines.length; i++) {
    const line = scene.result.lines[i];
    if (!line) continue;
    const t = scene.result.lines.length <= 1 ? 0 : i / (scene.result.lines.length - 1);
    const [r, g, b] = colorRamp(line.role?.includes('alt') ? 'blueRed' : 'terrain', t);
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.78)`;
    ctx.lineWidth = line.width ?? 1.6;
    drawPolyline(ctx, line.points, false);
  }
  ctx.restore();
}

function drawFillsPoints(ctx: CanvasRenderingContext2D, scene: FillsSceneData): void {
  ctx.save();
  for (let i = 0; i < scene.result.points.length; i++) {
    const fillPoint = scene.result.points[i];
    if (!fillPoint) continue;
    const weight =
      fillPoint.weight ??
      (scene.result.points.length <= 1 ? 0 : i / (scene.result.points.length - 1));
    const [r, g, b] = colorRamp('terrain', weight);
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.86)`;
    ctx.beginPath();
    ctx.arc(fillPoint.point.x, fillPoint.point.y, fillPoint.radius ?? 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFillsTiles(ctx: CanvasRenderingContext2D, scene: FillsSceneData): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(246, 240, 221, 0.72)';
  ctx.fillStyle = 'rgba(10, 147, 150, 0.22)';
  ctx.lineWidth = 1.2;
  for (const tile of scene.result.tiles) {
    ctx.save();
    ctx.translate(tile.point.x, tile.point.y);
    ctx.rotate(tile.angle);
    const size = Math.max(2, tile.scale * 2.4);
    ctx.beginPath();
    ctx.moveTo(-size, -size * 0.65);
    ctx.lineTo(size, -size * 0.65);
    ctx.lineTo(size * 0.45, size * 0.75);
    ctx.lineTo(-size * 0.45, size * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawFillsOrientation(ctx: CanvasRenderingContext2D, scene: FillsSceneData): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(238, 155, 0, 0.68)';
  ctx.lineWidth = 1.2;
  for (const sample of scene.vectorSamples) {
    const len = 12 + Math.min(18, sample.speed * 180);
    ctx.beginPath();
    ctx.moveTo(
      sample.point.x - Math.cos(sample.angle) * len * 0.5,
      sample.point.y - Math.sin(sample.angle) * len * 0.5,
    );
    ctx.lineTo(
      sample.point.x + Math.cos(sample.angle) * len * 0.5,
      sample.point.y + Math.sin(sample.angle) * len * 0.5,
    );
    ctx.stroke();
  }
  ctx.restore();
}

function drawFillsRecipe(ctx: CanvasRenderingContext2D, scene: FillsSceneData): void {
  const layer = scene.layers[0];
  if (!layer) return;
  const options = layer.pattern.options as Record<string, unknown>;
  const lines = [
    `recipe: ${layer.id}`,
    `kind: ${layer.pattern.kind}`,
    ...Object.entries(options)
      .filter(([key]) =>
        [
          'method',
          'lattice',
          'kind',
          'angle',
          'spacing',
          'count',
          'stepSize',
          'maxLength',
          'stripeWidth',
          'gapWidth',
          'cellSize',
        ].includes(key),
      )
      .slice(0, 7)
      .map(
        ([key, value]) => `${key}: ${typeof value === 'number' ? value.toFixed(2) : String(value)}`,
      ),
  ];
  ctx.save();
  ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(16, 19, 15, 0.78)';
  ctx.fillRect(18, ctx.canvas.height - 32 - lines.length * 17, 360, 18 + lines.length * 17);
  ctx.fillStyle = '#f6f0dd';
  for (let i = 0; i < lines.length; i++)
    ctx.fillText(lines[i] ?? '', 30, ctx.canvas.height - 22 - lines.length * 17 + i * 17);
  ctx.restore();
}

function drawFillsStats(ctx: CanvasRenderingContext2D, scene: FillsSceneData): void {
  ctx.save();
  ctx.font = '14px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(16, 19, 15, 0.8)';
  ctx.fillRect(18, 18, 560, 28 + scene.stats.length * 19);
  ctx.fillStyle = '#f6f0dd';
  for (let i = 0; i < scene.stats.length; i++) ctx.fillText(scene.stats[i] ?? '', 32, 32 + i * 19);
  ctx.restore();
}

function drawRgbaBuffer(
  ctx: CanvasRenderingContext2D,
  buffer: RgbaBuffer,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  const image = new ImageData(new Uint8ClampedArray(buffer.data), buffer.width, buffer.height);
  const temp = document.createElement('canvas');
  temp.width = buffer.width;
  temp.height = buffer.height;
  const tempCtx = temp.getContext('2d');
  if (!tempCtx) return;
  tempCtx.putImageData(image, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(temp, x, y, width, height);
  ctx.restore();
}

function drawMaterialInsetBuffer(
  ctx: CanvasRenderingContext2D,
  buffer: RgbaBuffer,
  label: string,
  x: number,
  y: number,
): void {
  const width = 160;
  const height = 160;
  ctx.save();
  ctx.fillStyle = 'rgba(16, 19, 15, 0.75)';
  ctx.fillRect(x - 8, y - 28, width + 16, height + 38);
  drawRgbaBuffer(ctx, buffer, x, y, width, height);
  ctx.strokeStyle = 'rgba(246, 240, 221, 0.38)';
  ctx.strokeRect(x, y, width, height);
  ctx.fillStyle = '#f6f0dd';
  ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(label, x, y - 18);
  ctx.restore();
}

function drawMaterialMask(ctx: CanvasRenderingContext2D, scene: MaterialsSceneData): void {
  ctx.save();
  const { mask } = scene;
  const stepX = (scene.bounds.maxX - scene.bounds.minX) / mask.width;
  const stepY = (scene.bounds.maxY - scene.bounds.minY) / mask.height;
  for (let row = 0; row < mask.height; row += 3) {
    for (let col = 0; col < mask.width; col += 3) {
      const value = mask.values[row * mask.width + col] ?? 0;
      ctx.fillStyle = `rgba(10, 147, 150, ${value * 0.32})`;
      ctx.fillRect(
        scene.bounds.minX + col * stepX,
        scene.bounds.minY + row * stepY,
        stepX * 3 + 1,
        stepY * 3 + 1,
      );
    }
  }
  ctx.restore();
}

function drawMaterialMarks(ctx: CanvasRenderingContext2D, marks: readonly MaterialMark[]): void {
  ctx.save();
  for (const mark of marks) {
    const color = colorToCanvas(mark.color, mark.opacity);
    ctx.globalAlpha = Math.max(0, Math.min(1, mark.opacity));
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    if (mark.kind === 'dot') {
      ctx.beginPath();
      ctx.arc(mark.center.x, mark.center.y, mark.radius, 0, Math.PI * 2);
      ctx.fill();
    } else if (mark.kind === 'ellipse') {
      ctx.save();
      ctx.translate(mark.center.x, mark.center.y);
      ctx.rotate(mark.rotation ?? 0);
      ctx.beginPath();
      ctx.ellipse(0, 0, mark.rx, mark.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (mark.kind === 'ring') {
      ctx.save();
      ctx.translate(mark.center.x, mark.center.y);
      ctx.rotate(mark.rotation ?? 0);
      ctx.lineWidth = mark.strokeWidth;
      ctx.beginPath();
      ctx.ellipse(0, 0, mark.rx, mark.ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (mark.kind === 'line' || mark.kind === 'scratch' || mark.kind === 'streak') {
      ctx.lineWidth = mark.width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mark.a.x, mark.a.y);
      ctx.lineTo(mark.b.x, mark.b.y);
      ctx.stroke();
    } else if (mark.kind === 'washBlob') {
      const gradient = ctx.createRadialGradient(
        mark.center.x,
        mark.center.y,
        0,
        mark.center.x,
        mark.center.y,
        mark.radius,
      );
      gradient.addColorStop(0, colorToCanvas(mark.color, mark.opacity));
      gradient.addColorStop(1, colorToCanvas(mark.color, 0));
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(mark.center.x, mark.center.y, mark.radius, 0, Math.PI * 2);
      ctx.fill();
    } else if (mark.kind === 'particleTrail') {
      ctx.lineCap = 'round';
      for (let i = 0; i < mark.points.length; i++) {
        const point = mark.points[i];
        if (!point) continue;
        const t = i / Math.max(1, mark.points.length - 1);
        const start = mark.fade?.[0] ?? mark.opacity;
        const end = mark.fade?.[1] ?? 0;
        ctx.globalAlpha = start + (end - start) * t;
        ctx.beginPath();
        ctx.arc(point.x, point.y, mark.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawMaterialAssignments(ctx: CanvasRenderingContext2D, scene: MaterialsSceneData): void {
  ctx.save();
  for (const sample of scene.assignmentSamples) {
    const rgb = hsl01ToRgb01(sample.color);
    ctx.fillStyle = `rgba(${Math.round(rgb[0] * 255)}, ${Math.round(rgb[1] * 255)}, ${Math.round(rgb[2] * 255)}, 0.82)`;
    ctx.beginPath();
    ctx.arc(sample.point.x, sample.point.y, 18 + sample.normalizedNoise * 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(16, 19, 15, 0.76)';
    ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(sample.label, sample.point.x, sample.point.y + 3);
  }
  ctx.restore();
}

function drawMaterialCatalog(ctx: CanvasRenderingContext2D, scene: MaterialsSceneData): void {
  const lines = scene.catalog.map((entry) => `${entry.status}: ${entry.id}`);
  ctx.save();
  ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(16, 19, 15, 0.8)';
  ctx.fillRect(22, 190, 520, 24 + lines.length * 16);
  ctx.fillStyle = '#f6f0dd';
  for (let i = 0; i < lines.length; i++) ctx.fillText(lines[i] ?? '', 34, 202 + i * 16);
  ctx.restore();
}

function drawMaterialsStats(ctx: CanvasRenderingContext2D, scene: MaterialsSceneData): void {
  ctx.save();
  ctx.font = '14px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(16, 19, 15, 0.8)';
  ctx.fillRect(18, 18, 520, 28 + scene.stats.length * 19);
  ctx.fillStyle = '#f6f0dd';
  for (let i = 0; i < scene.stats.length; i++) ctx.fillText(scene.stats[i] ?? '', 32, 32 + i * 19);
  ctx.restore();
}

function colorToCanvas(color: Parameters<typeof colorToRgba01>[0], alpha: number): string {
  const rgba = colorToRgba01(color, [0.96, 0.94, 0.86, 1]);
  return `rgba(${Math.round(rgba[0] * 255)}, ${Math.round(rgba[1] * 255)}, ${Math.round(rgba[2] * 255)}, ${Math.max(0, Math.min(1, alpha * rgba[3]))})`;
}

function fillRibbonPolygon(
  ctx: CanvasRenderingContext2D,
  points: readonly Vec2[],
  fill: string,
  stroke: string,
  lineWidth: number,
): void {
  if (points.length < 3) return;
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  drawPolyline(ctx, points, true);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawRibbonChunks(ctx: CanvasRenderingContext2D, scene: RibbonsSceneData): void {
  const colors = [
    ['rgba(0, 95, 115, 0.28)', 'rgba(94, 182, 170, 0.62)'],
    ['rgba(202, 103, 2, 0.22)', 'rgba(238, 155, 0, 0.58)'],
    ['rgba(155, 34, 38, 0.22)', 'rgba(233, 216, 166, 0.52)'],
  ] as const;
  for (let i = 0; i < scene.chunks.length; i++) {
    const chunk = scene.chunks[i];
    if (!chunk) continue;
    const palette = colors[i % colors.length] ?? colors[0];
    fillRibbonPolygon(
      ctx,
      chunk.geometry.points,
      palette[0],
      palette[1],
      chunk.adjacencyComputed ? 1.1 : 0.7,
    );
    if (
      chunk.adjacency?.leftNeighborDistance !== null ||
      chunk.adjacency?.rightNeighborDistance !== null
    ) {
      drawHandle(ctx, chunk.centroid, 2.8);
    }
  }
}

function drawRibbonMesh(
  ctx: CanvasRenderingContext2D,
  scene: RibbonsSceneData,
  params: Readonly<ModuleLabParams>,
): void {
  const meshes = params.ribbons.chunkLocalV ? scene.chunkMeshes : [scene.mesh];
  ctx.save();
  ctx.strokeStyle = 'rgba(246, 240, 221, 0.23)';
  ctx.lineWidth = 0.7;
  for (const mesh of meshes) {
    for (let i = 0; i < mesh.indices.length; i += 3) {
      const a = mesh.vertices[mesh.indices[i] ?? -1]?.position;
      const b = mesh.vertices[mesh.indices[i + 1] ?? -1]?.position;
      const c = mesh.vertices[mesh.indices[i + 2] ?? -1]?.position;
      if (!a || !b || !c) continue;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.closePath();
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawRibbonCaps(ctx: CanvasRenderingContext2D, scene: RibbonsSceneData): void {
  fillRibbonPolygon(
    ctx,
    scene.capStart,
    'rgba(233, 216, 166, 0.2)',
    'rgba(233, 216, 166, 0.78)',
    1.2,
  );
  fillRibbonPolygon(
    ctx,
    scene.capEnd,
    'rgba(233, 216, 166, 0.2)',
    'rgba(233, 216, 166, 0.78)',
    1.2,
  );
}

function drawRibbonDots(ctx: CanvasRenderingContext2D, scene: RibbonsSceneData): void {
  ctx.save();
  ctx.fillStyle = 'rgba(246, 240, 221, 0.5)';
  ctx.strokeStyle = 'rgba(16, 19, 15, 0.8)';
  ctx.lineWidth = 0.8;
  for (const dot of scene.dots) {
    ctx.save();
    ctx.translate(dot.point.x, dot.point.y);
    ctx.rotate(Math.atan2(dot.tangent.y, dot.tangent.x));
    ctx.beginPath();
    ctx.ellipse(0, 0, dot.radius, dot.radius * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawRibbonVertices(ctx: CanvasRenderingContext2D, scene: RibbonsSceneData): void {
  ctx.save();
  for (const vertex of scene.mesh.vertices) {
    const alpha = vertex.opacity ?? 0.72;
    ctx.fillStyle =
      vertex.lateralD > 0 ? `rgba(148, 210, 189, ${alpha})` : `rgba(238, 155, 0, ${alpha})`;
    ctx.beginPath();
    ctx.arc(vertex.position.x, vertex.position.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRibbonProbe(ctx: CanvasRenderingContext2D, scene: RibbonsSceneData): void {
  ctx.save();
  ctx.strokeStyle = scene.probeTooClose ? 'rgba(174, 32, 18, 0.92)' : 'rgba(148, 210, 189, 0.82)';
  ctx.fillStyle = scene.probeTooClose ? 'rgba(174, 32, 18, 0.28)' : 'rgba(148, 210, 189, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(scene.probe.x, scene.probe.y, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawRibbonsStats(
  ctx: CanvasRenderingContext2D,
  scene: RibbonsSceneData,
  params: Readonly<ModuleLabParams>,
): void {
  const lines = [
    `ribbons: ${params.ribbons.widthType} / ${params.ribbons.segmentMode}`,
    `spine: ${scene.metrics.spinePoints} pts · ${scene.metrics.spineLength.toFixed(1)}px`,
    `width mid: ${scene.metrics.widthAtMid.toFixed(1)} / sampled ${scene.metrics.sampledWidthAtMid.toFixed(1)}`,
    scene.metrics.opacityAtMid === null
      ? 'opacity: off'
      : `opacity mid: ${scene.metrics.opacityAtMid.toFixed(2)}`,
    `polygon/mesh: ${scene.metrics.polygonPoints} pts · ${scene.metrics.meshTriangles} tris`,
    `ranges/chunks/dots: ${scene.metrics.ranges}/${scene.metrics.chunks}/${scene.metrics.dots}`,
    `safe inset: ${scene.safeInset.toFixed(1)} · clipped pts: ${scene.metrics.clippedPoints}`,
    `spatial probe: ${scene.probeTooClose ? 'too close' : 'clear'}`,
  ];
  ctx.save();
  ctx.font = '14px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(13, 18, 15, 0.8)';
  ctx.fillRect(18, 18, 500, 28 + lines.length * 19);
  ctx.fillStyle = '#f6f0dd';
  for (let i = 0; i < lines.length; i++) ctx.fillText(lines[i] ?? '', 32, 32 + i * 19);
  ctx.restore();
}

function drawAabbOutline(
  ctx: CanvasRenderingContext2D,
  bounds: AABB,
  stroke: string,
  dash: readonly number[] = [],
): void {
  ctx.save();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.3;
  ctx.setLineDash([...dash]);
  ctx.strokeRect(bounds.minX, bounds.minY, bounds.maxX - bounds.minX, bounds.maxY - bounds.minY);
  ctx.restore();
}

function drawRectOutline(
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; width: number; height: number },
  stroke: string,
): void {
  ctx.save();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1;
  ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);
  ctx.restore();
}

function renderSimulationScene(
  ctx: CanvasRenderingContext2D,
  scene: SimulationSceneData,
  params: Readonly<ModuleLabParams>,
): void {
  const { canvas } = ctx;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#0b1115';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (scene.grid && params.simulation.showGrid) drawSimulationGrid(ctx, scene);
  if (params.simulation.showSegments) drawSimulationSegments(ctx, scene.segments);
  if (params.simulation.showPoints) drawSimulationPoints(ctx, scene);
  drawRectOutline(ctx, scene.bounds, 'rgba(236, 244, 255, 0.2)');
  if (params.simulation.showStats) drawSimulationStats(ctx, scene);
}

function createLiveSimulationRenderer(
  ctx: CanvasRenderingContext2D,
  params: Readonly<ModuleLabParams>,
): {
  render(frame: LiveSimulationFrame): void;
  reset(): void;
  destroy(): void;
} {
  let gridCanvas: HTMLCanvasElement | null = null;
  let gridCtx: CanvasRenderingContext2D | null = null;
  let imageData: ImageData | null = null;
  let gridColumns = 0;
  let gridRows = 0;

  const ensureGridImage = (columns: number, rows: number): ImageData | null => {
    if (!gridCanvas) {
      gridCanvas = ctx.canvas.ownerDocument.createElement('canvas');
      gridCtx = gridCanvas.getContext('2d');
    }
    if (!gridCanvas || !gridCtx) return null;
    if (!imageData || gridColumns !== columns || gridRows !== rows) {
      gridColumns = columns;
      gridRows = rows;
      gridCanvas.width = columns;
      gridCanvas.height = rows;
      imageData = gridCtx.createImageData(columns, rows);
    }
    return imageData;
  };

  const clear = (hasGrid: boolean) => {
    const { canvas } = ctx;
    if (params.simulation.animation.showTrails && !hasGrid) {
      ctx.fillStyle = `rgba(11, 17, 21, ${clamp01(params.simulation.animation.trailFade)})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      return;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#0b1115';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  return {
    render(frame: LiveSimulationFrame) {
      clear(Boolean(frame.grid));
      if (frame.grid && params.simulation.showGrid) {
        drawLiveSimulationGrid(ctx, frame, frame.grid, ensureGridImage, gridCtx);
      }
      if (params.simulation.animation.showTrails && !frame.grid && frame.points) {
        drawLiveSimulationPointTrails(ctx, frame);
      }
      if (params.simulation.showSegments) drawSimulationSegments(ctx, frame.segments ?? []);
      if (params.simulation.showPoints && frame.points) drawLiveSimulationPoints(ctx, frame);
      drawRectOutline(ctx, frame.bounds, 'rgba(236, 244, 255, 0.2)');
      if (params.simulation.showStats) drawLiveSimulationStats(ctx, frame);
    },
    reset() {
      imageData = null;
      gridColumns = 0;
      gridRows = 0;
    },
    destroy() {
      imageData = null;
      if (gridCanvas) {
        gridCanvas.width = 0;
        gridCanvas.height = 0;
      }
      gridCanvas = null;
      gridCtx = null;
    },
  };
}

function drawLiveSimulationGrid(
  ctx: CanvasRenderingContext2D,
  frame: LiveSimulationFrame,
  grid: NonNullable<LiveSimulationFrame['grid']>,
  ensureGridImage: (columns: number, rows: number) => ImageData | null,
  gridCtx: CanvasRenderingContext2D | null,
): void {
  const imageData = ensureGridImage(grid.columns, grid.rows);
  if (!imageData || !gridCtx) return;
  const data = imageData.data;
  const hue = frame.mode === 'reactionDiffusion' || frame.mode === 'physarum' ? 175 / 360 : 42 / 360;
  for (let index = 0; index < grid.values.length; index++) {
    const value = clamp01(grid.values[index] ?? 0);
    const offset = index * 4;
    if (value <= 0) {
      data[offset] = 0;
      data[offset + 1] = 0;
      data[offset + 2] = 0;
      data[offset + 3] = 0;
      continue;
    }
    const rgb = hsl01ToRgb01([hue, 0.78, (32 + value * 46) / 100]);
    data[offset] = Math.round(rgb[0] * 255);
    data[offset + 1] = Math.round(rgb[1] * 255);
    data[offset + 2] = Math.round(rgb[2] * 255);
    data[offset + 3] = Math.round((0.22 + value * 0.72) * 255);
  }
  gridCtx.putImageData(imageData, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(gridCtx.canvas, frame.bounds.x, frame.bounds.y, frame.bounds.width, frame.bounds.height);
  ctx.restore();
}

function drawLiveSimulationPointTrails(
  ctx: CanvasRenderingContext2D,
  frame: LiveSimulationFrame,
): void {
  const points = frame.points;
  if (!points?.previousX || !points.previousY) return;
  ctx.save();
  ctx.lineWidth = frame.mode === 'particleLife' ? 1.2 : 1.5;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.42)';
  ctx.beginPath();
  for (let index = 0; index < points.count; index++) {
    if (points.active && points.active[index] !== 1) continue;
    const x = points.x[index] ?? 0;
    const y = points.y[index] ?? 0;
    const previousX = points.previousX[index] ?? x;
    const previousY = points.previousY[index] ?? y;
    if (Math.abs(x - previousX) + Math.abs(y - previousY) <= 0.01) continue;
    ctx.moveTo(previousX, previousY);
    ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

function drawLiveSimulationPoints(
  ctx: CanvasRenderingContext2D,
  frame: LiveSimulationFrame,
): void {
  const points = frame.points;
  if (!points) return;
  ctx.save();
  const radius = frame.mode === 'attractors' ? 0.75 : 2.1;
  ctx.fillStyle =
    frame.mode === 'attractors' ? 'rgba(240, 224, 148, 0.34)' : 'rgba(244, 240, 221, 0.86)';
  drawPointBuffer(ctx, points, radius);
  ctx.restore();
}

function drawPointBuffer(
  ctx: CanvasRenderingContext2D,
  points: LivePointBuffer,
  radius: number,
): void {
  for (let index = 0; index < points.count; index++) {
    if (points.active && points.active[index] !== 1) continue;
    ctx.beginPath();
    ctx.arc(points.x[index] ?? 0, points.y[index] ?? 0, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLiveSimulationStats(
  ctx: CanvasRenderingContext2D,
  frame: LiveSimulationFrame,
): void {
  ctx.save();
  ctx.font = '14px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(7, 13, 16, 0.78)';
  ctx.fillRect(18, 18, 300, 34 + frame.stats.length * 19);
  ctx.fillStyle = '#f6f0dd';
  for (let i = 0; i < frame.stats.length; i++) ctx.fillText(frame.stats[i] ?? '', 32, 32 + i * 19);
  ctx.restore();
}

function drawSimulationGrid(ctx: CanvasRenderingContext2D, scene: SimulationSceneData): void {
  const grid = scene.grid;
  if (!grid) return;
  const cellW = scene.bounds.width / grid.columns;
  const cellH = scene.bounds.height / grid.rows;
  ctx.save();
  for (let row = 0; row < grid.rows; row++) {
    for (let col = 0; col < grid.columns; col++) {
      const value = Math.max(0, Math.min(1, grid.values[row * grid.columns + col] ?? 0));
      if (value <= 0) continue;
      const hue = scene.mode === 'reactionDiffusion' || scene.mode === 'physarum' ? 175 : 42;
      ctx.fillStyle = `hsla(${hue}, 78%, ${32 + value * 46}%, ${0.22 + value * 0.72})`;
      ctx.fillRect(
        scene.bounds.x + col * cellW,
        scene.bounds.y + row * cellH,
        Math.ceil(cellW),
        Math.ceil(cellH),
      );
    }
  }
  ctx.restore();
}

function drawSimulationSegments(ctx: CanvasRenderingContext2D, segments: readonly Segment[]): void {
  ctx.save();
  ctx.lineWidth = 1.35;
  ctx.strokeStyle = 'rgba(116, 207, 214, 0.58)';
  for (const segment of segments) {
    ctx.beginPath();
    ctx.moveTo(segment.a.x, segment.a.y);
    ctx.lineTo(segment.b.x, segment.b.y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSimulationPoints(ctx: CanvasRenderingContext2D, scene: SimulationSceneData): void {
  ctx.save();
  const radius = scene.mode === 'attractors' ? 0.75 : 2.1;
  ctx.fillStyle =
    scene.mode === 'attractors' ? 'rgba(240, 224, 148, 0.34)' : 'rgba(244, 240, 221, 0.86)';
  for (const point of scene.points) {
    ctx.beginPath();
    ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSimulationStats(ctx: CanvasRenderingContext2D, scene: SimulationSceneData): void {
  ctx.save();
  ctx.font = '14px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(7, 13, 16, 0.78)';
  ctx.fillRect(18, 18, 300, 34 + scene.stats.length * 19);
  ctx.fillStyle = '#f6f0dd';
  for (let i = 0; i < scene.stats.length; i++) ctx.fillText(scene.stats[i] ?? '', 32, 32 + i * 19);
  ctx.restore();
}

function renderFlowfieldScene(
  ctx: CanvasRenderingContext2D,
  scene: FlowfieldSceneData,
  params: Readonly<ModuleLabParams>,
): void {
  const { canvas } = ctx;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#10130f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (params.flowfield.showSpeedHeatmap) drawFlowfieldHeatmap(ctx, scene.speedHeatmap, 'speed');
  if (params.flowfield.showDivergenceHeatmap)
    drawFlowfieldHeatmap(ctx, scene.divergenceHeatmap, 'divergence');
  if (params.flowfield.showSdfHeatmap) drawFlowfieldHeatmap(ctx, scene.sdfHeatmap, 'sdf');
  if (params.flowfield.showStreamlines) drawFlowfieldStreamlines(ctx, scene);
  if (params.flowfield.showSeeds) drawFlowfieldSeeds(ctx, scene);
  if (params.flowfield.showVectors) drawFlowfieldVectors(ctx, scene);
  if (params.flowfield.showObstacles) drawFlowfieldObstacle(ctx, scene);
  drawFlowfieldStats(ctx, scene, params);
  if (params.overlays.bounds) drawBounds(ctx, params);
}

function drawFlowfieldVectors(ctx: CanvasRenderingContext2D, scene: FlowfieldSceneData): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(244, 237, 216, 0.36)';
  ctx.lineWidth = 1.2;
  for (const vector of scene.vectors) {
    if (vector.speed <= 0) continue;
    const len = 11 * Math.min(1.8, Math.max(0.4, vector.speed));
    const x2 = vector.x + Math.cos(vector.angle) * len;
    const y2 = vector.y + Math.sin(vector.angle) * len;
    ctx.beginPath();
    ctx.moveTo(
      vector.x - Math.cos(vector.angle) * len * 0.45,
      vector.y - Math.sin(vector.angle) * len * 0.45,
    );
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFlowfieldHeatmap(
  ctx: CanvasRenderingContext2D,
  cells: FlowfieldSceneData['speedHeatmap'],
  kind: 'speed' | 'divergence' | 'sdf',
): void {
  if (cells.length === 0) return;
  ctx.save();
  for (const cell of cells) {
    const t = clamp01(cell.value);
    if (kind === 'speed') {
      ctx.fillStyle = `rgba(${Math.round(40 + t * 220)}, ${Math.round(70 + t * 130)}, 80, 0.2)`;
    } else if (kind === 'divergence') {
      ctx.fillStyle =
        t >= 0.5
          ? `rgba(218, ${Math.round(120 + (1 - t) * 90)}, 78, 0.22)`
          : `rgba(60, ${Math.round(120 + t * 140)}, 220, 0.22)`;
    } else {
      ctx.fillStyle = `rgba(238, 155, 0, ${0.08 + t * 0.32})`;
    }
    ctx.fillRect(cell.x, cell.y, cell.width, cell.height);
  }
  ctx.restore();
}

function drawFlowfieldSeeds(ctx: CanvasRenderingContext2D, scene: FlowfieldSceneData): void {
  ctx.save();
  ctx.fillStyle = 'rgba(255, 245, 190, 0.55)';
  for (const seed of scene.seedPoints) {
    ctx.beginPath();
    ctx.arc(seed.x, seed.y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFlowfieldStreamlines(ctx: CanvasRenderingContext2D, scene: FlowfieldSceneData): void {
  ctx.save();
  ctx.lineWidth = 1.35;
  for (let i = 0; i < scene.streamlines.length; i++) {
    const streamline = scene.streamlines[i];
    if (!streamline || streamline.points.length < 2) continue;
    const t = i / Math.max(1, scene.streamlines.length - 1);
    const [r, g, b] = colorRamp('terrain', t);
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.62)`;
    ctx.beginPath();
    const first = streamline.points[0];
    if (!first) continue;
    ctx.moveTo(first.x, first.y);
    for (let j = 1; j < streamline.points.length; j++) {
      const point = streamline.points[j];
      if (point) ctx.lineTo(point.x, point.y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawFlowfieldObstacle(ctx: CanvasRenderingContext2D, scene: FlowfieldSceneData): void {
  const obstacle = scene.obstacleShape;
  if (!obstacle) return;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 147, 150, 0.18)';
  ctx.strokeStyle = 'rgba(148, 210, 189, 0.9)';
  ctx.lineWidth = 2;
  if (obstacle.shape.type === 'circle') {
    drawInfluenceCircle(
      ctx,
      obstacle.shape.center,
      obstacle.shape.radius + obstacle.obstacle.influenceDistance,
    );
    ctx.beginPath();
    ctx.arc(
      obstacle.shape.center.x,
      obstacle.shape.center.y,
      obstacle.shape.radius,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.stroke();
    drawHandle(ctx, obstacle.shape.center, 7);
  } else if (obstacle.shape.type === 'ellipse') {
    drawInfluenceCircle(
      ctx,
      obstacle.shape.center,
      obstacle.obstacle.boundingRadius + obstacle.obstacle.influenceDistance,
    );
    ctx.beginPath();
    ctx.ellipse(
      obstacle.shape.center.x,
      obstacle.shape.center.y,
      obstacle.shape.rx,
      obstacle.shape.ry,
      obstacle.shape.rotation ?? 0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.stroke();
    drawHandle(ctx, obstacle.shape.center, 7);
  } else if (obstacle.shape.type === 'polygon') {
    drawInfluenceCircle(
      ctx,
      obstacle.obstacle.centroid,
      obstacle.obstacle.boundingRadius + obstacle.obstacle.influenceDistance,
    );
    drawPolyline(ctx, obstacle.shape.points, true);
    ctx.fill();
    ctx.stroke();
    for (const point of obstacle.shape.points) drawHandle(ctx, point, 5);
  }
  ctx.restore();
}

function drawInfluenceCircle(ctx: CanvasRenderingContext2D, center: Vec2, radius: number): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(238, 155, 0, 0.38)';
  ctx.lineWidth = 1.3;
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawFlowfieldStats(
  ctx: CanvasRenderingContext2D,
  scene: FlowfieldSceneData,
  params: Readonly<ModuleLabParams>,
): void {
  const lines = [
    `flowfield: ${params.flowfield.fieldType}`,
    `seed: ${params.seed}`,
    `sampler: ${params.flowfield.samplerMode}${scene.computedField ? ` (${scene.computedField.cellSize}px grid)` : ''}`,
    `symmetry: ${params.flowfield.symmetry}`,
    `placement: ${params.flowfield.placementMode}`,
    `vectors: ${scene.vectors.length}`,
    `seeds/streamlines: ${scene.seedPoints.length}/${scene.streamlines.length}`,
    `obstacle: ${params.flowfield.obstacleMode}`,
    params.flowfield.obstacleMode === 'customPolygon'
      ? 'custom polygon: click add, drag vertices/body, alt-click remove'
      : 'drag obstacle in canvas',
  ];
  ctx.save();
  ctx.font = '14px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(16, 19, 15, 0.78)';
  ctx.fillRect(18, 18, 430, 28 + lines.length * 19);
  ctx.fillStyle = '#f6f0dd';
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i] ?? '', 32, 32 + i * 19);
  }
  ctx.restore();
}

function renderScalarfieldScene(
  ctx: CanvasRenderingContext2D,
  scene: ScalarfieldSceneData,
  params: Readonly<ModuleLabParams>,
): void {
  const { canvas } = ctx;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#10130f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawRaster(
    ctx,
    scene.raster,
    scene.stats,
    params.scalarfield.colorRamp,
    params.scalarfield.normalize,
  );
  if (params.scalarfield.contourEnabled) drawContours(ctx, scene);
  if (params.scalarfield.gradientEnabled) drawGradients(ctx, scene);
  if (params.overlays.bounds) drawBounds(ctx, params);
  if (params.overlays.stats) drawStats(ctx, scene, params);
}

function renderRandomScene(
  ctx: CanvasRenderingContext2D,
  scene: RandomLabSceneData,
  params: Readonly<ModuleLabParams>,
): void {
  const { canvas } = ctx;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#11140f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const marginX = 54;
  const top = 88;
  const bottom = canvas.height - 72;
  const laneGap = 18;
  const laneCount = scene.streams.length;
  const laneWidth = (canvas.width - marginX * 2 - laneGap * (laneCount - 1)) / laneCount;

  drawRandomHeader(ctx, scene, params);

  for (let i = 0; i < scene.streams.length; i++) {
    const stream = scene.streams[i];
    if (!stream) continue;
    const x = marginX + i * (laneWidth + laneGap);
    drawRandomLane(ctx, scene, stream, x, top, laneWidth, bottom - top, params);
  }

  if (params.overlays.bounds) drawBounds(ctx, params);
}

function renderSamplingScene(
  ctx: CanvasRenderingContext2D,
  scene: SamplingLabSceneData,
  params: Readonly<ModuleLabParams>,
): void {
  const { canvas } = ctx;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#10130f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (scene.type === 'weighted' || scene.type === 'variablePoisson' || scene.type === 'contour') {
    drawSamplingScalarBackdrop(ctx, scene);
  }

  const isVoronoiSampling = scene.type === 'voronoi' || scene.type === 'lloyd';
  if (isVoronoiSampling) drawSamplingVoronoi(ctx, scene, params);
  if (params.sampling.showDomain) drawSamplingDomain(ctx, scene);
  if (params.sampling.showRadius) drawSamplingRadii(ctx, scene);
  if (!isVoronoiSampling || params.sampling.showVoronoiSites)
    drawSamplingPoints(ctx, scene, params);
  drawSamplingStats(ctx, scene, params);
  if (params.overlays.bounds) drawBounds(ctx, params);
}

function renderPackingScene(
  ctx: CanvasRenderingContext2D,
  scene: PackingSceneData,
  params: Readonly<ModuleLabParams>,
): void {
  renderPackingSceneFrame(ctx, scene, params);
}

function renderPackingAnimationFrame(
  ctx: CanvasRenderingContext2D,
  frame: PackingAnimationFrame,
  params: Readonly<ModuleLabParams>,
): void {
  renderPackingSceneFrame(ctx, frame.scene, params, {
    circles: frame.visibleCircles,
    activeCircle: frame.activeCircle,
    activeRadiusScale: frame.activeRadiusScale,
    statsLines: packingAnimationStats(frame, params),
  });
}

function renderPackingSceneFrame(
  ctx: CanvasRenderingContext2D,
  scene: PackingSceneData,
  params: Readonly<ModuleLabParams>,
  options: {
    readonly circles?: readonly PackingSceneData['circles'][number][];
    readonly activeCircle?: PackingSceneData['circles'][number];
    readonly activeRadiusScale?: number;
    readonly statsLines?: readonly string[];
  } = {},
): void {
  const { canvas } = ctx;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#10130f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (!scene.siblings && params.packing.showDomain) drawPackingDomain(ctx, scene);
  if (scene.siblings) {
    drawPackingSiblings(ctx, scene, params);
  } else {
    drawPackingCircles(ctx, scene, params, options);
  }
  if (params.packing.showRejectedStats) drawPackingStats(ctx, scene, params, options.statsLines);
  if (params.overlays.bounds) drawBounds(ctx, params);
}

function drawPackingDomain(ctx: CanvasRenderingContext2D, scene: PackingSceneData): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(244, 237, 216, 0.42)';
  ctx.lineWidth = 2;
  if (scene.mode === 'circleContainer') {
    ctx.beginPath();
    ctx.arc(scene.circle.center.x, scene.circle.center.y, scene.circle.radius, 0, Math.PI * 2);
    ctx.stroke();
  } else if (scene.mode === 'polygonCircles') {
    drawPolyline(ctx, scene.polygon.points, true);
  } else if (scene.mode === 'sdfBubbles') {
    if (scene.sdf) drawSdfContour(ctx, scene.sdf, scene.bounds);
  } else {
    ctx.strokeRect(scene.bounds.x, scene.bounds.y, scene.bounds.width, scene.bounds.height);
  }
  ctx.restore();
}

function drawSdfContour(ctx: CanvasRenderingContext2D, sdf: SignedDistanceFn, bounds: Rect): void {
  const columns = 96;
  const rows = 96;
  const dx = bounds.width / columns;
  const dy = bounds.height / rows;

  ctx.beginPath();
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const x = bounds.x + col * dx;
      const y = bounds.y + row * dy;
      const corners = [
        { x, y, value: sdf(x, y) },
        { x: x + dx, y, value: sdf(x + dx, y) },
        { x: x + dx, y: y + dy, value: sdf(x + dx, y + dy) },
        { x, y: y + dy, value: sdf(x, y + dy) },
      ];
      if (corners.some((corner) => !Number.isFinite(corner.value))) continue;

      const intersections: Vec2[] = [];
      for (let index = 0; index < 4; index++) {
        const a = corners[index];
        const b = corners[(index + 1) % 4];
        if (!a || !b || !edgeCrossesZero(a.value, b.value)) continue;
        const t =
          a.value === b.value ? 0.5 : Math.abs(a.value) / (Math.abs(a.value) + Math.abs(b.value));
        intersections.push({
          x: a.x + (b.x - a.x) * t,
          y: a.y + (b.y - a.y) * t,
        });
      }

      if (intersections.length === 2) {
        drawContourSegment(ctx, intersections[0], intersections[1]);
      } else if (intersections.length === 4) {
        drawContourSegment(ctx, intersections[0], intersections[1]);
        drawContourSegment(ctx, intersections[2], intersections[3]);
      }
    }
  }
  ctx.stroke();
}

function edgeCrossesZero(a: number, b: number): boolean {
  return a === 0 || b === 0 || a < 0 !== b < 0;
}

function drawContourSegment(ctx: CanvasRenderingContext2D, a?: Vec2, b?: Vec2): void {
  if (!a || !b) return;
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
}

function drawPackingCircles(
  ctx: CanvasRenderingContext2D,
  scene: PackingSceneData,
  params: Readonly<ModuleLabParams>,
  options: {
    readonly circles?: readonly PackingSceneData['circles'][number][];
    readonly activeCircle?: PackingSceneData['circles'][number];
    readonly activeRadiusScale?: number;
  } = {},
): void {
  ctx.save();
  const circles = options.circles ?? scene.circles;
  for (let index = 0; index < circles.length; index++) {
    const circle = circles[index];
    if (!circle) continue;
    if (circle.fixed && !params.packing.showSeededCircles) continue;
    if (!circle.fixed && !params.packing.showCircles) continue;
    const t = circles.length <= 1 ? 0 : index / (circles.length - 1);
    const [r, g, b] = circle.fixed ? [238, 155, 0] : colorRamp('terrain', t);
    const radius =
      circle === options.activeCircle ? circle.radius * (options.activeRadiusScale ?? 1) : circle.radius;
    if (params.packing.showClearance && Number.isFinite(circle.clearance) && circle.clearance > 0) {
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.22)`;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(circle.x, circle.y, circle.clearance, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${circle.fixed ? 0.5 : 0.32})`;
    ctx.strokeStyle = circle.fixed ? '#ee9b00' : `rgba(${r}, ${g}, ${b}, 0.86)`;
    ctx.lineWidth = circle.fixed ? 2.4 : 1.3;
    ctx.beginPath();
    ctx.arc(circle.x, circle.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawPackingSiblings(
  ctx: CanvasRenderingContext2D,
  scene: PackingSceneData,
  params: Readonly<ModuleLabParams>,
): void {
  if (!scene.siblings) return;
  const center = {
    x: scene.bounds.x + scene.bounds.width * 0.5,
    y: scene.bounds.y + scene.bounds.height * 0.5,
  };
  ctx.save();
  if (params.packing.showEnclosingCircle) {
    ctx.strokeStyle = 'rgba(244, 237, 216, 0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(center.x, center.y, scene.siblings.enclosingRadius, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let index = 0; index < scene.siblings.circles.length; index++) {
    const circle = scene.siblings.circles[index];
    if (!circle) continue;
    const t = scene.siblings.circles.length <= 1 ? 0 : index / (scene.siblings.circles.length - 1);
    const [r, g, b] = colorRamp('terrain', t);
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.34)`;
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.88)`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(center.x + circle.x, center.y + circle.y, circle.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawPackingStats(
  ctx: CanvasRenderingContext2D,
  scene: PackingSceneData,
  params: Readonly<ModuleLabParams>,
  overrideLines?: readonly string[],
): void {
  const lines =
    overrideLines ??
    [
      `packing: ${scene.mode}`,
      `seed: ${params.seed}`,
      scene.result
        ? `circles: ${scene.result.items.length}`
        : scene.siblings
          ? `siblings: ${scene.siblings.circles.length}`
          : '',
      scene.result ? `attempts/rejected: ${scene.result.attempts} / ${scene.result.rejected}` : '',
      scene.result ? `terminated: ${scene.result.terminatedBy}` : '',
      scene.result
        ? `coverage: ${scene.result.coverage.toFixed(3)}`
        : scene.siblings
          ? `enclose r: ${scene.siblings.enclosingRadius.toFixed(1)}`
          : '',
    ].filter(Boolean);
  ctx.save();
  ctx.font = '14px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(16, 19, 15, 0.78)';
  ctx.fillRect(18, 18, 330, 28 + lines.length * 19);
  ctx.fillStyle = '#f6f0dd';
  for (let i = 0; i < lines.length; i++) ctx.fillText(lines[i] ?? '', 32, 32 + i * 19);
  ctx.restore();
}

function packingAnimationStats(
  frame: PackingAnimationFrame,
  params: Readonly<ModuleLabParams>,
): readonly string[] {
  const finalCoverage = frame.scene.result?.coverage ?? 0;
  const visibleCoverage = frame.scene.result
    ? circleCoverage(frame.visibleCircles, packingDomainArea(frame.scene))
    : 0;
  return [
    `packing: ${frame.scene.mode}`,
    `seed: ${params.seed}`,
    `accepted: ${frame.progress} / ${frame.total}`,
    `coverage: ${visibleCoverage.toFixed(3)} / ${finalCoverage.toFixed(3)}`,
    frame.scene.result ? `attempts/rejected: ${frame.scene.result.attempts} / ${frame.scene.result.rejected}` : '',
    frame.scene.result ? `terminated: ${frame.scene.result.terminatedBy}` : '',
  ].filter(Boolean);
}

function packingDomainArea(scene: PackingSceneData): number {
  if (scene.mode === 'circleContainer') return Math.PI * scene.circle.radius * scene.circle.radius;
  if (scene.mode === 'polygonCircles') return Math.abs(polygonArea(scene.polygon.points));
  return scene.bounds.width * scene.bounds.height;
}

function circleCoverage(circles: readonly PackingSceneData['circles'][number][], area: number): number {
  if (!Number.isFinite(area) || area <= 0) return 0;
  let circleArea = 0;
  for (const circle of circles) circleArea += Math.PI * circle.radius * circle.radius;
  return circleArea / area;
}

function drawSamplingScalarBackdrop(
  ctx: CanvasRenderingContext2D,
  scene: SamplingLabSceneData,
): void {
  if (!scene.scalarField) return;
  const cols = 72;
  const rows = 72;
  const cellW = scene.bounds.width / cols;
  const cellH = scene.bounds.height / rows;
  ctx.save();
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = scene.bounds.x + (col + 0.5) * cellW;
      const y = scene.bounds.y + (row + 0.5) * cellH;
      const t = clamp01(scene.scalarField.sample(x, y));
      const [r, g, b] = colorRamp('ink', t);
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.28)`;
      ctx.fillRect(
        scene.bounds.x + col * cellW,
        scene.bounds.y + row * cellH,
        cellW + 1,
        cellH + 1,
      );
    }
  }
  ctx.restore();
}

function drawSamplingDomain(ctx: CanvasRenderingContext2D, scene: SamplingLabSceneData): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(244, 237, 216, 0.42)';
  ctx.lineWidth = 2;
  if (scene.type === 'circle') {
    ctx.beginPath();
    ctx.arc(scene.circle.center.x, scene.circle.center.y, scene.circle.radius, 0, Math.PI * 2);
    ctx.stroke();
  } else if (scene.type === 'polygon') {
    drawPolyline(ctx, scene.polygon.points, true);
  } else if (scene.type === 'polyline') {
    ctx.strokeStyle = 'rgba(238, 155, 0, 0.72)';
    drawPolyline(ctx, scene.path, false);
  } else {
    ctx.strokeRect(scene.bounds.x, scene.bounds.y, scene.bounds.width, scene.bounds.height);
  }
  ctx.restore();
}

function drawSamplingRadii(ctx: CanvasRenderingContext2D, scene: SamplingLabSceneData): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(148, 210, 189, 0.12)';
  ctx.lineWidth = 1;
  for (const point of scene.points) {
    if (!point.radius) continue;
    ctx.beginPath();
    ctx.arc(point.x, point.y, point.radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSamplingVoronoi(
  ctx: CanvasRenderingContext2D,
  scene: SamplingLabSceneData,
  params: Readonly<ModuleLabParams>,
): void {
  const diagram = scene.voronoi;
  if (!diagram) return;

  if (params.sampling.showVoronoiDelaunay) {
    drawTriangleMesh(ctx, diagram.delaunay, 'rgba(0, 0, 0, 0)', 'rgba(202, 103, 2, 0.32)');
  }

  if (params.sampling.showVoronoiCells) {
    ctx.save();
    ctx.lineWidth = 1;
    for (const cell of diagram.cells) {
      if (cell.polygon.length < 3) continue;
      const t = diagram.cells.length <= 1 ? 0 : cell.siteIndex / (diagram.cells.length - 1);
      const [r, g, b] = colorRamp('terrain', t);
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.16)`;
      ctx.strokeStyle = 'rgba(246, 240, 221, 0.12)';
      drawPolyline(ctx, cell.polygon, true);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  if (params.sampling.showVoronoiEdges) {
    ctx.save();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(244, 237, 216, 0.72)';
    for (const edge of diagram.edges) {
      ctx.beginPath();
      ctx.moveTo(edge.a.x, edge.a.y);
      ctx.lineTo(edge.b.x, edge.b.y);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawSamplingPoints(
  ctx: CanvasRenderingContext2D,
  scene: SamplingLabSceneData,
  params: Readonly<ModuleLabParams>,
): void {
  const radius = Math.max(1, params.sampling.pointRadius);
  ctx.save();
  for (let index = 0; index < scene.points.length; index++) {
    const point = scene.points[index];
    if (!point) continue;
    const t = scene.points.length <= 1 ? 0 : index / (scene.points.length - 1);
    const [r, g, b] = colorRamp('terrain', t);
    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    ctx.beginPath();
    ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSamplingStats(
  ctx: CanvasRenderingContext2D,
  scene: SamplingLabSceneData,
  params: Readonly<ModuleLabParams>,
): void {
  const lines = [
    `sampling: ${scene.type}`,
    `seed: ${params.seed}`,
    `points: ${scene.points.length}`,
    scene.voronoi
      ? `cells/edges: ${scene.voronoi.cells.length} / ${scene.voronoi.edges.length}`
      : '',
    scene.result ? `attempts/rejected: ${scene.result.attempts} / ${scene.result.rejected}` : '',
    scene.result ? `terminated: ${scene.result.terminatedBy}` : '',
  ].filter(Boolean);
  ctx.save();
  ctx.font = '14px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(16, 19, 15, 0.78)';
  ctx.fillRect(18, 18, 300, 28 + lines.length * 19);
  ctx.fillStyle = '#f6f0dd';
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i] ?? '', 32, 32 + i * 19);
  }
  ctx.restore();
}

function drawRandomHeader(
  ctx: CanvasRenderingContext2D,
  scene: RandomLabSceneData,
  params: Readonly<ModuleLabParams>,
): void {
  ctx.save();
  ctx.font = '24px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = '#f4edd8';
  ctx.fillText('random', 54, 38);
  ctx.font = '14px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = 'rgba(244, 237, 216, 0.72)';
  ctx.fillText(
    `root ${scene.masterSeed} · ${scene.distribution} · ${params.random.sampleCount} samples/stream`,
    54,
    62,
  );
  ctx.restore();
}

function drawRandomLane(
  ctx: CanvasRenderingContext2D,
  scene: RandomLabSceneData,
  stream: RandomLabSceneData['streams'][number],
  x: number,
  y: number,
  width: number,
  height: number,
  params: Readonly<ModuleLabParams>,
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(246, 240, 221, 0.035)';
  ctx.strokeStyle = 'rgba(246, 240, 221, 0.18)';
  ctx.lineWidth = 1;
  roundedRect(ctx, x, y, width, height, 18);
  ctx.fill();
  ctx.stroke();

  ctx.font = '13px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = '#f4edd8';
  ctx.fillText(stream.label, x + 12, y + 20);
  if (params.random.showSeeds) {
    ctx.fillStyle = 'rgba(244, 237, 216, 0.56)';
    ctx.fillText(String(stream.seed), x + 12, y + 39);
  }

  if (scene.distribution === 'weighted') {
    drawWeightedBands(ctx, x, y + 54, width, height - 72);
  }

  const plotY = y + 58;
  const plotHeight = height - 78;
  for (const point of stream.points) {
    const px = x + 12 + point.x * (width - 24);
    const py = plotY + (1 - point.y) * plotHeight;
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = point.color;
    ctx.beginPath();
    ctx.arc(px, py, point.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (params.random.showHistograms) {
    drawRandomHistogram(ctx, stream.histogram, x + 10, y + height - 54, width - 20, 36);
  }

  ctx.restore();
}

function drawWeightedBands(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  const colors = [
    'rgba(233,216,166,0.07)',
    'rgba(238,155,0,0.07)',
    'rgba(148,210,189,0.07)',
    'rgba(202,103,2,0.07)',
  ];
  const bandHeight = height / colors.length;
  for (let i = 0; i < colors.length; i++) {
    ctx.fillStyle = colors[i] ?? 'transparent';
    ctx.fillRect(x + 10, y + i * bandHeight, width - 20, bandHeight);
  }
}

function drawRandomHistogram(
  ctx: CanvasRenderingContext2D,
  histogram: readonly number[],
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  const max = Math.max(1, ...histogram);
  const barWidth = width / histogram.length;
  ctx.fillStyle = 'rgba(244, 237, 216, 0.16)';
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = 'rgba(244, 237, 216, 0.56)';
  for (let i = 0; i < histogram.length; i++) {
    const value = histogram[i] ?? 0;
    const barHeight = (value / max) * height;
    ctx.fillRect(x + i * barWidth, y + height - barHeight, Math.max(1, barWidth - 1), barHeight);
  }
}

function drawRaster(
  ctx: CanvasRenderingContext2D,
  raster: RasterScalarFieldData,
  stats: ScalarFieldStats,
  ramp: ModuleLabColorRamp,
  normalize: boolean,
): void {
  const image = ctx.createImageData(raster.width, raster.height);
  const min = normalize ? stats.min : 0;
  const max = normalize ? stats.max : 1;
  const span = max - min || 1;

  for (let i = 0; i < raster.values.length; i++) {
    const t = clamp01(((raster.values[i] ?? 0) - min) / span);
    const [r, g, b] = colorRamp(ramp, t);
    const o = i * 4;
    image.data[o] = r;
    image.data[o + 1] = g;
    image.data[o + 2] = b;
    image.data[o + 3] = 255;
  }

  const scratch = ctx.canvas.ownerDocument.createElement('canvas');
  scratch.width = raster.width;
  scratch.height = raster.height;
  const scratchCtx = scratch.getContext('2d');
  if (!scratchCtx) return;
  scratchCtx.putImageData(image, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(scratch, 0, 0, ctx.canvas.width, ctx.canvas.height);
}

function drawContours(ctx: CanvasRenderingContext2D, scene: ScalarfieldSceneData): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 250, 220, 0.38)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const segment of scene.contours) {
    ctx.moveTo(segment.x1, segment.y1);
    ctx.lineTo(segment.x2, segment.y2);
  }
  ctx.stroke();
  ctx.restore();
}

function drawGradients(ctx: CanvasRenderingContext2D, scene: ScalarfieldSceneData): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(16, 19, 15, 0.72)';
  ctx.lineWidth = 1.2;
  for (const sample of scene.gradients) {
    const len = Math.hypot(sample.gradient.x, sample.gradient.y);
    if (len <= 1e-9) continue;
    const scale = Math.min(16, 3 + sample.gradientMagnitude * 600);
    const dx = (sample.gradient.x / len) * scale;
    const dy = (sample.gradient.y / len) * scale;
    ctx.beginPath();
    ctx.moveTo(sample.x - dx, sample.y - dy);
    ctx.lineTo(sample.x + dx, sample.y + dy);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBounds(ctx: CanvasRenderingContext2D, params: Readonly<ModuleLabParams>): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, params.canvasWidth - 2, params.canvasHeight - 2);
  ctx.restore();
}

function drawStats(
  ctx: CanvasRenderingContext2D,
  scene: ScalarfieldSceneData,
  params: Readonly<ModuleLabParams>,
): void {
  const { stats } = scene;
  const lines = [
    `scalarfield: ${params.scalarfield.fieldType}`,
    `seed: ${params.seed}`,
    `min/max: ${stats.min.toFixed(3)} / ${stats.max.toFixed(3)}`,
    `mean/std: ${stats.mean.toFixed(3)} / ${stats.stdDev.toFixed(3)}`,
    `contours: ${scene.contours.length}`,
    `gradients: ${scene.gradients.length}`,
  ];
  ctx.save();
  ctx.font = '14px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(16, 19, 15, 0.78)';
  ctx.fillRect(18, 18, 275, 132);
  ctx.fillStyle = '#f6f0dd';
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i] ?? '', 32, 32 + i * 19);
  }
  ctx.restore();
}

function colorRamp(ramp: ModuleLabColorRamp, t: number): readonly [number, number, number] {
  switch (ramp) {
    case 'grayscale':
      return [t * 255, t * 255, t * 255];
    case 'blueRed':
      return interpolateStops(
        [
          [20, 42, 104],
          [240, 236, 214],
          [172, 44, 42],
        ],
        t,
      );
    case 'terrain':
      return interpolateStops(
        [
          [18, 34, 43],
          [38, 105, 87],
          [209, 177, 83],
          [236, 229, 200],
        ],
        t,
      );
    case 'ink':
      return interpolateStops(
        [
          [10, 16, 18],
          [49, 81, 88],
          [219, 209, 178],
        ],
        t,
      );
  }
}

function interpolateStops(
  stops: readonly (readonly [number, number, number])[],
  t: number,
): readonly [number, number, number] {
  const x = clamp01(t) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  const localT = x - i;
  const a = stops[i] ?? stops[0] ?? [0, 0, 0];
  const b = stops[i + 1] ?? a;
  return [
    Math.round(a[0] + (b[0] - a[0]) * localT),
    Math.round(a[1] + (b[1] - a[1]) * localT),
    Math.round(a[2] + (b[2] - a[2]) * localT),
  ];
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function setupFlowfieldInteractions(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  params: Readonly<ModuleLabParams>,
): () => void {
  const mutable = params as ModuleLabParams;
  type DragState =
    | { type: 'circle'; previous: Vec2 }
    | { type: 'ellipse'; previous: Vec2 }
    | { type: 'box'; previous: Vec2 }
    | { type: 'polygon'; previous: Vec2 }
    | { type: 'customVertex'; index: number }
    | { type: 'customPolygon'; previous: Vec2 };
  let drag: DragState | null = null;

  const rerender = () => renderFlowfieldScene(ctx, buildFlowfieldScene(mutable), mutable);

  function pointerToCanvas(event: PointerEvent): Vec2 {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function nearestCustomVertex(point: Vec2): number {
    const bounds = flowBounds(mutable);
    let bestIndex = -1;
    let bestDistance = 16;
    for (let i = 0; i < mutable.flowfield.customPolygon.length; i++) {
      const vertex = mutable.flowfield.customPolygon[i];
      if (!vertex) continue;
      const world = {
        x: bounds.x + vertex.x * bounds.width,
        y: bounds.y + vertex.y * bounds.height,
      };
      const d = Math.hypot(world.x - point.x, world.y - point.y);
      if (d < bestDistance) {
        bestDistance = d;
        bestIndex = i;
      }
    }
    return bestIndex;
  }

  function moveNormalizedPoint(target: { x: number; y: number }, point: Vec2): void {
    const bounds = flowBounds(mutable);
    const normalized = normalizePoint(point, bounds);
    target.x = clamp01(normalized.x);
    target.y = clamp01(normalized.y);
  }

  function moveCustomPolygon(delta: Vec2): void {
    const bounds = flowBounds(mutable);
    for (const point of mutable.flowfield.customPolygon) {
      point.x = clamp01(point.x + delta.x / bounds.width);
      point.y = clamp01(point.y + delta.y / bounds.height);
    }
  }

  function handlePointerDown(event: PointerEvent): void {
    if (mutable.scene !== 'flowfield' || !mutable.flowfield.showObstacles) return;
    const point = pointerToCanvas(event);
    const shape = obstacleShapeForParams(mutable);
    if (!shape) return;

    if (shape.mode === 'circle' && shape.shape.type === 'circle') {
      if (
        Math.hypot(point.x - shape.shape.center.x, point.y - shape.shape.center.y) <=
        shape.shape.radius + 14
      ) {
        drag = { type: 'circle', previous: point };
        canvas.setPointerCapture(event.pointerId);
      }
      return;
    }

    if (shape.mode === 'ellipse' && shape.shape.type === 'ellipse') {
      if (
        Math.hypot(point.x - shape.shape.center.x, point.y - shape.shape.center.y) <=
        shape.obstacle.boundingRadius + 14
      ) {
        drag = { type: 'ellipse', previous: point };
        canvas.setPointerCapture(event.pointerId);
      }
      return;
    }

    if (shape.mode === 'box' && shape.shape.type === 'polygon') {
      if (pointInPolygon(point, shape.shape.points)) {
        drag = { type: 'box', previous: point };
        canvas.setPointerCapture(event.pointerId);
      }
      return;
    }

    if (shape.mode === 'polygon' && shape.shape.type === 'polygon') {
      if (pointInPolygon(point, shape.shape.points)) {
        drag = { type: 'polygon', previous: point };
        canvas.setPointerCapture(event.pointerId);
      }
      return;
    }

    if (shape.mode === 'customPolygon') {
      const vertexIndex = nearestCustomVertex(point);
      if (event.altKey && vertexIndex >= 0 && mutable.flowfield.customPolygon.length > 3) {
        mutable.flowfield.customPolygon.splice(vertexIndex, 1);
        rerender();
        return;
      }
      if (vertexIndex >= 0) {
        drag = { type: 'customVertex', index: vertexIndex };
        canvas.setPointerCapture(event.pointerId);
        return;
      }
      if (shape.shape.type === 'polygon' && pointInPolygon(point, shape.shape.points)) {
        drag = { type: 'customPolygon', previous: point };
        canvas.setPointerCapture(event.pointerId);
        return;
      }
      const bounds = flowBounds(mutable);
      const normalized = normalizePoint(point, bounds);
      if (normalized.x >= 0 && normalized.x <= 1 && normalized.y >= 0 && normalized.y <= 1) {
        mutable.flowfield.customPolygon.push(normalized);
        rerender();
      }
    }
  }

  function handlePointerMove(event: PointerEvent): void {
    const point = pointerToCanvas(event);
    if (!drag) return;

    if (drag.type === 'circle') {
      moveNormalizedPoint(mutable.flowfield.circleCenter, point);
    } else if (drag.type === 'ellipse') {
      moveNormalizedPoint(mutable.flowfield.ellipseCenter, point);
    } else if (drag.type === 'box') {
      moveNormalizedPoint(mutable.flowfield.boxCenter, point);
    } else if (drag.type === 'polygon') {
      const bounds = flowBounds(mutable);
      mutable.flowfield.polygonCenter.x = clamp01(
        mutable.flowfield.polygonCenter.x + (point.x - drag.previous.x) / bounds.width,
      );
      mutable.flowfield.polygonCenter.y = clamp01(
        mutable.flowfield.polygonCenter.y + (point.y - drag.previous.y) / bounds.height,
      );
      drag.previous = point;
    } else if (drag.type === 'customVertex') {
      const vertex = mutable.flowfield.customPolygon[drag.index];
      if (vertex) moveNormalizedPoint(vertex, point);
    } else {
      moveCustomPolygon({ x: point.x - drag.previous.x, y: point.y - drag.previous.y });
      drag.previous = point;
    }
    rerender();
  }

  function handlePointerUp(event: PointerEvent): void {
    drag = null;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  }

  canvas.addEventListener('pointerdown', handlePointerDown);
  canvas.addEventListener('pointermove', handlePointerMove);
  canvas.addEventListener('pointerup', handlePointerUp);
  canvas.addEventListener('pointercancel', handlePointerUp);

  return () => {
    canvas.removeEventListener('pointerdown', handlePointerDown);
    canvas.removeEventListener('pointermove', handlePointerMove);
    canvas.removeEventListener('pointerup', handlePointerUp);
    canvas.removeEventListener('pointercancel', handlePointerUp);
  };
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width * 0.5, height * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawHandle(ctx: CanvasRenderingContext2D, point: Vec2, radius: number): void {
  ctx.save();
  ctx.fillStyle = '#f6f0dd';
  ctx.strokeStyle = '#10130f';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawPolyline(
  ctx: CanvasRenderingContext2D,
  points: readonly Vec2[],
  closed: boolean,
): void {
  const first = points[0];
  if (!first) return;
  ctx.beginPath();
  ctx.moveTo(first.x, first.y);
  for (let index = 1; index < points.length; index++) {
    const point = points[index];
    if (!point) continue;
    ctx.lineTo(point.x, point.y);
  }
  if (closed) ctx.closePath();
  ctx.stroke();
}
