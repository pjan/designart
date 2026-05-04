import type { SketchInstance } from '$algorithms/types.ts';
import type { Point, StairwavesScene, StairwavesSurfacePolygon } from './scene.ts';
import { rgba } from './scene.ts';
import type { SerializedStairwavesParams, StairwavesParams } from './params.ts';
import { getStairwavesPalette } from './palettes.ts';
import { createLoadingCanvas, pickHighContrastColor } from '../render-utils.ts';
import type { StairwavesWorkerResponse } from './render-worker.ts';
import { createRandomRoot } from '$lib/random';
import { clampByte, rgbaBufferFromImageData, rgbaBufferToImageData } from '$lib/rasterfx';
import { STAIRWAVES_RANDOM_STREAMS } from './random-streams.ts';

type StairwavesPathCommand =
  | { kind: 'moveTo'; point: Point }
  | { kind: 'lineTo'; point: Point }
  | { kind: 'bezierCurveTo'; c1: Point; c2: Point; point: Point }
  | { kind: 'closePath' };

function escapeAttr(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function lineToPoint(point: Point): string {
  return `L ${point.x.toFixed(3)} ${point.y.toFixed(3)}`;
}

function appendCatmullPathCommands(
  commands: StairwavesPathCommand[],
  points: readonly Point[],
): void {
  if (points.length < 2) return;
  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[Math.max(0, index - 1)];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[Math.min(points.length - 1, index + 2)];
    if (!p0 || !p1 || !p2 || !p3) continue;
    const c1 = {
      x: p1.x + (p2.x - p0.x) / 6,
      y: p1.y + (p2.y - p0.y) / 6,
    };
    const c2 = {
      x: p2.x - (p3.x - p1.x) / 6,
      y: p2.y - (p3.y - p1.y) / 6,
    };
    commands.push({ kind: 'bezierCurveTo', c1, c2, point: p2 });
  }
}

function curvePathCommands(points: readonly Point[], close = true): StairwavesPathCommand[] {
  if (points.length === 0) return [];
  const first = points[0];
  if (!first) return [];
  const commands: StairwavesPathCommand[] = [{ kind: 'moveTo', point: first }];
  appendCatmullPathCommands(commands, points);
  if (close && points.length > 1) commands.push({ kind: 'closePath' });
  return commands;
}

function bandPathCommands(upper: readonly Point[], lower: readonly Point[]): StairwavesPathCommand[] {
  const start = upper[0];
  const upperEnd = upper[upper.length - 1];
  const lowerRight = lower[lower.length - 1];
  const lowerLeft = lower[0];
  if (!start || !upperEnd || !lowerRight || !lowerLeft) return [];
  const commands: StairwavesPathCommand[] = [{ kind: 'moveTo', point: start }];
  appendCatmullPathCommands(commands, upper);
  commands.push({ kind: 'lineTo', point: lowerRight });
  appendCatmullPathCommands(commands, [...lower].reverse());
  commands.push({ kind: 'closePath' });
  return commands;
}

function pathCommandsToSvg(commands: readonly StairwavesPathCommand[]): string {
  return commands
    .map((command) => {
      if (command.kind === 'moveTo') {
        return `M ${command.point.x.toFixed(3)} ${command.point.y.toFixed(3)}`;
      }
      if (command.kind === 'lineTo') return lineToPoint(command.point);
      if (command.kind === 'bezierCurveTo') {
        return `C ${command.c1.x.toFixed(3)} ${command.c1.y.toFixed(3)} ${command.c2.x.toFixed(3)} ${command.c2.y.toFixed(3)} ${command.point.x.toFixed(3)} ${command.point.y.toFixed(3)}`;
      }
      return 'Z';
    })
    .join(' ');
}

function drawPathCommands(ctx: CanvasRenderingContext2D, commands: readonly StairwavesPathCommand[]): void {
  if (commands.length === 0) return;
  ctx.beginPath();
  for (const command of commands) {
    if (command.kind === 'moveTo') {
      ctx.moveTo(command.point.x, command.point.y);
    } else if (command.kind === 'lineTo') {
      ctx.lineTo(command.point.x, command.point.y);
    } else if (command.kind === 'bezierCurveTo') {
      ctx.bezierCurveTo(
        command.c1.x,
        command.c1.y,
        command.c2.x,
        command.c2.y,
        command.point.x,
        command.point.y,
      );
    } else {
      ctx.closePath();
    }
  }
}

function drawCurvePath(ctx: CanvasRenderingContext2D, points: readonly Point[], close = true): void {
  drawPathCommands(ctx, curvePathCommands(points, close));
}

function drawBandPath(ctx: CanvasRenderingContext2D, upper: readonly Point[], lower: readonly Point[]): void {
  drawPathCommands(ctx, bandPathCommands(upper, lower));
}

export function stairwavesCurvePathD(points: readonly Point[], close = true): string {
  return pathCommandsToSvg(curvePathCommands(points, close));
}

export function stairwavesBandPathD(upper: readonly Point[], lower: readonly Point[]): string {
  return pathCommandsToSvg(bandPathCommands(upper, lower));
}

function drawSurfacePolygon(ctx: CanvasRenderingContext2D, polygon: StairwavesSurfacePolygon): void {
  drawCurvePath(ctx, polygon.points, polygon.closed ?? true);
  if (polygon.fill) {
    ctx.fillStyle = rgba(polygon.fill, polygon.alpha);
    ctx.fill();
  }
  if (polygon.stroke) {
    ctx.strokeStyle = rgba(polygon.stroke, polygon.alpha);
    ctx.lineWidth = polygon.strokeWeight ?? 0.5;
    ctx.stroke();
  }
}

function applyGrain(
  ctx: CanvasRenderingContext2D,
  scene: StairwavesScene,
  seed: number,
): void {
  if (scene.grainAmount <= 0) return;
  const image = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
  const buffer = rgbaBufferFromImageData(image);
  const rng = createRandomRoot(seed, { algorithm: 'stairwaves.material' })
    .stream(STAIRWAVES_RANDOM_STREAMS.materialGrain);
  for (let index = 0; index < buffer.data.length; index += 4) {
    const shift = scene.grainAmount * rng.next() + scene.grainBias;
    buffer.data[index] = clampByte((buffer.data[index] ?? 0) + shift);
    buffer.data[index + 1] = clampByte((buffer.data[index + 1] ?? 0) + shift);
    buffer.data[index + 2] = clampByte((buffer.data[index + 2] ?? 0) + shift);
  }
  ctx.putImageData(rgbaBufferToImageData(buffer), 0, 0);
}

function drawScene(
  ctx: CanvasRenderingContext2D,
  scene: StairwavesScene,
  materialSeed: number,
): void {
  ctx.save();
  ctx.clearRect(0, 0, scene.width, scene.height);
  ctx.fillStyle = scene.background;
  ctx.fillRect(0, 0, scene.width, scene.height);

  for (const band of scene.bands) {
    drawBandPath(ctx, band.upper, band.lower);
    ctx.fillStyle = band.fill;
    ctx.fill();
    if (band.outline && band.outlineWeight > 0) {
      ctx.strokeStyle = band.outline;
      ctx.lineWidth = band.outlineWeight;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    for (const hatch of scene.hatches) {
      if (hatch.bandIndex === band.index) drawSurfacePolygon(ctx, hatch);
    }
    for (const shadow of scene.shadows) {
      if (shadow.bandIndex === band.index) drawSurfacePolygon(ctx, shadow);
    }

    if (band.index > 1 && band.outline && band.outlineWeight > 0) {
      drawBandPath(ctx, band.upper, band.lower);
      ctx.strokeStyle = band.outline;
      ctx.lineWidth = band.outlineWeight;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }

  ctx.strokeStyle = scene.frameColor;
  ctx.lineWidth = scene.frameThickness;
  ctx.strokeRect(0, 0, scene.width, scene.height);
  applyGrain(ctx, scene, materialSeed);
  ctx.restore();
}

export function sceneToSvg(scene: StairwavesScene): string {
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${scene.width}" height="${scene.height}" viewBox="0 0 ${scene.width} ${scene.height}">`,
    `<rect width="${scene.width}" height="${scene.height}" fill="${escapeAttr(scene.background)}"/>`,
  ];

  for (const band of scene.bands) {
    const strokeAttrs = band.outline && band.outlineWeight > 0
      ? ` stroke="${escapeAttr(band.outline)}" stroke-width="${band.outlineWeight.toFixed(3)}" stroke-linecap="round" stroke-linejoin="round"`
      : '';
    parts.push(
      `<path d="${stairwavesBandPathD(band.upper, band.lower)}" fill="${escapeAttr(band.fill)}"${strokeAttrs}/>`,
    );

    for (const hatch of scene.hatches) {
      if (hatch.bandIndex !== band.index) continue;
      parts.push(
        `<path d="${stairwavesCurvePathD(hatch.points, hatch.closed ?? true)}" fill="none" stroke="${escapeAttr(hatch.stroke ?? '#ffffff')}" stroke-opacity="${(hatch.alpha / 255).toFixed(3)}" stroke-width="${(hatch.strokeWeight ?? 0.5).toFixed(3)}"/>`,
      );
    }

    for (const shadow of scene.shadows) {
      if (shadow.bandIndex !== band.index) continue;
      parts.push(
        `<path d="${stairwavesCurvePathD(shadow.points)}" fill="${escapeAttr(shadow.fill ?? '#1A1E1E')}" fill-opacity="${(shadow.alpha / 255).toFixed(3)}"/>`,
      );
    }

    if (band.index <= 1 || !band.outline || band.outlineWeight <= 0) continue;
    parts.push(
      `<path d="${stairwavesBandPathD(band.upper, band.lower)}" fill="none" stroke="${escapeAttr(band.outline)}" stroke-width="${band.outlineWeight.toFixed(3)}" stroke-linecap="round" stroke-linejoin="round"/>`,
    );
  }

  parts.push(
    `<rect x="0" y="0" width="${scene.width}" height="${scene.height}" fill="none" stroke="${escapeAttr(scene.frameColor)}" stroke-width="${scene.frameThickness.toFixed(3)}"/>`,
    '</svg>',
  );
  return parts.join('\n');
}

function downloadSvg(svg: string, filename: string): void {
  const blob = new Blob([svg], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}.svg`;
  link.click();
  URL.revokeObjectURL(url);
}

export function createSketch(container: HTMLElement, params: Readonly<StairwavesParams>): SketchInstance {
  const background = params.material.background;
  let textColor: string;
  try {
    const palette = getStairwavesPalette(params.palette.activePaletteName);
    textColor = pickHighContrastColor(background, palette.colors);
  } catch {
    textColor = pickHighContrastColor(background, []);
  }

  const { canvas: loadingCanvas, setPhase, finalizeWith, stop } = createLoadingCanvas(
    container.ownerDocument,
    params.canvas.width,
    params.canvas.height,
    background,
    textColor,
  );
  loadingCanvas.style.width = `${params.canvas.width}px`;
  loadingCanvas.style.height = `${params.canvas.height}px`;
  container.replaceChildren(loadingCanvas);
  setPhase('Generating');

  let finalCanvas: HTMLCanvasElement | null = null;
  let finalScene: StairwavesScene | null = null;
  let worker: Worker | null = new Worker(
    new URL('./render-worker.ts', import.meta.url),
    { type: 'module' },
  );

  const ready = new Promise<void>((resolve, reject) => {
    if (!worker) {
      reject(new Error('Worker not available'));
      return;
    }

    worker.onmessage = (event: MessageEvent<StairwavesWorkerResponse>) => {
      const msg = event.data;
      if (msg.type === 'progress') {
        setPhase(msg.phase);
      } else if (msg.type === 'result') {
        finalizeWith('Final rendering');
        worker?.terminate();
        worker = null;

        const scene = msg.scene;
        finalScene = scene;
        const canvas = container.ownerDocument.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = Math.round(scene.width * scene.pixelDensity);
        canvas.height = Math.round(scene.height * scene.pixelDensity);
        canvas.style.width = `${scene.width}px`;
        canvas.style.height = `${scene.height}px`;
        if (ctx) {
          ctx.scale(scene.pixelDensity, scene.pixelDensity);
          drawScene(ctx, scene, params.material.seed);
        }
        container.replaceChildren(canvas);
        finalCanvas = canvas;
        resolve();
      } else {
        stop();
        worker?.terminate();
        worker = null;
        reject(new Error(msg.error));
      }
    };

    worker.onerror = (event) => {
      stop();
      worker?.terminate();
      worker = null;
      reject(event.error instanceof Error ? event.error : new Error(event.message));
    };

    const serialized: SerializedStairwavesParams =
      typeof (params as StairwavesParams).toJSON === 'function'
        ? (params as StairwavesParams).toJSON()
        : (JSON.parse(JSON.stringify(params)) as SerializedStairwavesParams);
    worker.postMessage({ params: serialized });
  });

  return {
    ready,
    destroy(): void {
      stop();
      worker?.terminate();
      worker = null;
      finalCanvas?.remove();
      loadingCanvas.remove();
    },
    exportPng(): HTMLCanvasElement | null {
      return finalCanvas;
    },
    exportSvg(): void {
      if (finalScene) downloadSvg(sceneToSvg(finalScene), `stairwaves-${params.structure.seed}`);
    },
  };
}
