/* eslint-disable @typescript-eslint/no-non-null-assertion --
   Pixel array accesses (p.pixels[i]) and p5 rendering infrastructure are
   guaranteed non-null at runtime — p5 initialises the pixels array to a
   correctly-sized Uint8ClampedArray before any texture function runs.
   Fixing all occurrences with `?? 0` would add noise without safety benefit. */
/* eslint-disable prefer-const -- ported from JS source; some variables are
   declared with let following the original pattern even when not reassigned */
import p5 from 'p5';
import type { FidenzaParams, FieldType, FieldLayer, TextureType } from './params.ts';
import type { SketchInstance } from '$algorithms/types.ts';
import { evalFormula } from '$lib/flowfield/formula.ts';

// ═══════════════════════════════════════════════════════════════════════
// FIDENZA - Flow Field Generative Art (p5.js instance-mode TypeScript port)
// ═══════════════════════════════════════════════════════════════════════

// --- Color Palettes ---
interface PaletteColor {
  hex: string;
  weight: number;
}

interface Palette {
  name: string;
  background: string;
  colors: PaletteColor[];
}

const PALETTES: Record<string, Palette> = {
  luxe: {
    name: 'Luxe',
    background: '#F5F0E8',
    colors: [
      { hex: '#D4543A', weight: 3 },
      { hex: '#E8A547', weight: 2 },
      { hex: '#2B4162', weight: 3 },
      { hex: '#F0DCC8', weight: 4 },
      { hex: '#7B9E89', weight: 1 },
      { hex: '#1A1A2E', weight: 2 },
    ],
  },
  earthy: {
    name: 'Earthy',
    background: '#F2EDE4',
    colors: [
      { hex: '#8B4513', weight: 3 },
      { hex: '#D2A679', weight: 4 },
      { hex: '#5C4033', weight: 2 },
      { hex: '#C8B89A', weight: 3 },
      { hex: '#3B5323', weight: 2 },
      { hex: '#E8D5B7', weight: 3 },
    ],
  },
  ocean: {
    name: 'Ocean',
    background: '#F0F4F8',
    colors: [
      { hex: '#1B4965', weight: 3 },
      { hex: '#5FA8D3', weight: 3 },
      { hex: '#BEE9E8', weight: 2 },
      { hex: '#274C77', weight: 2 },
      { hex: '#CAE9FF', weight: 3 },
      { hex: '#E8F1F8', weight: 2 },
    ],
  },
  dusk: {
    name: 'Dusk',
    background: '#F5F0F0',
    colors: [
      { hex: '#6B2D5B', weight: 2 },
      { hex: '#E8845C', weight: 3 },
      { hex: '#F7C59F', weight: 3 },
      { hex: '#2E294E', weight: 2 },
      { hex: '#C45BAA', weight: 1 },
      { hex: '#F0D3C8', weight: 3 },
    ],
  },
  neon: {
    name: 'Neon',
    background: '#1A1A2E',
    colors: [
      { hex: '#E94560', weight: 3 },
      { hex: '#0F3460', weight: 3 },
      { hex: '#16C79A', weight: 2 },
      { hex: '#F5E663', weight: 2 },
      { hex: '#533483', weight: 2 },
      { hex: '#E8E8E8', weight: 1 },
    ],
  },
  monochrome: {
    name: 'Monochrome',
    background: '#F5F5F0',
    colors: [
      { hex: '#1A1A1A', weight: 4 },
      { hex: '#4A4A4A', weight: 3 },
      { hex: '#8A8A8A', weight: 2 },
      { hex: '#C0C0C0', weight: 2 },
      { hex: '#E8E8E8', weight: 3 },
    ],
  },
  autumn: {
    name: 'Autumn',
    background: '#FAF3E8',
    colors: [
      { hex: '#C1440E', weight: 3 },
      { hex: '#E77728', weight: 3 },
      { hex: '#FDB750', weight: 2 },
      { hex: '#6B0504', weight: 2 },
      { hex: '#2D1E2F', weight: 1 },
      { hex: '#F2E2C4', weight: 3 },
    ],
  },
  arctic: {
    name: 'Arctic',
    background: '#F8FAFB',
    colors: [
      { hex: '#A8DADC', weight: 3 },
      { hex: '#457B9D', weight: 3 },
      { hex: '#1D3557', weight: 2 },
      { hex: '#E3F2FD', weight: 3 },
      { hex: '#F1FAEE', weight: 2 },
      { hex: '#2A6F97', weight: 1 },
    ],
  },
  sunset: {
    name: 'Sunset',
    background: '#FFF5EB',
    colors: [
      { hex: '#FF6B35', weight: 3 },
      { hex: '#F7C59F', weight: 3 },
      { hex: '#004E89', weight: 2 },
      { hex: '#EFEFD0', weight: 2 },
      { hex: '#1A659E', weight: 1 },
      { hex: '#FF4365', weight: 2 },
    ],
  },
  minimal: {
    name: 'Minimal',
    background: '#FAFAF5',
    colors: [
      { hex: '#2D2D2D', weight: 3 },
      { hex: '#E8E4DC', weight: 5 },
      { hex: '#D4543A', weight: 1 },
      { hex: '#F5F0E8', weight: 4 },
    ],
  },
  carousel: {
    name: 'Carousel',
    background: '#EDE8DF',
    colors: [
      { hex: '#1B3A5C', weight: 3 },
      { hex: '#3BA7A8', weight: 3 },
      { hex: '#E5C03D', weight: 3 },
      { hex: '#C83E3A', weight: 2 },
      { hex: '#4A3728', weight: 3 },
      { hex: '#E8976B', weight: 2 },
      { hex: '#F2B8B0', weight: 2 },
      { hex: '#A8CCC4', weight: 2 },
      { hex: '#E2D5C3', weight: 3 },
      { hex: '#6B8E5E', weight: 1 },
    ],
  },
  qqlFidenza: {
    name: 'QQL Fidenza',
    background: '#E0D7C5',
    colors: [
      { hex: '#db4f54', weight: 2 },
      { hex: '#d12a2f', weight: 2 },
      { hex: '#e67d32', weight: 2 },
      { hex: '#fcd265', weight: 2 },
      { hex: '#fcbc19', weight: 2 },
      { hex: '#f7b1a1', weight: 2 },
      { hex: '#e0d7c5', weight: 3 },
      { hex: '#b8d9ce', weight: 2 },
      { hex: '#29a691', weight: 2 },
      { hex: '#121a33', weight: 2 },
      { hex: '#1f3359', weight: 2 },
      { hex: '#315f8c', weight: 2 },
      { hex: '#7ca9bf', weight: 2 },
      { hex: '#543e2e', weight: 1 },
      { hex: '#3b2b20', weight: 1 },
      { hex: '#261c15', weight: 1 },
    ],
  },
  qqlAustin: {
    name: 'QQL Austin',
    background: '#F2EDE4',
    colors: [
      { hex: '#1b73b3', weight: 3 },
      { hex: '#1c4580', weight: 2 },
      { hex: '#2e3f73', weight: 2 },
      { hex: '#dea2a9', weight: 2 },
      { hex: '#459299', weight: 2 },
      { hex: '#a9c4bd', weight: 3 },
      { hex: '#f0c030', weight: 2 },
      { hex: '#e05b22', weight: 2 },
      { hex: '#4d3c2e', weight: 1 },
      { hex: '#ebb4a0', weight: 2 },
    ],
  },
  qqlBerlin: {
    name: 'QQL Berlin',
    background: '#1a1f2b',
    colors: [
      { hex: '#384f66', weight: 3 },
      { hex: '#243e59', weight: 2 },
      { hex: '#e68627', weight: 2 },
      { hex: '#a62714', weight: 2 },
      { hex: '#751a1a', weight: 1 },
      { hex: '#1d2e45', weight: 2 },
      { hex: '#1f2445', weight: 2 },
      { hex: '#1f403d', weight: 2 },
      { hex: '#40232a', weight: 1 },
    ],
  },
  qqlEdinburgh: {
    name: 'QQL Edinburgh',
    background: '#F5F2EB',
    colors: [
      { hex: '#f5f2eb', weight: 3 },
      { hex: '#f29991', weight: 2 },
      { hex: '#de351b', weight: 2 },
      { hex: '#385766', weight: 2 },
      { hex: '#594a3a', weight: 2 },
      { hex: '#de4b1b', weight: 2 },
      { hex: '#f0851a', weight: 2 },
      { hex: '#f7b819', weight: 2 },
      { hex: '#fabf3e', weight: 2 },
      { hex: '#1f403a', weight: 1 },
      { hex: '#24593e', weight: 1 },
    ],
  },
  qqlMiami: {
    name: 'QQL Miami',
    background: '#F0F0F0',
    colors: [
      { hex: '#e0e0e0', weight: 3 },
      { hex: '#f2bdc6', weight: 2 },
      { hex: '#4e9fd9', weight: 3 },
      { hex: '#89cdf0', weight: 3 },
      { hex: '#f0b96c', weight: 2 },
      { hex: '#f2d055', weight: 2 },
      { hex: '#96d8d9', weight: 2 },
      { hex: '#7670ba', weight: 2 },
    ],
  },
  qqlSeattle: {
    name: 'QQL Seattle',
    background: '#1f2933',
    colors: [
      { hex: '#62879e', weight: 3 },
      { hex: '#46698c', weight: 2 },
      { hex: '#ebc26a', weight: 2 },
      { hex: '#f2b32c', weight: 2 },
      { hex: '#babd9d', weight: 2 },
      { hex: '#888c70', weight: 2 },
      { hex: '#33402d', weight: 2 },
      { hex: '#3d4d36', weight: 2 },
      { hex: '#242621', weight: 1 },
      { hex: '#1f2933', weight: 2 },
      { hex: '#b3b19d', weight: 2 },
      { hex: '#d9cfba', weight: 2 },
    ],
  },
  qqlSeoul: {
    name: 'QQL Seoul',
    background: '#C7BFB3',
    colors: [
      { hex: '#8093a6', weight: 3 },
      { hex: '#516d94', weight: 2 },
      { hex: '#343e4d', weight: 2 },
      { hex: '#d47985', weight: 2 },
      { hex: '#cc959c', weight: 2 },
      { hex: '#c7bfb3', weight: 3 },
      { hex: '#94798b', weight: 2 },
      { hex: '#39394d', weight: 2 },
      { hex: '#102440', weight: 1 },
    ],
  },
};

// --- Internal types ---

interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  curveId: number;
  segIndex?: number;
  growDir?: number;
}

interface ColorChunk {
  startIdx: number;
  endIdx: number;
  color: string;
}

interface Point {
  x: number;
  y: number;
}

interface FieldParams {
  canvasW: number;
  canvasH: number;
  noiseScale: number;
  angleMultiplier: number;
  centerX: number;
  centerY: number;
  centerX2: number;
  centerY2: number;
  warpAmount?: number;
  obstacleRadius?: number;
  formula?: string;
}

interface FieldDef {
  name: string;
  usesNoiseScale: boolean;
  usesAngleMultiplier: boolean;
  usesCenter: boolean;
  usesCenter2?: boolean;
  usesWarpAmount?: boolean;
  usesObstacleRadius?: boolean;
  noSingularities?: boolean;
  fn: (x: number, y: number, fp: FieldParams) => number;
}

// FidenzaParams extends Record<string,unknown> for the Algorithm interface, but
// that index signature widens all property accesses to `unknown` inside the sketch.
// Re-declare the concrete shape here without the index signature so TypeScript
// narrows property access correctly.
interface ConcreteParams {
  seed: number;
  canvasWidth: number;
  canvasHeight: number;
  borderWidth: number;
  fieldLayers: FieldLayer[];
  stepLength: number;
  maxSteps: number;
  minCurveLength: number;
  maxSpawnAttempts: number;
  maxGenerationTime: number;
  minWidth: number;
  maxWidth: number;
  widthSkew: number;
  chunkSkew: number;
  collisionMargin: number;
  renderMode: string;
  edgeStrokeWeight: number;
  edgeStrokeOpacity: number;
  boilAmount: number;
  texture: string;
  sortByWidth: boolean;
  softStrokeDensity: number;
  softStrokeNoise: number;
  softStrokeOpacity: number;
  marginInset: number;
  paletteKey: string;
  chunkMinLen: number;
  chunkMaxLen: number;
  angleDivisor: number;
}

export function createSketch(
  container: HTMLElement,
  params: Readonly<FidenzaParams>,
): SketchInstance {
  // Cast to the concrete interface to avoid the Record<string,unknown> widening.
  const ps = params as unknown as Readonly<ConcreteParams>;

  let p5Instance: p5 | null = null;

  const sketch = (p: p5): void => {
    // --- Module-level state (closured) ---
    let currentPalette: Palette | null = null;
    let flowField: number[] = [];
    let flowCols = 0;
    let flowRows = 0;
    const flowCellSize = 5;
    let curves: Curve[] = [];
    let spatialHash: SpatialHash | null = null;

    // lerpAngle implemented locally — p5 doesn't expose this as an instance method
    const lerpAngle = (a: number, b: number, t: number): number => {
      let diff = b - a;
      while (diff > p.PI) diff -= p.TWO_PI;
      while (diff < -p.PI) diff += p.TWO_PI;
      return a + diff * t;
    };

    // --- FIELD_DEFS must be defined inside the sketch closure to access `p` ---
    const FIELD_DEFS: Record<FieldType, FieldDef> = {
      perlin: {
        name: 'Perlin Noise',
        usesNoiseScale: true,
        usesAngleMultiplier: true,
        usesCenter: false,
        fn: (x, y, fp) =>
          p.noise(x * fp.noiseScale, y * fp.noiseScale) * p.PI * fp.angleMultiplier,
      },
      curl: {
        name: 'Curl Noise',
        usesNoiseScale: true,
        usesAngleMultiplier: false,
        usesCenter: false,
        fn: (x, y, fp) => {
          const s = fp.noiseScale;
          const e = Math.max(5, Math.min(100, 0.05 / s));
          const dPdy =
            (p.noise(x * s, (y + e) * s) - p.noise(x * s, (y - e) * s)) /
            (2 * e * s);
          const dPdx =
            (p.noise((x + e) * s, y * s) - p.noise((x - e) * s, y * s)) /
            (2 * e * s);
          const mag = Math.sqrt(dPdx * dPdx + dPdy * dPdy);
          if (mag < 0.0005) return 0;
          return p.atan2(-dPdx, dPdy);
        },
      },
      vortex: {
        name: 'Vortex',
        usesNoiseScale: false,
        usesAngleMultiplier: false,
        usesCenter: true,
        fn: (x, y, fp) => {
          const cx = (fp.centerX ?? 0.5) * fp.canvasW;
          const cy = (fp.centerY ?? 0.5) * fp.canvasH;
          return p.atan2(y - cy, x - cx) + p.HALF_PI;
        },
      },
      spiral: {
        name: 'Spiral',
        usesNoiseScale: true,
        usesAngleMultiplier: false,
        usesCenter: true,
        fn: (x, y, fp) => {
          const cx = (fp.centerX ?? 0.5) * fp.canvasW;
          const cy = (fp.centerY ?? 0.5) * fp.canvasH;
          const r = p.dist(x, y, cx, cy);
          return p.atan2(y - cy, x - cx) + p.HALF_PI + r * fp.noiseScale;
        },
      },
      sinusoidal: {
        name: 'Sinusoidal',
        usesNoiseScale: true,
        usesAngleMultiplier: true,
        usesCenter: false,
        fn: (x, y, fp) => {
          const freq = fp.noiseScale * 10;
          return p.atan2(
            p.sin(x * freq + fp.angleMultiplier * p.HALF_PI),
            p.cos(y * freq * 0.8),
          );
        },
      },
      dipole: {
        name: 'Dipole',
        usesNoiseScale: false,
        usesAngleMultiplier: false,
        usesCenter: true,
        usesCenter2: true,
        fn: (x, y, fp) => {
          const p1x = (fp.centerX ?? 0.33) * fp.canvasW;
          const p1y = (fp.centerY ?? 0.5) * fp.canvasH;
          const p2x = (fp.centerX2 ?? 0.67) * fp.canvasW;
          const p2y = (fp.centerY2 ?? 0.5) * fp.canvasH;
          const a1 = p.atan2(y - p1y, x - p1x);
          const r1 = p.dist(x, y, p1x, p1y);
          const a2 = p.atan2(y - p2y, x - p2x);
          const r2 = p.dist(x, y, p2x, p2y);
          const vx = p.cos(a1) / (r1 + 1) - p.cos(a2) / (r2 + 1);
          const vy = p.sin(a1) / (r1 + 1) - p.sin(a2) / (r2 + 1);
          return p.atan2(vy, vx);
        },
      },
      perlinVortex: {
        name: 'Perlin + Vortex',
        usesNoiseScale: true,
        usesAngleMultiplier: true,
        usesCenter: true,
        fn: (x, y, fp) => {
          const cx = (fp.centerX ?? 0.5) * fp.canvasW;
          const cy = (fp.centerY ?? 0.5) * fp.canvasH;
          const noiseAngle =
            p.noise(x * fp.noiseScale, y * fp.noiseScale) * p.PI * fp.angleMultiplier;
          const vortexAngle = p.atan2(y - cy, x - cx) + p.HALF_PI;
          const d =
            p.dist(x, y, cx, cy) / (Math.min(fp.canvasW, fp.canvasH) * 0.5);
          const blend = p.constrain(d, 0, 1);
          const vx =
            p.cos(vortexAngle) * (1 - blend) + p.cos(noiseAngle) * blend;
          const vy =
            p.sin(vortexAngle) * (1 - blend) + p.sin(noiseAngle) * blend;
          return p.atan2(vy, vx);
        },
      },
      domainWarp: {
        name: 'Domain Warp',
        usesNoiseScale: true,
        usesAngleMultiplier: true,
        usesCenter: false,
        usesWarpAmount: true,
        fn: (x, y, fp) => {
          const s = fp.noiseScale;
          const w = fp.warpAmount ?? 200;
          const wx = p.noise(x * s + 1000, y * s) * w;
          const wy = p.noise(x * s, y * s + 1000) * w;
          return p.noise((x + wx) * s, (y + wy) * s) * p.PI * fp.angleMultiplier;
        },
      },
      streamFunction: {
        name: 'Stream Function',
        usesNoiseScale: true,
        usesAngleMultiplier: false,
        usesCenter: false,
        fn: (x, y, fp) => {
          const s = fp.noiseScale;
          const vx = -p.sin(x * s) * p.sin(y * s);
          const vy = -p.cos(x * s) * p.cos(y * s);
          if (Math.abs(vx) < 0.001 && Math.abs(vy) < 0.001) return 0;
          return p.atan2(vy, vx);
        },
      },
      ridged: {
        name: 'Ridged Noise',
        usesNoiseScale: true,
        usesAngleMultiplier: true,
        usesCenter: false,
        fn: (x, y, fp) => {
          const ridge =
            1 -
            Math.abs(
              p.noise(x * fp.noiseScale, y * fp.noiseScale) * 2 - 1,
            );
          return ridge * p.PI * fp.angleMultiplier;
        },
      },
      cylinder: {
        name: 'Cylinder Flow',
        usesNoiseScale: false,
        usesAngleMultiplier: false,
        usesCenter: true,
        usesObstacleRadius: true,
        fn: (x, y, fp) => {
          const cx = (fp.centerX ?? 0.5) * fp.canvasW;
          const cy = (fp.centerY ?? 0.5) * fp.canvasH;
          const R = (fp.obstacleRadius ?? 0.15) * Math.min(fp.canvasW, fp.canvasH);
          const dx = x - cx;
          const dy = y - cy;
          const r2 = dx * dx + dy * dy;
          const R2 = R * R;
          if (r2 < R2 * 1.02) return p.atan2(dy, dx) + p.HALF_PI;
          const r4 = r2 * r2;
          const factor = R2 / r4;
          const vx = 1 - factor * (dx * dx - dy * dy);
          const vy = factor * 2 * dx * dy;
          return p.atan2(vy, vx);
        },
      },
      beltrami: {
        name: 'Beltrami',
        usesNoiseScale: true,
        usesAngleMultiplier: true,
        usesCenter: false,
        fn: (x, y, fp) => {
          const s = fp.noiseScale;
          const B = fp.angleMultiplier;
          const vx = p.cos(x * s) + B * p.sin(y * s);
          const vy = B * p.sin(x * s) + B * p.cos(y * s);
          if (Math.abs(vx) < 0.001 && Math.abs(vy) < 0.001) return 0;
          return p.atan2(vy, vx);
        },
      },
      custom: {
        name: 'Custom Formula',
        usesNoiseScale: false,
        usesAngleMultiplier: false,
        usesCenter: false,
        fn: (x, y, fp) => {
          if (!fp.formula) return 0;
          return evalFormula(
            fp.formula,
            x, y,
            (nx, ny, nz) => p.noise(nx, ny ?? 0, nz ?? 0),
            (x1, y1, x2, y2) => p.dist(x1, y1, x2, y2),
          );
        },
      },
    };

    // --- Color helpers ---

    function getPalette(key: string): Palette {
      return PALETTES[key] ?? (PALETTES['luxe'] as Palette);
    }

    function weightedColorPick(palette: Palette): string {
      let totalWeight = 0;
      for (const c of palette.colors) totalWeight += c.weight;
      let r = p.random(totalWeight);
      let cumulative = 0;
      for (const c of palette.colors) {
        cumulative += c.weight;
        if (r < cumulative) return c.hex;
      }
      return palette.colors[0]?.hex ?? '#000000';
    }

    function assignColorChunks(curve: Curve): void {
      curve.colorChunks = [];
      let pos = 0;
      while (pos < curve.points.length - 1) {
        const t = skewedRandom(ps.chunkSkew);
        const chunkLen = Math.floor(
          ps.chunkMinLen + t * (ps.chunkMaxLen - ps.chunkMinLen),
        );
        const endIdx = Math.min(pos + chunkLen, curve.points.length - 1);
        curve.colorChunks.push({
          startIdx: pos,
          endIdx: endIdx,
          color: weightedColorPick(currentPalette!),
        });
        pos = endIdx;
      }
    }

    // --- Flow Field ---

    function buildLayeredFunction(): (x: number, y: number) => number {
      const layers = ps.fieldLayers;
      if (!layers || layers.length === 0) {
        return (_x, _y) => 0;
      }
      return (x: number, y: number) => {
        let vx = 0;
        let vy = 0;
        for (const layer of layers) {
          const fieldDef = FIELD_DEFS[layer.type as FieldType];
          if (!fieldDef) continue;
          const fp: FieldParams = {
            canvasW: ps.canvasWidth,
            canvasH: ps.canvasHeight,
            noiseScale: layer.noiseScale || 0.001,
            angleMultiplier: layer.angleMultiplier || 2,
            centerX: layer.centerX ?? 0.5,
            centerY: layer.centerY ?? 0.5,
            centerX2: layer.centerX2 ?? 0.67,
            centerY2: layer.centerY2 ?? 0.5,
            warpAmount: layer.warpAmount,
            obstacleRadius: layer.obstacleRadius,
            formula: layer.formula,
          };
          const angle = fieldDef.fn(x, y, fp);
          vx += p.cos(angle) * layer.weight;
          vy += p.sin(angle) * layer.weight;
        }
        return p.atan2(vy, vx);
      };
    }

    function computeFlowField(): void {
      flowCols = Math.ceil(ps.canvasWidth / flowCellSize) + 1;
      flowRows = Math.ceil(ps.canvasHeight / flowCellSize) + 1;
      flowField = new Array(flowCols * flowRows) as number[];

      const fieldFn = buildLayeredFunction();

      for (let row = 0; row < flowRows; row++) {
        for (let col = 0; col < flowCols; col++) {
          const x = col * flowCellSize;
          const y = row * flowCellSize;
          let angle = fieldFn(x, y);
          if (!isFinite(angle)) angle = 0;
          flowField[col + row * flowCols] = angle;
        }
      }
    }

    function getFlowAngle(x: number, y: number): number {
      const gx = x / flowCellSize;
      const gy = y / flowCellSize;

      let col0 = p.floor(gx);
      let row0 = p.floor(gy);
      let col1 = col0 + 1;
      let row1 = row0 + 1;

      col0 = Math.max(0, Math.min(col0, flowCols - 1));
      col1 = Math.max(0, Math.min(col1, flowCols - 1));
      row0 = Math.max(0, Math.min(row0, flowRows - 1));
      row1 = Math.max(0, Math.min(row1, flowRows - 1));

      const fx = gx - Math.floor(gx);
      const fy = gy - Math.floor(gy);

      const a00 = flowField[col0 + row0 * flowCols] ?? 0;
      const a10 = flowField[col1 + row0 * flowCols] ?? 0;
      const a01 = flowField[col0 + row1 * flowCols] ?? 0;
      const a11 = flowField[col1 + row1 * flowCols] ?? 0;

      const top = lerpAngle(a00, a10, fx);
      const bottom = lerpAngle(a01, a11, fx);
      let angle = lerpAngle(top, bottom, fy);

      if (ps.angleDivisor > 0) {
        const quantum = p.PI / ps.angleDivisor;
        angle = Math.round(angle / quantum) * quantum;
      }

      return angle;
    }

    // --- Debug Visualization ---

    function drawFlowFieldDebug(): void {
      const spacing = 30;
      const arrowLen = 12;

      p.stroke(0, 0, 0, 60);
      p.strokeWeight(1);

      for (let y = spacing; y < ps.canvasHeight; y += spacing) {
        for (let x = spacing; x < ps.canvasWidth; x += spacing) {
          const angle = getFlowAngle(x, y);
          const dx = p.cos(angle) * arrowLen;
          const dy = p.sin(angle) * arrowLen;

          p.line(x, y, x + dx, y + dy);

          const headLen = 3;
          const headAngle = p.PI * 0.8;
          p.line(
            x + dx,
            y + dy,
            x + dx + p.cos(angle + headAngle) * headLen,
            y + dy + p.sin(angle + headAngle) * headLen,
          );
          p.line(
            x + dx,
            y + dy,
            x + dx + p.cos(angle - headAngle) * headLen,
            y + dy + p.sin(angle - headAngle) * headLen,
          );
        }
      }
    }

    // --- Texture System ---

    function applyTexture(): void {
      const fn = TEXTURES[ps.texture as TextureType];
      if (fn) fn();
    }

    const TEXTURES: Partial<Record<TextureType, () => void>> = {
      paper() {
        p.loadPixels();
        const d = p.pixelDensity();
        const total = 4 * (p.width * d) * (p.height * d);
        for (let i = 0; i < total; i += 4) {
          const grain = (Math.random() - 0.5) * 12;
          p.pixels[i] = (p.pixels[i] ?? 0) + grain;
          p.pixels[i + 1] = (p.pixels[i + 1] ?? 0) + grain;
          p.pixels[i + 2] = (p.pixels[i + 2] ?? 0) + grain;
        }
        p.updatePixels();
      },

      canvas() {
        p.loadPixels();
        const d = p.pixelDensity();
        const w = p.width * d;
        const h = p.height * d;
        const spacing = 3;
        const strength = 18;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const i = 4 * (y * w + x);
            const hThread = y % spacing === 0 ? strength : 0;
            const vThread = x % spacing === 0 ? strength : 0;
            const dark =
              Math.max(hThread, vThread) * (0.6 + Math.random() * 0.4);
            p.pixels[i] = (p.pixels[i] ?? 0) - dark;
            p.pixels[i + 1] = (p.pixels[i + 1] ?? 0) - dark;
            p.pixels[i + 2] = (p.pixels[i + 2] ?? 0) - dark;
          }
        }
        p.updatePixels();
      },

      filmGrain() {
        p.loadPixels();
        const d = p.pixelDensity();
        const w = p.width * d;
        const h = p.height * d;
        const blockSize = 2;
        const intensity = 25;
        for (let by = 0; by < h; by += blockSize) {
          for (let bx = 0; bx < w; bx += blockSize) {
            const clusterGrain = (Math.random() - 0.5) * intensity;
            for (let dy = 0; dy < blockSize && by + dy < h; dy++) {
              for (let dx = 0; dx < blockSize && bx + dx < w; dx++) {
                const i = 4 * ((by + dy) * w + (bx + dx));
                const pixelGrain =
                  clusterGrain + (Math.random() - 0.5) * (intensity * 0.4);
                const lum =
                  ((p.pixels[i] ?? 0) +
                    (p.pixels[i + 1] ?? 0) +
                    (p.pixels[i + 2] ?? 0)) /
                  3;
                const midFactor =
                  0.4 + (1.0 - Math.abs(lum - 128) / 128) * 0.6;
                const g = pixelGrain * midFactor;
                p.pixels[i] = (p.pixels[i] ?? 0) + g;
                p.pixels[i + 1] = (p.pixels[i + 1] ?? 0) + g;
                p.pixels[i + 2] = (p.pixels[i + 2] ?? 0) + g;
              }
            }
          }
        }
        p.updatePixels();
      },

      halftone() {
        p.loadPixels();
        const d = p.pixelDensity();
        const w = p.width * d;
        const h = p.height * d;
        const cellSize = 4;
        const blend = 0.35;
        const src = new Uint8ClampedArray(p.pixels);
        for (let cy = 0; cy < h; cy += cellSize) {
          for (let cx = 0; cx < w; cx += cellSize) {
            let totalLum = 0;
            let count = 0;
            for (let dy = 0; dy < cellSize && cy + dy < h; dy++) {
              for (let dx = 0; dx < cellSize && cx + dx < w; dx++) {
                const si = 4 * ((cy + dy) * w + (cx + dx));
                totalLum +=
                  ((src[si] ?? 0) + (src[si + 1] ?? 0) + (src[si + 2] ?? 0)) /
                  3;
                count++;
              }
            }
            const dotR =
              cellSize * 0.5 * (1.0 - totalLum / count / 255);
            const centerX = cx + cellSize * 0.5;
            const centerY = cy + cellSize * 0.5;
            for (let dy = 0; dy < cellSize && cy + dy < h; dy++) {
              for (let dx = 0; dx < cellSize && cx + dx < w; dx++) {
                const i = 4 * ((cy + dy) * w + (cx + dx));
                const dist = Math.sqrt(
                  (cx + dx - centerX) ** 2 + (cy + dy - centerY) ** 2,
                );
                if (dist < dotR) {
                  p.pixels[i] = (p.pixels[i] ?? 0) * 1 - blend;
                  p.pixels[i + 1] = (p.pixels[i + 1] ?? 0) * 1 - blend;
                  p.pixels[i + 2] = (p.pixels[i + 2] ?? 0) * 1 - blend;
                } else {
                  p.pixels[i] =
                    (p.pixels[i] ?? 0) * (1 - blend * 0.5) + 255 * blend * 0.5;
                  p.pixels[i + 1] =
                    (p.pixels[i + 1] ?? 0) * (1 - blend * 0.5) +
                    255 * blend * 0.5;
                  p.pixels[i + 2] =
                    (p.pixels[i + 2] ?? 0) * (1 - blend * 0.5) +
                    255 * blend * 0.5;
                }
              }
            }
          }
        }
        p.updatePixels();
      },

      vignette() {
        p.loadPixels();
        const d = p.pixelDensity();
        const w = p.width * d;
        const h = p.height * d;
        const cx = w * 0.5;
        const cy = h * 0.5;
        const maxDist = Math.sqrt(cx * cx + cy * cy);
        const strength = 0.45;
        const power = 2.2;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const i = 4 * (y * w + x);
            const dist =
              Math.sqrt((x - cx) ** 2 + (y - cy) ** 2) / maxDist;
            const factor = 1.0 - strength * Math.pow(dist, power);
            p.pixels[i] = (p.pixels[i] ?? 0) * factor;
            p.pixels[i + 1] = (p.pixels[i + 1] ?? 0) * factor;
            p.pixels[i + 2] = (p.pixels[i + 2] ?? 0) * factor;
          }
        }
        p.updatePixels();
      },

      worn() {
        p.loadPixels();
        const d = p.pixelDensity();
        const w = p.width * d;
        const h = p.height * d;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const i = 4 * (y * w + x);
            if (Math.random() < 0.0008) {
              const bright = 60 + Math.random() * 40;
              p.pixels[i] = Math.min(255, (p.pixels[i] ?? 0) + bright);
              p.pixels[i + 1] = Math.min(
                255,
                (p.pixels[i + 1] ?? 0) + bright,
              );
              p.pixels[i + 2] = Math.min(
                255,
                (p.pixels[i + 2] ?? 0) + bright,
              );
            }
            if (Math.random() < 0.00015) {
              const len = 20 + Math.floor(Math.random() * 80);
              const bright = 20 + Math.random() * 25;
              for (let sx = 0; sx < len && x + sx < w; sx++) {
                const si = 4 * (y * w + (x + sx));
                p.pixels[si] = Math.min(255, (p.pixels[si] ?? 0) + bright);
                p.pixels[si + 1] = Math.min(
                  255,
                  (p.pixels[si + 1] ?? 0) + bright,
                );
                p.pixels[si + 2] = Math.min(
                  255,
                  (p.pixels[si + 2] ?? 0) + bright,
                );
              }
            }
            if (Math.random() < 0.0003) {
              const dark = 30 + Math.random() * 30;
              const radius = 1 + Math.floor(Math.random() * 2);
              for (let dy = -radius; dy <= radius; dy++) {
                for (let dx = -radius; dx <= radius; dx++) {
                  const nx = x + dx;
                  const ny = y + dy;
                  if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
                    const ni = 4 * (ny * w + nx);
                    p.pixels[ni] = Math.max(0, (p.pixels[ni] ?? 0) - dark);
                    p.pixels[ni + 1] = Math.max(
                      0,
                      (p.pixels[ni + 1] ?? 0) - dark,
                    );
                    p.pixels[ni + 2] = Math.max(
                      0,
                      (p.pixels[ni + 2] ?? 0) - dark,
                    );
                  }
                }
              }
            }
          }
        }
        p.updatePixels();
      },

      concrete() {
        p.loadPixels();
        const d = p.pixelDensity();
        const w = p.width * d;
        const h = p.height * d;
        const coarseScale = 0.02;
        const fineStrength = 15;
        const coarseStrength = 12;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const i = 4 * (y * w + x);
            const coarse =
              (p.noise(x * coarseScale, y * coarseScale) - 0.5) *
              2 *
              coarseStrength;
            const fine = (Math.random() - 0.5) * fineStrength;
            const total = coarse + fine - 3;
            p.pixels[i] = (p.pixels[i] ?? 0) + total;
            p.pixels[i + 1] = (p.pixels[i + 1] ?? 0) + total;
            p.pixels[i + 2] = (p.pixels[i + 2] ?? 0) + total;
          }
        }
        p.updatePixels();
      },

      risograph() {
        p.loadPixels();
        const d = p.pixelDensity();
        const w = p.width * d;
        const h = p.height * d;
        const src = new Uint8ClampedArray(p.pixels);
        const rOff = { x: 1, y: 0 };
        const bOff = { x: -1, y: 1 };
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const i = 4 * (y * w + x);
            const rx = Math.min(w - 1, Math.max(0, x + rOff.x));
            const ry = Math.min(h - 1, Math.max(0, y + rOff.y));
            const bx = Math.min(w - 1, Math.max(0, x + bOff.x));
            const by = Math.min(h - 1, Math.max(0, y + bOff.y));
            p.pixels[i] = src[4 * (ry * w + rx)] ?? 0;
            p.pixels[i + 2] = src[4 * (by * w + bx) + 2] ?? 0;
            const streak =
              Math.sin(y * 0.3) * 3 + (Math.random() - 0.5) * 6;
            p.pixels[i] = (p.pixels[i] ?? 0) + streak;
            p.pixels[i + 1] = (p.pixels[i + 1] ?? 0) + streak;
            p.pixels[i + 2] = (p.pixels[i + 2] ?? 0) + streak;
            if (Math.random() < 0.0004) {
              const inkDark = 15 + Math.random() * 20;
              p.pixels[i] = (p.pixels[i] ?? 0) - inkDark;
              p.pixels[i + 1] = (p.pixels[i + 1] ?? 0) - inkDark;
              p.pixels[i + 2] = (p.pixels[i + 2] ?? 0) - inkDark;
            }
          }
        }
        p.updatePixels();
      },

      watercolor() {
        const d = p.pixelDensity();
        const w = p.width * d;
        const h = p.height * d;
        for (let pass = 0; pass < 2; pass++) {
          p.loadPixels();
          const src = new Uint8ClampedArray(p.pixels);
          for (let y = 1; y < h - 1; y++) {
            for (let x = 1; x < w - 1; x++) {
              const i = 4 * (y * w + x);
              const ox = Math.floor(Math.random() * 3) - 1;
              const oy = Math.floor(Math.random() * 3) - 1;
              const j = 4 * ((y + oy) * w + (x + ox));
              p.pixels[i] =
                (src[i] ?? 0) * 0.7 + (src[j] ?? 0) * 0.3;
              p.pixels[i + 1] =
                (src[i + 1] ?? 0) * 0.7 + (src[j + 1] ?? 0) * 0.3;
              p.pixels[i + 2] =
                (src[i + 2] ?? 0) * 0.7 + (src[j + 2] ?? 0) * 0.3;
            }
          }
          p.updatePixels();
        }
      },

      mezzotint() {
        p.loadPixels();
        const d = p.pixelDensity();
        const total = 4 * (p.width * d) * (p.height * d);
        const strength = 0.3;
        for (let i = 0; i < total; i += 4) {
          const lum =
            ((p.pixels[i] ?? 0) * 0.299 +
              (p.pixels[i + 1] ?? 0) * 0.587 +
              (p.pixels[i + 2] ?? 0) * 0.114) /
            255;
          if (Math.random() < (1.0 - lum) * 0.15) {
            const darken = (40 + Math.random() * 40) * strength;
            p.pixels[i] = Math.max(0, (p.pixels[i] ?? 0) - darken);
            p.pixels[i + 1] = Math.max(
              0,
              (p.pixels[i + 1] ?? 0) - darken,
            );
            p.pixels[i + 2] = Math.max(
              0,
              (p.pixels[i + 2] ?? 0) - darken,
            );
          } else if (Math.random() < lum * 0.08) {
            const lighten = (30 + Math.random() * 30) * strength;
            p.pixels[i] = Math.min(255, (p.pixels[i] ?? 0) + lighten);
            p.pixels[i + 1] = Math.min(
              255,
              (p.pixels[i + 1] ?? 0) + lighten,
            );
            p.pixels[i + 2] = Math.min(
              255,
              (p.pixels[i + 2] ?? 0) + lighten,
            );
          }
        }
        p.updatePixels();
      },

      scanlines() {
        p.loadPixels();
        const d = p.pixelDensity();
        const w = p.width * d;
        const h = p.height * d;
        const spacing = 3;
        const darken = 25;
        const wobble = 8;
        for (let y = 0; y < h; y++) {
          if (y % spacing !== 0) continue;
          const rowWobble = (Math.random() - 0.5) * wobble;
          for (let x = 0; x < w; x++) {
            const i = 4 * (y * w + x);
            const dark = darken + rowWobble;
            p.pixels[i] = Math.max(0, (p.pixels[i] ?? 0) - dark);
            p.pixels[i + 1] = Math.max(
              0,
              (p.pixels[i + 1] ?? 0) - dark,
            );
            p.pixels[i + 2] = Math.max(
              0,
              (p.pixels[i + 2] ?? 0) - dark,
            );
          }
        }
        p.updatePixels();
      },
    };

    // --- Spatial Hash ---

    class SpatialHash {
      cellSize: number;
      gridWidth: number;
      cells: Map<number, Segment[]>;

      constructor(cellSize: number, canvasSize: number) {
        this.cellSize = cellSize;
        this.gridWidth = Math.ceil(canvasSize / cellSize) + 1;
        this.cells = new Map();
      }

      _key(cx: number, cy: number): number {
        return cx + cy * this.gridWidth;
      }

      _cellCoords(x: number, y: number): { cx: number; cy: number } {
        return {
          cx: Math.floor(x / this.cellSize),
          cy: Math.floor(y / this.cellSize),
        };
      }

      insert(segment: Segment): void {
        const pad = segment.width / 2;
        const minX = Math.min(segment.x1, segment.x2) - pad;
        const maxX = Math.max(segment.x1, segment.x2) + pad;
        const minY = Math.min(segment.y1, segment.y2) - pad;
        const maxY = Math.max(segment.y1, segment.y2) + pad;

        const c0 = this._cellCoords(minX, minY);
        const c1 = this._cellCoords(maxX, maxY);

        for (let cy = c0.cy; cy <= c1.cy; cy++) {
          for (let cx = c0.cx; cx <= c1.cx; cx++) {
            const key = this._key(cx, cy);
            if (!this.cells.has(key)) this.cells.set(key, []);
            this.cells.get(key)!.push(segment);
          }
        }
      }

      query(x: number, y: number, radius: number): Segment[] {
        const results: Segment[] = [];
        const c0 = this._cellCoords(x - radius, y - radius);
        const c1 = this._cellCoords(x + radius, y + radius);

        const seen = new Set<Segment>();
        for (let cy = c0.cy; cy <= c1.cy; cy++) {
          for (let cx = c0.cx; cx <= c1.cx; cx++) {
            const key = this._key(cx, cy);
            const cell = this.cells.get(key);
            if (!cell) continue;
            for (const seg of cell) {
              if (!seen.has(seg)) {
                seen.add(seg);
                results.push(seg);
              }
            }
          }
        }
        return results;
      }

      clear(): void {
        this.cells.clear();
      }
    }

    // --- Collision Geometry ---

    function closestPointOnSegment(
      px: number,
      py: number,
      x1: number,
      y1: number,
      x2: number,
      y2: number,
    ): Point {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const lenSq = dx * dx + dy * dy;
      if (lenSq === 0) return { x: x1, y: y1 };
      let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
      t = Math.max(0, Math.min(1, t));
      return { x: x1 + t * dx, y: y1 + t * dy };
    }

    function segmentsIntersect(
      ax1: number,
      ay1: number,
      ax2: number,
      ay2: number,
      bx1: number,
      by1: number,
      bx2: number,
      by2: number,
    ): boolean {
      const d1 = (bx2 - bx1) * (ay1 - by1) - (by2 - by1) * (ax1 - bx1);
      const d2 = (bx2 - bx1) * (ay2 - by1) - (by2 - by1) * (ax2 - bx1);
      const d3 = (ax2 - ax1) * (by1 - ay1) - (ay2 - ay1) * (bx1 - ax1);
      const d4 = (ax2 - ax1) * (by2 - ay1) - (ay2 - ay1) * (bx2 - ax1);
      if (
        ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
        ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))
      ) {
        return true;
      }
      return false;
    }

    function segmentToSegmentDist(
      ax1: number,
      ay1: number,
      ax2: number,
      ay2: number,
      bx1: number,
      by1: number,
      bx2: number,
      by2: number,
    ): number {
      if (segmentsIntersect(ax1, ay1, ax2, ay2, bx1, by1, bx2, by2))
        return 0;
      const d1 = pointToSegmentDistSq(ax1, ay1, bx1, by1, bx2, by2);
      const d2 = pointToSegmentDistSq(ax2, ay2, bx1, by1, bx2, by2);
      const d3 = pointToSegmentDistSq(bx1, by1, ax1, ay1, ax2, ay2);
      const d4 = pointToSegmentDistSq(bx2, by2, ax1, ay1, ax2, ay2);
      return Math.sqrt(Math.min(d1, d2, d3, d4));
    }

    function pointToSegmentDistSq(
      px: number,
      py: number,
      x1: number,
      y1: number,
      x2: number,
      y2: number,
    ): number {
      const cp = closestPointOnSegment(px, py, x1, y1, x2, y2);
      const dx = px - cp.x;
      const dy = py - cp.y;
      return dx * dx + dy * dy;
    }

    function checkCollision(
      newSeg: Segment,
      hash: SpatialHash,
      curveId: number,
    ): boolean {
      const queryRadius =
        ps.stepLength +
        newSeg.width / 2 +
        ps.collisionMargin +
        hash.cellSize;
      const midX = (newSeg.x1 + newSeg.x2) / 2;
      const midY = (newSeg.y1 + newSeg.y2) / 2;
      const nearby = hash.query(midX, midY, queryRadius);

      for (const other of nearby) {
        if (other.curveId === curveId) {
          const gap = Math.abs(
            (newSeg.segIndex ?? 0) - (other.segIndex ?? 0),
          );
          const minGap = Math.max(
            20,
            Math.ceil(newSeg.width / ps.stepLength) + 10,
          );
          if (gap < minGap) {
            if (
              newSeg.growDir !== undefined &&
              other.growDir !== undefined
            ) {
              let diff =
                Math.abs(newSeg.growDir - other.growDir) % (Math.PI * 2);
              if (diff > Math.PI) diff = Math.PI * 2 - diff;
              if (diff < Math.PI / 2) continue;
            } else {
              continue;
            }
          }
        }

        const dist = segmentToSegmentDist(
          newSeg.x1,
          newSeg.y1,
          newSeg.x2,
          newSeg.y2,
          other.x1,
          other.y1,
          other.x2,
          other.y2,
        );

        const adx = newSeg.x2 - newSeg.x1;
        const ady = newSeg.y2 - newSeg.y1;
        const bdx = other.x2 - other.x1;
        const bdy = other.y2 - other.y1;
        const alen = Math.sqrt(adx * adx + ady * ady) || 1;
        const blen = Math.sqrt(bdx * bdx + bdy * bdy) || 1;
        const dotDir = Math.abs(
          (adx * bdx + ady * bdy) / (alen * blen),
        );
        const crossFactor = 1 - dotDir;
        const hw1 = newSeg.width / 2;
        const hw2 = other.width / 2;
        const minDist =
          ps.collisionMargin +
          hw1 +
          hw2 +
          crossFactor * Math.max(hw1, hw2) * 0.5;
        if (dist < minDist) return true;
      }
      return false;
    }

    // --- Curve Class ---

    class Curve {
      points: Point[];
      width: number;
      id: number;
      alive: boolean;
      segCounter: number;
      colorChunks: ColorChunk[];

      constructor(startX: number, startY: number, curveWidth: number, id: number) {
        this.points = [{ x: startX, y: startY }];
        this.width = curveWidth;
        this.id = id;
        this.alive = true;
        this.segCounter = 0;
        this.colorChunks = [];
      }

      grow(): boolean {
        if (!this.alive) return false;

        const last = this.points[this.points.length - 1]!;
        const angle = getFlowAngle(last.x, last.y);
        const nx = last.x + p.cos(angle) * ps.stepLength;
        const ny = last.y + p.sin(angle) * ps.stepLength;

        if (
          nx < ps.borderWidth ||
          nx > ps.canvasWidth - ps.borderWidth ||
          ny < ps.borderWidth ||
          ny > ps.canvasHeight - ps.borderWidth
        ) {
          this.alive = false;
          return false;
        }

        if (!fieldHasNoSingularities() && !isFieldCoherent(nx, ny)) {
          this.alive = false;
          return false;
        }

        {
          const travelAngle = p.atan2(ny - last.y, nx - last.x);
          const fieldAtNew = getFlowAngle(nx, ny);
          let diff = p.abs(travelAngle - fieldAtNew);
          if (diff > p.PI) diff = p.TWO_PI - diff;
          if (diff > p.HALF_PI) {
            this.alive = false;
            return false;
          }
        }

        if (this.points.length >= 2) {
          const prev = this.points[this.points.length - 2]!;
          const prevAngle = p.atan2(last.y - prev.y, last.x - prev.x);
          const newAngle = p.atan2(ny - last.y, nx - last.x);
          let diff = p.abs(newAngle - prevAngle);
          if (diff > p.PI) diff = p.TWO_PI - diff;
          if (diff > p.HALF_PI) {
            this.alive = false;
            return false;
          }

          if (diff > 0.001) {
            const r = ps.stepLength / diff;
            if (r < this.width / 2) {
              this.alive = false;
              return false;
            }
          }
        }

        const newSeg: Segment = {
          x1: last.x,
          y1: last.y,
          x2: nx,
          y2: ny,
          width: this.width,
          curveId: this.id,
          segIndex: this.segCounter,
          growDir: Math.atan2(ny - last.y, nx - last.x),
        };

        if (spatialHash && checkCollision(newSeg, spatialHash, this.id)) {
          this.alive = false;
          return false;
        }

        this.points.push({ x: nx, y: ny });
        this.segCounter++;

        if (spatialHash) spatialHash.insert(newSeg);

        return true;
      }

      growBackward(): boolean {
        if (!this.alive) return false;

        const first = this.points[0]!;
        const angle = getFlowAngle(first.x, first.y);
        const nx = first.x - p.cos(angle) * ps.stepLength;
        const ny = first.y - p.sin(angle) * ps.stepLength;

        if (
          nx < ps.borderWidth ||
          nx > ps.canvasWidth - ps.borderWidth ||
          ny < ps.borderWidth ||
          ny > ps.canvasHeight - ps.borderWidth
        ) {
          this.alive = false;
          return false;
        }

        if (!fieldHasNoSingularities() && !isFieldCoherent(nx, ny)) {
          this.alive = false;
          return false;
        }

        {
          const fieldAtNew = getFlowAngle(nx, ny);
          const forwardAngle = p.atan2(first.y - ny, first.x - nx);
          let diff = p.abs(fieldAtNew - forwardAngle);
          if (diff > p.PI) diff = p.TWO_PI - diff;
          if (diff > p.HALF_PI) {
            this.alive = false;
            return false;
          }
        }

        if (this.points.length >= 2) {
          const second = this.points[1]!;
          const prevAngle = p.atan2(
            second.y - first.y,
            second.x - first.x,
          );
          const newAngle = p.atan2(first.y - ny, first.x - nx);
          let diff = p.abs(newAngle - prevAngle);
          if (diff > p.PI) diff = p.TWO_PI - diff;
          if (diff > p.HALF_PI) {
            this.alive = false;
            return false;
          }

          if (diff > 0.001) {
            const r = ps.stepLength / diff;
            if (r < this.width / 2) {
              this.alive = false;
              return false;
            }
          }
        }

        this.segCounter--;
        const newSeg: Segment = {
          x1: nx,
          y1: ny,
          x2: first.x,
          y2: first.y,
          width: this.width,
          curveId: this.id,
          segIndex: this.segCounter,
          growDir: Math.atan2(first.y - ny, first.x - nx),
        };

        if (spatialHash && checkCollision(newSeg, spatialHash, this.id)) {
          this.alive = false;
          return false;
        }

        this.points.unshift({ x: nx, y: ny });

        if (spatialHash) spatialHash.insert(newSeg);

        return true;
      }

      smoothedPoints(): Point[] {
        let pts = this.points;
        if (pts.length < 5) return pts;

        const angDiff = (a: number, b: number): number => {
          let d = Math.abs(a - b) % (Math.PI * 2);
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

        while (start + 2 < end) {
          if (angDiff(segAngle(start), segAngle(start + 1)) > TRIM_THRESH)
            start++;
          else break;
        }
        while (end - 2 > start) {
          if (angDiff(segAngle(end - 2), segAngle(end - 1)) > TRIM_THRESH)
            end--;
          else break;
        }

        pts = pts.slice(start, end + 1);
        if (pts.length < 3) return pts;

        const clamp = (i: number): Point =>
          pts[Math.max(0, Math.min(pts.length - 1, i))]!;
        const smoothed: Point[] = [];
        for (let i = 0; i < pts.length; i++) {
          smoothed.push({
            x:
              (clamp(i - 2).x +
                clamp(i - 1).x * 2 +
                clamp(i).x * 3 +
                clamp(i + 1).x * 2 +
                clamp(i + 2).x) /
              9,
            y:
              (clamp(i - 2).y +
                clamp(i - 1).y * 2 +
                clamp(i).y * 3 +
                clamp(i + 1).y * 2 +
                clamp(i + 2).y) /
              9,
          });
        }
        return smoothed;
      }

      computeNormals(): Point[] {
        const pts = this.smoothedPoints();
        const normals: Point[] = [];

        for (let i = 0; i < pts.length; i++) {
          let nx: number;
          let ny: number;

          if (i === 0) {
            const pt0 = pts[0]!;
            const pt1 = pts[1]!;
            const dx = pt1.x - pt0.x;
            const dy = pt1.y - pt0.y;
            const len = Math.sqrt(dx * dx + dy * dy) || 1;
            nx = -dy / len;
            ny = dx / len;
          } else if (i === pts.length - 1) {
            const ptPrev = pts[i - 1]!;
            const ptCur = pts[i]!;
            const dx = ptCur.x - ptPrev.x;
            const dy = ptCur.y - ptPrev.y;
            const len = Math.sqrt(dx * dx + dy * dy) || 1;
            nx = -dy / len;
            ny = dx / len;
          } else {
            const ptPrev = pts[i - 1]!;
            const ptCur = pts[i]!;
            const ptNext = pts[i + 1]!;

            const dx1 = ptCur.x - ptPrev.x;
            const dy1 = ptCur.y - ptPrev.y;
            const len1 = Math.sqrt(dx1 * dx1 + dy1 * dy1) || 1;
            const nx1 = -dy1 / len1;
            const ny1 = dx1 / len1;

            const dx2 = ptNext.x - ptCur.x;
            const dy2 = ptNext.y - ptCur.y;
            const len2 = Math.sqrt(dx2 * dx2 + dy2 * dy2) || 1;
            const nx2 = -dy2 / len2;
            const ny2 = dx2 / len2;

            nx = (nx1 + nx2) / 2;
            ny = (ny1 + ny2) / 2;
            const nlen = Math.sqrt(nx * nx + ny * ny) || 1;
            nx /= nlen;
            ny /= nlen;

            const dot = nx1 * nx + ny1 * ny;
            if (dot < 0.5) {
              nx = nx1;
              ny = ny1;
            }
          }

          normals.push({ x: nx, y: ny });
        }

        return normals;
      }

      computeEdges(): { topEdge: Point[]; bottomEdge: Point[] } {
        const pts = this.smoothedPoints();
        const normals = this.computeNormals();
        const halfW = this.width / 2;
        const topEdge: Point[] = [];
        const bottomEdge: Point[] = [];

        for (let i = 0; i < pts.length; i++) {
          const pt = pts[i]!;
          const nm = normals[i]!;
          let boil = 0;
          if (ps.boilAmount > 0) {
            boil =
              (p.noise(i * 0.15, this.id * 7.3) - 0.5) * ps.boilAmount;
          }
          const hw = halfW + boil;

          topEdge.push({
            x: pt.x + nm.x * hw,
            y: pt.y + nm.y * hw,
          });
          bottomEdge.push({
            x: pt.x - nm.x * hw,
            y: pt.y - nm.y * hw,
          });
        }

        return { topEdge, bottomEdge };
      }

      display(): void {
        if (this.points.length < 2) return;

        if (ps.renderMode === 'outline') {
          this.displayOutline();
        } else if (ps.renderMode === 'softShapes') {
          this.displaySoftShapes();
        } else if (ps.renderMode === 'dots') {
          this.displayDots();
        } else {
          this.displaySuperBlocks();
        }
      }

      displayDots(): void {
        if (!this.colorChunks || this.colorChunks.length === 0) return;
        const pts = this.smoothedPoints();
        p.noStroke();

        const spacing = this.width;
        let distSinceLast = spacing;

        const chunkOf = new Array<number>(pts.length).fill(-1);
        for (let c = 0; c < this.colorChunks.length; c++) {
          const chunk = this.colorChunks[c]!;
          for (let i = chunk.startIdx; i <= chunk.endIdx; i++)
            chunkOf[i] = c;
        }

        for (let i = 0; i < pts.length; i++) {
          if ((chunkOf[i] ?? -1) === -1) continue;
          if (i > 0) {
            const prev = pts[i - 1]!;
            const cur = pts[i]!;
            const dx = cur.x - prev.x;
            const dy = cur.y - prev.y;
            distSinceLast += Math.sqrt(dx * dx + dy * dy);
          }
          if (distSinceLast >= spacing) {
            const cIdx = chunkOf[i]!;
            const chunk = this.colorChunks[cIdx]!;
            const pt = pts[i]!;
            p.noStroke();
            p.fill(chunk.color);
            p.circle(pt.x, pt.y, this.width);
            distSinceLast = 0;
          }
        }
      }

      displaySuperBlocks(): void {
        const { topEdge, bottomEdge } = this.computeEdges();

        if (ps.edgeStrokeWeight > 0) {
          p.stroke(0, 0, 0, ps.edgeStrokeOpacity * 2.55);
          p.strokeWeight(ps.edgeStrokeWeight);
        } else {
          p.noStroke();
        }

        if (!this.colorChunks || this.colorChunks.length === 0) {
          p.fill(30, 30, 30);
          p.beginShape();
          for (const pt of topEdge) p.vertex(pt.x, pt.y);
          for (let i = bottomEdge.length - 1; i >= 0; i--)
            p.vertex(bottomEdge[i]!.x, bottomEdge[i]!.y);
          p.endShape(p.CLOSE);
          return;
        }

        for (const chunk of this.colorChunks) {
          p.fill(chunk.color);
          p.beginShape();
          for (let i = chunk.startIdx; i <= chunk.endIdx; i++) {
            p.vertex(topEdge[i]!.x, topEdge[i]!.y);
          }
          for (let i = chunk.endIdx; i >= chunk.startIdx; i--) {
            p.vertex(bottomEdge[i]!.x, bottomEdge[i]!.y);
          }
          p.endShape(p.CLOSE);
        }
      }

      displayOutline(): void {
        const { topEdge, bottomEdge } = this.computeEdges();
        const sw = Math.max(1, this.width * 0.04);

        p.noFill();

        if (!this.colorChunks || this.colorChunks.length === 0) {
          p.stroke(30, 30, 30);
          p.strokeWeight(sw);
          p.beginShape();
          for (const pt of topEdge) p.vertex(pt.x, pt.y);
          for (let i = bottomEdge.length - 1; i >= 0; i--)
            p.vertex(bottomEdge[i]!.x, bottomEdge[i]!.y);
          p.endShape(p.CLOSE);
          return;
        }

        for (const chunk of this.colorChunks) {
          p.stroke(chunk.color);
          p.strokeWeight(sw);
          p.beginShape();
          for (let i = chunk.startIdx; i <= chunk.endIdx; i++) {
            p.vertex(topEdge[i]!.x, topEdge[i]!.y);
          }
          for (let i = chunk.endIdx; i >= chunk.startIdx; i--) {
            p.vertex(bottomEdge[i]!.x, bottomEdge[i]!.y);
          }
          p.endShape(p.CLOSE);
        }
      }

      displaySoftShapes(): void {
        const pts = this.smoothedPoints();
        const normals = this.computeNormals();
        const halfW = this.width / 2;
        const numStrokes = Math.max(
          3,
          Math.floor(this.width * ps.softStrokeDensity),
        );

        if (!this.colorChunks || this.colorChunks.length === 0) return;

        for (const chunk of this.colorChunks) {
          const col = p.color(chunk.color);
          col.setAlpha(ps.softStrokeOpacity * 2.55);
          p.stroke(col);
          p.strokeWeight(1);
          p.noFill();

          for (let s = 0; s < numStrokes; s++) {
            const t = (s / (numStrokes - 1)) * 2 - 1;
            const offset = t * halfW;

            p.beginShape();
            for (let i = chunk.startIdx; i <= chunk.endIdx; i++) {
              const pt = pts[i]!;
              const nm = normals[i]!;
              const noiseVal =
                (p.noise(i * 0.08, s * 0.3, this.id * 5.7) - 0.5) *
                ps.softStrokeNoise;
              const totalOffset = offset + noiseVal;
              const x = pt.x + nm.x * totalOffset;
              const y = pt.y + nm.y * totalOffset;
              p.vertex(x, y);
            }
            p.endShape();
          }
        }
      }
    }

    // --- Curve Generation helpers ---

    function skewedRandom(skew: number): number {
      const r = p.random();
      const exponent = Math.pow(11, -skew);
      return Math.pow(r, exponent);
    }

    function randomWidth(): number {
      const t = skewedRandom(ps.widthSkew);
      return ps.minWidth + t * (ps.maxWidth - ps.minWidth);
    }

    function fieldHasNoSingularities(): boolean {
      return ps.fieldLayers.every(
        (l: FieldLayer) =>
          FIELD_DEFS[l.type as FieldType] &&
          FIELD_DEFS[l.type as FieldType]!.noSingularities === true,
      );
    }

    function isFieldCoherent(x: number, y: number): boolean {
      const center = getFlowAngle(x, y);
      const r = ps.stepLength * 2;
      const samples = [
        getFlowAngle(x + r, y),
        getFlowAngle(x - r, y),
        getFlowAngle(x, y + r),
        getFlowAngle(x, y - r),
      ];
      for (const s of samples) {
        let diff = p.abs(s - center);
        if (diff > p.PI) diff = p.TWO_PI - diff;
        if (diff > p.HALF_PI) return false;
      }
      return true;
    }

    function isFieldCoherentDeep(x: number, y: number): boolean {
      const center = getFlowAngle(x, y);
      const radii = [
        ps.stepLength,
        ps.stepLength * 3,
        ps.stepLength * 6,
      ];
      for (const r of radii) {
        const samples = [
          getFlowAngle(x + r, y),
          getFlowAngle(x - r, y),
          getFlowAngle(x, y + r),
          getFlowAngle(x, y - r),
        ];
        for (const s of samples) {
          let diff = p.abs(s - center);
          if (diff > p.PI) diff = p.TWO_PI - diff;
          if (diff > p.HALF_PI) return false;
        }
      }
      return true;
    }

    function testGrow(
      startX: number,
      startY: number,
      curveWidth: number,
      curveId: number,
    ): boolean {
      if (
        !fieldHasNoSingularities() &&
        !isFieldCoherentDeep(startX, startY)
      )
        return false;

      const points: Point[] = [{ x: startX, y: startY }];

      for (let step = 0; step < ps.minCurveLength; step++) {
        const last = points[points.length - 1]!;
        const angle = getFlowAngle(last.x, last.y);
        const nx = last.x + p.cos(angle) * ps.stepLength;
        const ny = last.y + p.sin(angle) * ps.stepLength;

        if (
          nx < ps.borderWidth ||
          nx > ps.canvasWidth - ps.borderWidth ||
          ny < ps.borderWidth ||
          ny > ps.canvasHeight - ps.borderWidth
        ) {
          return false;
        }

        if (points.length >= 2) {
          const prev = points[points.length - 2]!;
          const prevAngle = p.atan2(last.y - prev.y, last.x - prev.x);
          const newAngle = p.atan2(ny - last.y, nx - last.x);
          let diff = p.abs(newAngle - prevAngle);
          if (diff > p.PI) diff = p.TWO_PI - diff;
          if (diff > p.PI * 0.7) return false;
        }

        const seg: Segment = {
          x1: last.x,
          y1: last.y,
          x2: nx,
          y2: ny,
          width: curveWidth,
          curveId: curveId,
        };
        if (spatialHash && checkCollision(seg, spatialHash, curveId)) {
          return false;
        }

        points.push({ x: nx, y: ny });
      }
      return true;
    }

    function generateCurves(): void {
      curves = [];
      spatialHash = new SpatialHash(
        150,
        Math.max(ps.canvasWidth, ps.canvasHeight),
      );

      let curveId = 0;
      let consecutiveFailures = 0;
      const bw = ps.borderWidth;
      const spawnInset = Math.max(bw, ps.marginInset + bw);
      const spawnW = ps.canvasWidth - spawnInset * 2;
      const spawnH = ps.canvasHeight - spawnInset * 2;
      const spawnOffset = spawnInset;
      const startTime = Date.now();

      while (consecutiveFailures < ps.maxSpawnAttempts) {
        if (Date.now() - startTime > ps.maxGenerationTime) break;
        const x = p.random(spawnOffset, spawnOffset + spawnW);
        const y = p.random(spawnOffset, spawnOffset + spawnH);
        const w = randomWidth();

        if (!testGrow(x, y, w, curveId)) {
          consecutiveFailures++;
          continue;
        }

        const curve = new Curve(x, y, w, curveId);

        for (let step = 0; step < ps.maxSteps; step++) {
          if (!curve.grow()) break;
        }

        curve.alive = true;
        for (let step = 0; step < ps.maxSteps; step++) {
          if (!curve.growBackward()) break;
        }

        const borderTol = Math.max(ps.stepLength, curve.width / 2);
        const nearBorder = (pt: Point): boolean =>
          pt.x <= bw + borderTol ||
          pt.x >= ps.canvasWidth - bw - borderTol ||
          pt.y <= bw + borderTol ||
          pt.y >= ps.canvasHeight - bw - borderTol;

        const firstPt = curve.points[0];
        const lastPt = curve.points[curve.points.length - 1];
        const touchesBorder =
          (firstPt !== undefined && nearBorder(firstPt)) ||
          (lastPt !== undefined && nearBorder(lastPt));

        if (
          curve.points.length >= ps.minCurveLength ||
          touchesBorder
        ) {
          curves.push(curve);
        }

        curveId++;
        consecutiveFailures = 0;
      }
    }

    function drawCurves(): void {
      for (const curve of curves) {
        curve.display();
      }
    }

    // --- SVG Export ---

    function svgPolygonPoints(
      topEdge: Point[],
      bottomEdge: Point[],
      startIdx: number,
      endIdx: number,
    ): string {
      const pts: string[] = [];
      for (let i = startIdx; i <= endIdx; i++) {
        const pt = topEdge[i]!;
        pts.push(`${pt.x.toFixed(2)},${pt.y.toFixed(2)}`);
      }
      for (let i = endIdx; i >= startIdx; i--) {
        const pt = bottomEdge[i]!;
        pts.push(`${pt.x.toFixed(2)},${pt.y.toFixed(2)}`);
      }
      return pts.join(' ');
    }

    function svgExportSuperBlocks(svgParts: string[], curve: Curve): void {
      const { topEdge, bottomEdge } = curve.computeEdges();
      const strokeAttr =
        ps.edgeStrokeWeight > 0
          ? ` stroke="rgba(0,0,0,${(ps.edgeStrokeOpacity / 100).toFixed(2)})" stroke-width="${ps.edgeStrokeWeight}"`
          : '';

      if (!curve.colorChunks || curve.colorChunks.length === 0) {
        const pts = svgPolygonPoints(
          topEdge,
          bottomEdge,
          0,
          topEdge.length - 1,
        );
        svgParts.push(
          `<polygon points="${pts}" fill="#1e1e1e"${strokeAttr}/>`,
        );
        return;
      }
      for (const chunk of curve.colorChunks) {
        const pts = svgPolygonPoints(
          topEdge,
          bottomEdge,
          chunk.startIdx,
          chunk.endIdx,
        );
        svgParts.push(
          `<polygon points="${pts}" fill="${chunk.color}"${strokeAttr}/>`,
        );
      }
    }

    function svgExportOutline(svgParts: string[], curve: Curve): void {
      const { topEdge, bottomEdge } = curve.computeEdges();
      const sw = Math.max(1, curve.width * 0.04).toFixed(2);

      if (!curve.colorChunks || curve.colorChunks.length === 0) {
        const pts = svgPolygonPoints(
          topEdge,
          bottomEdge,
          0,
          topEdge.length - 1,
        );
        svgParts.push(
          `<polygon points="${pts}" fill="none" stroke="#1e1e1e" stroke-width="${sw}"/>`,
        );
        return;
      }
      for (const chunk of curve.colorChunks) {
        const pts = svgPolygonPoints(
          topEdge,
          bottomEdge,
          chunk.startIdx,
          chunk.endIdx,
        );
        svgParts.push(
          `<polygon points="${pts}" fill="none" stroke="${chunk.color}" stroke-width="${sw}"/>`,
        );
      }
    }

    function svgExportSoftShapes(svgParts: string[], curve: Curve): void {
      const pts = curve.points;
      const normals = curve.computeNormals();
      const halfW = curve.width / 2;
      const numStrokes = Math.max(
        3,
        Math.floor(curve.width * ps.softStrokeDensity),
      );

      if (!curve.colorChunks || curve.colorChunks.length === 0) return;

      for (const chunk of curve.colorChunks) {
        const col = chunk.color;
        for (let s = 0; s < numStrokes; s++) {
          const t = (s / (numStrokes - 1)) * 2 - 1;
          const offset = t * halfW;
          const pathPts: string[] = [];
          for (let i = chunk.startIdx; i <= chunk.endIdx; i++) {
            const pt = pts[i]!;
            const nm = normals[i]!;
            const noiseVal =
              (p.noise(i * 0.08, s * 0.3, curve.id * 5.7) - 0.5) *
              ps.softStrokeNoise;
            const totalOffset = offset + noiseVal;
            const x = pt.x + nm.x * totalOffset;
            const y = pt.y + nm.y * totalOffset;
            pathPts.push(`${x.toFixed(2)},${y.toFixed(2)}`);
          }
          svgParts.push(
            `<polyline points="${pathPts.join(' ')}" fill="none" stroke="${col}" stroke-opacity="${(ps.softStrokeOpacity / 100).toFixed(2)}" stroke-width="1"/>`,
          );
        }
      }
    }

    function exportSVG(): void {
      const size = { w: ps.canvasWidth, h: ps.canvasHeight };
      const svgParts: string[] = [];
      svgParts.push(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${size.w}" height="${size.h}" viewBox="0 0 ${size.w} ${size.h}">`,
      );
      svgParts.push(
        `<rect width="${size.w}" height="${size.h}" fill="${currentPalette!.background}"/>`,
      );

      for (const curve of curves) {
        if (curve.points.length < 2) continue;

        if (ps.renderMode === 'softShapes') {
          svgExportSoftShapes(svgParts, curve);
        } else if (ps.renderMode === 'outline') {
          svgExportOutline(svgParts, curve);
        } else {
          svgExportSuperBlocks(svgParts, curve);
        }
      }

      if (ps.borderWidth > 0) {
        const bw = ps.borderWidth;
        const bg = currentPalette!.background;
        const w = size.w;
        const h = size.h;
        svgParts.push(
          `<rect x="0" y="0" width="${w}" height="${bw}" fill="${bg}"/>`,
        );
        svgParts.push(
          `<rect x="0" y="${h - bw}" width="${w}" height="${bw}" fill="${bg}"/>`,
        );
        svgParts.push(
          `<rect x="0" y="0" width="${bw}" height="${h}" fill="${bg}"/>`,
        );
        svgParts.push(
          `<rect x="${w - bw}" y="0" width="${bw}" height="${h}" fill="${bg}"/>`,
        );
      }

      svgParts.push('</svg>');
      const blob = new Blob([svgParts.join('\n')], {
        type: 'image/svg+xml',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fidenza-${ps.seed}.svg`;
      a.click();
      URL.revokeObjectURL(url);
    }


    // --- Render ---

    function render(): void {
      currentPalette = getPalette(ps.paletteKey);

      p.background(currentPalette.background);

      if (ps.renderMode === 'flowField') {
        drawFlowFieldDebug();
        p.noLoop();
        return;
      }

      generateCurves();

      if (ps.sortByWidth) {
        curves.sort((a, b) => b.width - a.width);
      }

      p.randomSeed(ps.seed + 1);
      for (const curve of curves) {
        assignColorChunks(curve);
      }

      drawCurves();

      if (ps.borderWidth > 0) {
        const bw = ps.borderWidth;
        const bg = currentPalette.background;
        p.noStroke();
        p.fill(bg);
        p.rect(0, 0, ps.canvasWidth, bw);
        p.rect(0, ps.canvasHeight - bw, ps.canvasWidth, bw);
        p.rect(0, 0, bw, ps.canvasHeight);
        p.rect(ps.canvasWidth - bw, 0, bw, ps.canvasHeight);
      }

      if (ps.texture !== 'none') {
        applyTexture();
      }

      p.noLoop();
    }

    // --- p5 lifecycle ---

    p.setup = (): void => {
      const canvas = p.createCanvas(ps.canvasWidth, ps.canvasHeight);
      canvas.parent(container);
      p.noLoop();
      p.randomSeed(ps.seed);
      p.noiseSeed(ps.seed);

      computeFlowField();
      render();
    };

    p.draw = (): void => {
      // draw is called once because noLoop() is set in setup and at end of render
    };
  };

  p5Instance = new p5(sketch);

  return {
    destroy(): void {
      p5Instance?.remove();
      p5Instance = null;
    },
    exportSvg: exportSVG,
  };
}
