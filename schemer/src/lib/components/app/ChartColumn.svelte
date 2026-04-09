<script lang="ts">
  /**
   * A column of 3 charts (Lightness, Chroma, Hue).
   * All data is computed in a single $derived to minimize reactive overhead.
   */

  import Chart from './Chart.svelte';
  import { maxChromaMulti } from '../../chart-logic.js';
  import { DX, DW, PLOT_TOP, CHROMA_THRESHOLD, CHART_W, xsc as makeXsc } from '$ui/chart-render.js';
  import { ysc } from '$ui/chart-render.js';
  import type { GeneratedPalette } from '../../types.js';
  import {
    buildChartSource,
    resolveHueOverridesHue,
    resolveHueOverridesLevel,
    resolveDragIndices,
    resolveChromaDragH,
    resolveHueDragC,
  } from '../../chart-column-logic.js';

  let {
    palette,
    hueIndex = 0,
    levelIndex = 0,
    mode = 'hue' as 'hue' | 'level',
    onDragCommit = null as
      | ((hueIdx: number, levelIdx: number, override: { H: number; C: number }) => void)
      | null,
  }: {
    palette: GeneratedPalette;
    hueIndex?: number;
    levelIndex?: number;
    mode?: 'hue' | 'level';
    onDragCommit?:
      | ((hueIdx: number, levelIdx: number, override: { H: number; C: number }) => void)
      | null;
  } = $props();

  // Single $derived that computes ALL chart data at once.
  // This avoids dozens of individual $derived values with their tracking overhead.
  let chartData = $derived.by(() => {
    const source = buildChartSource(palette.rows, hueIndex, levelIndex, mode);
    const { colors, n } = source;

    const hex = colors.map((c) => c.hex);
    const lValues = colors.map((c) => c.L);

    // Hue override values (for chroma chart gamut boundary)
    const hueOverrides =
      source.kind === 'hue'
        ? resolveHueOverridesHue(hueIndex, n, source.row.hue, palette.colorOverrides)
        : resolveHueOverridesLevel(
            levelIndex,
            source.rowIndices,
            source.hues,
            palette.colorOverrides,
          );

    // Chroma ceiling
    let chromaCeil = 0.05;
    const isGrayRow = source.kind === 'hue' && source.row.hue === null;
    if (!isGrayRow) {
      const gamutCeil = Math.max(
        ...colors.map((col, i) => maxChromaMulti(col.L, hueOverrides[i]!)),
        0.05,
      );
      chromaCeil = Math.ceil(gamutCeil * 10) / 10 + 0.05;
    }

    // Hue angle values (filter achromatic for hue-detail)
    let hueAngleVals: (number | null)[];
    let filteredHueVals: number[];
    let filteredHueHex: string[];
    let filteredHueIdxMap: number[] | null;
    if (source.kind === 'hue') {
      hueAngleVals = colors.map((c) => (c.C > 0.005 ? c.H : null));
      const fv: number[] = [],
        fh: string[] = [],
        fi: number[] = [];
      hueAngleVals.forEach((h, i) => {
        if (h !== null) {
          fv.push(h);
          fh.push(colors[i]!.hex);
          fi.push(i);
        }
      });
      filteredHueVals = fv;
      filteredHueHex = fh;
      filteredHueIdxMap = fi.length !== n ? fi : null;
    } else {
      const levelHueVals = colors.map((c) => c.H); // number[] — level mode, all chromatic
      hueAngleVals = levelHueVals;
      filteredHueVals = levelHueVals;
      filteredHueHex = hex;
      filteredHueIdxMap = null;
    }

    const hasHue = source.kind === 'hue' ? source.row.hue !== null : true;

    // Pre-build isImpossible closures with ALL values captured as plain locals
    const lightnessValues = [...lValues];
    const hueAngles = [...hueOverrides];
    const count = n;

    let lightnessIsImpossible: ((px: number, py: number) => boolean) | null = null;
    if (hasHue) {
      if (source.kind === 'hue') {
        const rowHue = source.row.hue as number;
        const lightnessScale = ysc(0, 1);
        lightnessIsImpossible = (px: number, py: number) => {
          const L = lightnessScale.invert(PLOT_TOP + py);
          if (L <= 0 || L >= 1) return true;
          return maxChromaMulti(L, rowHue) < CHROMA_THRESHOLD;
        };
      } else {
        const hueList = [...source.hues]; // number[] — no cast needed
        const lightnessScale = ysc(0, 1);
        lightnessIsImpossible = (px: number, py: number) => {
          const t = Math.max(0, Math.min(1, (px - DX) / DW));
          const fracIdx = t * (count - 1);
          const lo = Math.floor(fracIdx);
          const hi = Math.min(lo + 1, count - 1);
          const H = hueList[lo]! + (hueList[hi]! - hueList[lo]!) * (fracIdx - lo);
          const L = lightnessScale.invert(PLOT_TOP + py);
          if (L <= 0 || L >= 1) return true;
          return maxChromaMulti(L, H) < CHROMA_THRESHOLD;
        };
      }
    }

    let chromaIsImpossible: ((px: number, py: number) => boolean) | null = null;
    if (hasHue) {
      const chromaScale = ysc(0, chromaCeil);

      // Pre-compute gamut boundary for every pixel column across the full
      // chart width. Between data points: linear L/H interpolation (matches
      // the data line). Beyond the first/last data point: linear extrapolation
      // so the boundary continues naturally at the edges.
      const W = CHART_W;
      const gamutBoundary = new Float64Array(W);
      const xPos = makeXsc(count);

      for (let px = 0; px < W; px++) {
        let L, H;
        const x0 = xPos(0),
          xLast = xPos(count - 1);

        if (count < 2) {
          L = lightnessValues[0]!;
          H = hueAngles[0]!;
        } else if (px <= x0) {
          // Left of first point — extrapolate
          const dx = xPos(1) - x0;
          const f = dx > 0 ? (px - x0) / dx : 0;
          L = lightnessValues[0]! + (lightnessValues[1]! - lightnessValues[0]!) * f;
          H = hueAngles[0]! + (hueAngles[1]! - hueAngles[0]!) * f;
        } else if (px >= xLast) {
          // Right of last point — extrapolate
          const dx = xLast - xPos(count - 2);
          const f = dx > 0 ? (px - xLast) / dx : 0;
          L =
            lightnessValues[count - 1]! +
            (lightnessValues[count - 1]! - lightnessValues[count - 2]!) * f;
          H = hueAngles[count - 1]! + (hueAngles[count - 1]! - hueAngles[count - 2]!) * f;
        } else {
          // Between data points — linear interpolation
          const t = Math.max(0, Math.min(1, (px - DX) / DW));
          const fracIdx = t * (count - 1);
          const lo = Math.floor(fracIdx);
          const hi = Math.min(lo + 1, count - 1);
          const frac = fracIdx - lo;
          L = lightnessValues[lo]! + (lightnessValues[hi]! - lightnessValues[lo]!) * frac;
          H = hueAngles[lo]! + (hueAngles[hi]! - hueAngles[lo]!) * frac;
        }

        L = Math.max(0.001, Math.min(0.999, L));
        gamutBoundary[px] = maxChromaMulti(L, H);
      }

      chromaIsImpossible = (px: number, py: number) => {
        const C = chromaScale.invert(PLOT_TOP + py);
        if (C <= 0) return false;
        const col = Math.max(0, Math.min(W - 1, Math.round(px)));
        return C > gamutBoundary[col]!;
      };
    }

    // In even chroma mode, clamp drag to the even chroma cap (not just gamut max).
    // In max mode, clamp to gamut max only.
    const chromaMode = palette.chromaMode;
    const chromaValues = palette.chromaValues ? [...palette.chromaValues] : null;
    const chromaClamp = (val: number, i: number) => {
      const gamutMax = maxChromaMulti(lightnessValues[i]!, hueAngles[i]!);
      let ceil = gamutMax;
      if (chromaMode === 'even' && chromaValues) {
        // In hue-detail, i is the level index directly.
        // In level-detail, i is the point index (chromatic row index).
        // The even chroma cap applies per-level, so for level-detail it's the same level for all points.
        const levelIdx = source.kind === 'hue' ? i : levelIndex;
        ceil = Math.min(gamutMax, chromaValues[levelIdx] ?? gamutMax);
      }
      return Math.max(0, Math.min(ceil, val));
    };

    // Even chroma limit line values for the Chroma chart.
    // In hue-detail: one cap per level (from palette.chromaValues).
    // In level-detail: same cap for all points (the selected level's cap).
    let chromaLimitLine: number[] | null = null;
    if (chromaMode === 'even' && chromaValues && hasHue) {
      if (source.kind === 'hue') {
        chromaLimitLine = chromaValues.slice();
      } else {
        const cap = chromaValues[levelIndex] ?? null;
        chromaLimitLine = cap !== null ? Array(n).fill(cap) : null;
      }
    }

    return {
      source,
      n,
      hex,
      hasHue,
      lValues,
      lLabels: lValues.map((v) => v * 100),
      cValues: colors.map((c) => c.C),
      cLabels: colors.map((c) => c.C * 100),
      chromaCeil,
      hueAngleVals,
      filteredHueVals,
      filteredHueHex,
      filteredHueIdxMap,
      lightnessIsImpossible,
      chromaIsImpossible,
      chromaClamp,
      chromaLimitLine,
      hueOverrides: hueAngles,
    };
  });

  // Drag handlers
  function handleChromaDragCommit(idx: number, C: number) {
    if (!onDragCommit) return;
    const isHue = chartData.source.kind === 'hue';
    const { hueIdx, lvlIdx } = resolveDragIndices(isHue, hueIndex, idx, levelIndex);
    const H = resolveChromaDragH(hueIdx, lvlIdx, palette.rows, palette.colorOverrides);
    onDragCommit(hueIdx, lvlIdx, { H: Math.round(H), C });
  }

  function handleHueDragCommit(idx: number, H: number) {
    if (!onDragCommit) return;
    const isHue = chartData.source.kind === 'hue';
    const { hueIdx, lvlIdx } = resolveDragIndices(isHue, hueIndex, idx, levelIndex);
    const C = resolveHueDragC(
      isHue,
      hueIdx,
      lvlIdx,
      levelIndex,
      palette.rows,
      palette.colorOverrides,
    );
    onDragCommit(hueIdx, lvlIdx, { H: Math.round(H), C });
  }
</script>

{#if chartData}
  {@const d = chartData}
  <div class="chart-column">
    <Chart
      title="Lightness"
      n={d.n}
      values={d.lValues}
      hexColors={d.hex}
      valueLabelValues={d.lLabels}
      yDomain={[0, 1]}
      isImpossible={d.lightnessIsImpossible}
    />
    <Chart
      title="Chroma"
      n={d.n}
      values={d.cValues}
      hexColors={d.hex}
      valueLabelValues={d.cLabels}
      yDomain={[0, d.chromaCeil]}
      isImpossible={d.chromaIsImpossible}
      limitLine={d.chromaLimitLine}
      interactive={d.hasHue}
      indexMap={d.source.kind === 'hue' ? null : d.source.rowIndices}
      clampDrag={d.chromaClamp}
      onDragCommit={handleChromaDragCommit}
    />
    <Chart
      title="Hue"
      n={d.filteredHueVals.length}
      values={d.filteredHueVals}
      hexColors={d.filteredHueVals.length > 0 ? d.filteredHueHex : d.hex}
      valueLabelValues={d.hueAngleVals}
      yDomain={[0, 360]}
      interactive={d.hasHue && d.filteredHueVals.length >= 2}
      indexMap={d.source.kind === 'hue' ? d.filteredHueIdxMap : d.source.rowIndices}
      clampDrag={(val) => ((val % 360) + 360) % 360}
      onDragCommit={handleHueDragCommit}
    />
  </div>
{/if}

<style>
  .chart-column {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
</style>
