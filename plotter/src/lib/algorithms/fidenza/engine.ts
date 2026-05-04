import p5 from 'p5';
import { lerp } from '$lib/math';
import { buildRibbonGeometry } from '$lib/ribbons';
import type { SegmentRange } from '$lib/ribbons';
import { pointAtDistance, polylineLength as measurePolylineLength } from '$lib/paths';
import {
  applyMaterialPreset,
  applyMaterialTransform,
  materialPreset,
  type MaterialRuntime,
  type MaterialTransformConfig,
  type RgbaBuffer,
} from '$lib/materials';
import { createRandomRoot } from '$lib/random';
import {
  type FidenzaParams,
  type FidenzaRenderMode,
  type TextureType,
} from './params.ts';
import type { SketchInstance } from '$algorithms/types.ts';
import {
  getFidenzaPalette,
  hslToCss,
} from './palettes.ts';
import { FIDENZA_RANDOM_STREAMS } from './random-streams.ts';
import {
  type Point,
  type FidenzaCurve,
  type FidenzaScene,
  type FidenzaRenderConfig,
  type SoftShapeLineSpec,
  createSoftShapeLineSpecs,
} from './scene.ts';
import type { FidenzaWorkerResponse } from './render-worker.ts';
import { createLoadingCanvas, pickHighContrastColor } from '../render-utils.ts';

// ─── Internal types ───────────────────────────────────────────────────────────

interface RenderChunk extends SegmentRange {
  color: string;
}

type NoiseFn2D = (x: number, y: number) => number;
type BrushSeedFn = (label: string) => number;

// ─── Texture dispatch maps ────────────────────────────────────────────────────

type MaterialPresetName = Parameters<typeof materialPreset>[0];

const TEXTURE_MATERIAL_PRESETS: Partial<Record<TextureType, MaterialPresetName>> = {
  concrete:   'concrete',
  risograph:  'risograph',
  watercolor: 'watercolorWash',
};

const TEXTURE_TRANSFORMS: Partial<Record<TextureType, MaterialTransformConfig>> = {
  paper:     { kind: 'grain',            options: { amount: 12, monochrome: true } },
  canvas:    { kind: 'canvasWeave',      options: { spacingX: 3, spacingY: 3, strength: 18, jitter: 0.4 } },
  filmGrain: { kind: 'filmGrain',        options: { amount: 25, blockSize: 2, clusterAmount: 0.4 } },
  halftone:  { kind: 'halftone',         options: { cellSize: 4, blend: 0.35 } },
  vignette:  { kind: 'vignette',         options: { strength: 0.45, power: 2.2 } },
  worn:      { kind: 'luminanceSpeckle', options: { amount: 60, darkProbability: 0.0003, lightProbability: 0.00095 } },
  mezzotint: { kind: 'mezzotint',        options: { amount: 24, darkProbability: 0.15, lightProbability: 0.08 } },
  scanlines: { kind: 'scanlines',        options: { spacing: 3, darken: 25, wobble: 8 } },
};

// ─── Curve rendering utilities ────────────────────────────────────────────────

/** Sine-hash for deterministic brush offsets — kept here alongside brush rendering. */
function deterministicUnit(seed: number): number {
  const raw = Math.sin(seed * 12.9898 + 78.233) * 43758.5453123;
  return raw - Math.floor(raw);
}

function polylineLength(points: Point[]): number {
  return measurePolylineLength(points);
}

function lerpPolyline(points: Point[], t: number, totalLength: number): Point {
  return pointAtDistance(points, Math.max(0, Math.min(1, t)) * totalLength);
}

function smoothedPoints(rawPoints: Point[]): Point[] {
  let pts = rawPoints;
  if (pts.length < 5) return pts;

  const angDiff = (a: number, b: number): number => {
    const d = Math.abs(a - b) % (Math.PI * 2);
    return d > Math.PI ? Math.PI * 2 - d : d;
  };
  const segAngle = (i: number): number => {
    const a = pts[i];
    const b = pts[i + 1];
    if (!a || !b) return 0;
    return Math.atan2(b.y - a.y, b.x - a.x);
  };

  const TRIM_THRESH = Math.PI / 4;
  let start = 0;
  let end = pts.length - 1;
  while (start + 2 < end && angDiff(segAngle(start), segAngle(start + 1)) > TRIM_THRESH) start++;
  while (end - 2 > start && angDiff(segAngle(end - 2), segAngle(end - 1)) > TRIM_THRESH) end--;

  pts = pts.slice(start, end + 1);
  if (pts.length < 3) return pts;

  const clamp = (i: number): Point => pts[Math.max(0, Math.min(pts.length - 1, i))] ?? { x: 0, y: 0 };
  return pts.map((_, i) => ({
    x: (clamp(i - 2).x + clamp(i - 1).x * 2 + clamp(i).x * 3 + clamp(i + 1).x * 2 + clamp(i + 2).x) / 9,
    y: (clamp(i - 2).y + clamp(i - 1).y * 2 + clamp(i).y * 3 + clamp(i + 1).y * 2 + clamp(i + 2).y) / 9,
  }));
}

function computeNormals(smoothed: Point[]): Point[] {
  const fallback: Point = { x: 0, y: 0 };
  return smoothed.map((_, i) => {
    let nx: number;
    let ny: number;
    if (i === 0) {
      const p0 = smoothed[0] ?? fallback;
      const p1 = smoothed[1] ?? p0;
      const dx = p1.x - p0.x;
      const dy = p1.y - p0.y;
      const len = Math.sqrt(dx * dx + dy * dy) || 1;
      nx = -dy / len; ny = dx / len;
    } else if (i === smoothed.length - 1) {
      const prev = smoothed[i - 1] ?? fallback;
      const cur = smoothed[i] ?? fallback;
      const dx = cur.x - prev.x; const dy = cur.y - prev.y;
      const len = Math.sqrt(dx * dx + dy * dy) || 1;
      nx = -dy / len; ny = dx / len;
    } else {
      const prev = smoothed[i - 1] ?? fallback; const cur = smoothed[i] ?? fallback; const next = smoothed[i + 1] ?? fallback;
      const dx1 = cur.x - prev.x; const dy1 = cur.y - prev.y;
      const len1 = Math.sqrt(dx1 * dx1 + dy1 * dy1) || 1;
      const nx1 = -dy1 / len1; const ny1 = dx1 / len1;
      const dx2 = next.x - cur.x; const dy2 = next.y - cur.y;
      const len2 = Math.sqrt(dx2 * dx2 + dy2 * dy2) || 1;
      const nx2 = -dy2 / len2; const ny2 = dx2 / len2;
      nx = (nx1 + nx2) / 2; ny = (ny1 + ny2) / 2;
      const nlen = Math.sqrt(nx * nx + ny * ny) || 1;
      nx /= nlen; ny /= nlen;
      if (nx1 * nx + ny1 * ny < 0.5) { nx = nx1; ny = ny1; }
    }
    return { x: nx, y: ny };
  });
}

function computeEdges(
  curve: FidenzaCurve,
  boilAmount: number,
  boilNoiseFn: NoiseFn2D,
): { topEdge: Point[]; bottomEdge: Point[] } {
  const pts = smoothedPoints(curve.points);
  const ribbon = buildRibbonGeometry(pts, {
    width: { type: 'constant', width: curve.width },
    edgeDisplacement: {
      fn: ({ index }) =>
        boilAmount > 0 ? (boilNoiseFn(index * 0.15, curve.id * 7.3) - 0.5) * boilAmount : 0,
    },
  });
  return {
    topEdge:    ribbon.leftEdge.map(({ x, y }) => ({ x, y })),
    bottomEdge: ribbon.rightEdge.map(({ x, y }) => ({ x, y })),
  };
}

function buildRenderChunks(curve: FidenzaCurve): RenderChunk[] {
  return curve.segmentRanges.map((range, i) => ({
    ...range,
    color: curve.segmentColors[i] ?? '#000000',
  }));
}

function buildSoftShapePolylinePoints(
  spec: SoftShapeLineSpec,
  topSegment: Point[],
  bottomSegment: Point[],
  topLen: number,
  botLen: number,
  noiseOff: number,
  boilAmount: number,
  noiseFrequency: number,
  canvasWidth: number,
  noiseFn: NoiseFn2D,
): Point[] {
  if (topSegment.length < 2 || bottomSegment.length < 2) return [];
  const points: Point[] = [];
  const crossAmplitude = 0.15 * (0.5 + boilAmount);
  for (let a = spec.tStart; a < spec.tEnd; a += 0.01) {
    const nv = noiseFn(
      4 * (a * (topLen / Math.max(1, canvasWidth * 0.25))) + noiseOff,
      1.5 * spec.t * noiseFrequency,
    );
    const tCross = spec.t + crossAmplitude * (0.5 - nv);
    const top = lerpPolyline(topSegment, a, topLen);
    const bottom = lerpPolyline(bottomSegment, a, botLen);
    points.push({ x: lerp(top.x, bottom.x, tCross), y: lerp(top.y, bottom.y, tCross) });
  }
  return points;
}

// ─── Rendering functions ──────────────────────────────────────────────────────

function renderFilledSegments(
  p: p5,
  curve: FidenzaCurve,
  config: FidenzaRenderConfig,
  noiseFn: NoiseFn2D,
): void {
  const { topEdge, bottomEdge } = computeEdges(curve, config.boilAmount, noiseFn);
  const chunks = buildRenderChunks(curve);
  if (config.edgeStrokeWeight > 0) {
    p.stroke(0, 0, 0, config.edgeStrokeOpacity * 2.55);
    p.strokeWeight(config.edgeStrokeWeight);
  } else {
    p.noStroke();
  }
  if (chunks.length === 0) {
    p.fill(30, 30, 30);
    p.beginShape();
    for (const pt of topEdge) p.vertex(pt.x, pt.y);
    for (let i = bottomEdge.length - 1; i >= 0; i--) p.vertex((bottomEdge[i]?.x ?? 0), (bottomEdge[i]?.y ?? 0));
    p.endShape(p.CLOSE);
    return;
  }
  for (const chunk of chunks) {
    p.fill(chunk.color);
    p.beginShape();
    for (let i = chunk.startIdx; i <= chunk.endIdx; i++) p.vertex((topEdge[i]?.x ?? 0), (topEdge[i]?.y ?? 0));
    for (let i = chunk.endIdx; i >= chunk.startIdx; i--) p.vertex((bottomEdge[i]?.x ?? 0), (bottomEdge[i]?.y ?? 0));
    p.endShape(p.CLOSE);
  }
}

function renderOutline(
  p: p5,
  curve: FidenzaCurve,
  config: FidenzaRenderConfig,
  noiseFn: NoiseFn2D,
): void {
  const { topEdge, bottomEdge } = computeEdges(curve, config.boilAmount, noiseFn);
  const chunks = buildRenderChunks(curve);
  const sw = Math.max(1, curve.width * 0.04);
  p.noFill();
  if (chunks.length === 0) {
    p.stroke(30, 30, 30); p.strokeWeight(sw);
    p.beginShape();
    for (const pt of topEdge) p.vertex(pt.x, pt.y);
    for (let i = bottomEdge.length - 1; i >= 0; i--) p.vertex((bottomEdge[i]?.x ?? 0), (bottomEdge[i]?.y ?? 0));
    p.endShape(p.CLOSE);
    return;
  }
  for (const chunk of chunks) {
    p.stroke(chunk.color); p.strokeWeight(sw);
    p.beginShape();
    for (let i = chunk.startIdx; i <= chunk.endIdx; i++) p.vertex((topEdge[i]?.x ?? 0), (topEdge[i]?.y ?? 0));
    for (let i = chunk.endIdx; i >= chunk.startIdx; i--) p.vertex((bottomEdge[i]?.x ?? 0), (bottomEdge[i]?.y ?? 0));
    p.endShape(p.CLOSE);
  }
}

function renderStrands(
  p: p5,
  curve: FidenzaCurve,
  config: FidenzaRenderConfig,
  noiseFn: (x: number, y: number, z: number) => number,
): void {
  const pts = smoothedPoints(curve.points);
  const normals = computeNormals(pts);
  const halfW = curve.width / 2;
  const numStrokes = Math.max(3, Math.floor(curve.width * config.brushDensity));
  const chunks = buildRenderChunks(curve);
  if (chunks.length === 0) return;
  for (const chunk of chunks) {
    const col = p.color(chunk.color);
    col.setAlpha(config.brushOpacity * 2.55);
    p.stroke(col); p.strokeWeight(1); p.noFill();
    for (let s = 0; s < numStrokes; s++) {
      const t = (s / (numStrokes - 1)) * 2 - 1;
      const offset = t * halfW;
      p.beginShape();
      for (let i = chunk.startIdx; i <= chunk.endIdx; i++) {
        const pt = pts[i];
      if (!pt) continue;
        const nm = normals[i];
        if (!nm) continue;
        const noiseVal = (noiseFn(i * 0.08, s * 0.3, curve.id * 5.7) - 0.5) * config.brushNoise;
        p.vertex(pt.x + nm.x * (offset + noiseVal), pt.y + nm.y * (offset + noiseVal));
      }
      p.endShape();
    }
  }
}

function renderBrush(
  p: p5,
  curve: FidenzaCurve,
  config: FidenzaRenderConfig,
  noiseFn: NoiseFn2D,
  brushSeedFn: BrushSeedFn,
): void {
  const { topEdge, bottomEdge } = computeEdges(curve, config.boilAmount, noiseFn);
  const chunks = buildRenderChunks(curve);
  if (chunks.length === 0) return;
  const brushColor = chunks[0]?.color ?? '#000000';
  const noiseFrequency = Math.max(0.25, config.brushNoise / 4);
  for (const chunk of chunks) {
    const col = p.color(brushColor);
    col.setAlpha(config.brushOpacity * 2.55);
    p.stroke(col); p.strokeWeight(1); p.noFill();
    const topSegment = topEdge.slice(chunk.startIdx, chunk.endIdx + 1);
    const bottomSegment = bottomEdge.slice(chunk.startIdx, chunk.endIdx + 1);
    const topLen = polylineLength(topSegment);
    const botLen = polylineLength(bottomSegment);
    const strokeSeed = brushSeedFn(`${curve.id}.${chunk.startIdx}.${chunk.endIdx}`);
    const lineSpecs = createSoftShapeLineSpecs({
      halfWidth: curve.width / 2,
      curveLength: topLen,
      canvasWidth: config.stepLength * 200, // approximate canvas scale
      density: config.brushDensity,
      spanJitter: config.brushSpanJitter,
      seed: strokeSeed,
    });
    const noiseOff = deterministicUnit(strokeSeed + 1001) * 10000;
    for (const spec of lineSpecs) {
      const pathPts = buildSoftShapePolylinePoints(
        spec, topSegment, bottomSegment, topLen, botLen,
        noiseOff, config.brushBoil, noiseFrequency, config.stepLength * 200, noiseFn,
      );
      if (pathPts.length < 3) continue;
      p.beginShape();
      for (const pt of pathPts) p.vertex(pt.x, pt.y);
      p.endShape();
    }
  }
}

function renderDots(p: p5, curve: FidenzaCurve): void {
  const pts = smoothedPoints(curve.points);
  const chunks = buildRenderChunks(curve);
  if (chunks.length === 0) return;
  p.noStroke();
  const spacing = curve.width;
  let distSinceLast = spacing;
  const chunkOf = new Array<number>(pts.length).fill(-1);
  for (let c = 0; c < chunks.length; c++) {
    const chunk = chunks[c];
    if (!chunk) continue;
    for (let i = chunk.startIdx; i <= chunk.endIdx; i++) chunkOf[i] = c;
  }
  for (let i = 0; i < pts.length; i++) {
    if ((chunkOf[i] ?? -1) === -1) continue;
    if (i > 0) {
      const prev = pts[i - 1]; const cur = pts[i];
      if (!prev || !cur) continue;
      distSinceLast += Math.sqrt((cur.x - prev.x) ** 2 + (cur.y - prev.y) ** 2);
    }
    if (distSinceLast >= spacing) {
      const chunkIdx = chunkOf[i]; const chunk = chunkIdx !== undefined ? chunks[chunkIdx] : undefined;
      if (!chunk) continue;
      const pt = pts[i];
      if (!pt) continue;
      p.fill(chunk.color);
      p.circle(pt.x, pt.y, curve.width);
      distSinceLast = 0;
    }
  }
}

// ─── Composition ──────────────────────────────────────────────────────────────

function applyTexture(
  p: p5,
  texture: TextureType,
  runtime: MaterialRuntime,
): void {
  p.loadPixels();
  const d = p.pixelDensity();
  const source: RgbaBuffer = {
    width: p.width * d,
    height: p.height * d,
    data: new Uint8ClampedArray(p.pixels),
  };

  const presetName = TEXTURE_MATERIAL_PRESETS[texture];
  const transform = TEXTURE_TRANSFORMS[texture];
  const output = transform
    ? applyMaterialTransform(source, transform, runtime)
    : applyMaterialPreset(source, materialPreset(presetName ?? 'paperGrain', 1), runtime);

  p.loadPixels();
  const total = Math.min(p.pixels.length, output.data.length);
  for (let i = 0; i < total; i++) p.pixels[i] = output.data[i] ?? 0;
  p.updatePixels();
}

// ─── SVG export ───────────────────────────────────────────────────────────────

function svgPolygonPoints(topEdge: Point[], bottomEdge: Point[], s: number, e: number): string {
  const pts: string[] = [];
  for (let i = s; i <= e; i++) pts.push(`${(topEdge[i]?.x ?? 0).toFixed(2)},${(topEdge[i]?.y ?? 0).toFixed(2)}`);
  for (let i = e; i >= s; i--) pts.push(`${(bottomEdge[i]?.x ?? 0).toFixed(2)},${(bottomEdge[i]?.y ?? 0).toFixed(2)}`);
  return pts.join(' ');
}

function svgExportSuperBlocks(
  parts: string[],
  curve: FidenzaCurve,
  config: FidenzaRenderConfig,
  noiseFn: NoiseFn2D,
): void {
  const { topEdge, bottomEdge } = computeEdges(curve, config.boilAmount, noiseFn);
  const chunks = buildRenderChunks(curve);
  const strokeAttr = config.edgeStrokeWeight > 0
    ? ` stroke="rgba(0,0,0,${(config.edgeStrokeOpacity / 100).toFixed(2)})" stroke-width="${config.edgeStrokeWeight}"`
    : '';
  if (chunks.length === 0) {
    parts.push(`<polygon points="${svgPolygonPoints(topEdge, bottomEdge, 0, topEdge.length - 1)}" fill="#1e1e1e"${strokeAttr}/>`);
    return;
  }
  for (const chunk of chunks) {
    parts.push(`<polygon points="${svgPolygonPoints(topEdge, bottomEdge, chunk.startIdx, chunk.endIdx)}" fill="${chunk.color}"${strokeAttr}/>`);
  }
}

function svgExportOutline(
  parts: string[],
  curve: FidenzaCurve,
  config: FidenzaRenderConfig,
  noiseFn: NoiseFn2D,
): void {
  const { topEdge, bottomEdge } = computeEdges(curve, config.boilAmount, noiseFn);
  const chunks = buildRenderChunks(curve);
  const sw = Math.max(1, curve.width * 0.04).toFixed(2);
  if (chunks.length === 0) {
    parts.push(`<polygon points="${svgPolygonPoints(topEdge, bottomEdge, 0, topEdge.length - 1)}" fill="none" stroke="#1e1e1e" stroke-width="${sw}"/>`);
    return;
  }
  for (const chunk of chunks) {
    parts.push(`<polygon points="${svgPolygonPoints(topEdge, bottomEdge, chunk.startIdx, chunk.endIdx)}" fill="none" stroke="${chunk.color}" stroke-width="${sw}"/>`);
  }
}

function svgExportStrands(
  parts: string[],
  curve: FidenzaCurve,
  config: FidenzaRenderConfig,
  noiseFn: (x: number, y: number, z: number) => number,
): void {
  const pts = smoothedPoints(curve.points);
  const normals = computeNormals(pts);
  const halfW = curve.width / 2;
  const numStrokes = Math.max(3, Math.floor(curve.width * config.brushDensity));
  const chunks = buildRenderChunks(curve);
  if (chunks.length === 0) return;
  for (const chunk of chunks) {
    for (let s = 0; s < numStrokes; s++) {
      const t = (s / (numStrokes - 1)) * 2 - 1;
      const offset = t * halfW;
      const pathPts: string[] = [];
      for (let i = chunk.startIdx; i <= chunk.endIdx; i++) {
        const pt = pts[i];
      if (!pt) continue; const nm = normals[i];
        if (!nm) continue;
        const noiseVal = (noiseFn(i * 0.08, s * 0.3, curve.id * 5.7) - 0.5) * config.brushNoise;
        pathPts.push(`${(pt.x + nm.x * (offset + noiseVal)).toFixed(2)},${(pt.y + nm.y * (offset + noiseVal)).toFixed(2)}`);
      }
      parts.push(`<polyline points="${pathPts.join(' ')}" fill="none" stroke="${chunk.color}" stroke-opacity="${(config.brushOpacity / 100).toFixed(2)}" stroke-width="1"/>`);
    }
  }
}

function svgExportBrush(
  parts: string[],
  curve: FidenzaCurve,
  config: FidenzaRenderConfig,
  noiseFn: NoiseFn2D,
  brushSeedFn: BrushSeedFn,
): void {
  const { topEdge, bottomEdge } = computeEdges(curve, config.boilAmount, noiseFn);
  const chunks = buildRenderChunks(curve);
  if (chunks.length === 0) return;
  const brushColor = chunks[0]?.color ?? '#000000';
  const noiseFrequency = Math.max(0.25, config.brushNoise / 4);
  for (const chunk of chunks) {
    const strokeSeed = brushSeedFn(`${curve.id}.${chunk.startIdx}.${chunk.endIdx}`);
    const topSegment = topEdge.slice(chunk.startIdx, chunk.endIdx + 1);
    const bottomSegment = bottomEdge.slice(chunk.startIdx, chunk.endIdx + 1);
    const topLen = polylineLength(topSegment);
    const botLen = polylineLength(bottomSegment);
    const lineSpecs = createSoftShapeLineSpecs({
      halfWidth: curve.width / 2,
      curveLength: topLen,
      canvasWidth: config.stepLength * 200,
      density: config.brushDensity,
      spanJitter: config.brushSpanJitter,
      seed: strokeSeed,
    });
    const noiseOff = deterministicUnit(strokeSeed + 1001) * 10000;
    for (const spec of lineSpecs) {
      const pathPts = buildSoftShapePolylinePoints(
        spec, topSegment, bottomSegment, topLen, botLen,
        noiseOff, config.brushBoil, noiseFrequency, config.stepLength * 200, noiseFn,
      );
      if (pathPts.length < 3) continue;
      parts.push(`<polyline points="${pathPts.map((pt) => `${pt.x.toFixed(2)},${pt.y.toFixed(2)}`).join(' ')}" fill="none" stroke="${brushColor}" stroke-opacity="${(config.brushOpacity / 100).toFixed(2)}" stroke-width="1"/>`);
    }
  }
}

/** Dispatches SVG export by render mode; absent key falls through to superBlocks. */
const SVG_CURVE_EXPORTERS: Partial<Record<
  FidenzaRenderMode,
  (parts: string[], curve: FidenzaCurve, config: FidenzaRenderConfig, noiseFn: NoiseFn2D, brushSeedFn: BrushSeedFn) => void
>> = {
  outline: (parts, curve, config, noiseFn) => svgExportOutline(parts, curve, config, noiseFn),
  strands: (parts, curve, config, noiseFn) =>
    svgExportStrands(parts, curve, config, (x, y, z) => noiseFn(x + y * 0.01 + (z ?? 0) * 0.001, y)),
  brush: svgExportBrush,
};

function downloadSvg(svg: string, filename: string, doc: Document): void {
  const blob = new Blob([svg], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  const a = doc.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Loading canvas colour resolution ────────────────────────────────────────

function resolveLoadingColors(params: Readonly<FidenzaParams>): { background: string; textColor: string } {
  try {
    const key = params.appearance.paletteKey;
    // luxeDerived needs RNG — use the 'luxe' named palette as a proxy for its look.
    const palette = key === 'luxeDerived' ? getFidenzaPalette('luxe') : getFidenzaPalette(key);
    const bgHsl = palette.pickBackground(params.shape.scalePreset ?? 'medium', () => 0.5);
    const background = hslToCss(bgHsl);
    const textColor = pickHighContrastColor(background, []);
    return { background, textColor };
  } catch {
    return { background: '#1c1c1c', textColor: '#ffffff' };
  }
}

function createDisplayedExportCanvas(sourceCanvas: HTMLCanvasElement, background: string): HTMLCanvasElement {
  const exportCanvas = sourceCanvas.ownerDocument.createElement('canvas');
  exportCanvas.width = sourceCanvas.width;
  exportCanvas.height = sourceCanvas.height;
  const ctx = exportCanvas.getContext('2d');
  if (!ctx) return sourceCanvas;
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
  ctx.drawImage(sourceCanvas, 0, 0);
  return exportCanvas;
}

// ─── Entry point ──────────────────────────────────────────────────────────────

export function createSketch(
  container: HTMLElement,
  params: Readonly<FidenzaParams>,
): SketchInstance {
  const { background, textColor } = resolveLoadingColors(params);
  const { canvas: loadingCanvas, setPhase, finalizeWith, stop } = createLoadingCanvas(
    container.ownerDocument,
    params.shape.canvasWidth,
    params.shape.canvasHeight,
    background,
    textColor,
  );
  container.replaceChildren(loadingCanvas);
  setPhase('Initializing');

  let p5Instance: p5 | null = null;
  let finalCanvas: HTMLCanvasElement | null = null;
  let finalScene: FidenzaScene | null = null;
  const workerCtor = container.ownerDocument.defaultView?.Worker;
  let worker: Worker | null = workerCtor
    ? new workerCtor(new URL('./render-worker.ts', import.meta.url), { type: 'module' })
    : null;

  const ready = new Promise<void>((resolve, reject) => {
    if (!worker) { reject(new Error('Worker not available')); return; }

    worker.onmessage = (event: MessageEvent<FidenzaWorkerResponse>) => {
      const msg = event.data;

      if (msg.type === 'progress') {
        setPhase(msg.phase);
        return;
      }

      if (msg.type === 'error') {
        stop();
        worker?.terminate(); worker = null;
        reject(new Error(msg.error));
        return;
      }

      worker?.terminate(); worker = null;
      finalizeWith('Final rendering');
      finalScene = msg.scene;

      requestAnimationFrame(() => {
        setTimeout(() => {
          if (!finalScene) { resolve(); return; }
          const scene = finalScene;
          const shapeRoot = createRandomRoot(params.shape.seed, { algorithm: 'fidenza.shape' });
          const renderingRoot = createRandomRoot(params.rendering.seed, { algorithm: 'fidenza.rendering' });
          const brushSeedFn: BrushSeedFn = (label) =>
            renderingRoot.seedFor(`${FIDENZA_RANDOM_STREAMS.brush}.${label}`);

          const sketch = (p: p5): void => {
            p.setup = (): void => {
              const created = p.createCanvas(scene.canvasWidth, scene.canvasHeight);
              finalCanvas = (created as unknown as { elt?: HTMLCanvasElement }).elt ?? null;

              // Seed p5 Perlin noise for boil/brush rendering effects.
              p.noiseSeed(shapeRoot.seedFor(FIDENZA_RANDOM_STREAMS.fieldNoise));
              p.noLoop();

              const noiseFn2D: NoiseFn2D = (x, y) => p.noise(x, y);
              const noiseFn3D = (x: number, y: number, z: number) => p.noise(x, y, z);
              const config = scene.renderConfig;
              const textureRuntime: MaterialRuntime = {
                rng: renderingRoot.stream(FIDENZA_RANDOM_STREAMS.texture),
              };

              const CURVE_RENDERERS: Record<FidenzaRenderMode, (curve: FidenzaCurve) => void> = {
                solid:     (c: FidenzaCurve) => renderFilledSegments(p, c, config, noiseFn2D),
                outline:   (c: FidenzaCurve) => renderOutline(p, c, config, noiseFn2D),
                brush:     (c: FidenzaCurve) => renderBrush(p, c, config, noiseFn2D, brushSeedFn),
                strands:   (c: FidenzaCurve) => renderStrands(p, c, config, noiseFn3D),
                dots:      (c: FidenzaCurve) => renderDots(p, c),
                flowField: () => {},
              };

              p.background(scene.background);
              for (const curve of scene.curves) {
                if (curve.points.length < 2) continue;
                CURVE_RENDERERS[config.renderMode](curve);
              }

              // Border
              if (config.borderWidth > 0) {
                const bw = config.borderWidth;
                p.noStroke(); p.fill(scene.background);
                p.rect(0, 0, scene.canvasWidth, bw);
                p.rect(0, scene.canvasHeight - bw, scene.canvasWidth, bw);
                p.rect(0, 0, bw, scene.canvasHeight);
                p.rect(scene.canvasWidth - bw, 0, bw, scene.canvasHeight);
              }

              if (config.texture !== 'none') {
                applyTexture(p, config.texture, textureRuntime);
              }

              created.parent(container);
              loadingCanvas.remove();
              resolve();
            };
          };
          p5Instance = new p5(sketch);
        }, 0);
      });
    };

    worker.onerror = (event) => {
      stop();
      worker?.terminate(); worker = null;
      reject(event.error instanceof Error ? event.error : new Error(event.message));
    };

    const serialized =
      typeof (params as FidenzaParams).toJSON === 'function'
        ? (params as FidenzaParams).toJSON()
        : JSON.parse(JSON.stringify(params));
    worker.postMessage({ params: serialized });
  });

  return {
    ready,
    destroy(): void {
      stop();
      worker?.terminate(); worker = null;
      p5Instance?.remove(); p5Instance = null;
      finalCanvas = null; finalScene = null;
    },
    exportSvg(): void {
      const scene = finalScene;
      if (!scene) return;
      const renderingRoot = createRandomRoot(params.rendering.seed, { algorithm: 'fidenza.rendering' });
      const noiseFn2D: NoiseFn2D = deterministicUnit; // static approximation for SVG
      const brushSeedFn: BrushSeedFn = (label) =>
        renderingRoot.seedFor(`${FIDENZA_RANDOM_STREAMS.brush}.${label}`);
      const config = scene.renderConfig;
      const parts: string[] = [
        `<svg xmlns="http://www.w3.org/2000/svg" width="${scene.canvasWidth}" height="${scene.canvasHeight}" viewBox="0 0 ${scene.canvasWidth} ${scene.canvasHeight}">`,
        `<rect width="${scene.canvasWidth}" height="${scene.canvasHeight}" fill="${scene.background}"/>`,
      ];
      for (const curve of scene.curves) {
        if (curve.points.length < 2) continue;
        const exporter = SVG_CURVE_EXPORTERS[config.renderMode];
        if (exporter) {
          exporter(parts, curve, config, noiseFn2D, brushSeedFn);
        } else {
          svgExportSuperBlocks(parts, curve, config, noiseFn2D);
        }
      }
      if (config.borderWidth > 0) {
        const bw = config.borderWidth;
        const bg = scene.background;
        const w = scene.canvasWidth; const h = scene.canvasHeight;
        parts.push(`<rect x="0" y="0" width="${w}" height="${bw}" fill="${bg}"/>`);
        parts.push(`<rect x="0" y="${h - bw}" width="${w}" height="${bw}" fill="${bg}"/>`);
        parts.push(`<rect x="0" y="0" width="${bw}" height="${h}" fill="${bg}"/>`);
        parts.push(`<rect x="${w - bw}" y="0" width="${bw}" height="${h}" fill="${bg}"/>`);
      }
      parts.push('</svg>');
      downloadSvg(parts.join('\n'), `fidenza-${params.shape.seed}.svg`, container.ownerDocument);
    },
    exportPng(): HTMLCanvasElement | null {
      if (!finalCanvas || !finalScene) return null;
      return createDisplayedExportCanvas(finalCanvas, finalScene.background);
    },
  };
}

// Re-export scene helpers that external consumers previously imported from engine.ts.
export {
  skewedRandomWith,
  curveSafeInset,
  curveSafeBounds,
  createSoftShapeLineSpecs,
  captureColorSamples,
  resolveColorFromSamples,
} from './scene.ts';
export type { SoftShapeLineSpec } from './scene.ts';
