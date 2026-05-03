import { describe, expect, it } from 'vitest';
import {
  sceneToSvg,
  stairwavesBandPathD,
  stairwavesCurvePathD,
} from '../../../src/lib/algorithms/stairwaves/engine.ts';
import { createStairwavesParams } from '../../../src/lib/algorithms/stairwaves/params.ts';
import {
  generateStairwavesScene,
  mixHex,
  rgba,
  sampleStairwavesBoundaryY,
} from '../../../src/lib/algorithms/stairwaves/scene.ts';

function bandGeometrySignature(scene: ReturnType<typeof generateStairwavesScene>): string {
  return JSON.stringify(
    scene.bands.map((band) => ({
      upper: band.upper,
      lower: band.lower,
      polygon: band.polygon,
    })),
  );
}

function surfaceSignature(scene: ReturnType<typeof generateStairwavesScene>): string {
  return JSON.stringify({
    hatches: scene.hatches.map((hatch) => hatch.points),
    shadows: scene.shadows.map((shadow) => shadow.points),
  });
}

function pointInPolygon(
  point: { x: number; y: number },
  polygon: { x: number; y: number }[],
): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const a = polygon[i];
    const b = polygon[j];
    if (!a || !b) continue;
    const intersects =
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y || 1) + a.x;
    if (intersects) inside = !inside;
  }
  return inside;
}

function yAtBoundary(boundary: { x: number; y: number }[], x: number): number {
  const exact = boundary.find((point) => Math.abs(point.x - x) < 0.001);
  if (exact) return exact.y;
  const sorted = [...boundary].sort((a, b) => a.x - b.x);
  for (let index = 0; index < sorted.length - 1; index += 1) {
    const a = sorted[index];
    const b = sorted[index + 1];
    if (!a || !b || x < a.x || x > b.x) continue;
    const span = b.x - a.x || 1;
    return a.y + (b.y - a.y) * ((x - a.x) / span);
  }
  return sorted[0]?.y ?? 0;
}

describe('generateStairwavesScene', () => {
  it('uses shared color parsing for rgba and hex mixing', () => {
    expect(rgba('fff', 128)).toBe('rgba(255, 255, 255, 0.5019607843137255)');
    expect(mixHex('#000000', '#ffffff', 0.5)).toBe('#808080');
  });

  it('builds shared SVG path data for curves and bands', () => {
    const upper = [
      { x: 0, y: 10 },
      { x: 50, y: 20 },
      { x: 100, y: 10 },
    ];
    const lower = [
      { x: 0, y: 100 },
      { x: 100, y: 100 },
    ];

    expect(stairwavesCurvePathD(upper)).toBe(
      'M 0.000 10.000 C 8.333 11.667 33.333 20.000 50.000 20.000 C 66.667 20.000 91.667 11.667 100.000 10.000 Z',
    );
    expect(stairwavesBandPathD(upper, lower)).toBe(
      'M 0.000 10.000 C 8.333 11.667 33.333 20.000 50.000 20.000 C 66.667 20.000 91.667 11.667 100.000 10.000 L 100.000 100.000 C 83.333 100.000 16.667 100.000 0.000 100.000 Z',
    );
  });

  it('samples boundaries consistently regardless of point order', () => {
    const boundary = [
      { x: 100, y: 50 },
      { x: 0, y: 100 },
      { x: 200, y: 0 },
    ];

    expect(sampleStairwavesBoundaryY(boundary, 50)).toBeCloseTo(75, 5);
    expect(sampleStairwavesBoundaryY([...boundary].reverse(), 50)).toBeCloseTo(75, 5);
    expect(sampleStairwavesBoundaryY(boundary, -20)).toBeCloseTo(100, 5);
    expect(sampleStairwavesBoundaryY(boundary, 220)).toBeCloseTo(0, 5);
  });

  it('is deterministic for identical params', () => {
    const params = createStairwavesParams();
    params.structure.seed = 123;
    params.contour.seed = 456;
    params.palette.seed = 789;
    params.outline.seed = 101112;
    params.surface.seed = 131415;
    params.material.seed = 161718;

    expect(generateStairwavesScene(params)).toEqual(generateStairwavesScene(params));
  });

  it('changing palette does not alter geometry or surface placement', () => {
    const a = createStairwavesParams();
    const b = createStairwavesParams();
    a.palette.activePaletteName = 'The Blues';
    b.palette.activePaletteName = 'Rainbow';

    const sceneA = generateStairwavesScene(a);
    const sceneB = generateStairwavesScene(b);
    expect(bandGeometrySignature(sceneB)).toBe(bandGeometrySignature(sceneA));
    expect(surfaceSignature(sceneB)).toBe(surfaceSignature(sceneA));
  });

  it('changing outline does not alter band geometry', () => {
    const a = createStairwavesParams();
    const b = createStairwavesParams();
    a.outline.enabled = false;
    a.outline.weight = 0;
    b.outline.enabled = true;
    b.outline.weight = 12;

    expect(bandGeometrySignature(generateStairwavesScene(b))).toBe(
      bandGeometrySignature(generateStairwavesScene(a)),
    );
  });

  it('respects target wave count for Sand & Sea in Expert rendering', () => {
    const params = createStairwavesParams();
    params.palette.activePaletteName = 'Sand & Sea';
    params.structure.waveCount = 'High';
    params.structure.targetWaveCount = 12;

    expect(generateStairwavesScene(params).bands).toHaveLength(13);
  });

  it('keeps low wave-count compositions sparse', () => {
    const params = createStairwavesParams();
    params.palette.activePaletteName = 'The Blues';
    params.structure.waveCount = 'Low';
    params.structure.targetWaveCount = 6;

    expect(generateStairwavesScene(params).bands).toHaveLength(6);
  });

  it('adds the source top coverage band when the loop bounds include it', () => {
    const params = createStairwavesParams();
    params.palette.activePaletteName = 'The Blues';
    params.structure.waveCount = 'Medium';
    params.structure.targetWaveCount = 10;

    expect(generateStairwavesScene(params).bands).toHaveLength(11);
  });

  it('covers the visible canvas with stacked bands', () => {
    const params = createStairwavesParams();
    const scene = generateStairwavesScene(params);
    const xs = [scene.width * 0.1, scene.width * 0.35, scene.width * 0.65, scene.width * 0.9];
    const ys = Array.from({ length: 19 }, (_, index) => 1 + ((scene.height - 2) * index) / 18);

    for (const x of xs) {
      for (const y of ys) {
        expect(
          scene.bands.some((band) => pointInPolygon({ x, y }, band.polygon)),
          `expected stacked bands to cover x=${x}, y=${y}`,
        ).toBe(true);
      }
    }
  });

  it('applies contour repair strength to the repaired upper contours', () => {
    const repaired = createStairwavesParams();
    const unrepaired = createStairwavesParams();
    repaired.structure.targetWaveCount = 10;
    unrepaired.structure.targetWaveCount = 10;
    repaired.contour.repairStrength = 1;
    unrepaired.contour.repairStrength = 0;

    const repairedScene = generateStairwavesScene(repaired);
    const unrepairedScene = generateStairwavesScene(unrepaired);
    const repairedTop = repairedScene.bands.at(-1)?.upper.map((point) => point.y) ?? [];

    expect(bandGeometrySignature(repairedScene)).not.toBe(bandGeometrySignature(unrepairedScene));
    expect(
      repairedTop.some((y) => y < 0),
      `expected repaired top contour to be pushed above the canvas, got ${repairedTop.join(', ')}`,
    ).toBe(true);
  });

  it('keeps the first wave near the bottom and varies boundaries horizontally', () => {
    const params = createStairwavesParams();
    const scene = generateStairwavesScene(params);
    const firstBand = scene.bands[0];
    expect(firstBand).toBeDefined();
    if (!firstBand) return;

    const firstUpperY = firstBand.upper.map((point) => point.y);
    expect(Math.min(...firstUpperY)).toBeGreaterThan(scene.height * 0.65);

    const boundaryRanges = scene.bands.map((band) => {
      const ys = band.upper.map((point) => point.y);
      return Math.max(...ys) - Math.min(...ys);
    });
    expect(
      boundaryRanges.some((range) => range > scene.height * 0.05),
      `expected visible horizontal boundary variation, got ranges ${boundaryRanges.join(', ')}`,
    ).toBe(true);
  });

  it('does not mutate completed band boundaries while preparing the next band', () => {
    const params = createStairwavesParams();
    const scene = generateStairwavesScene(params);

    for (const band of scene.bands) {
      const uniqueUpperXs = band.upper
        .filter((point, index, points) => {
          const previous = points[index - 1];
          return !previous || previous.x !== point.x;
        })
        .map((point) => point.x);
      expect(uniqueUpperXs).toEqual([...uniqueUpperXs].sort((a, b) => a - b));
    }
  });

  it('uses the exact control-point count in Expert rendering', () => {
    const sparse = createStairwavesParams();
    const dense = createStairwavesParams();
    sparse.palette.activePaletteName = 'The Blues';
    dense.palette.activePaletteName = 'The Blues';
    sparse.contour.turbulence = 'Low';
    dense.contour.turbulence = 'Low';
    sparse.contour.controlPointCount = 2;
    dense.contour.controlPointCount = 6;

    const sparseScene = generateStairwavesScene(sparse);
    const denseScene = generateStairwavesScene(dense);
    expect(sparseScene.bands[0]?.upper.length).toBeLessThan(denseScene.bands[0]?.upper.length ?? 0);
  });

  it('allows target wave counts below the source Low trait range in Expert rendering', () => {
    const params = createStairwavesParams();
    params.palette.activePaletteName = 'The Blues';
    params.structure.targetWaveCount = 2;

    expect(generateStairwavesScene(params).bands).toHaveLength(2);
  });

  it('exports an SVG with vector bands and frame', () => {
    const params = createStairwavesParams();
    params.structure.targetWaveCount = 4;
    params.surface.hatchDensity = 20;
    params.surface.shadowDensity = 20;

    const svg = sceneToSvg(generateStairwavesScene(params));
    expect(svg).toContain('<svg');
    expect(svg).toContain('<path');
    expect(svg).toContain('<rect');
    expect(svg).toContain('stroke-width');
  });

  it('anchors shadows to the lower shared boundary without a highlight stroke', () => {
    const params = createStairwavesParams();
    params.palette.activePaletteName = 'The Blues';
    params.structure.waveCount = 'Medium';
    params.structure.targetWaveCount = 10;
    params.surface.shadowDensity = 10;

    const scene = generateStairwavesScene(params);
    const shadow = scene.shadows[0];
    expect(shadow).toBeDefined();
    if (!shadow) return;

    const band = scene.bands.find((candidate) => candidate.index === shadow.bandIndex);
    expect(band).toBeDefined();
    const lowerStart = band?.lower.find((point) => point.x === 0);
    expect(lowerStart).toBeDefined();
    expect(shadow.points[0]?.y).toBeCloseTo(lowerStart?.y ?? 0, 5);
    expect(shadow.stroke).toBeUndefined();

    const svg = sceneToSvg(scene);
    expect(svg).not.toContain('stroke="#ffffff" stroke-opacity');
  });

  it('keeps generated surface vertices inside their owning band span', () => {
    const params = createStairwavesParams();
    const scene = generateStairwavesScene(params);

    for (const surface of [...scene.hatches, ...scene.shadows]) {
      const band = scene.bands.find((candidate) => candidate.index === surface.bandIndex);
      expect(band).toBeDefined();
      if (!band) continue;

      for (const point of surface.points) {
        const upper = yAtBoundary(band.upper, point.x);
        const lower = yAtBoundary(band.lower, point.x);
        const minY = Math.min(upper, lower) - 1e-6;
        const maxY = Math.max(upper, lower) + params.surface.shadowDepth + 1e-6;
        expect(point.y).toBeGreaterThanOrEqual(minY);
        expect(point.y).toBeLessThanOrEqual(maxY);
      }
    }
  });

  it('renders shared-fill hatches as open strokes', () => {
    const params = createStairwavesParams();
    params.structure.targetWaveCount = 8;
    params.surface.hatchDensity = 120;
    params.surface.shadowDensity = 0;

    const scene = generateStairwavesScene(params);
    expect(scene.hatches.length).toBeGreaterThan(0);
    expect(scene.hatches.every((hatch) => hatch.closed === false)).toBe(true);

    const svg = sceneToSvg(scene);
    const hatchPath = svg
      .split('\n')
      .find((line) => line.includes('fill="none"') && line.includes('stroke-opacity'));
    expect(hatchPath).toBeDefined();
    expect(hatchPath).not.toContain(' Z"');
  });

  it('keeps hatches following wave contours rather than fixed horizontal lines', () => {
    const params = createStairwavesParams();
    params.structure.targetWaveCount = 8;
    params.contour.controlPointCount = 6;
    params.contour.noiseAmplitude = 1.25;
    params.surface.hatchDensity = 180;
    params.surface.shadowDensity = 0;

    const scene = generateStairwavesScene(params);
    const yRanges = scene.hatches.map((hatch) => {
      const ys = hatch.points.map((point) => point.y);
      return Math.max(...ys) - Math.min(...ys);
    });

    expect(
      yRanges.some((range) => range > scene.height * 0.015),
      `expected at least one hatch to follow a wavy contour, got ranges ${yRanges.join(', ')}`,
    ).toBe(true);
    expect(
      scene.hatches.some((hatch) => hatch.points.length > 24),
      `expected smoothed hatch contours to be densely sampled, got lengths ${scene.hatches
        .map((hatch) => hatch.points.length)
        .join(', ')}`,
    ).toBe(true);

    const relativeDrifts = scene.hatches.map((hatch) => {
      const band = scene.bands.find((candidate) => candidate.index === hatch.bandIndex);
      const first = hatch.points[0];
      const last = hatch.points[hatch.points.length - 1];
      if (!band || !first || !last) return 0;

      const relativePosition = (point: { x: number; y: number }) => {
        const upper = yAtBoundary(band.upper, point.x);
        const lower = yAtBoundary(band.lower, point.x);
        const minY = Math.min(upper, lower);
        const span = Math.max(1, Math.abs(lower - upper));
        return (point.y - minY) / span;
      };

      return Math.abs(relativePosition(last) - relativePosition(first));
    });

    expect(
      relativeDrifts.some((drift) => drift > 0.025),
      `expected at least one hatch to drift through the band, got ${relativeDrifts.join(', ')}`,
    ).toBe(true);
  });

  it('returns only finite scene geometry', () => {
    const params = createStairwavesParams();
    params.structure.targetWaveCount = 21;
    params.contour.controlPointCount = 6;
    params.surface.hatchDensity = 500;
    params.surface.shadowDensity = 500;
    params.surface.unevenSurface = 'TRUE';

    const scene = generateStairwavesScene(params);
    const points = [
      ...scene.bands.flatMap((band) => [...band.upper, ...band.lower, ...band.polygon]),
      ...scene.hatches.flatMap((hatch) => hatch.points),
      ...scene.shadows.flatMap((shadow) => shadow.points),
    ];

    expect(points.length).toBeGreaterThan(0);
    for (const point of points) {
      expect(Number.isFinite(point.x)).toBe(true);
      expect(Number.isFinite(point.y)).toBe(true);
    }
  });

  it('does not add fill-colored seam strokes when outline is off', () => {
    const params = createStairwavesParams();
    params.outline.enabled = false;
    params.outline.weight = 0;
    params.surface.hatchDensity = 0;
    params.surface.shadowDensity = 0;

    const scene = generateStairwavesScene(params);
    const svg = sceneToSvg(scene);
    for (const band of scene.bands) {
      expect(svg).not.toContain(`fill="${band.fill}" stroke="${band.fill}" stroke-width="3"`);
    }
  });
});
