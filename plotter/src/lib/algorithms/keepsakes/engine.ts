import p5 from 'p5';
import type { SketchInstance } from '$algorithms/types.ts';
import { mod } from '$lib/math';
import type { KeepsakesCell, KeepsakesResidueMark, KeepsakesScene } from './scene.ts';
import { generateKeepsakesScene } from './scene.ts';
import type { KeepsakesParams } from './params.ts';

function accentIndex(index: number, accentCount: number): number {
  return accentCount === 0 ? 0 : mod(index, accentCount);
}

function colorPairFor(scene: KeepsakesScene, colorIndex: number) {
  if (colorIndex < 0 || scene.palette.accents.length === 0) {
    return scene.palette.main;
  }
  return scene.palette.accents[accentIndex(colorIndex, scene.palette.accents.length)] ?? scene.palette.main;
}

function blendedStroke(p: p5, scene: KeepsakesScene, cell: KeepsakesCell): p5.Color {
  const pair = colorPairFor(scene, cell.colorIndex);
  return p.lerpColor(p.color(pair.stroke), p.color(pair.fill), cell.strokeBlend);
}

function drawCell(p: p5, scene: KeepsakesScene, cell: KeepsakesCell): void {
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

function drawResidue(p: p5, scene: KeepsakesScene, mark: KeepsakesResidueMark): void {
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
  const scene = generateKeepsakesScene(params);
  let p5Instance: p5 | null = null;
  let canvas: HTMLCanvasElement | null = null;

  const ready = new Promise<void>((resolve) => {
    const sketch = (p: p5): void => {
      p.setup = (): void => {
        const created = p.createCanvas(scene.width, scene.height, p.WEBGL);
        created.parent(container);
        canvas = (created as unknown as { elt?: HTMLCanvasElement }).elt ?? null;
        p.pixelDensity(params.canvas.pixelDensity);
        p.colorMode(p.RGB, 255, 255, 255, 255);
        p.ortho(-0.5 * scene.width, 0.5 * scene.width, 0.5 * scene.height, -0.5 * scene.height, -1_000_000, 1_000_000);
        p.noLoop();
        drawScene(p, scene);
        resolve();
      };
    };

    p5Instance = new p5(sketch);
  });

  return {
    ready,
    destroy(): void {
      p5Instance?.remove();
      p5Instance = null;
      canvas = null;
    },
    exportPng(): HTMLCanvasElement | null {
      if (!canvas) return null;
      return createDisplayedExportCanvas(canvas, scene.palette.background);
    },
  };
}
