import type { Rect } from '$lib/geometry';
import {
  angleDifference,
  angleDistance,
  clamp,
  clamp01,
  clampInt,
  degrees,
  lerpAngle,
  mapRange,
  mapRangeClamped,
  normalizeAngle,
  normalizeAngleSigned,
  sampleMathCurve,
  smoothstep,
  smootherstep,
  step,
  type MathCurveSample,
} from '$lib/math';
import type { ModuleLabParams, ModuleLabMathCurve } from '../params.ts';

export interface MathSceneRow {
  readonly label: string;
  readonly value: number;
}

export interface MathSceneData {
  readonly curveKind: ModuleLabMathCurve;
  readonly bounds: Rect;
  readonly samples: readonly MathCurveSample[];
  readonly rangeRows: readonly MathSceneRow[];
  readonly angleRows: readonly MathSceneRow[];
  readonly stats: readonly string[];
}

export function buildMathScene(params: Readonly<ModuleLabParams>): MathSceneData {
  const bounds = mathBounds(params);
  const curveKind = params.math.curveKind;
  const samples = sampleMathCurve(curveKind, params.math.sampleCount, { power: params.math.power });
  const rangeRows = buildRangeRows(params.math.rangeInput);
  const angleRows = buildAngleRows(params.math.angleA, params.math.angleB);
  const stats = [
    `math: ${curveKind}`,
    `samples: ${samples.length}`,
    `range input: ${params.math.rangeInput.toFixed(3)}`,
    `angle diff: ${angleDifference(params.math.angleA, params.math.angleB).toFixed(4)} rad`,
  ];

  return { curveKind, bounds, samples, rangeRows, angleRows, stats };
}

function mathBounds(params: Readonly<ModuleLabParams>): Rect {
  const margin = Math.max(54, Math.min(params.canvasWidth, params.canvasHeight) * 0.08);
  return {
    x: margin,
    y: margin + 72,
    width: params.canvasWidth - margin * 2,
    height: Math.max(220, params.canvasHeight * 0.48),
  };
}

function buildRangeRows(value: number): readonly MathSceneRow[] {
  return [
    { label: 'clamp(x, 0, 1)', value: clamp(value, 0, 1) },
    { label: 'clampInt(x, 10, 0)', value: clampInt(value, 10, 0) },
    { label: 'clamp01(x)', value: clamp01(value) },
    { label: 'mapRange(x,0,2,-1,1)', value: mapRange(value, 0, 2, -1, 1) },
    { label: 'mapRangeClamped(x,0,1,10,0)', value: mapRangeClamped(value, 0, 1, 10, 0) },
    { label: 'step(0.5, x)', value: step(0.5, value) },
    { label: 'smoothstep(0,1,x)', value: smoothstep(0, 1, value) },
    { label: 'smootherstep(0,1,x)', value: smootherstep(0, 1, value) },
    { label: 'smoothstep(0.5,0.5,x)', value: smoothstep(0.5, 0.5, value) },
  ];
}

function buildAngleRows(a: number, b: number): readonly MathSceneRow[] {
  return [
    { label: 'a degrees', value: degrees(a) },
    { label: 'b degrees', value: degrees(b) },
    { label: 'normalizeAngle(a)', value: normalizeAngle(a) },
    { label: 'normalizeAngleSigned(PI)', value: normalizeAngleSigned(Math.PI) },
    { label: 'angleDifference(a,b)', value: angleDifference(a, b) },
    { label: 'angleDistance(a,b)', value: angleDistance(a, b) },
    { label: 'lerpAngle(a,b,0)', value: lerpAngle(a, b, 0) },
    { label: 'lerpAngle(a,b,0.5)', value: lerpAngle(a, b, 0.5) },
    { label: 'lerpAngle(a,b,1)', value: lerpAngle(a, b, 1) },
  ];
}
