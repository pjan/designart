<script lang="ts">
  /**
   * Single canvas chart with progressive hatching, interactive drag,
   * optional limit line, and drag value preview.
   *
   * @component
   */

  import { untrack } from 'svelte';
  import type { ScaleLinear } from 'd3-scale';
  import {
    CHART_W,
    TOTAL_H,
    DPR,
    xsc,
    ysc,
    drawColorBar,
    drawValueLabels,
    drawPlotFrame,
    drawGamutHatching,
    drawDataLine,
  } from '$ui/chart-render.js';
  import { hitTest, pointerToDataValue } from '../../chart-logic.js';

  let {
    title,
    n,
    values,
    hexColors,
    valueLabelValues,
    yDomain,
    isImpossible = null as ((px: number, py: number) => boolean) | null,
    limitLine = null as number[] | null,
    interactive = false,
    indexMap = null as number[] | null,
    clampDrag = null as ((val: number, idx: number) => number) | null,
    onDragCommit = null as ((idx: number, val: number) => void) | null,
  }: {
    title: string;
    n: number;
    values: number[];
    hexColors: string[];
    valueLabelValues: (number | null)[];
    yDomain: [number, number];
    isImpossible?: ((px: number, py: number) => boolean) | null;
    limitLine?: number[] | null;
    interactive?: boolean;
    indexMap?: number[] | null;
    clampDrag?: ((val: number, idx: number) => number) | null;
    onDragCommit?: ((idx: number, val: number) => void) | null;
  } = $props();

  let el = $state<HTMLCanvasElement | null>(null);
  let staticSnapshot: ImageData | null = null;
  let dragIndex = $state<number | null>(null);
  let dragValues: number[] | null = null;
  let hatchTimeoutId: ReturnType<typeof setTimeout> | null = null;
  let isDragging = $state(false);
  // True once the canvas has been drawn to at least once with a full (hatched)
  // frame. Used to skip the intermediate unhatched frame on updates, matching
  // the original swap-canvas behaviour where old content stayed visible until
  // the new hatch pass was ready.
  let hasContent = false;

  // y-scale kept in sync with the last full redraw; used by drag handlers
  let currentY: ScaleLinear<number, number> | null = null;

  const formatValue = (v: number | null) => (v !== null ? v.toFixed(1) : '—');

  // Set canvas physical dimensions on first use and return the 2D context
  // with a clean DPR transform. setTransform resets any accumulated scaling
  // from prior draw passes without needing save/restore around every redraw.
  function getCtx(): CanvasRenderingContext2D | null {
    if (!el) return null;
    if (el.width !== CHART_W * DPR || el.height !== TOTAL_H * DPR) {
      el.width = CHART_W * DPR;
      el.height = TOTAL_H * DPR;
    }
    const ctx = el.getContext('2d');
    if (!ctx) return null;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    return ctx;
  }

  // ── Drawing helpers ──

  function drawLimitLine(
    ctx: CanvasRenderingContext2D,
    count: number,
    line: number[] | null,
    yScale: ScaleLinear<number, number>,
  ) {
    if (!line || count < 2) return;
    const x = xsc(count);
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(90, 90, 80, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x(0), yScale(line[0]!));
    for (let i = 1; i < count; i++) {
      ctx.lineTo(x(i), yScale(line[i]!));
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawDragPreview(
    ctx: CanvasRenderingContext2D,
    pointX: number,
    pointY: number,
    value: number,
    _scale: number,
  ) {
    const label = value.toFixed(value < 1 ? 4 : 1);
    ctx.save();
    ctx.font = '10px monospace';
    const metrics = ctx.measureText(label);
    const padX = 4,
      padY = 2;
    const w = metrics.width + padX * 2;
    const h = 14 + padY * 2;
    // Position: to the right of the point, offset up
    let lx = pointX + 10;
    let ly = pointY - h / 2;
    // Keep within canvas bounds
    if (lx + w > CHART_W - 4) lx = pointX - w - 10;
    if (ly < 4) ly = 4;
    if (ly + h > TOTAL_H - 4) ly = TOTAL_H - h - 4;
    // Background
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.strokeStyle = 'rgba(90, 90, 80, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(lx, ly, w, h, 3);
    ctx.fill();
    ctx.stroke();
    // Text
    ctx.fillStyle = '#1a1a18';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, lx + padX, ly + h / 2);
    ctx.restore();
  }

  // ── Full redraw ──

  function redraw() {
    if (!el || dragIndex !== null) return;

    if (hatchTimeoutId) {
      clearTimeout(hatchTimeoutId);
      hatchTimeoutId = null;
    }

    const ctx = getCtx();
    if (!ctx) return;

    // Empty chart: render frame, color bar, and labels but no data line
    if (n < 1 || !values || values.length < 1) {
      ctx.clearRect(0, 0, CHART_W, TOTAL_H);
      const labels = valueLabelValues;
      const colors = hexColors;
      const labelCount = labels?.length ?? 0;
      if (labelCount > 0) {
        drawColorBar(ctx, labelCount, colors);
        drawValueLabels(ctx, labelCount, labels, formatValue);
      }
      drawPlotFrame(ctx);
      return;
    }

    // Snapshot ALL reactive props
    const count = n;
    const dataValues = values;
    const colors = hexColors;
    const labels = valueLabelValues;
    const gamutIsImpossible = isImpossible;
    const isInteractive = interactive;
    const line = limitLine;

    const yScale = ysc(yDomain[0], yDomain[1]);
    currentY = yScale;

    if (gamutIsImpossible) {
      if (!hasContent) {
        // First render only: show something immediately while the expensive
        // pixel-scan runs. On updates the old content stays visible (no clear)
        // until the deferred pass is ready — matching the original off-screen
        // canvas behaviour where the old canvas remained in the DOM until swap.
        ctx.clearRect(0, 0, CHART_W, TOTAL_H);
        drawColorBar(ctx, count, colors);
        drawValueLabels(ctx, count, labels, formatValue);
        drawPlotFrame(ctx);
        drawLimitLine(ctx, count, line, yScale);
        drawDataLine(ctx, count, dataValues, colors, yScale);
      }

      hatchTimeoutId = setTimeout(() => {
        untrack(() => {
          hatchTimeoutId = null;
          if (dragIndex !== null || !el) return;

          const ctx2 = getCtx();
          if (!ctx2) return;
          ctx2.clearRect(0, 0, CHART_W, TOTAL_H);
          drawColorBar(ctx2, count, colors);
          drawValueLabels(ctx2, count, labels, formatValue);
          drawPlotFrame(ctx2);
          drawGamutHatching(ctx2, gamutIsImpossible);
          drawLimitLine(ctx2, count, line, yScale);

          if (isInteractive) {
            staticSnapshot = ctx2.getImageData(0, 0, CHART_W * DPR, TOTAL_H * DPR);
          }

          drawDataLine(ctx2, count, dataValues, colors, yScale);
          hasContent = true;
        });
      }, 0);
    } else {
      ctx.clearRect(0, 0, CHART_W, TOTAL_H);
      drawColorBar(ctx, count, colors);
      drawValueLabels(ctx, count, labels, formatValue);
      drawPlotFrame(ctx);
      drawLimitLine(ctx, count, line, yScale);

      if (isInteractive) {
        staticSnapshot = ctx.getImageData(0, 0, CHART_W * DPR, TOTAL_H * DPR);
      }

      drawDataLine(ctx, count, dataValues, colors, yScale);
      hasContent = true;
    }
  }

  $effect(() => {
    void { n, values, hexColors, valueLabelValues, yDomain, isImpossible, interactive, limitLine };
    untrack(() => redraw());
  });

  // ── Drag interaction ──

  function onPointerMove(e: PointerEvent) {
    if (!interactive || !el) return;
    if (dragIndex !== null) {
      if (!staticSnapshot || !currentY) return;
      const raw = pointerToDataValue(e.offsetY, el.offsetWidth, currentY);
      const clamped = clampDrag ? clampDrag(raw, dragIndex) : raw;
      dragValues = values.slice();
      dragValues[dragIndex] = clamped;
      const ctx = el.getContext('2d');
      if (!ctx) return;
      // putImageData writes to physical pixel coords; reset transform afterward
      ctx.putImageData(staticSnapshot, 0, 0);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      drawLimitLine(ctx, dragValues.length, limitLine, currentY);
      drawDataLine(ctx, dragValues.length, dragValues, hexColors, currentY);
      const x = xsc(dragValues.length);
      drawDragPreview(ctx, x(dragIndex), currentY(clamped), clamped, 1);
    } else {
      if (!currentY) return;
      const hit = hitTest(e.offsetX, e.offsetY, el.offsetWidth, n, values, currentY);
      el.style.cursor = hit >= 0 ? 'ns-resize' : 'crosshair';
    }
  }

  function onPointerDown(e: PointerEvent) {
    if (!interactive || !el || !currentY) return;
    const hit = hitTest(e.offsetX, e.offsetY, el.offsetWidth, n, values, currentY);
    if (hit < 0) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    dragIndex = hit;
    dragValues = values.slice();
    el.style.cursor = 'ns-resize';
    isDragging = true;
  }

  function onEndDrag() {
    if (dragIndex === null) return;
    if (!dragValues) return;
    const finalIndex = dragIndex;
    const finalValue = dragValues[dragIndex]!;
    dragIndex = null;
    dragValues = null;
    isDragging = false;
    if (el) el.style.cursor = 'crosshair';
    const mappedIdx = indexMap ? indexMap[finalIndex]! : finalIndex;
    onDragCommit?.(mappedIdx, finalValue);
  }
</script>

<div class="chart-container">
  <h4>{title}</h4>
  <canvas
    bind:this={el}
    class:interactive
    class:is-dragging={isDragging}
    aria-label="{title} chart"
    onpointermove={onPointerMove}
    onpointerdown={onPointerDown}
    onpointerup={onEndDrag}
    onpointercancel={onEndDrag}
  ></canvas>
</div>

<style>
  .chart-container {
    background: var(--bg-surface);
    border: 1px solid var(--border-light);
    border-radius: var(--radius-sm);
    padding: 8px 8px 4px;
    overflow: hidden;
  }

  .chart-container h4 {
    font-size: 12px;
    font-weight: 600;
    color: var(--text);
    margin-bottom: 6px;
  }

  canvas {
    width: 100%;
    display: block;
    border-radius: 3px;
  }

  canvas.interactive {
    cursor: crosshair;
  }

  canvas.is-dragging {
    cursor: ns-resize;
  }
</style>
