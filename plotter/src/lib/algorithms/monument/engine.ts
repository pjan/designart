import type { SketchInstance } from '$algorithms/types.ts';
import { createLoadingCanvas, pickHighContrastColor } from '../render-utils.ts';
import type { MonumentParams, SerializedMonumentParams } from './params.ts';
import type {
  GridLine,
  MaterialDot,
  MaterialLine,
  MonumentScene,
  PaintStroke,
} from './scene.ts';
import { generateMonumentScene } from './scene.ts';
import type { MonumentWorkerResponse } from './render-worker.ts';

function escapeAttr(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function rgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function scaleX(scene: MonumentScene): number {
  return scene.canvas.width / scene.grid.width;
}

function scaleY(scene: MonumentScene): number {
  return scene.canvas.height / scene.grid.height;
}

function gx(scene: MonumentScene, x: number): number {
  return x * scaleX(scene);
}

function gy(scene: MonumentScene, y: number): number {
  return y * scaleY(scene);
}

function lineWidth(scene: MonumentScene, value: number): number {
  return value * Math.min(scaleX(scene), scaleY(scene));
}

function drawLine(ctx: CanvasRenderingContext2D, scene: MonumentScene, line: MaterialLine | PaintStroke): void {
  ctx.beginPath();
  ctx.moveTo(gx(scene, line.x1), gy(scene, line.y1));
  ctx.lineTo(gx(scene, line.x2), gy(scene, line.y2));
  ctx.strokeStyle = rgba(line.color, line.alpha);
  ctx.lineWidth = lineWidth(scene, line.strokeWidth);
  ctx.lineCap = 'round';
  ctx.stroke();
}

function drawDot(ctx: CanvasRenderingContext2D, scene: MonumentScene, dot: MaterialDot): void {
  ctx.beginPath();
  ctx.ellipse(
    gx(scene, dot.x),
    gy(scene, dot.y),
    lineWidth(scene, dot.rx),
    lineWidth(scene, dot.ry),
    0,
    0,
    Math.PI * 2,
  );
  ctx.fillStyle = rgba(dot.color, dot.alpha);
  ctx.fill();
}

function drawScene(ctx: CanvasRenderingContext2D, scene: MonumentScene): void {
  ctx.save();
  ctx.clearRect(0, 0, scene.canvas.width, scene.canvas.height);
  ctx.fillStyle = scene.canvas.backgroundHex;
  ctx.fillRect(0, 0, scene.canvas.width, scene.canvas.height);
  if (scene.structure.rotated180) {
    ctx.translate(scene.canvas.width, scene.canvas.height);
    ctx.rotate(Math.PI);
  }

  for (const line of scene.material.pencilStrokes) drawLine(ctx, scene, line);
  for (const dot of scene.material.pencilDots) drawDot(ctx, scene, dot);

  for (const rect of scene.paint) {
    ctx.fillStyle = rect.fill;
    ctx.fillRect(gx(scene, rect.x), gy(scene, rect.y), gx(scene, rect.width), gy(scene, rect.height));
  }
  for (const stroke of scene.material.paintStrokes) drawLine(ctx, scene, stroke);

  for (const line of scene.material.outlineStrokes) drawLine(ctx, scene, line);
  for (const dot of scene.material.outlineDots) drawDot(ctx, scene, dot);
  ctx.restore();
}

function rawLineToSvg(scene: MonumentScene, line: GridLine, color: string, width: number, alpha = 1): string {
  return `<line x1="${gx(scene, line.x1).toFixed(3)}" y1="${gy(scene, line.y1).toFixed(3)}" x2="${gx(scene, line.x2).toFixed(3)}" y2="${gy(scene, line.y2).toFixed(3)}" stroke="${escapeAttr(color)}" stroke-opacity="${alpha.toFixed(3)}" stroke-width="${lineWidth(scene, width).toFixed(3)}" stroke-linecap="round"/>`;
}

function materialLineToSvg(scene: MonumentScene, line: MaterialLine | PaintStroke): string {
  return rawLineToSvg(scene, line, line.color, line.strokeWidth, line.alpha);
}

function dotToSvg(scene: MonumentScene, dot: MaterialDot): string {
  return `<ellipse cx="${gx(scene, dot.x).toFixed(3)}" cy="${gy(scene, dot.y).toFixed(3)}" rx="${lineWidth(scene, dot.rx).toFixed(3)}" ry="${lineWidth(scene, dot.ry).toFixed(3)}" fill="${escapeAttr(dot.color)}" fill-opacity="${dot.alpha.toFixed(3)}"/>`;
}

export function sceneToSvg(scene: MonumentScene, detail: 'Structural' | 'Material' = 'Structural'): string {
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${scene.canvas.width}" height="${scene.canvas.height}" viewBox="0 0 ${scene.canvas.width} ${scene.canvas.height}">`,
    `<rect width="${scene.canvas.width}" height="${scene.canvas.height}" fill="${escapeAttr(scene.canvas.backgroundHex)}"/>`,
  ];
  const body: string[] = [];
  for (const line of scene.pencilLines) body.push(rawLineToSvg(scene, line, '#9b9b9b', 0.018, 0.7));
  for (const rect of scene.paint) {
    body.push(
      `<rect x="${gx(scene, rect.x).toFixed(3)}" y="${gy(scene, rect.y).toFixed(3)}" width="${gx(scene, rect.width).toFixed(3)}" height="${gy(scene, rect.height).toFixed(3)}" fill="${escapeAttr(rect.fill)}"/>`,
    );
  }
  for (const stroke of scene.material.paintStrokes) body.push(materialLineToSvg(scene, stroke));
  for (const line of scene.outlineLines) body.push(rawLineToSvg(scene, line, scene.tribute.paintHex[0] ? '#424242' : '#424242', 0.052, 1));
  if (detail === 'Material') {
    body.push(...scene.material.pencilDots.map((dot) => dotToSvg(scene, dot)));
    body.push(...scene.material.outlineDots.map((dot) => dotToSvg(scene, dot)));
  }
  if (scene.structure.rotated180) {
    parts.push(`<g transform="translate(${scene.canvas.width} ${scene.canvas.height}) rotate(180)">`);
    parts.push(...body);
    parts.push('</g>');
  } else {
    parts.push(...body);
  }
  parts.push('</svg>');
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

function serializedParams(params: Readonly<MonumentParams>): SerializedMonumentParams {
  return typeof (params as MonumentParams).toJSON === 'function'
    ? (params as MonumentParams).toJSON()
    : (JSON.parse(JSON.stringify(params)) as SerializedMonumentParams);
}

export function createSketch(container: HTMLElement, params: Readonly<MonumentParams>): SketchInstance {
  const textColor = pickHighContrastColor(params.palette.paperHex, [params.palette.crayonHex]);
  const { canvas: loadingCanvas, setPhase, finalizeWith, stop } = createLoadingCanvas(
    container.ownerDocument,
    params.canvas.width,
    params.canvas.height,
    params.palette.paperHex,
    textColor,
  );
  loadingCanvas.style.width = `${params.canvas.width}px`;
  loadingCanvas.style.height = `${params.canvas.height}px`;
  container.replaceChildren(loadingCanvas);
  setPhase('Generating');

  let finalCanvas: HTMLCanvasElement | null = null;
  let finalScene: MonumentScene | null = null;
  let worker: Worker | null = typeof Worker !== 'undefined'
    ? new Worker(new URL('./render-worker.ts', import.meta.url), { type: 'module' })
    : null;

  const ready = new Promise<void>((resolve, reject) => {
    const renderResult = (scene: MonumentScene) => {
      finalizeWith('Final rendering');
      finalScene = scene;
      const canvas = container.ownerDocument.createElement('canvas');
      const ctx = canvas.getContext('2d');
      canvas.width = Math.round(scene.canvas.width * scene.canvas.pixelDensity);
      canvas.height = Math.round(scene.canvas.height * scene.canvas.pixelDensity);
      canvas.style.width = `${scene.canvas.width}px`;
      canvas.style.height = `${scene.canvas.height}px`;
      if (ctx) {
        ctx.scale(scene.canvas.pixelDensity, scene.canvas.pixelDensity);
        drawScene(ctx, scene);
      }
      container.replaceChildren(canvas);
      finalCanvas = canvas;
      resolve();
    };

    if (!worker) {
      try {
        renderResult(generateMonumentScene(params));
      } catch (error) {
        reject(error instanceof Error ? error : new Error(String(error)));
      }
      return;
    }

    worker.onmessage = (event: MessageEvent<MonumentWorkerResponse>) => {
      const msg = event.data;
      if (msg.type === 'progress') {
        setPhase(msg.phase);
      } else if (msg.type === 'result') {
        worker?.terminate();
        worker = null;
        renderResult(msg.scene);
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

    worker.postMessage({ params: serializedParams(params) });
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
      if (finalScene) {
        downloadSvg(sceneToSvg(finalScene, params.canvas.svgDetail), `monument-${params.palette.tributeTitle}-${params.structure.seed}`);
      }
    },
  };
}
