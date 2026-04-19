import type { SketchInstance } from '$algorithms/types.ts';
import type { TrichroParams } from './params.ts';
import { buildRenderData, TrichroWebGLRenderer } from './renderer.ts';
import {
  generateScene,
  TRICHRO_DESIGN_HEIGHT,
  TRICHRO_DESIGN_WIDTH,
} from './scene.ts';
import { getTrichroPalette } from './params.ts';

function createCanvas(
  documentRef: Document,
  width = TRICHRO_DESIGN_WIDTH,
  height = TRICHRO_DESIGN_HEIGHT,
): HTMLCanvasElement {
  const canvas = documentRef.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.style.width = 'auto';
  canvas.style.height = 'auto';
  canvas.style.maxWidth = '100%';
  canvas.style.maxHeight = '100%';
  canvas.setAttribute('aria-label', 'Trichro canvas');
  return canvas;
}

function getDisplayedExportSize(canvas: HTMLCanvasElement): { width: number; height: number } {
  const rect = canvas.getBoundingClientRect();
  const width = Math.round(rect.width);
  const height = Math.round(rect.height);

  return {
    width: Number.isFinite(width) && width > 0 ? width : canvas.width,
    height: Number.isFinite(height) && height > 0 ? height : canvas.height,
  };
}

function resolveExportBackground(params: Readonly<TrichroParams>): string {
  const palette = getTrichroPalette(params.palette.activePaletteName);
  if (params.palette.paletteMode === 'bw') {
    return '#f1f1f1';
  }
  return palette.bg;
}

function createDisplayedExportCanvas(
  sourceCanvas: HTMLCanvasElement,
  params: Readonly<TrichroParams>,
): HTMLCanvasElement {
  const width = sourceCanvas.width;
  const height = sourceCanvas.height;
  const exportCanvas = createCanvas(sourceCanvas.ownerDocument, width, height);
  const context = exportCanvas.getContext('2d');
  if (!context) {
    return sourceCanvas;
  }

  context.imageSmoothingEnabled = true;
  // Trichro export prioritizes a stable, compositionally correct PNG.
  // The browser preview is still a scaled/composited canvas, so exact
  // grid-tone parity with the on-screen view is not guaranteed.
  const background = resolveExportBackground(params);
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);
  context.drawImage(sourceCanvas, 0, 0, width, height);
  return exportCanvas;
}

export function createSketch(container: HTMLElement, params: Readonly<TrichroParams>): SketchInstance {
  const canvas = createCanvas(container.ownerDocument);
  container.replaceChildren(canvas);

  let renderer: TrichroWebGLRenderer | null = null;
  try {
    const scene = generateScene(params);
    const renderData = buildRenderData(scene, params);
    renderer = new TrichroWebGLRenderer(canvas);
    renderer.render(renderData, params);
  } catch (error) {
    canvas.dataset.trichroError =
      error instanceof Error ? error.message : 'Unknown Trichro render failure';
    console.error('Trichro render failure', error);
    throw error;
  }

  return {
    destroy() {
      renderer?.destroy();
      canvas.remove();
    },
    exportPng() {
      return createDisplayedExportCanvas(canvas, params);
    },
  };
}
