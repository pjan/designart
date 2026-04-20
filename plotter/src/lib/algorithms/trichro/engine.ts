import type { SketchInstance } from '$algorithms/types.ts';
import type { SerializedTrichroParams, TrichroParams } from './params.ts';
import { buildRenderData, type TrichroRenderData } from './render-data.ts';
import { TrichroWebGLRenderer } from './webgl/trichro-webgl-renderer.ts';
import {
  generateScene,
  TRICHRO_DESIGN_HEIGHT,
  TRICHRO_DESIGN_WIDTH,
} from './scene.ts';

type TrichroRenderWorkerResponse =
  | { ok: true; renderData: TrichroRenderData }
  | { ok: false; error: string };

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
  const canvas = createCanvas(container.ownerDocument);
  container.replaceChildren(canvas);

  const workerCtor = container.ownerDocument.defaultView?.Worker;
  if (workerCtor) {
    let renderer: TrichroWebGLRenderer | null = null;
    let worker: Worker | null = new workerCtor(new URL('./render-worker.ts', import.meta.url), {
      type: 'module',
    });
    let renderComplete = false;
    let exportBackground = '';

    const ready = new Promise<void>((resolve, reject) => {
      if (!worker) {
        resolve();
        return;
      }

      worker.onmessage = (event: MessageEvent<TrichroRenderWorkerResponse>) => {
        if (!worker) {
          return;
        }

        const response = event.data;
        if (!response.ok) {
          canvas.dataset.trichroError = response.error;
          console.error('Trichro render failure', response.error);
          worker.terminate();
          worker = null;
          reject(new Error(response.error));
          return;
        }

        try {
          renderer = new TrichroWebGLRenderer(canvas);
          renderer.render(response.renderData, params);
          exportBackground = resolveExportBackground(response.renderData);
          renderComplete = true;
          resolve();
        } catch (error) {
          canvas.dataset.trichroError =
            error instanceof Error ? error.message : 'Unknown Trichro render failure';
          console.error('Trichro render failure', error);
          reject(error);
        } finally {
          worker?.terminate();
          worker = null;
        }
      };

      worker.onerror = (event) => {
        const message = event.message || 'Unknown Trichro render failure';
        canvas.dataset.trichroError = message;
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
        worker?.terminate();
        worker = null;
        renderer?.destroy();
        canvas.remove();
      },
      exportPng() {
        return renderComplete ? createDisplayedExportCanvas(canvas, exportBackground) : null;
      },
    };
  }

  let renderer: TrichroWebGLRenderer | null = null;
  let exportBackground = '';
  try {
    const scene = generateScene(params);
    const renderData = buildRenderData(scene, params);
    renderer = new TrichroWebGLRenderer(canvas);
    renderer.render(renderData, params);
    exportBackground = resolveExportBackground(renderData);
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
      return createDisplayedExportCanvas(canvas, exportBackground);
    },
  };
}
