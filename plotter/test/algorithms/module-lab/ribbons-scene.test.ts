import { describe, expect, it } from 'vitest';
import {
  createModuleLabParams,
  type ModuleLabRibbonSegmentMode,
  type ModuleLabRibbonWidthType,
} from '../../../src/lib/algorithms/module-lab/params.ts';
import { buildRibbonsScene } from '../../../src/lib/algorithms/module-lab/scenes/ribbons-scene.ts';

describe('module-lab ribbons scene', () => {
  const widthTypes: readonly ModuleLabRibbonWidthType[] = [
    'constant',
    'trapezoid',
    'triangle',
    'samples',
    'sineModulated',
    'calligraphic',
  ];

  it.each(widthTypes)('builds deterministic ribbon scene data for width profile %s', (widthType) => {
    const params = createModuleLabParams();
    params.scene = 'ribbons';
    params.canvasWidth = 420;
    params.canvasHeight = 360;
    params.ribbons.widthType = widthType;
    params.ribbons.resampleCount = 48;
    params.ribbons.segmentMode = 'standard';

    const first = buildRibbonsScene(params);
    const second = buildRibbonsScene(params);

    expect(first.spine).toHaveLength(48);
    expect(first.geometry.points.length).toBeGreaterThan(4);
    expect(first.mesh.vertices.length).toBeGreaterThan(0);
    expect(first.mesh.indices.length).toBeGreaterThan(0);
    expect(first.chunks.length).toBeGreaterThan(0);
    expect(first.dots.length).toBeGreaterThan(0);
    expect(signature(first)).toEqual(signature(second));
  });

  it.each<ModuleLabRibbonSegmentMode>(['standard', 'superBlocks', 'chunkedBlocks', 'square', 'singleBody'])(
    'exposes segment range mode %s',
    (segmentMode) => {
      const params = createModuleLabParams();
      params.scene = 'ribbons';
      params.ribbons.segmentMode = segmentMode;
      params.ribbons.resampleCount = 64;

      const scene = buildRibbonsScene(params);

      expect(scene.ranges.length).toBeGreaterThan(0);
      expect(scene.chunks.length).toBeGreaterThan(0);
      expect(scene.singleBodyRanges).toHaveLength(1);
      expect(scene.squareRanges.length).toBeGreaterThan(0);
      expect(scene.chunkedRanges.length).toBeGreaterThan(0);
    },
  );

  it('builds clipping, simplification, from-edges, and chunk-local triangulation artifacts', () => {
    const params = createModuleLabParams();
    params.scene = 'ribbons';
    params.ribbons.showClipped = true;
    params.ribbons.showSimplified = true;
    params.ribbons.chunkLocalV = true;
    params.ribbons.segmentMode = 'chunkedBlocks';

    const scene = buildRibbonsScene(params);

    expect(scene.clippedPolygon.length).toBeGreaterThan(0);
    expect(scene.simplified.spine.length).toBeLessThanOrEqual(scene.geometry.spine.length);
    expect(scene.fromEdges.points).toHaveLength(scene.geometry.points.length);
    expect(scene.chunkMeshes.length).toBe(scene.chunks.length);
    for (const mesh of scene.chunkMeshes) {
      for (const vertex of mesh.vertices) {
        expect(vertex.uv[1]).toBeGreaterThanOrEqual(0);
        expect(vertex.uv[1]).toBeLessThanOrEqual(1);
        expect(vertex.lateralD).toBeGreaterThanOrEqual(-1);
        expect(vertex.lateralD).toBeLessThanOrEqual(1);
      }
    }
  });
});

function signature(scene: ReturnType<typeof buildRibbonsScene>) {
  return {
    spine: scene.spine.slice(0, 5).map(roundPoint),
    bounds: {
      minX: Number(scene.ribbonBounds.minX.toFixed(3)),
      minY: Number(scene.ribbonBounds.minY.toFixed(3)),
      maxX: Number(scene.ribbonBounds.maxX.toFixed(3)),
      maxY: Number(scene.ribbonBounds.maxY.toFixed(3)),
    },
    ranges: scene.ranges.map((range) => [range.startIdx, range.endIdx, range.role, range.side ?? '']),
    metrics: {
      width: Number(scene.metrics.sampledWidthAtMid.toFixed(3)),
      chunks: scene.metrics.chunks,
      dots: scene.metrics.dots,
      tris: scene.metrics.meshTriangles,
    },
  };
}

function roundPoint(point: { x: number; y: number }) {
  return {
    x: Number(point.x.toFixed(3)),
    y: Number(point.y.toFixed(3)),
  };
}
