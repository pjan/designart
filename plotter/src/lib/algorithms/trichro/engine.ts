import type { SketchInstance } from '$algorithms/types.ts';
import type { SerializedTrichroParams, TrichroParams } from './params.ts';
import { buildRenderData, type TrichroRenderData } from './render-data.ts';
import { TrichroWebGLRenderer } from './webgl/trichro-webgl-renderer.ts';
import {
  generateScene,
  TRICHRO_DESIGN_HEIGHT,
  TRICHRO_DESIGN_WIDTH,
} from './scene.ts';
import { getTrichroPalette } from './params.ts';
import { createLoadingCanvas, pickHighContrastColor } from '../render-utils.ts';
import type { TrichroWorkerResponse } from './render-worker.ts';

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

function colorChannelToHex(value: number): string {
  return Math.round(Math.max(0, Math.min(1, value)) * 255)
    .toString(16)
    .padStart(2, '0');
}

export function resolveExportBackground(source: Pick<TrichroRenderData, 'backgroundColor'> | string): string {
  if (typeof source === 'string') {
    return source;
  }

  const [red, green, blue] = source.backgroundColor;
  return `#${colorChannelToHex(red)}${colorChannelToHex(green)}${colorChannelToHex(blue)}`;
}

function createDisplayedExportCanvas(
  sourceCanvas: HTMLCanvasElement,
  background: string,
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
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);
  context.drawImage(sourceCanvas, 0, 0, width, height);
  return exportCanvas;
}

export function createSketch(container: HTMLElement, params: Readonly<TrichroParams>): SketchInstance {
  const workerCtor = container.ownerDocument.defaultView?.Worker;
  if (workerCtor) {
    let background = '#0f0f0f';
    let textColor = '#ffffff';
    try {
      const palette = getTrichroPalette(params.palette.activePaletteName);
      background = palette.bg;
      textColor = pickHighContrastColor(background, [
        palette.line,
        palette.stroke,
        ...palette.base,
        ...palette.accent,
      ]);
    } catch { /* generative/bw mode — keep fallback colors */ }

    const { canvas: loadingCanvas, setPhase, finalizeWith, stop } = createLoadingCanvas(
      container.ownerDocument,
      TRICHRO_DESIGN_WIDTH,
      TRICHRO_DESIGN_HEIGHT,
      background,
      textColor,
    );
    container.replaceChildren(loadingCanvas);
    setPhase('Initializing');

    let renderer: TrichroWebGLRenderer | null = null;
    let worker: Worker | null = new workerCtor(new URL('./render-worker.ts', import.meta.url), {
      type: 'module',
    });
    let renderComplete = false;
    let exportBackground = '';
    let finalCanvas: HTMLCanvasElement | null = null;

    const ready = new Promise<void>((resolve, reject) => {
      if (!worker) {
        resolve();
        return;
      }

      worker.onmessage = (event: MessageEvent<TrichroWorkerResponse>) => {
        if (!worker) return;

        const msg = event.data;

        if (msg.type === 'progress') {
          setPhase(msg.phase);
          return;
        }

        if (msg.type === 'error') {
          stop();
          loadingCanvas.dataset.trichroError = msg.error;
          console.error('Trichro render failure', msg.error);
          worker.terminate();
          worker = null;
          reject(new Error(msg.error));
          return;
        }

        worker?.terminate();
        worker = null;
        finalizeWith('Final rendering');

        // rAF → setTimeout: rAF fires in the rendering step, setTimeout is registered,
        // then the browser PAINTS "Rendering", then setTimeout fires with the blocking work.
        const renderData = msg.renderData;
        requestAnimationFrame(() => {
        setTimeout(() => {
          try {
            const realCanvas = createCanvas(container.ownerDocument);
            renderer = new TrichroWebGLRenderer(realCanvas);
            renderer.render(renderData, params);
            exportBackground = resolveExportBackground(renderData);
            container.replaceChildren(realCanvas);
            finalCanvas = realCanvas;
            renderComplete = true;
            resolve();
          } catch (error) {
            loadingCanvas.dataset.trichroError =
              error instanceof Error ? error.message : 'Unknown Trichro render failure';
            console.error('Trichro render failure', error);
            reject(error);
          }
        }, 0);
        });
      };

      worker.onerror = (event) => {
        stop();
        const message = event.message || 'Unknown Trichro render failure';
        loadingCanvas.dataset.trichroError = message;
        console.error('Trichro render failure', event.error ?? event.message);
        worker?.terminate();
        worker = null;
        reject(event.error instanceof Error ? event.error : new Error(message));
      };

      const workerParams: SerializedTrichroParams =
        typeof (params as TrichroParams).toJSON === 'function'
          ? (params as TrichroParams).toJSON()
          : JSON.parse(JSON.stringify(params)) as SerializedTrichroParams;
      worker.postMessage({ params: workerParams });
    });

    return {
      ready,
      destroy() {
        stop();
        worker?.terminate();
        worker = null;
        renderer?.destroy();
        finalCanvas?.remove();
        loadingCanvas.remove();
      },
      exportPng() {
        return renderComplete && finalCanvas
          ? createDisplayedExportCanvas(finalCanvas, exportBackground)
          : null;
      },
    };
  }

  // Fallback: synchronous rendering when Worker API is unavailable
  const fallbackCanvas = createCanvas(container.ownerDocument);
  container.replaceChildren(fallbackCanvas);
  let renderer: TrichroWebGLRenderer | null = null;
  let exportBackground = '';
  try {
    const scene = generateScene(params);
    const renderData = buildRenderData(scene, params);
    renderer = new TrichroWebGLRenderer(fallbackCanvas);
    renderer.render(renderData, params);
    exportBackground = resolveExportBackground(renderData);
  } catch (error) {
    fallbackCanvas.dataset.trichroError =
      error instanceof Error ? error.message : 'Unknown Trichro render failure';
    console.error('Trichro render failure', error);
    throw error;
  }

  return {
    destroy() {
      renderer?.destroy();
      fallbackCanvas.remove();
    },
    exportPng() {
      return createDisplayedExportCanvas(fallbackCanvas, exportBackground);
    },
  };
}
