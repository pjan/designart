import { createRandomRoot, type RandomStream } from '$lib/random';
import { interpolateHex, normalizeHex, type HexColor } from '$lib/color';
import type { MonumentParams } from './params.ts';
import { MONUMENT_RANDOM_STREAMS } from './random-streams.ts';
import {
  generateTributePalette,
  paintColor,
  hsbToHex,
  tributeByTitle,
  type HsbColor,
} from './palettes.ts';

export interface GridRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface GridLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface PaintedRect extends GridRect {
  paletteIndex: number;
  fill: string;
}

export interface MaterialLine extends GridLine {
  strokeWidth: number;
  color: string;
  alpha: number;
}

export interface MaterialDot {
  x: number;
  y: number;
  rx: number;
  ry: number;
  color: string;
  alpha: number;
}

export interface PaintStroke extends GridLine {
  strokeWidth: number;
  color: string;
  alpha: number;
}

export interface MonumentSceneSignatures {
  geometrySignature: string;
  paintPlacementSignature: string;
  paletteSignature: string;
  outlineSignature: string;
  materialSignature: string;
  exportSignature: string;
}

export interface MonumentScene {
  version: 1;
  grid: { width: 24; height: 18; margin: number; extension: number };
  canvas: { width: number; height: number; pixelDensity: number; backgroundHex: string };
  tribute: { id: number; title: string; rawHsb: HsbColor[]; paintHex: string[] };
  traits: {
    orientation: 'vertical' | 'horizontal';
    construction: string;
    process: string;
    colorPlacement: string;
    outline: string;
    surface: string;
    normalizedNotes: string[];
  };
  structure: {
    orientation: 'vertical' | 'horizontal';
    baseRect: GridRect;
    sourceRectangles: GridRect[];
    pencilRectangles: GridRect[];
    outlineRectangles: GridRect[];
    skippedRectangles: GridRect[];
    endcapIndices: number[];
    subdivisionGroups: number[][];
    rotated180: boolean;
  };
  paint: PaintedRect[];
  pencilLines: GridLine[];
  outlineLines: GridLine[];
  material: {
    pencilStrokes: MaterialLine[];
    pencilDots: MaterialDot[];
    paintStrokes: PaintStroke[];
    outlineStrokes: MaterialLine[];
    outlineDots: MaterialDot[];
  };
  signatures: MonumentSceneSignatures;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function rectArea(rect: GridRect): number {
  return rect.width * rect.height;
}

function cloneRect(rect: GridRect): GridRect {
  return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
}

function rectKey(rect: GridRect): string {
  return `${rect.x}:${rect.y}:${rect.width}:${rect.height}`;
}

function round(value: number, decimals = 4): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function roundRect(rect: GridRect): GridRect {
  return {
    x: round(rect.x),
    y: round(rect.y),
    width: round(rect.width),
    height: round(rect.height),
  };
}

function roundLine(line: GridLine): GridLine {
  return {
    x1: round(line.x1),
    y1: round(line.y1),
    x2: round(line.x2),
    y2: round(line.y2),
  };
}

function safeHex(value: string, fallback: HexColor): HexColor {
  return normalizeHex(value) ?? fallback;
}

function signature(value: unknown): string {
  return JSON.stringify(value);
}

export function convertToLines(rectangles: readonly GridRect[]): GridLine[] {
  const horizontal = new Map<number, Array<[number, number]>>();
  const vertical = new Map<number, Array<[number, number]>>();
  for (const rect of rectangles) {
    const x1 = rect.x;
    const x2 = rect.x + rect.width;
    const y1 = rect.y;
    const y2 = rect.y + rect.height;
    horizontal.set(y1, [...(horizontal.get(y1) ?? []), [x1, x2]]);
    horizontal.set(y2, [...(horizontal.get(y2) ?? []), [x1, x2]]);
    vertical.set(x1, [...(vertical.get(x1) ?? []), [y1, y2]]);
    vertical.set(x2, [...(vertical.get(x2) ?? []), [y1, y2]]);
  }

  function mergeSegments(segments: Array<[number, number]>): Array<[number, number]> {
    const sorted = [...segments].sort((a, b) => a[0] - b[0]);
    const merged: Array<[number, number]> = [];
    for (const segment of sorted) {
      const last = merged[merged.length - 1];
      if (last && segment[0] <= last[1]) {
        last[1] = Math.max(last[1], segment[1]);
      } else {
        merged.push([...segment]);
      }
    }
    return merged;
  }

  const lines: GridLine[] = [];
  for (const [y, segments] of [...horizontal.entries()].sort((a, b) => a[0] - b[0])) {
    for (const [x1, x2] of mergeSegments(segments)) lines.push({ x1, y1: y, x2, y2: y });
  }
  for (const [x, segments] of [...vertical.entries()].sort((a, b) => a[0] - b[0])) {
    for (const [y1, y2] of mergeSegments(segments)) lines.push({ x1: x, y1, x2: x, y2 });
  }
  return lines.map(roundLine);
}

function processEndcaps(
  rectangles: readonly GridRect[],
  orientation: 'vertical' | 'horizontal',
  doublecap: boolean,
  capSize: number,
  beginning: boolean,
): { rectangles: GridRect[]; endcapIndices: number[] } {
  if (rectangles.length === 0) return { rectangles: [], endcapIndices: [] };
  const groups: number[][] = [];
  let current = [0];
  for (let index = 1; index < rectangles.length; index += 1) {
    const prev = rectangles[index - 1];
    const rect = rectangles[index];
    if (!prev || !rect) continue;
    const adjacent = orientation === 'horizontal'
      ? rect.y === prev.y + prev.height
      : rect.x === prev.x + prev.width;
    if (adjacent) current.push(index);
    else {
      groups.push(current);
      current = [index];
    }
  }
  groups.push(current);

  const out: GridRect[] = [];
  const endcapIndices: number[] = [];
  for (const group of groups) {
    const rects = group.map((index) => rectangles[index]).filter((rect): rect is GridRect => Boolean(rect));
    const minX = Math.min(...rects.map((rect) => rect.x));
    const minY = Math.min(...rects.map((rect) => rect.y));
    const maxX = Math.max(...rects.map((rect) => rect.x + rect.width));
    const maxY = Math.max(...rects.map((rect) => rect.y + rect.height));
    const span = orientation === 'horizontal' ? maxX - minX : maxY - minY;
    const safeCap = clamp(capSize, 0.25, Math.max(0.25, span / (doublecap ? 3 : 2)));

    if (doublecap || beginning) {
      const cap = orientation === 'horizontal'
        ? { x: minX, y: minY, width: safeCap, height: maxY - minY }
        : { x: minX, y: minY, width: maxX - minX, height: safeCap };
      endcapIndices.push(out.length);
      out.push(roundRect(cap));
    }

    for (const rect of rects) {
      const inner = cloneRect(rect);
      if (orientation === 'horizontal') {
        if (doublecap) {
          inner.x += safeCap;
          inner.width -= safeCap * 2;
        } else if (beginning) {
          inner.x += safeCap;
          inner.width -= safeCap;
        } else {
          inner.width -= safeCap;
        }
      } else if (doublecap) {
        inner.y += safeCap;
        inner.height -= safeCap * 2;
      } else if (beginning) {
        inner.y += safeCap;
        inner.height -= safeCap;
      } else {
        inner.height -= safeCap;
      }
      out.push(roundRect({
        ...inner,
        width: Math.max(0.25, inner.width),
        height: Math.max(0.25, inner.height),
      }));
    }

    if (doublecap || !beginning) {
      const cap = orientation === 'horizontal'
        ? { x: maxX - safeCap, y: minY, width: safeCap, height: maxY - minY }
        : { x: minX, y: maxY - safeCap, width: maxX - minX, height: safeCap };
      endcapIndices.push(out.length);
      out.push(roundRect(cap));
    }
  }

  return { rectangles: out, endcapIndices };
}

function buildSourceRectangles(
  orientation: 'vertical' | 'horizontal',
  count: number,
  thickness: number,
  margin: number,
): { baseRect: GridRect; rectangles: GridRect[] } {
  const aw = 24 - margin * 2;
  const ah = 18 - margin * 2;
  const safeCount = Math.max(1, Math.floor(count));
  const rects: GridRect[] = [];
  let baseRect: GridRect;
  if (orientation === 'horizontal') {
    const height = Math.min(thickness, Math.floor(ah / safeCount) || 1);
    const y = margin + (ah - safeCount * height) / 2;
    baseRect = { x: margin, y, width: aw, height };
    for (let index = 0; index < safeCount; index += 1) {
      rects.push(roundRect({ x: margin, y: y + index * height, width: aw, height }));
    }
  } else {
    const width = Math.min(thickness, Math.floor(aw / safeCount) || 1);
    const x = margin + (aw - safeCount * width) / 2;
    baseRect = { x, y: margin, width, height: ah };
    for (let index = 0; index < safeCount; index += 1) {
      rects.push(roundRect({ x: x + index * width, y: margin, width, height: ah }));
    }
  }
  return { baseRect: roundRect(baseRect), rectangles: rects };
}

function applyConstruction(
  source: readonly GridRect[],
  orientation: 'vertical' | 'horizontal',
  construction: string,
  rng: RandomStream,
): { pencil: GridRect[]; outline: GridRect[]; skipped: GridRect[]; skippedIndices: number[] } {
  const pencil = source.map(cloneRect);
  const outline = source.map(cloneRect);
  const skipped: GridRect[] = [];
  const skippedIndices: number[] = [];
  if (construction === 'Merged' && outline.length > 6) {
    const mergeCount = rng.int(2, Math.max(2, outline.length - 4));
    const start = rng.int(0, outline.length - mergeCount);
    const merged = outline.slice(start, start + mergeCount);
    const minX = Math.min(...merged.map((rect) => rect.x));
    const minY = Math.min(...merged.map((rect) => rect.y));
    const maxX = Math.max(...merged.map((rect) => rect.x + rect.width));
    const maxY = Math.max(...merged.map((rect) => rect.y + rect.height));
    const mergedRect = roundRect({ x: minX, y: minY, width: maxX - minX, height: maxY - minY });
    pencil.splice(start, mergeCount, cloneRect(mergedRect));
    outline.splice(start, mergeCount, mergedRect);
  } else if (construction === 'Alternating' && outline.length >= 7 && outline.length % 2 === 1) {
    for (let index = 1; index < outline.length; index += 2) {
      skippedIndices.push(index);
      const removed = outline[index];
      if (removed) skipped.push(cloneRect(removed));
    }
    for (let index = [...skippedIndices].sort((a, b) => b - a)[0] ?? -1; index > 0; index -= 2) {
      outline.splice(index, 1);
    }
  } else if (construction === 'Gapped' && outline.length > 4) {
    const candidateIndices = Array.from({ length: outline.length - 2 }, (_, index) => index + 1);
    const removedIndices: number[] = [];
    let candidates = candidateIndices;
    const removeCount = rng.int(1, Math.min(3, outline.length - 4));
    for (let index = 0; index < removeCount && candidates.length > 0; index += 1) {
      const pick = rng.choice(candidates);
      removedIndices.push(pick);
      candidates = candidates.filter((candidate) => Math.abs(candidate - pick) > 1);
    }
    skippedIndices.push(...removedIndices.sort((a, b) => a - b));
    for (const index of [...skippedIndices].sort((a, b) => b - a)) {
      const rect = outline.splice(index, 1)[0];
      if (rect) skipped.unshift(rect);
    }
  } else if (construction === 'Symmetric' && outline.length > 5) {
    let removeCount = 0;
    if (Math.floor((outline.length - 4) / 2) > 0) {
      removeCount = rng.int(1, Math.floor((outline.length - 4) / 2));
    }
    let candidates = Array.from({ length: Math.max(0, Math.floor((outline.length - 1) / 2) - 1) }, (_, index) => index + 1);
    const chosen: number[] = [];
    for (let index = 0; index < removeCount && candidates.length > 0; index += 1) {
      const pick = rng.choice(candidates);
      chosen.push(pick);
      candidates = candidates.filter((candidate) => candidate !== pick && candidate !== pick - 1 && candidate !== pick + 1);
    }
    for (const index of chosen) {
      skippedIndices.push(index);
      const mirror = outline.length - 1 - index;
      if (mirror !== index && mirror >= 0 && mirror < outline.length) skippedIndices.push(mirror);
    }
    skippedIndices.sort((a, b) => a - b);
    for (const index of [...skippedIndices].sort((a, b) => b - a)) {
      const rect = outline.splice(index, 1)[0];
      if (rect) skipped.unshift(rect);
    }
  }

  return {
    pencil: pencil.map(roundRect),
    outline: outline.map(roundRect),
    skipped: skipped.map(roundRect),
    skippedIndices,
  };
}

function applyProcess(
  pencil: readonly GridRect[],
  outline: readonly GridRect[],
  orientation: 'vertical' | 'horizontal',
  mode: string,
  params: MonumentParams,
  rng: RandomStream,
  skippedIndices: readonly number[] = [],
): {
  pencil: GridRect[];
  outline: GridRect[];
  endcapIndices: number[];
  subdivisionGroups: number[][];
  notes: string[];
} {
  if (mode === 'Plain' && outline.length >= 5) {
    return { pencil: pencil.map(cloneRect), outline: outline.map(cloneRect), endcapIndices: [], subdivisionGroups: [], notes: [] };
  }
  if (mode === 'Subdivision' && outline.length > 0) {
    const splitAxis = orientation === 'horizontal' ? 'width' : 'height';
    const candidates = outline
      .map((rect, index) => ({ rect, index }))
      .filter(({ rect }) => Math.floor(rect[splitAxis]) >= 2);
    if (candidates.length > 0) {
      const selected = rng.choice(candidates);
      const basis = selected.rect[splitAxis];
      const divisors: number[] = [];
      for (let divisor = 2; divisor <= basis; divisor += 1) {
        if (basis % divisor === 0) divisors.push(divisor);
      }
      if (divisors.length === 0) {
        return { pencil: pencil.map(cloneRect), outline: outline.map(cloneRect), endcapIndices: [], subdivisionGroups: [], notes: [] };
      }
      const pieces = rng.choice(divisors);
      const size = selected.rect[splitAxis] / pieces;
      const replacement: GridRect[] = [];
      for (let index = 0; index < pieces; index += 1) {
        replacement.push(roundRect(
          orientation === 'horizontal'
            ? { x: selected.rect.x + index * size, y: selected.rect.y, width: size, height: selected.rect.height }
            : { x: selected.rect.x, y: selected.rect.y + index * size, width: selected.rect.width, height: size },
        ));
      }
      const nextOutline = outline.map(cloneRect);
      nextOutline.splice(selected.index, 1, ...replacement);
      const nextPencil = pencil.map(cloneRect);
      let pencilIndex = selected.index;
      for (const skippedIndex of skippedIndices) {
        if (selected.index >= skippedIndex) pencilIndex += 1;
      }
      pencilIndex = Math.min(pencilIndex, nextPencil.length - 1);
      nextPencil.splice(pencilIndex, 1, ...replacement.map(cloneRect));
      return {
        pencil: nextPencil,
        outline: nextOutline,
        endcapIndices: [],
        subdivisionGroups: [replacement.map((_, index) => selected.index + index)],
        notes: [],
      };
    }
    const fallback = processEndcaps(
      outline,
      orientation,
      params.process.doublecap,
      params.process.capSize,
      rng.bool(0.5),
    );
    const pencilFallback = processEndcaps(
      pencil,
      orientation,
      params.process.doublecap,
      params.process.capSize,
      rng.bool(0.5),
    );
    return {
      pencil: pencilFallback.rectangles,
      outline: fallback.rectangles,
      endcapIndices: fallback.endcapIndices,
      subdivisionGroups: [],
      notes: ['Subdivision normalized to Endcaps'],
    };
  }
  const beginning = rng.bool(0.5);
  const processedOutline = processEndcaps(
    outline,
    orientation,
    params.process.doublecap,
    params.process.capSize,
    beginning,
  );
  const processedPencil = processEndcaps(
    pencil,
    orientation,
    params.process.doublecap,
    params.process.capSize,
    beginning,
  );
  return {
    pencil: processedPencil.rectangles,
    outline: processedOutline.rectangles,
    endcapIndices: processedOutline.endcapIndices,
    subdivisionGroups: [],
    notes: [],
  };
}

function extendGuidelines(lines: readonly GridLine[], skipped: readonly GridRect[], orientation: 'vertical' | 'horizontal', extension: number): GridLine[] {
  const all = [...lines.map(roundLine)];
  if (lines.length === 0) return all;
  const minX = Math.min(...lines.flatMap((line) => [line.x1, line.x2]));
  const maxX = Math.max(...lines.flatMap((line) => [line.x1, line.x2]));
  const minY = Math.min(...lines.flatMap((line) => [line.y1, line.y2]));
  const maxY = Math.max(...lines.flatMap((line) => [line.y1, line.y2]));
  for (const rect of skipped) {
    if (orientation === 'horizontal') {
      all.push({ x1: minX, y1: rect.y, x2: maxX, y2: rect.y });
      all.push({ x1: minX, y1: rect.y + rect.height, x2: maxX, y2: rect.y + rect.height });
    } else {
      all.push({ x1: rect.x, y1: minY, x2: rect.x, y2: maxY });
      all.push({ x1: rect.x + rect.width, y1: minY, x2: rect.x + rect.width, y2: maxY });
    }
  }
  const width = maxX - minX;
  const height = maxY - minY;
  return all.map((line) => {
    if (line.y1 === line.y2 && Math.abs(line.x2 - line.x1 - width) < 0.0001) {
      return roundLine({ ...line, x1: line.x1 - extension, x2: line.x2 + extension });
    }
    if (line.x1 === line.x2 && Math.abs(line.y2 - line.y1 - height) < 0.0001) {
      return roundLine({ ...line, y1: line.y1 - extension, y2: line.y2 + extension });
    }
    return roundLine(line);
  });
}

function selectPaintedRects(
  rects: readonly GridRect[],
  palette: readonly string[],
  mode: string,
  threshold: number,
  endcapIndices: readonly number[],
  skippedCount: number,
  doublecap: boolean,
  rng: RandomStream,
): PaintedRect[] {
  const count = Math.min(palette.length, rects.length);
  const paintable = rects
    .map((rect, index) => ({ rect, index }))
    .filter(({ rect, index }) => rectArea(rect) < threshold && !(skippedCount > 0 && doublecap && endcapIndices.includes(index)));
  const selected: Array<{ rect: GridRect; index: number }> = (() => {
    if (mode === 'Scattered') {
      return rng.shuffle(paintable).slice(0, count).sort((a, b) => a.index - b.index);
    }
    if (mode === 'Consecutive' && count > 0 && endcapIndices.length === 0) {
      const start = rng.int(0, Math.max(0, rects.length - (count + 2)));
      const scan = (scanStart: number) => {
        const output: Array<{ rect: GridRect; index: number }> = [];
        let cursor = scanStart;
        while (output.length < count && cursor < rects.length) {
          const rect = rects[cursor];
          if (rect && rectArea(rect) < threshold) output.push({ rect, index: cursor });
          cursor += 1;
        }
        return output;
      };
      const firstPass = scan(start);
      if (firstPass.length >= count || start <= 0) return firstPass;
      return scan(Math.max(0, start - count + firstPass.length));
    }
    return [...paintable].sort((a, b) => rectArea(a.rect) - rectArea(b.rect)).slice(0, count);
  })();
  return selected.map(({ rect }, index) => ({
    ...cloneRect(rect),
    paletteIndex: index,
    fill: palette[index % palette.length] ?? '#111111',
  }));
}

function selectOutlineRects(
  outline: readonly GridRect[],
  painted: readonly PaintedRect[],
  mode: string,
  endcapIndices: readonly number[],
  subdivisionGroups: readonly number[][],
): GridRect[] {
  if (mode === 'Full') return outline.map(cloneRect);
  const paintedKeys = new Set(painted.map(rectKey));
  if (endcapIndices.length > 0) {
    const paintedEndcap = outline.some((rect, index) => endcapIndices.includes(index) && paintedKeys.has(rectKey(rect)));
    const paintedNonEndcap = outline.some((rect, index) => !endcapIndices.includes(index) && paintedKeys.has(rectKey(rect)));
    if (paintedEndcap && paintedNonEndcap) return outline.map(cloneRect);
    if (paintedEndcap) return outline.filter((_, index) => endcapIndices.includes(index)).map(cloneRect);
    if (paintedNonEndcap) return outline.filter((_, index) => !endcapIndices.includes(index)).map(cloneRect);
  }
  if (subdivisionGroups.length > 0) {
    const extras: GridRect[] = [];
    for (const group of subdivisionGroups) {
      const groupRects = group.map((index) => outline[index]).filter((rect): rect is GridRect => Boolean(rect));
      if (groupRects.some((rect) => paintedKeys.has(rectKey(rect)))) {
        extras.push(...groupRects.filter((rect) => !paintedKeys.has(rectKey(rect))));
      }
    }
    return [...painted.map((rect) => ({ x: rect.x, y: rect.y, width: rect.width, height: rect.height })), ...extras];
  }
  return painted.map((rect) => ({ x: rect.x, y: rect.y, width: rect.width, height: rect.height }));
}

function materialLine(
  line: GridLine,
  color: string,
  options: { minWidth: number; maxWidth: number; undershoot: number; overshoot: number; alpha: number },
  rng: RandomStream,
): MaterialLine {
  const horizontal = Math.abs(line.x2 - line.x1) >= Math.abs(line.y2 - line.y1);
  const v = rng.float(-options.undershoot, options.overshoot);
  const out = { ...line };
  if (horizontal) {
    const dir = line.x2 >= line.x1 ? 1 : -1;
    out.x1 -= dir * v;
    out.x2 += dir * v;
  } else {
    const dir = line.y2 >= line.y1 ? 1 : -1;
    out.y1 -= dir * v;
    out.y2 += dir * v;
  }
  return { ...roundLine(out), strokeWidth: rng.float(options.minWidth, options.maxWidth), color, alpha: options.alpha };
}

function lineDots(
  line: MaterialLine,
  color: string,
  options: {
    density: number;
    minDiameter: number;
    maxDiameter: number;
    alphaMin: number;
    alphaMax: number;
    scaleX: number;
    scaleY: number;
  },
  rng: RandomStream,
): MaterialDot[] {
  const dx = line.x2 - line.x1;
  const dy = line.y2 - line.y1;
  const length = Math.hypot(dx, dy);
  if (length <= 0) return [];
  const pixelLength = Math.hypot(dx * options.scaleX, dy * options.scaleY);
  const count = Math.max(0, Math.floor(pixelLength * options.density));
  const nx = -dy / length;
  const ny = dx / length;
  return Array.from({ length: count }, () => {
    const t = rng.next();
    const side = rng.choice([-1, 1]);
    const offset = side * (line.strokeWidth * 0.2 + rng.float(0, line.strokeWidth * 0.4));
    const rx = rng.float(options.minDiameter, options.maxDiameter) / 2;
    const ry = rng.float(options.minDiameter, options.maxDiameter) / 2;
    return {
      x: round(line.x1 + dx * t + nx * offset),
      y: round(line.y1 + dy * t + ny * offset),
      rx: round(rx),
      ry: round(ry),
      color,
      alpha: round(rng.float(options.alphaMin, options.alphaMax), 3),
    };
  });
}

function paintStrokes(rect: PaintedRect, paperHex: string, count: number, rng: RandomStream): PaintStroke[] {
  const strokes: PaintStroke[] = [];
  const safeCount = Math.max(0, Math.floor(count));
  const fillHex = safeHex(rect.fill, '#000000');
  const paper = safeHex(paperHex, '#f8f6f0');
  for (let index = 0; index < safeCount; index += 1) {
    const horizontalWidth = rng.float(0.0125, 0.0875);
    const y = rect.y + rng.float(horizontalWidth, Math.max(horizontalWidth, rect.height - horizontalWidth));
    const x1 = rect.x + rng.float(horizontalWidth, Math.max(horizontalWidth, rect.width - horizontalWidth));
    const x2 = rect.x + rng.float(
      Math.min(rect.width - horizontalWidth, x1 - rect.x + horizontalWidth),
      Math.max(x1 - rect.x + horizontalWidth, rect.width - horizontalWidth),
    );
    strokes.push({
      x1: round(x1),
      y1: round(y),
      x2: round(x2),
      y2: round(y),
      strokeWidth: round(horizontalWidth),
      color: rng.bool(0.5)
        ? interpolateHex(fillHex, paper, rng.float(0, 0.008), { space: 'lab' })
        : interpolateHex(fillHex, '#000000', rng.float(0, 0.007), { space: 'srgb' }),
      alpha: 1,
    });

    const verticalWidth = rng.float(0.0125, 0.0875);
    const x = rect.x + rng.float(verticalWidth, Math.max(verticalWidth, rect.width - verticalWidth));
    const y1 = rect.y + rng.float(verticalWidth, Math.max(verticalWidth, rect.height - verticalWidth));
    const y2 = rect.y + rng.float(
      Math.min(rect.height - verticalWidth, y1 - rect.y + verticalWidth),
      Math.max(y1 - rect.y + verticalWidth, rect.height - verticalWidth),
    );
    strokes.push({
      x1: round(x),
      y1: round(y1),
      x2: round(x),
      y2: round(y2),
      strokeWidth: round(verticalWidth),
      color: rng.bool(0.5)
        ? interpolateHex(fillHex, paper, rng.float(0, 0.008), { space: 'lab' })
        : interpolateHex(fillHex, '#000000', rng.float(0, 0.007), { space: 'srgb' }),
      alpha: 1,
    });
  }
  return strokes;
}

function assertFiniteScene(scene: MonumentScene): void {
  const values: number[] = [];
  for (const rect of [...scene.structure.sourceRectangles, ...scene.structure.pencilRectangles, ...scene.structure.outlineRectangles, ...scene.paint]) {
    values.push(rect.x, rect.y, rect.width, rect.height);
  }
  for (const line of [...scene.pencilLines, ...scene.outlineLines]) values.push(line.x1, line.y1, line.x2, line.y2);
  for (const dot of [...scene.material.pencilDots, ...scene.material.outlineDots]) values.push(dot.x, dot.y, dot.rx, dot.ry);
  for (const value of values) {
    if (!Number.isFinite(value)) throw new Error('Monument scene contains non-finite geometry');
  }
}

export function generateMonumentScene(params: Readonly<MonumentParams>): MonumentScene {
  const orientation = params.structure.orientation === 'Horizontal' ? 'horizontal' : 'vertical';
  const normalizedNotes: string[] = [];
  const structureRoot = createRandomRoot(params.structure.seed, { algorithm: 'monument.structure' });
  const processRoot = createRandomRoot(params.process.seed, { algorithm: 'monument.process' });
  const paletteRoot = createRandomRoot(params.palette.seed, { algorithm: 'monument.palette' });
  const placementRoot = createRandomRoot(params.colorPlacement.seed, { algorithm: 'monument.colorPlacement' });
  const materialRoot = createRandomRoot(params.surface.seed, { algorithm: 'monument.material' });
  const margin = 2 + params.structure.extension;
  const { baseRect, rectangles: sourceRectangles } = buildSourceRectangles(
    orientation,
    params.structure.rectangleCount,
    params.structure.thickness,
    margin,
  );
  const constructed = applyConstruction(
    sourceRectangles,
    orientation,
    params.structure.construction,
    structureRoot.stream(MONUMENT_RANDOM_STREAMS.structureTransform),
  );
  const processed = applyProcess(
    constructed.pencil,
    constructed.outline,
    orientation,
    params.process.mode,
    params as MonumentParams,
    processRoot.stream(params.process.mode === 'Subdivision' ? MONUMENT_RANDOM_STREAMS.processSubdivision : MONUMENT_RANDOM_STREAMS.processEndcaps),
    constructed.skippedIndices,
  );
  normalizedNotes.push(...processed.notes);

  const tribute = tributeByTitle(params.palette.tributeTitle);
  const paletteStream = paletteRoot.stream(MONUMENT_RANDOM_STREAMS.paletteSequence);
  const rawHsb = generateTributePalette(tribute.title, paletteStream);
  const targetPaletteSize = Math.max(1, Math.floor(params.palette.paletteSize));
  const capReference = generateTributePalette(tribute.title, paletteStream);
  const cappedRaw = rawHsb.slice(0, Math.min(capReference.length, targetPaletteSize));
  const paintHex = cappedRaw.map((color) => hsbToHex(paintColor(color, params.palette.pigmentStrength)));
  const paint = selectPaintedRects(
    processed.outline,
    paintHex,
    params.colorPlacement.mode,
    params.colorPlacement.largeRectAreaThreshold,
    processed.endcapIndices,
    constructed.skipped.length,
    params.process.doublecap,
    placementRoot.stream(MONUMENT_RANDOM_STREAMS.colorPlacementSelection),
  );
  const outlineRects = selectOutlineRects(
    processed.outline,
    paint,
    params.outline.mode,
    processed.endcapIndices,
    processed.subdivisionGroups,
  );
  const pencilLines = extendGuidelines(
    convertToLines(processed.pencil),
    constructed.skipped,
    orientation,
    params.structure.extension,
  );
  const outlineLines = convertToLines(outlineRects);
  const tu = 1 / 40;
  const materialScale = {
    scaleX: params.canvas.width / 24,
    scaleY: params.canvas.height / 18,
  };
  const pencilStrokes = pencilLines.map((line) =>
    materialLine(line, params.palette.pencilHex, {
      minWidth: 0.55 * tu,
      maxWidth: 0.75 * tu,
      undershoot: tu,
      overshoot: tu,
      alpha: 1,
    }, materialRoot.stream(`${MONUMENT_RANDOM_STREAMS.materialPencil}.line.${pencilLines.indexOf(line)}`)),
  );
  const pencilDots = pencilStrokes.flatMap((line, index) =>
    lineDots(line, params.palette.pencilHex, {
      density: 0.8 * params.surface.pencilDensityScale,
      minDiameter: 0.3 * tu,
      maxDiameter: tu,
      alphaMin: 0,
      alphaMax: 1,
      ...materialScale,
    }, materialRoot.stream(`${MONUMENT_RANDOM_STREAMS.materialPencil}.dots.${index}`)),
  );
  const paintStrokeList = paint.flatMap((rect, index) =>
    paintStrokes(rect, params.palette.paperHex, params.surface.paintStrokeCount, materialRoot.stream(`${MONUMENT_RANDOM_STREAMS.materialPaint}.${index}`)),
  );
  const outlineStrokes = outlineLines.map((line) =>
    materialLine(line, params.palette.crayonHex, {
      minWidth: 1.8 * tu * params.outline.strokeScale,
      maxWidth: 2.2 * tu * params.outline.strokeScale,
      undershoot: 1.7 * tu,
      overshoot: 0.7 * tu,
      alpha: 1,
    }, materialRoot.stream(`${MONUMENT_RANDOM_STREAMS.materialOutline}.line.${outlineLines.indexOf(line)}`)),
  );
  const outlineDots = outlineStrokes.flatMap((line, index) =>
    lineDots(line, params.palette.crayonHex, {
      density: 4 * params.surface.outlineDensityScale,
      minDiameter: 0.3 * tu,
      maxDiameter: 0.7 * tu,
      alphaMin: 0.25,
      alphaMax: 0.35,
      ...materialScale,
    }, materialRoot.stream(`${MONUMENT_RANDOM_STREAMS.materialOutline}.dots.${index}`)),
  );

  const geometryPayload = {
    orientation,
    baseRect: roundRect(baseRect),
    sourceRectangles: sourceRectangles.map(roundRect),
    pencilRectangles: processed.pencil.map(roundRect),
    outlineRectangles: processed.outline.map(roundRect),
    skippedRectangles: constructed.skipped.map(roundRect),
    endcapIndices: processed.endcapIndices,
    subdivisionGroups: processed.subdivisionGroups,
    pencilLines: pencilLines.map(roundLine),
  };
  const signatures = {
    geometrySignature: signature(geometryPayload),
    paintPlacementSignature: signature(paint.map((rect) => ({
      x: round(rect.x),
      y: round(rect.y),
      width: round(rect.width),
      height: round(rect.height),
      paletteIndex: rect.paletteIndex,
    }))),
    paletteSignature: signature({ id: tribute.id, rawHsb: cappedRaw.map((color) => ({ h: Math.round(color.h), s: Math.round(color.s), b: Math.round(color.b) })), paintHex }),
    outlineSignature: signature({ outlineRects: outlineRects.map(roundRect), outlineLines: outlineLines.map(roundLine) }),
    materialSignature: signature({
      pencilDots: pencilDots.map((dot) => [dot.x, dot.y, dot.rx, dot.alpha]),
      paintStrokes: paintStrokeList.map((line) => [line.x1, line.y1, line.x2, line.y2, line.strokeWidth]),
      outlineDots: outlineDots.map((dot) => [dot.x, dot.y, dot.rx, dot.alpha]),
    }),
    exportSignature: signature({
      pencilLines: pencilLines.length,
      paintRects: paint.length,
      outlineLines: outlineLines.length,
      pencilDots: pencilDots.length,
      paintStrokes: paintStrokeList.length,
      outlineDots: outlineDots.length,
    }),
  };
  const scene: MonumentScene = {
    version: 1,
    grid: { width: 24, height: 18, margin, extension: params.structure.extension },
    canvas: {
      width: params.canvas.width,
      height: params.canvas.height,
      pixelDensity: params.canvas.pixelDensity,
      backgroundHex: params.palette.paperHex,
    },
    tribute: { id: tribute.id, title: tribute.title, rawHsb: cappedRaw, paintHex },
    traits: {
      orientation,
      construction: params.structure.construction,
      process: params.process.mode,
      colorPlacement: params.colorPlacement.mode,
      outline: params.outline.mode,
      surface: params.surface.surface,
      normalizedNotes,
    },
    structure: {
      orientation,
      baseRect: roundRect(baseRect),
      sourceRectangles: sourceRectangles.map(roundRect),
      pencilRectangles: processed.pencil.map(roundRect),
      outlineRectangles: processed.outline.map(roundRect),
      skippedRectangles: constructed.skipped.map(roundRect),
      endcapIndices: processed.endcapIndices,
      subdivisionGroups: processed.subdivisionGroups,
      rotated180: params.structure.rotated180,
    },
    paint,
    pencilLines,
    outlineLines,
    material: {
      pencilStrokes,
      pencilDots,
      paintStrokes: paintStrokeList,
      outlineStrokes,
      outlineDots,
    },
    signatures,
  };
  assertFiniteScene(scene);
  return scene;
}
