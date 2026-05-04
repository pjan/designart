import p5 from 'p5';
import type { SketchInstance } from '$algorithms/types.ts';
import { mod } from '$lib/math';
import type { Cell, ResidueMark, KeepsakesScene } from './scene.ts';
import type { KeepsakesParams, SerializedParams } from './params.ts';
import { getKeepsakesPalette } from './palettes.ts';
import { createLoadingCanvas, pickHighContrastColor } from '../render-utils.ts';
import type { KeepsakesWorkerResponse } from './render-worker.ts';

function accentIndex(index: number, accentCount: number): number {
  return accentCount === 0 ? 0 : mod(index, accentCount);
}

function colorPairFor(scene: KeepsakesScene, colorIndex: number) {
  if (colorIndex < 0 || scene.palette.accents.length === 0) {
    return scene.palette.main;
  }
  return scene.palette.accents[accentIndex(colorIndex, scene.palette.accents.length)] ?? scene.palette.main;
}

function blendedStroke(p: p5, scene: KeepsakesScene, cell: Cell): p5.Color {
  const pair = colorPairFor(scene, cell.colorIndex);
  return p.lerpColor(p.color(pair.stroke), p.color(pair.fill), cell.strokeBlend);
}

function drawCell(p: p5, scene: KeepsakesScene, cell: Cell): void {
  const pair = colorPairFor(scene, cell.colorIndex);
  p.stroke(blendedStroke(p, scene, cell));
  p.fill(pair.fill);
  p.strokeWeight(cell.strokeWeight * scene.cellScale);
  p.push();
  p.translate(cell.x * scene.cellScale, cell.y * scene.cellScale, cell.z * scene.cellScale);
  p.box(
    cell.sizeX * scene.cellScale,
    cell.sizeY * scene.cellScale,
    cell.sizeZ * scene.cellScale,
  );
  p.pop();
}

function drawResidue(p: p5, scene: KeepsakesScene, mark: ResidueMark): void {
  const pair = colorPairFor(scene, mark.colorIndex);
  p.noStroke();
  p.fill(pair.fill);
  p.push();
  p.translate(mark.x * scene.cellScale, mark.y * scene.cellScale, mark.z * scene.cellScale);
  p.box(mark.size * scene.cellScale, mark.size * scene.cellScale, mark.size * scene.cellScale);
  p.pop();
}

function drawFrame(p: p5, scene: KeepsakesScene): void {
  const left = -0.5 * scene.width;
  const top = -0.5 * scene.height;
  const border = scene.border * scene.cellScale;
  p.fill(scene.palette.frame);
  p.noStroke();
  p.push();
  p.translate(0, 0, 0);
  p.rect(left, top, scene.width, border);
  p.rect(left, top, border, scene.height);
  p.rect(left + scene.width - border, top, border, scene.height);
  p.rect(left, top + scene.height - border, scene.width, border);
  p.pop();
}

function createDisplayedExportCanvas(sourceCanvas: HTMLCanvasElement, background: string): HTMLCanvasElement {
  const exportCanvas = sourceCanvas.ownerDocument.createElement('canvas');
  exportCanvas.width = sourceCanvas.width;
  exportCanvas.height = sourceCanvas.height;
  const context = exportCanvas.getContext('2d');
  if (!context) return sourceCanvas;
  context.fillStyle = background;
  context.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
  context.drawImage(sourceCanvas, 0, 0);
  return exportCanvas;
}

function drawScene(p: p5, scene: KeepsakesScene): void {
  p.clear();
  p.background(scene.palette.background);
  p.push();
  p.rotateZ(scene.rotation.z);
  p.rotateX(scene.rotation.x);
  p.rotateY(scene.rotation.y);
  for (const cell of scene.cells) drawCell(p, scene, cell);
  for (const mark of scene.residue) drawResidue(p, scene, mark);
  p.pop();
  drawFrame(p, scene);
}

export function createSketch(container: HTMLElement, params: Readonly<KeepsakesParams>): SketchInstance {
  const palette = getKeepsakesPalette(params.palette.activePaletteName);
  const background = palette.background;
  const textColor = pickHighContrastColor(background, [
    palette.main.fill,
    palette.main.stroke,
    palette.frame,
    ...palette.accents.flatMap((a) => [a.fill, a.stroke]),
  ]);

  const { canvas: loadingCanvas, setPhase, finalizeWith, stop } = createLoadingCanvas(
    container.ownerDocument,
    params.canvas.width,
    params.canvas.height,
    background,
    textColor,
  );
  container.replaceChildren(loadingCanvas);
  setPhase('Initializing');

  let p5Instance: p5 | null = null;
  let finalCanvas: HTMLCanvasElement | null = null;
  let finalScene: KeepsakesScene | null = null;
  let worker: Worker | null = new Worker(
    new URL('./render-worker.ts', import.meta.url),
    { type: 'module' },
  );

  const ready = new Promise<void>((resolve, reject) => {
    if (!worker) {
      reject(new Error('Worker not available'));
      return;
    }

    worker.onmessage = (event: MessageEvent<KeepsakesWorkerResponse>) => {
      const msg = event.data;
      if (msg.type === 'progress') {
        setPhase(msg.phase);
      } else if (msg.type === 'result') {
        worker?.terminate();
        worker = null;
        finalizeWith('Final rendering');

        // rAF → setTimeout sequence guarantees a paint of "Rendering" before blocking work:
        // rAF fires in the rendering step → setTimeout is registered → browser PAINTS → setTimeout fires.
        const { metadata, cellsBuffer, marksBuffer } = msg;
        requestAnimationFrame(() => {
        setTimeout(() => {
          const CELL_STRIDE = 9;
          const MARK_STRIDE = 5;
          const cells: Cell[] = [];
          for (let i = 0; i < metadata.cellCount; i++) {
            const b = i * CELL_STRIDE;
            cells.push({
              x: cellsBuffer[b] ?? 0,
              y: cellsBuffer[b + 1] ?? 0,
              z: cellsBuffer[b + 2] ?? 0,
              sizeX: cellsBuffer[b + 3] ?? 0,
              sizeY: cellsBuffer[b + 4] ?? 0,
              sizeZ: cellsBuffer[b + 5] ?? 0,
              colorIndex: Math.round(cellsBuffer[b + 6] ?? 0),
              strokeBlend: cellsBuffer[b + 7] ?? 0,
              strokeWeight: cellsBuffer[b + 8] ?? 1,
            });
          }
          const residue: ResidueMark[] = [];
          for (let i = 0; i < metadata.markCount; i++) {
            const b = i * MARK_STRIDE;
            residue.push({
              x: marksBuffer[b] ?? 0,
              y: marksBuffer[b + 1] ?? 0,
              z: marksBuffer[b + 2] ?? 0,
              size: marksBuffer[b + 3] ?? 1,
              colorIndex: Math.round(marksBuffer[b + 4] ?? 0),
            });
          }
          const scene: KeepsakesScene = { ...metadata, cells, residue };
          finalScene = scene;

          // rAF → setTimeout again: ensures "Rendering" is repainted after unpack
          // before p5 blocks with drawScene.
          requestAnimationFrame(() => {
          setTimeout(() => {
            const sketch = (p: p5): void => {
              p.setup = (): void => {
                const created = p.createCanvas(scene.width, scene.height, p.WEBGL);
                finalCanvas = (created as unknown as { elt?: HTMLCanvasElement }).elt ?? null;
                p.pixelDensity(params.canvas.pixelDensity);
                p.colorMode(p.RGB, 255, 255, 255, 255);
                p.ortho(-0.5 * scene.width, 0.5 * scene.width, 0.5 * scene.height, -0.5 * scene.height, -1_000_000, 1_000_000);
                p.noLoop();
                drawScene(p, scene);
                created.parent(container);
                loadingCanvas.remove();
                resolve();
              };
            };
            p5Instance = new p5(sketch);
          }, 0);
          });
        }, 0);
        });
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

    const serialized: SerializedParams =
      typeof (params as KeepsakesParams).toJSON === 'function'
        ? (params as KeepsakesParams).toJSON()
        : (JSON.parse(JSON.stringify(params)) as SerializedParams);
    worker.postMessage({ params: serialized });
  });

  return {
    ready,
    destroy(): void {
      stop();
      worker?.terminate();
      worker = null;
      p5Instance?.remove();
      p5Instance = null;
      finalCanvas = null;
      finalScene = null;
    },
    exportPng(): HTMLCanvasElement | null {
      if (!finalCanvas || !finalScene) return null;
      return createDisplayedExportCanvas(finalCanvas, finalScene.palette.background);
    },
  };
}
