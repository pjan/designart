/* eslint-disable @typescript-eslint/no-non-null-assertion --
   Segment range generation walks adjacent point pairs only inside bounds-checked
   loops; non-null assertions keep the hot path explicit without extra branches. */
export interface RibbonSegmentPoint {
  x: number;
  y: number;
}

export type SegmentRangeMode = 'standard' | 'superBlocks' | 'chunkedBlocks' | 'square' | 'singleBody';

export interface SegmentRange {
  startIdx: number;
  endIdx: number;
  role: 'base' | 'overlay';
  side?: 'left' | 'right';
}

function skewedUnit(rnd: () => number, skew: number): number {
  const exponent = Math.pow(11, -skew);
  return Math.pow(rnd(), exponent);
}

export function createSegmentRanges(params: {
  points: readonly RibbonSegmentPoint[];
  pointCount: number;
  width: number;
  stepLength: number;
  segmentMode: SegmentRangeMode;
  segmentCountPerSide: number;
  segmentSpan: number;
  segmentSpanVariance: number;
  centerBodyBias: number;
  segmentSymmetry: number;
  chunkMinScale: number;
  chunkMaxScale: number;
  chunkSkew: number;
  rnd: () => number;
}): SegmentRange[] {
  const {
    points,
    pointCount,
    width,
    stepLength,
    segmentMode,
    segmentCountPerSide,
    segmentSpan,
    segmentSpanVariance,
    centerBodyBias,
    segmentSymmetry,
    chunkMinScale,
    chunkMaxScale,
    chunkSkew,
    rnd,
  } = params;
  if (segmentMode === 'singleBody') {
    return createSingleBodySegmentRanges(pointCount);
  }
  if (segmentMode === 'chunkedBlocks') {
    return createChunkedBlockRanges({
      pointCount,
      width,
      stepLength,
      chunkMinScale,
      chunkMaxScale,
      chunkSkew,
      rnd,
    });
  }
  if (segmentMode === 'square') {
    return createSquareSegmentRanges({ points, width });
  }

  return createOverlaySegmentRanges({
    pointCount,
    width,
    stepLength,
    segmentMode,
    segmentCountPerSide,
    segmentSpan,
    segmentSpanVariance,
    centerBodyBias,
    segmentSymmetry,
    rnd,
  });
}

export function createChunkedBlockRanges(params: {
  pointCount: number;
  width: number;
  stepLength: number;
  chunkMinScale: number;
  chunkMaxScale: number;
  chunkSkew: number;
  rnd: () => number;
}): SegmentRange[] {
  const { pointCount, width, stepLength, chunkMinScale, chunkMaxScale, chunkSkew, rnd } = params;
  const lastIdx = pointCount - 1;

  if (lastIdx <= 0) {
    return [{ startIdx: 0, endIdx: Math.max(0, lastIdx), role: 'overlay' }];
  }

  const widthUnit = Math.max(width / Math.max(stepLength, 1), 1);
  const minScale = Math.max(0.1, Math.min(chunkMinScale, chunkMaxScale));
  const maxScale = Math.max(minScale, chunkMaxScale);
  const minChunkPoints = Math.max(1, Math.round(minScale * widthUnit));
  const maxChunkPoints = Math.max(minChunkPoints, Math.round(maxScale * widthUnit));

  const segments: SegmentRange[] = [];
  let startIdx = 0;

  while (startIdx < lastIdx) {
    const t = skewedUnit(rnd, chunkSkew);
    const chunkLen = Math.max(
      1,
      Math.floor(minChunkPoints + t * (maxChunkPoints - minChunkPoints)),
    );
    const endIdx = Math.min(startIdx + chunkLen, lastIdx);
    segments.push({ startIdx, endIdx, role: 'overlay' });
    startIdx = endIdx;
  }

  return segments.length > 0
    ? segments
    : [{ startIdx: 0, endIdx: lastIdx, role: 'overlay' }];
}

export function createSingleBodySegmentRanges(pointCount: number): SegmentRange[] {
  const lastIdx = pointCount - 1;
  return [{ startIdx: 0, endIdx: Math.max(0, lastIdx), role: 'base' }];
}

function createOverlaySegmentRanges(params: {
  pointCount: number;
  width: number;
  stepLength: number;
  segmentMode: 'standard' | 'superBlocks';
  segmentCountPerSide: number;
  segmentSpan: number;
  segmentSpanVariance: number;
  centerBodyBias: number;
  segmentSymmetry: number;
  rnd: () => number;
}): SegmentRange[] {
  const {
    pointCount,
    width,
    stepLength,
    segmentMode,
    segmentCountPerSide,
    segmentSpan,
    segmentSpanVariance,
    centerBodyBias,
    segmentSymmetry,
    rnd,
  } = params;
  const lastIdx = pointCount - 1;
  if (lastIdx <= 0) {
    return [{ startIdx: 0, endIdx: Math.max(0, lastIdx), role: 'base' }];
  }

  const clamp = (value: number, min: number, max: number): number =>
    Math.max(min, Math.min(max, value));

  const effectiveCount = clamp(
    Math.floor(segmentMode === 'superBlocks' ? Math.min(segmentCountPerSide, 3) : segmentCountPerSide),
    0,
    6,
  );
  const minOverlayPoints = Math.max(3, Math.round((width / Math.max(stepLength, 1)) * 0.6));
  const minSpacing = Math.max(1, Math.round(minOverlayPoints * 0.5));
  const endpointSafety = clamp(Math.round(pointCount * 0.02), 1, 3);
  const protectedCenterFraction = clamp(0.15 + centerBodyBias * 0.5, 0.15, 0.65);
  const protectedCenterPoints = clamp(
    Math.round(pointCount * protectedCenterFraction),
    minOverlayPoints,
    pointCount,
  );
  const centerStart = Math.floor((pointCount - protectedCenterPoints) / 2);
  const centerEnd = centerStart + protectedCenterPoints - 1;
  const centerGap = Math.max(1, Math.round(minOverlayPoints * 0.3));
  const maxDepth = centerStart - centerGap - 1;
  const minDepth = endpointSafety + minOverlayPoints - 1;

  const ranges: SegmentRange[] = [
    { startIdx: 0, endIdx: lastIdx, role: 'base' },
  ];

  if (effectiveCount === 0 || maxDepth < minDepth || centerEnd >= lastIdx) {
    return ranges;
  }

  const spanT = clamp((segmentSpan - 0.03) / (0.45 - 0.03), 0, 1);
  const reachScale = segmentMode === 'superBlocks'
    ? 0.45 + spanT * 0.55
    : 0.25 + spanT * 0.75;
  const varianceScale = (segmentMode === 'superBlocks' ? 0.5 : 1) * segmentSpanVariance;
  const symmetry = segmentMode === 'superBlocks'
    ? Math.max(0.75, segmentSymmetry)
    : segmentSymmetry;
  const quantStep = segmentMode === 'superBlocks'
    ? Math.max(minSpacing, Math.round(width / Math.max(stepLength, 1) * 0.75))
    : 1;
  const maximumReach = clamp(
    Math.round(maxDepth * reachScale),
    minDepth,
    maxDepth,
  );

  function quantizeDepth(depth: number): number {
    if (quantStep <= 1) return depth;
    return Math.round(depth / quantStep) * quantStep;
  }

  function independentDepth(index: number): number {
    const t = effectiveCount === 1 ? 1 : (index + 1) / effectiveCount;
    const baseDepth = minDepth + (maximumReach - minDepth) * t;
    const jitter = (rnd() * 2 - 1) * varianceScale * maximumReach * 0.5;
    return quantizeDepth(Math.round(baseDepth + jitter));
  }

  function buildSideDepths(mirrorFrom?: number[]): number[] {
    const depths: number[] = [];
    let previous = minDepth - minSpacing;

    for (let index = 0; index < effectiveCount; index++) {
      const rawIndependent = independentDepth(index);
      const rawMirrored = mirrorFrom?.[index] ?? rawIndependent;
      const blended = Math.round(rawMirrored * symmetry + rawIndependent * (1 - symmetry));
      const clamped = clamp(
        quantizeDepth(blended),
        Math.max(minDepth, previous + minSpacing),
        maximumReach,
      );

      if (clamped < minDepth || clamped > maximumReach) continue;
      if (clamped - previous < minSpacing) continue;

      depths.push(clamped);
      previous = clamped;
    }

    return depths;
  }

  const leftDepths = buildSideDepths();
  const rightDepths = buildSideDepths(leftDepths);

  const leftRanges = leftDepths
    .map<SegmentRange>((depth) => ({
      startIdx: 0,
      endIdx: depth,
      role: 'overlay',
      side: 'left',
    }))
    .reverse();

  const rightRanges = rightDepths
    .map<SegmentRange>((depth) => ({
      startIdx: lastIdx - depth,
      endIdx: lastIdx,
      role: 'overlay',
      side: 'right',
    }))
    .reverse();

  return [...ranges, ...leftRanges, ...rightRanges];
}

export function createSquareSegmentRanges(params: {
  points: readonly RibbonSegmentPoint[];
  width: number;
}): SegmentRange[] {
  const { points, width } = params;
  const pointCount = points.length;
  const lastIdx = pointCount - 1;

  if (lastIdx <= 0) {
    return [{ startIdx: 0, endIdx: Math.max(0, lastIdx), role: 'overlay' }];
  }

  const targetLength = Math.max(width, 1);
  const minTailLength = targetLength * 0.5;
  const segments: SegmentRange[] = [];
  let startIdx = 0;
  let accumulated = 0;

  for (let i = 1; i < pointCount; i++) {
    const prev = points[i - 1]!;
    const cur = points[i]!;
    const dx = cur.x - prev.x;
    const dy = cur.y - prev.y;
    accumulated += Math.sqrt(dx * dx + dy * dy);

    if (accumulated >= targetLength) {
      segments.push({ startIdx, endIdx: i, role: 'overlay' });
      startIdx = i;
      accumulated = 0;
    }
  }

  if (segments.length === 0) {
    return [{ startIdx: 0, endIdx: lastIdx, role: 'overlay' }];
  }

  if (startIdx < lastIdx) {
    let tailLength = 0;
    for (let i = startIdx + 1; i < pointCount; i++) {
      const prev = points[i - 1]!;
      const cur = points[i]!;
      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      tailLength += Math.sqrt(dx * dx + dy * dy);
    }

    if (tailLength < minTailLength) {
      segments[segments.length - 1]!.endIdx = lastIdx;
    } else {
      segments.push({ startIdx, endIdx: lastIdx, role: 'overlay' });
    }
  }

  return segments;
}
