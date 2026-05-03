import { describe, expect, it } from 'vitest';
import { sceneToSvg } from '../../../src/lib/algorithms/stairwaves/engine.ts';
import { createStairwavesParams } from '../../../src/lib/algorithms/stairwaves/params.ts';
import { generateStairwavesScene } from '../../../src/lib/algorithms/stairwaves/scene.ts';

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

  it('respects exact wave count for Sand & Sea in Expert rendering', () => {
    const params = createStairwavesParams();
    params.palette.activePaletteName = 'Sand & Sea';
    params.structure.waveCount = 'High';
    params.structure.exactWaveCount = 12;

    expect(generateStairwavesScene(params).bands).toHaveLength(13);
  });

  it('keeps low wave-count compositions sparse', () => {
    const params = createStairwavesParams();
    params.palette.activePaletteName = 'The Blues';
    params.structure.waveCount = 'Low';
    params.structure.exactWaveCount = 6;

    expect(generateStairwavesScene(params).bands).toHaveLength(6);
  });

  it('adds the source top coverage band when the loop bounds include it', () => {
    const params = createStairwavesParams();
    params.palette.activePaletteName = 'The Blues';
    params.structure.waveCount = 'Medium';
    params.structure.exactWaveCount = 10;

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

  it('allows exact wave counts below the source Low trait range in Expert rendering', () => {
    const params = createStairwavesParams();
    params.palette.activePaletteName = 'The Blues';
    params.structure.exactWaveCount = 2;

    expect(generateStairwavesScene(params).bands).toHaveLength(2);
  });

  it('exports an SVG with vector bands and frame', () => {
    const params = createStairwavesParams();
    params.structure.exactWaveCount = 4;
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
    params.structure.exactWaveCount = 10;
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
