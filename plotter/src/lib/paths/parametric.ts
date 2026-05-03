import type { Vec2 } from '$lib/geometry';
import type {
  ArchimedeanSpiralOptions,
  FermatSpiralOptions,
  LissajousOptions,
  LogarithmicSpiralOptions,
  ParametricPathOptions,
  Polyline,
  SuperformulaOptions,
} from './types.ts';

export function parametricPath(
  fn: (t: number) => Vec2,
  options: ParametricPathOptions,
): Polyline {
  const { tMin, tMax, resolution } = options;
  const includeStart = options.includeStart ?? true;
  const includeEnd = options.includeEnd ?? true;

  if (resolution <= 0) return [];

  const result: Vec2[] = [];
  for (let i = 0; i <= resolution; i++) {
    if (i === 0 && !includeStart) continue;
    if (i === resolution && !includeEnd) continue;
    const t = tMin + (i / resolution) * (tMax - tMin);
    result.push(fn(t));
  }

  return result;
}

export function archimedeanSpiral(options: ArchimedeanSpiralOptions): Polyline {
  const { center, spacing, resolution } = options;
  const thetaStart = options.thetaStart ?? 0;
  const thetaEnd = options.thetaEnd;
  const radiusStart = options.radiusStart ?? 0;
  const twoPi = 2 * Math.PI;

  return parametricPath(
    (theta) => {
      const r = radiusStart + spacing * theta / twoPi;
      return {
        x: center.x + r * Math.cos(theta),
        y: center.y + r * Math.sin(theta),
      };
    },
    { tMin: thetaStart, tMax: thetaEnd, resolution },
  );
}

export function logarithmicSpiral(options: LogarithmicSpiralOptions): Polyline {
  const { center, a, b, resolution } = options;
  const thetaStart = options.thetaStart ?? 0;
  const thetaEnd = options.thetaEnd;

  return parametricPath(
    (theta) => {
      const r = a * Math.exp(b * theta);
      return {
        x: center.x + r * Math.cos(theta),
        y: center.y + r * Math.sin(theta),
      };
    },
    { tMin: thetaStart, tMax: thetaEnd, resolution },
  );
}

export function fermatSpiral(options: FermatSpiralOptions): Polyline {
  const { center, a, resolution } = options;
  const thetaStart = options.thetaStart ?? 0;
  const thetaEnd = options.thetaEnd;

  return parametricPath(
    (theta) => {
      const r = a * Math.sqrt(Math.abs(theta));
      return {
        x: center.x + r * Math.cos(theta),
        y: center.y + r * Math.sin(theta),
      };
    },
    { tMin: thetaStart, tMax: thetaEnd, resolution },
  );
}

export function superformulaPath(options: SuperformulaOptions): Polyline {
  const { center, m, n1, n2, n3, resolution } = options;
  const scale = options.scale ?? 1;
  const a = options.a ?? 1;
  const b = options.b ?? 1;

  return parametricPath(
    (theta) => {
      const cosM = Math.cos(m * theta / 4);
      const sinM = Math.sin(m * theta / 4);
      const term1 = Math.pow(Math.abs(cosM / a), n2);
      const term2 = Math.pow(Math.abs(sinM / b), n3);
      const sum = term1 + term2;
      const r = sum === 0 ? 0 : scale * Math.pow(sum, -1 / n1);
      return {
        x: center.x + r * Math.cos(theta),
        y: center.y + r * Math.sin(theta),
      };
    },
    { tMin: 0, tMax: 2 * Math.PI, resolution },
  );
}

export function lissajousPath(options: LissajousOptions): Polyline {
  const { center, amplitudeX, amplitudeY, freqX, freqY, resolution } = options;
  const phase = options.phase ?? 0;
  const tMin = options.tMin ?? 0;
  const tMax = options.tMax ?? 2 * Math.PI;

  return parametricPath(
    (t) => ({
      x: center.x + amplitudeX * Math.sin(freqX * t + phase),
      y: center.y + amplitudeY * Math.sin(freqY * t),
    }),
    { tMin, tMax, resolution },
  );
}
