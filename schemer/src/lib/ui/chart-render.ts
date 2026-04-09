// Pure drawing helpers for stripe-style charts with pixel-based gamut hatching.
//
// All functions are stateless — they take a canvas context and parameters,
// and draw. No DOM manipulation, no event listeners.

import { scaleLinear } from 'd3-scale';
import type { ScaleLinear } from 'd3-scale';

export const DPR = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;

// ============================================================================
// Layout constants
// ============================================================================

export const CHART_W = 460;
export const PLOT_H = 220;
export const BAR_H = 10;
export const VAL_H = 20;
export const GAP = 3;
export const PAD_X = 28;
export const PAD_T = 16;
export const PAD_B = 12;

export const PLOT_TOP = BAR_H + GAP + VAL_H + GAP;
export const TOTAL_H = PLOT_TOP + PLOT_H;

export const DX = PAD_X;
export const DY = PLOT_TOP + PAD_T;
export const DW = CHART_W - PAD_X * 2;
export const DH = PLOT_H - PAD_T - PAD_B;

const BORDER = '#d0cfca';
const PLOT_BG = '#f6f6f2';
export const CHROMA_THRESHOLD = 0.02;

// Hatching colors as RGBA bytes
const HATCH_R = 192,
  HATCH_G = 191,
  HATCH_B = 184,
  HATCH_A = 255;
const OUTLINE_R = 208,
  OUTLINE_G = 207,
  OUTLINE_B = 202;
const HATCH_SPACING = 5;

// ============================================================================
// Scale helpers
// ============================================================================

export function xsc(n: number): ScaleLinear<number, number> {
  return scaleLinear()
    .domain([0, n - 1])
    .range([DX, DX + DW]);
}

export function ysc(lo: number, hi: number): ScaleLinear<number, number> {
  return scaleLinear()
    .domain([lo, hi])
    .range([DY + DH, DY]);
}

// ============================================================================
// Color bar + value labels + frame
// ============================================================================

export function drawColorBar(ctx: CanvasRenderingContext2D, n: number, hexColors: string[]): void {
  const x = xsc(n);
  for (let i = 0; i < n; i++) {
    const x0 = i === 0 ? 0 : (x(i - 1)! + x(i)!) / 2;
    const x1 = i === n - 1 ? CHART_W : (x(i)! + x(i + 1)!) / 2;
    ctx.fillStyle = hexColors[i]!;
    ctx.fillRect(x0, 0, x1 - x0 + 0.5, BAR_H);
  }
}

export function drawValueLabels(
  ctx: CanvasRenderingContext2D,
  n: number,
  values: (number | null)[],
  fmt: (v: number | null) => string,
): void {
  const x = xsc(n);
  ctx.font = '10px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#5a5a50';
  for (let i = 0; i < n; i++) {
    ctx.fillText(fmt(values[i]!), x(i)!, BAR_H + GAP + 14);
  }
}

export function drawPlotFrame(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = PLOT_BG;
  ctx.fillRect(0, PLOT_TOP, CHART_W, PLOT_H);

  const borderTop = BAR_H;
  const borderBot = PLOT_TOP + PLOT_H;
  ctx.strokeStyle = BORDER;
  ctx.lineWidth = 1;

  ctx.beginPath();
  ctx.moveTo(0.5, borderTop + 0.5);
  ctx.lineTo(CHART_W - 0.5, borderTop + 0.5);
  ctx.lineTo(CHART_W - 0.5, borderBot - 0.5);
  ctx.lineTo(0.5, borderBot - 0.5);
  ctx.lineTo(0.5, borderTop + 0.5);
  ctx.stroke();
}

// ============================================================================
// Pixel-based gamut hatching using ImageData
// ============================================================================

/**
 * @param isImpossible - (plotX, plotY) => boolean
 *   plotX: 0..CHART_W-1, plotY: 0..PLOT_H-1
 */
export function drawGamutHatching(
  ctx: CanvasRenderingContext2D,
  isImpossible: (plotX: number, plotY: number) => boolean,
): void {
  const w = CHART_W;
  const h = PLOT_H;

  const bitmap = new Uint8Array(w * h);
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      if (isImpossible(px, py)) bitmap[py * w + px] = 1;
    }
  }

  const imgData = ctx.getImageData(0 * DPR, PLOT_TOP * DPR, w * DPR, h * DPR);
  const data = imgData.data;
  const imgW = imgData.width;
  const imgH = imgData.height;

  for (let dy = 0; dy < imgH; dy++) {
    const py = Math.floor(dy / DPR);
    for (let dx = 0; dx < imgW; dx++) {
      const px = Math.floor(dx / DPR);
      if (py >= h || px >= w) continue;
      if (!bitmap[py * w + px]) continue;

      const onHatchLine = (px + py) % HATCH_SPACING === 0;
      const isBoundary =
        (px > 0 && !bitmap[py * w + px - 1]) ||
        (px < w - 1 && !bitmap[py * w + px + 1]) ||
        (py > 0 && !bitmap[(py - 1) * w + px]) ||
        (py < h - 1 && !bitmap[(py + 1) * w + px]);

      if (onHatchLine || isBoundary) {
        const idx = (dy * imgW + dx) * 4;
        if (isBoundary) {
          data[idx] = OUTLINE_R;
          data[idx + 1] = OUTLINE_G;
          data[idx + 2] = OUTLINE_B;
          data[idx + 3] = HATCH_A;
        } else {
          data[idx] = HATCH_R;
          data[idx + 1] = HATCH_G;
          data[idx + 2] = HATCH_B;
          data[idx + 3] = HATCH_A;
        }
      }
    }
  }

  ctx.putImageData(imgData, 0 * DPR, PLOT_TOP * DPR);
}

// ============================================================================
// Data line with per-point coloring
// ============================================================================

export function drawDataLine(
  ctx: CanvasRenderingContext2D,
  n: number,
  values: number[],
  hexColors: string[],
  yScale: ScaleLinear<number, number>,
): void {
  if (n < 2) return;
  const x = xsc(n);

  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (let i = 0; i < n - 1; i++) {
    const x1 = x(i)!,
      y1 = yScale(values[i]!)!;
    const x2 = x(i + 1)!,
      y2 = yScale(values[i + 1]!)!;
    const grad = ctx.createLinearGradient(x1, 0, x2, 0);
    grad.addColorStop(0, hexColors[i]!);
    grad.addColorStop(1, hexColors[i + 1]!);
    ctx.strokeStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  for (let i = 0; i < n; i++) {
    const cx = x(i)!,
      cy = yScale(values[i]!)!;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hexColors[i]!;
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}
