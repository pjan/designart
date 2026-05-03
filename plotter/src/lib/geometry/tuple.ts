import type { Vec2, Vec2Tuple } from './types.ts';
import { pointInPolygon, polygonArea, polygonCentroid, signedPolygonArea } from './polygon.ts';

export function vec2FromTuple(point: Vec2Tuple): Vec2 {
  return { x: point[0], y: point[1] };
}

export function tupleFromVec2(point: Vec2): [number, number] {
  return [point.x, point.y];
}

function tuplePolygonToVec2(points: readonly Vec2Tuple[]): Vec2[] {
  return points.map(vec2FromTuple);
}

export function tupleSignedPolygonArea(points: readonly Vec2Tuple[]): number {
  return signedPolygonArea(tuplePolygonToVec2(points));
}

export function tuplePolygonArea(points: readonly Vec2Tuple[]): number {
  return polygonArea(tuplePolygonToVec2(points));
}

export function tuplePolygonCentroid(points: readonly Vec2Tuple[]): [number, number] {
  return tupleFromVec2(polygonCentroid(tuplePolygonToVec2(points)));
}

export function tuplePointInPolygon(point: Vec2Tuple, polygon: readonly Vec2Tuple[]): boolean {
  return pointInPolygon(vec2FromTuple(point), tuplePolygonToVec2(polygon));
}
