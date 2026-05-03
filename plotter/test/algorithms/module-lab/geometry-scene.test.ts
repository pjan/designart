import { describe, expect, it } from 'vitest';
import {
  createModuleLabParams,
  type ModuleLabGeometryMode,
} from '../../../src/lib/algorithms/module-lab/params.ts';
import { buildGeometryScene } from '../../../src/lib/algorithms/module-lab/scenes/geometry-scene.ts';
import { polygonSetArea, triangleMeshArea } from '../../../src/lib/geometry';

describe('module-lab geometry scene', () => {
  it.each<ModuleLabGeometryMode>(['vec2', 'vec3', 'angle', 'bezier', 'boolean', 'triangulation'])(
    'builds scene data for %s mode',
    (mode) => {
      const params = createModuleLabParams();
      params.scene = 'geometry';
      params.geometry.mode = mode;

      const scene = buildGeometryScene(params);

      expect(scene.mode).toBe(mode);
      expect(scene.rows.length).toBeGreaterThan(0);
      expect(scene.stats[0]).toBe(`mode: ${mode}`);
    },
  );

  it('uses public 3D geometry functions for vec3 mode fixtures', () => {
    const params = createModuleLabParams();
    params.scene = 'geometry';
    params.geometry.mode = 'vec3';

    const scene = buildGeometryScene(params);

    expect(scene.vec3?.basis.right).toBeDefined();
    expect(scene.vec3?.boxPlanes).toHaveLength(6);
    expect(scene.vec3?.rayBox.points.length).toBeGreaterThan(0);
    expect(scene.rows.some((row) => row.label === 'rayAABB3 hits')).toBe(true);
  });

  it('uses public polygon boolean functions for boolean mode fixtures', () => {
    const params = createModuleLabParams();
    params.scene = 'geometry';
    params.geometry.mode = 'boolean';
    params.geometry.booleanOperation = 'difference';
    params.geometry.booleanFixture = 'hole';

    const scene = buildGeometryScene(params);

    expect(scene.boolean?.operation).toBe('difference');
    expect(scene.boolean?.output.regions[0]?.holes?.length).toBe(1);
    expect(scene.boolean?.containsProbe).toBe(false);
    expect(polygonSetArea(scene.boolean?.output ?? { regions: [] })).toBeGreaterThan(0);
  });

  it('uses public polygon triangulation functions for polygon fixtures', () => {
    const params = createModuleLabParams();
    params.scene = 'geometry';
    params.geometry.mode = 'triangulation';
    params.geometry.triangulationKind = 'polygon';
    params.geometry.triangulationPolygonFixture = 'hole';

    const scene = buildGeometryScene(params);

    expect(scene.triangulation?.kind).toBe('polygon');
    expect(scene.triangulation?.polygonInput?.regions[0]?.holes?.length).toBe(1);
    expect(scene.triangulation?.mesh.triangles.length).toBeGreaterThan(0);
    expect(triangleMeshArea(scene.triangulation?.mesh ?? { vertices: [], triangles: [] })).toBeGreaterThan(0);
  });

  it('uses public Delaunay triangulation functions for point fixtures', () => {
    const params = createModuleLabParams();
    params.scene = 'geometry';
    params.geometry.mode = 'triangulation';
    params.geometry.triangulationKind = 'delaunay';
    params.geometry.triangulationPointFixture = 'jitteredGrid';
    params.geometry.triangulationPointCount = 36;

    const scene = buildGeometryScene(params);

    expect(scene.triangulation?.kind).toBe('delaunay');
    expect(scene.triangulation?.points).toHaveLength(36);
    expect(scene.triangulation?.delaunay?.halfedges.length).toBe(scene.triangulation?.delaunay?.triangles.length);
    expect(scene.triangulation?.mesh.triangles.length).toBeGreaterThan(0);
  });
});
