import { describe, expect, it } from 'vitest';
import * as geometry from '../../src/lib/geometry';

describe('geometry public API', () => {
  it('exports the angle helper surface', () => {
    expect(typeof geometry.angleClockwiseDistance).toBe('function');
    expect(typeof geometry.angleCounterClockwiseDistance).toBe('function');
    expect(typeof geometry.angleDifference).toBe('function');
    expect(typeof geometry.angleDistance).toBe('function');
    expect(typeof geometry.angleNormalize).toBe('function');
    expect(typeof geometry.angleNormalizeSigned).toBe('function');
    expect(typeof geometry.angleWithin).toBe('function');
    expect(typeof geometry.lerpAngle).toBe('function');
  });

  it('exports the vec2 helper surface', () => {
    expect(typeof geometry.vec2).toBe('function');
    expect(typeof geometry.vec2Add).toBe('function');
    expect(typeof geometry.vec2Angle).toBe('function');
    expect(typeof geometry.vec2AngleBetween).toBe('function');
    expect(typeof geometry.vec2Clamp).toBe('function');
    expect(typeof geometry.vec2ClampLength).toBe('function');
    expect(typeof geometry.vec2Clone).toBe('function');
    expect(typeof geometry.vec2Cross).toBe('function');
    expect(typeof geometry.vec2Dist).toBe('function');
    expect(typeof geometry.vec2DistSq).toBe('function');
    expect(typeof geometry.vec2Dot).toBe('function');
    expect(typeof geometry.vec2Equals).toBe('function');
    expect(typeof geometry.vec2FromAngle).toBe('function');
    expect(typeof geometry.vec2Length).toBe('function');
    expect(typeof geometry.vec2LengthSq).toBe('function');
    expect(typeof geometry.vec2Lerp).toBe('function');
    expect(typeof geometry.vec2Negate).toBe('function');
    expect(typeof geometry.vec2Normalize).toBe('function');
    expect(typeof geometry.vec2Perpendicular).toBe('function');
    expect(typeof geometry.vec2Project).toBe('function');
    expect(typeof geometry.vec2Reflect).toBe('function');
    expect(typeof geometry.vec2Rotate).toBe('function');
    expect(typeof geometry.vec2Scale).toBe('function');
    expect(typeof geometry.vec2Sub).toBe('function');
  });

  it('exports the vec3 helper surface', () => {
    expect(typeof geometry.vec3).toBe('function');
    expect(typeof geometry.vec3Add).toBe('function');
    expect(typeof geometry.vec3AngleBetween).toBe('function');
    expect(typeof geometry.vec3ClampLength).toBe('function');
    expect(typeof geometry.vec3Clone).toBe('function');
    expect(typeof geometry.vec3Cross).toBe('function');
    expect(typeof geometry.vec3Dist).toBe('function');
    expect(typeof geometry.vec3DistSq).toBe('function');
    expect(typeof geometry.vec3Dot).toBe('function');
    expect(typeof geometry.vec3Equals).toBe('function');
    expect(typeof geometry.vec3Length).toBe('function');
    expect(typeof geometry.vec3LengthSq).toBe('function');
    expect(typeof geometry.vec3Lerp).toBe('function');
    expect(typeof geometry.vec3Negate).toBe('function');
    expect(typeof geometry.vec3Normalize).toBe('function');
    expect(typeof geometry.vec3Project).toBe('function');
    expect(typeof geometry.vec3Reflect).toBe('function');
    expect(typeof geometry.vec3Reject).toBe('function');
    expect(typeof geometry.vec3RotateAroundAxis).toBe('function');
    expect(typeof geometry.vec3Scale).toBe('function');
    expect(typeof geometry.vec3SetLength).toBe('function');
    expect(typeof geometry.vec3Sub).toBe('function');
  });

  it('exports the 3D plane, basis, bounds, intersection, SDF, and polyhedra surfaces', () => {
    expect(typeof geometry.basis3FromForward).toBe('function');
    expect(typeof geometry.basis3FromNormal).toBe('function');
    expect(typeof geometry.basis3Normalize).toBe('function');
    expect(typeof geometry.plane3).toBe('function');
    expect(typeof geometry.plane3SignedDistance).toBe('function');
    expect(typeof geometry.plane3ProjectPoint).toBe('function');
    expect(typeof geometry.plane3ContainsPoint).toBe('function');
    expect(typeof geometry.pointInHalfSpace3).toBe('function');
    expect(typeof geometry.pointInConvexPlanes3).toBe('function');
    expect(typeof geometry.orientPlanesTowardPoint3).toBe('function');
    expect(typeof geometry.normalizeAABB3).toBe('function');
    expect(typeof geometry.expandAABB3).toBe('function');
    expect(typeof geometry.unionAABB3).toBe('function');
    expect(typeof geometry.aabb3Intersects).toBe('function');
    expect(typeof geometry.aabb3ContainsPoint).toBe('function');
    expect(typeof geometry.aabb3ForPoints).toBe('function');
    expect(typeof geometry.aabb3ForSegment).toBe('function');
    expect(typeof geometry.aabb3ForSphere).toBe('function');
    expect(typeof geometry.aabb3ForShape).toBe('function');
    expect(typeof geometry.aabb3Center).toBe('function');
    expect(typeof geometry.aabb3Size).toBe('function');
    expect(typeof geometry.rayPlaneIntersection).toBe('function');
    expect(typeof geometry.linePlaneIntersection).toBe('function');
    expect(typeof geometry.segmentPlaneIntersection).toBe('function');
    expect(typeof geometry.raySphereIntersection).toBe('function');
    expect(typeof geometry.lineSphereIntersection).toBe('function');
    expect(typeof geometry.segmentSphereIntersection).toBe('function');
    expect(typeof geometry.rayAABB3Intersection).toBe('function');
    expect(typeof geometry.sdfSphere3).toBe('function');
    expect(typeof geometry.sdfAABB3).toBe('function');
    expect(typeof geometry.sdfBox3).toBe('function');
    expect(typeof geometry.sdfPlane3).toBe('function');
    expect(typeof geometry.sdfConvexPlanes3).toBe('function');
    expect(typeof geometry.sdfForShape3).toBe('function');
    expect(typeof geometry.orientedBoxPlanes3).toBe('function');
    expect(typeof geometry.regularBipyramidPlanes3).toBe('function');
    expect(typeof geometry.regularPrismPlanes3).toBe('function');
    expect(typeof geometry.tetrahedronPlanes3).toBe('function');
    expect(typeof geometry.octahedronPlanes3).toBe('function');
  });

  it('exports the bezier helper surface', () => {
    expect(typeof geometry.adaptiveCubicBezierToPolyline).toBe('function');
    expect(typeof geometry.adaptiveQuadraticBezierToPolyline).toBe('function');
    expect(typeof geometry.cubicBezier).toBe('function');
    expect(typeof geometry.cubicBezierBounds).toBe('function');
    expect(typeof geometry.cubicBezierClone).toBe('function');
    expect(typeof geometry.cubicBezierFromQuadratic).toBe('function');
    expect(typeof geometry.cubicBezierLength).toBe('function');
    expect(typeof geometry.cubicBezierNormal).toBe('function');
    expect(typeof geometry.cubicBezierPoint).toBe('function');
    expect(typeof geometry.cubicBezierReverse).toBe('function');
    expect(typeof geometry.cubicBezierSplit).toBe('function');
    expect(typeof geometry.cubicBezierTangent).toBe('function');
    expect(typeof geometry.cubicBezierToPolyline).toBe('function');
    expect(typeof geometry.quadraticBezier).toBe('function');
    expect(typeof geometry.quadraticBezierBounds).toBe('function');
    expect(typeof geometry.quadraticBezierClone).toBe('function');
    expect(typeof geometry.quadraticBezierLength).toBe('function');
    expect(typeof geometry.quadraticBezierNormal).toBe('function');
    expect(typeof geometry.quadraticBezierPoint).toBe('function');
    expect(typeof geometry.quadraticBezierReverse).toBe('function');
    expect(typeof geometry.quadraticBezierSplit).toBe('function');
    expect(typeof geometry.quadraticBezierTangent).toBe('function');
    expect(typeof geometry.quadraticBezierToPolyline).toBe('function');
  });

  it('exports the polygon boolean helper surface', () => {
    expect(typeof geometry.clipPolygonToAABB).toBe('function');
    expect(typeof geometry.clipPolygonToPolygon).toBe('function');
    expect(typeof geometry.polygonBoolean).toBe('function');
    expect(typeof geometry.polygonDifference).toBe('function');
    expect(typeof geometry.polygonIntersection).toBe('function');
    expect(typeof geometry.polygonSet).toBe('function');
    expect(typeof geometry.polygonSetArea).toBe('function');
    expect(typeof geometry.polygonSetBounds).toBe('function');
    expect(typeof geometry.polygonSetContains).toBe('function');
    expect(typeof geometry.polygonSetFromPolygon).toBe('function');
    expect(typeof geometry.polygonSetFromRing).toBe('function');
    expect(typeof geometry.polygonSetIsEmpty).toBe('function');
    expect(typeof geometry.polygonSetToPolygons).toBe('function');
    expect(typeof geometry.polygonUnion).toBe('function');
    expect(typeof geometry.polygonXor).toBe('function');
  });

  it('exports the polygon extension helper surface', () => {
    expect(typeof geometry.convexHull).toBe('function');
    expect(typeof geometry.polygonPerimeter).toBe('function');
    expect(typeof geometry.isConvex).toBe('function');
    expect(typeof geometry.isClockwise).toBe('function');
    expect(typeof geometry.polygonEdges).toBe('function');
    expect(typeof geometry.polygonContainsWithBoundary).toBe('function');
    expect(typeof geometry.closestPointOnPolygon).toBe('function');
    expect(typeof geometry.regularPolygon).toBe('function');
    expect(typeof geometry.starPolygon).toBe('function');
    expect(typeof geometry.isometricQuad).toBe('function');
    expect(typeof geometry.steppedPolygon).toBe('function');
    expect(typeof geometry.polygonOffset).toBe('function');
    expect(typeof geometry.polygonShrink).toBe('function');
    expect(typeof geometry.roundPolygonCorners).toBe('function');
  });

  it('exports the intersection helper surface', () => {
    expect(typeof geometry.rayCircleIntersection).toBe('function');
    expect(typeof geometry.lineCircleIntersection).toBe('function');
    expect(typeof geometry.segmentCircleIntersection).toBe('function');
    expect(typeof geometry.rayAABBIntersection).toBe('function');
    expect(typeof geometry.circleIntersections).toBe('function');
    expect(typeof geometry.arcBounds).toBe('function');
    expect(typeof geometry.arcToPolyline).toBe('function');
  });

  it('exports the triangulation helper surface', () => {
    expect(typeof geometry.delaunayTriangulate).toBe('function');
    expect(typeof geometry.triangleMeshArea).toBe('function');
    expect(typeof geometry.triangleMeshBounds).toBe('function');
    expect(typeof geometry.triangleMeshTriangles).toBe('function');
    expect(typeof geometry.triangulatePolygon).toBe('function');
    expect(typeof geometry.triangulatePolygonRegion).toBe('function');
    expect(typeof geometry.triangulatePolygonRing).toBe('function');
    expect(typeof geometry.triangulatePolygonSet).toBe('function');
  });
});
