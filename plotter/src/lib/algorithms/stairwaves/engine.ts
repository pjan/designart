import type { SketchInstance } from '$algorithms/types.ts';
import type { Point, StairwavesScene, StairwavesSurfacePolygon } from './scene.ts';
import { generateStairwavesScene, rgba } from './scene.ts';
import type { StairwavesParams } from './params.ts';
import { createRandomRoot } from '$lib/random';
import { STAIRWAVES_RANDOM_STREAMS } from './random-streams.ts';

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

function catmullPathSegment(points: readonly Point[]): string[] {
  if (points.length === 0) return [];
  const first = points[0];
  if (!first) return [];
  if (points.length === 1) return [lineToPoint(first)];
  const commands: string[] = [];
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
    commands.push(
      `C ${c1.x.toFixed(3)} ${c1.y.toFixed(3)} ${c2.x.toFixed(3)} ${c2.y.toFixed(3)} ${p2.x.toFixed(3)} ${p2.y.toFixed(3)}`,
    );
  }
  return commands;
}

function curvePath(points: readonly Point[], close = true): string {
  if (points.length === 0) return '';
  const first = points[0];
  if (!first) return '';
  if (points.length === 1) return `M ${first.x.toFixed(3)} ${first.y.toFixed(3)}`;
  const parts = [`M ${first.x.toFixed(3)} ${first.y.toFixed(3)}`];
  parts.push(...catmullPathSegment(points));
  if (close) parts.push('Z');
  return parts.join(' ');
}

function drawCurveSegment(ctx: CanvasRenderingContext2D, points: readonly Point[]): void {
  if (points.length < 2) return;
  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[Math.max(0, index - 1)];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[Math.min(points.length - 1, index + 2)];
    if (!p0 || !p1 || !p2 || !p3) continue;
    ctx.bezierCurveTo(
      p1.x + (p2.x - p0.x) / 6,
      p1.y + (p2.y - p0.y) / 6,
      p2.x - (p3.x - p1.x) / 6,
      p2.y - (p3.y - p1.y) / 6,
      p2.x,
      p2.y,
    );
  }
}

function drawPath(ctx: CanvasRenderingContext2D, points: readonly Point[], close = true): void {
  if (points.length === 0) return;
  const first = points[0];
  if (!first) return;
  ctx.beginPath();
  ctx.moveTo(first.x, first.y);
  drawCurveSegment(ctx, points);
  if (close) ctx.closePath();
}

function bandPathParts(upper: readonly Point[], lower: readonly Point[]): string {
  const start = upper[0];
  const upperEnd = upper[upper.length - 1];
  const lowerRight = lower[lower.length - 1];
  const lowerLeft = lower[0];
  if (!start || !upperEnd || !lowerRight || !lowerLeft) return '';
  return [
    `M ${start.x.toFixed(3)} ${start.y.toFixed(3)}`,
    ...catmullPathSegment(upper),
    lineToPoint(lowerRight),
    ...catmullPathSegment([...lower].reverse()),
    'Z',
  ].join(' ');
}

function drawBandPath(ctx: CanvasRenderingContext2D, upper: readonly Point[], lower: readonly Point[]): void {
  const start = upper[0];
  const lowerRight = lower[lower.length - 1];
  if (!start || !lowerRight) return;
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  drawCurveSegment(ctx, upper);
  ctx.lineTo(lowerRight.x, lowerRight.y);
  drawCurveSegment(ctx, [...lower].reverse());
  ctx.closePath();
}

function drawSurfacePolygon(ctx: CanvasRenderingContext2D, polygon: StairwavesSurfacePolygon): void {
  drawPath(ctx, polygon.points);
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
  const rng = createRandomRoot(seed, { algorithm: 'stairwaves.material' })
    .stream(STAIRWAVES_RANDOM_STREAMS.materialGrain);
  for (let index = 0; index < image.data.length; index += 4) {
    const shift = scene.grainAmount * rng.next() + scene.grainBias;
    image.data[index] = Math.max(0, Math.min(255, (image.data[index] ?? 0) + shift));
    image.data[index + 1] = Math.max(0, Math.min(255, (image.data[index + 1] ?? 0) + shift));
    image.data[index + 2] = Math.max(0, Math.min(255, (image.data[index + 2] ?? 0) + shift));
  }
  ctx.putImageData(image, 0, 0);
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
      `<path d="${bandPathParts(band.upper, band.lower)}" fill="${escapeAttr(band.fill)}"${strokeAttrs}/>`,
    );

    for (const hatch of scene.hatches) {
      if (hatch.bandIndex !== band.index) continue;
      parts.push(
        `<path d="${curvePath(hatch.points)}" fill="none" stroke="${escapeAttr(hatch.stroke ?? '#ffffff')}" stroke-opacity="${(hatch.alpha / 255).toFixed(3)}" stroke-width="${(hatch.strokeWeight ?? 0.5).toFixed(3)}"/>`,
      );
    }

    for (const shadow of scene.shadows) {
      if (shadow.bandIndex !== band.index) continue;
      parts.push(
        `<path d="${curvePath(shadow.points)}" fill="${escapeAttr(shadow.fill ?? '#1A1E1E')}" fill-opacity="${(shadow.alpha / 255).toFixed(3)}"/>`,
      );
    }

    if (band.index <= 1 || !band.outline || band.outlineWeight <= 0) continue;
    parts.push(
      `<path d="${bandPathParts(band.upper, band.lower)}" fill="none" stroke="${escapeAttr(band.outline)}" stroke-width="${band.outlineWeight.toFixed(3)}" stroke-linecap="round" stroke-linejoin="round"/>`,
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
  const scene = generateStairwavesScene(params);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const ready = Promise.resolve();

  canvas.width = Math.round(scene.width * scene.pixelDensity);
  canvas.height = Math.round(scene.height * scene.pixelDensity);
  canvas.style.width = `${scene.width}px`;
  canvas.style.height = `${scene.height}px`;

  if (ctx) {
    ctx.scale(scene.pixelDensity, scene.pixelDensity);
    drawScene(ctx, scene, params.material.seed);
  }

  container.replaceChildren(canvas);

  return {
    ready,
    destroy(): void {
      canvas.remove();
    },
    exportPng(): HTMLCanvasElement | null {
      return canvas;
    },
    exportSvg(): void {
      downloadSvg(sceneToSvg(scene), `stairwaves-${params.structure.seed}`);
    },
  };
}
