import type {
  AABB3,
  Basis3,
  Circle,
  CubicBezier,
  DelaunayTriangulation,
  Plane3,
  PolygonSet,
  Ray,
  Ray3,
  RayShape3Intersection,
  Rect,
  TriangleMesh,
  Vec2,
  Vec3,
} from '$lib/geometry';
import {
  aabb3ForShape,
  aabb3Size,
  aabbToRect,
  angleClockwiseDistance,
  angleCounterClockwiseDistance,
  angleDifference,
  angleDistance,
  angleNormalize,
  angleNormalizeSigned,
  angleWithin,
  adaptiveCubicBezierToPolyline,
  cubicBezier,
  cubicBezierBounds,
  cubicBezierLength,
  cubicBezierNormal,
  cubicBezierPoint,
  cubicBezierTangent,
  cubicBezierToPolyline,
  clipPolygonToAABB,
  closestPointOnPolygon,
  convexHull,
  basis3FromNormal,
  orientedBoxPlanes3,
  polygonDifference,
  polygonArea,
  polygonContainsWithBoundary,
  polygonEdges,
  polygonOffset,
  polygonPerimeter,
  polygonShrink,
  polygonIntersection,
  rayAABBIntersection,
  rayCircleIntersection,
  regularPolygon,
  roundPolygonCorners,
  starPolygon,
  isClockwise,
  isConvex,
  isometricQuad,
  polygonSetArea,
  polygonSetBounds,
  polygonSetContains,
  polygonSetFromRing,
  circleIntersections,
  triangleMeshArea,
  triangleMeshBounds,
  triangleMeshTriangles,
  triangulatePolygonSet,
  delaunayTriangulate,
  polygonUnion,
  polygonXor,
  rayAABB3Intersection,
  steppedPolygon,
  vec2Add,
  vec2Angle,
  vec2AngleBetween,
  vec2ClampLength,
  vec2Cross,
  vec2Dist,
  vec2Dot,
  vec2FromAngle,
  vec2Length,
  vec2Normalize,
  vec2Perpendicular,
  vec2Project,
  vec2Reflect,
  vec2Rotate,
  vec2Scale,
  vec3Add,
  vec3AngleBetween,
  vec3ClampLength,
  vec3Cross,
  vec3Dist,
  vec3Dot,
  vec3Length,
  vec3Normalize,
  vec3Project,
  vec3Reflect,
  vec3RotateAroundAxis,
  vec3Scale,
} from '$lib/geometry';
import type { ModuleLabGeometryBooleanOperation, ModuleLabGeometryMode, ModuleLabGeometryTriangulationKind, ModuleLabParams } from '../params.ts';

export interface GeometrySceneRow {
  label: string;
  value: number;
}

export interface GeometrySceneData {
  mode: ModuleLabGeometryMode;
  bounds: Rect;
  origin: Vec2;
  vectorA: Vec2;
  vectorB: Vec2;
  vectorAEnd: Vec2;
  vectorBEnd: Vec2;
  normalizedAEnd: Vec2;
  perpendicularAEnd: Vec2;
  projectionEnd: Vec2;
  reflectionEnd: Vec2;
  rotatedEnd: Vec2;
  clampedEnd: Vec2;
  angle?: GeometryAngleSceneData;
  vec3?: GeometryVec3SceneData;
  bezier?: GeometryBezierSceneData;
  boolean?: GeometryBooleanSceneData;
  triangulation?: GeometryTriangulationSceneData;
  polygon?: GeometryPolygonSceneData;
  construction?: GeometryConstructionSceneData;
  offset?: GeometryOffsetSceneData;
  intersection?: GeometryIntersectionSceneData;
  rows: readonly GeometrySceneRow[];
  stats: readonly string[];
}

export interface GeometryAngleSceneData {
  angleAEnd: Vec2;
  angleBEnd: Vec2;
}

export interface GeometryVec3SceneData {
  vectorA: Vec3;
  vectorB: Vec3;
  cross: Vec3;
  normalizedA: Vec3;
  projection: Vec3;
  reflection: Vec3;
  rotated: Vec3;
  clamped: Vec3;
  basis: Basis3;
  boxAABB: AABB3;
  boxPlanes: readonly Plane3[];
  boxEdges: readonly [Vec2, Vec2][];
  vectorAEnd: Vec2;
  vectorBEnd: Vec2;
  crossEnd: Vec2;
  projectedBasis: {
    right: Vec2;
    up: Vec2;
    forward: Vec2;
  };
  ray: Ray3;
  rayStart: Vec2;
  rayEnd: Vec2;
  rayBox: RayShape3Intersection;
  rayBoxPoints: readonly Vec2[];
}

export interface GeometryBezierSceneData {
  curve: CubicBezier;
  controlPoints: readonly Vec2[];
  fixedPolyline: readonly Vec2[];
  adaptivePolyline: readonly Vec2[];
  curveBounds: Rect;
  samplePoint: Vec2;
  sampleTangentEnd: Vec2;
  sampleNormalEnd: Vec2;
}

export interface GeometryBooleanSceneData {
  operation: ModuleLabGeometryBooleanOperation;
  inputA: PolygonSet;
  inputB: PolygonSet;
  output: PolygonSet;
  probe: Vec2;
  containsProbe: boolean;
  outputBounds: Rect;
}

export interface GeometryTriangulationSceneData {
  kind: ModuleLabGeometryTriangulationKind;
  polygonInput?: PolygonSet;
  points: readonly Vec2[];
  mesh: TriangleMesh;
  delaunay?: DelaunayTriangulation;
  triangles: Array<readonly [Vec2, Vec2, Vec2]>;
  meshBounds: Rect;
}

export interface GeometryPolygonSceneData {
  points: readonly Vec2[];
  hull: readonly Vec2[];
  probe: Vec2;
  closestPoint: Vec2;
}

export interface GeometryConstructionSceneData {
  regular: readonly Vec2[];
  star: readonly Vec2[];
  isometric: readonly Vec2[];
  stepped: readonly Vec2[];
}

export interface GeometryOffsetSceneData {
  base: readonly Vec2[];
  expanded: readonly Vec2[];
  shrunk: readonly Vec2[];
  rounded: readonly Vec2[];
}

export interface GeometryIntersectionSceneData {
  circle: Circle;
  otherCircle: Circle;
  ray: Ray;
  rayEnd: Vec2;
  box: Rect;
  rayCirclePoints: readonly Vec2[];
  rayBoxPoints: readonly Vec2[];
  circleCirclePoints: readonly Vec2[];
}

export function buildGeometryScene(params: Readonly<ModuleLabParams>): GeometrySceneData {
  const bounds: Rect = {
    x: 92,
    y: 112,
    width: params.canvasWidth - 184,
    height: params.canvasHeight - 284,
  };
  const state = params.geometry;
  const origin = {
    x: bounds.x + bounds.width * state.origin.x,
    y: bounds.y + bounds.height * state.origin.y,
  };
  const vectorA = { ...state.vectorA };
  const vectorB = { ...state.vectorB };
  const normalizedA = vec2Normalize(vectorA);
  const perpendicularA = vec2Perpendicular(vectorA);
  const projection = vec2Project(vectorA, vectorB);
  const reflection = vec2Reflect(vectorA, vectorB);
  const rotated = vec2Rotate(vectorA, state.rotation);
  const clamped = vec2ClampLength(vectorA, state.clampLength);
  const rows: GeometrySceneRow[] = [
    { label: 'length(a)', value: vec2Length(vectorA) },
    { label: 'length(b)', value: vec2Length(vectorB) },
    { label: 'dot(a,b)', value: vec2Dot(vectorA, vectorB) },
    { label: 'cross(a,b)', value: vec2Cross(vectorA, vectorB) },
    { label: 'angle(a)', value: vec2Angle(vectorA) },
    { label: 'angleBetween(a,b)', value: vec2AngleBetween(vectorA, vectorB) },
    { label: 'dist(a,b)', value: vec2Dist(vectorA, vectorB) },
    { label: 'angleNormalize(angleA)', value: angleNormalize(state.angleA) },
    { label: 'angleNormalizeSigned(angleA)', value: angleNormalizeSigned(state.angleA) },
    { label: 'angleDifference(angleA,angleB)', value: angleDifference(state.angleA, state.angleB) },
    { label: 'angleDistance(angleA,angleB)', value: angleDistance(state.angleA, state.angleB) },
    { label: 'angleWithin(angleA,angleB)', value: angleWithin(state.angleA, state.angleB, state.angleThreshold) ? 1 : 0 },
    { label: 'angleClockwiseDistance(angleA,angleB)', value: angleClockwiseDistance(state.angleA, state.angleB) },
    { label: 'angleCounterClockwiseDistance(angleA,angleB)', value: angleCounterClockwiseDistance(state.angleA, state.angleB) },
  ];
  const angle = state.mode === 'angle' ? buildGeometryAngleScene(origin, state.angleA, state.angleB, state.scale) : undefined;
  const vec3 = state.mode === 'vec3'
    ? buildGeometryVec3Scene(origin, state.vectorA, state.vectorB, state.scale, state.rotation, state.clampLength)
    : undefined;
  const bezier = state.mode === 'bezier' ? buildGeometryBezierScene(params, bounds) : undefined;
  const boolean = state.mode === 'boolean' ? buildGeometryBooleanScene(params, bounds) : undefined;
  const triangulation = state.mode === 'triangulation' ? buildGeometryTriangulationScene(params, bounds) : undefined;
  let polygon: GeometryPolygonSceneData | undefined;
  let construction: GeometryConstructionSceneData | undefined;
  let offset: GeometryOffsetSceneData | undefined;
  let intersection: GeometryIntersectionSceneData | undefined;
  if (bezier) {
    rows.push(
      { label: 'cubicBezierLength(curve)', value: cubicBezierLength(bezier.curve) },
      { label: 'cubicBezierPoint(curve,t).x', value: bezier.samplePoint.x },
      { label: 'cubicBezierPoint(curve,t).y', value: bezier.samplePoint.y },
      { label: 'fixed polyline points', value: bezier.fixedPolyline.length },
      { label: 'adaptive polyline points', value: bezier.adaptivePolyline.length },
    );
  }
  if (vec3) {
    rows.splice(0, rows.length,
      { label: 'length3(a)', value: vec3Length(vec3.vectorA) },
      { label: 'length3(b)', value: vec3Length(vec3.vectorB) },
      { label: 'dot3(a,b)', value: vec3Dot(vec3.vectorA, vec3.vectorB) },
      { label: 'cross3(a,b).z', value: vec3.cross.z },
      { label: 'angleBetween3(a,b)', value: vec3AngleBetween(vec3.vectorA, vec3.vectorB) },
      { label: 'dist3(a,b)', value: vec3Dist(vec3.vectorA, vec3.vectorB) },
      { label: 'box size x', value: aabb3Size(vec3.boxAABB).x },
      { label: 'box planes', value: vec3.boxPlanes.length },
      { label: 'rayAABB3 hits', value: vec3.rayBox.points.length },
    );
  }
  if (boolean) {
    rows.splice(0, rows.length,
      { label: 'input A regions', value: boolean.inputA.regions.length },
      { label: 'input B regions', value: boolean.inputB.regions.length },
      { label: 'output regions', value: boolean.output.regions.length },
      { label: 'output area', value: polygonSetArea(boolean.output) },
      { label: 'contains probe', value: boolean.containsProbe ? 1 : 0 },
    );
  }
  if (triangulation) {
    rows.splice(0, rows.length,
      { label: 'vertices', value: triangulation.mesh.vertices.length },
      { label: 'triangles', value: triangulation.mesh.triangles.length / 3 },
      { label: 'mesh area', value: triangleMeshArea(triangulation.mesh) },
      { label: 'input points', value: triangulation.points.length },
      { label: 'hull vertices', value: triangulation.delaunay?.hull.length ?? 0 },
    );
  }
  if (state.mode === 'polygon') {
    const points = polygonUtilityFixture(bounds);
    const hull = convexHull(points);
    const probe = { x: bounds.x + bounds.width * 0.54, y: bounds.y + bounds.height * 0.5 };
    const closest = closestPointOnPolygon(probe, hull);
    polygon = { points, hull, probe, closestPoint: closest.point };
    rows.splice(0, rows.length,
      { label: 'input points', value: points.length },
      { label: 'hull vertices', value: hull.length },
      { label: 'hull area', value: polygonArea(hull) },
      { label: 'hull perimeter', value: polygonPerimeter(hull) },
      { label: 'isConvex(hull)', value: isConvex(hull) ? 1 : 0 },
      { label: 'isClockwise(hull)', value: isClockwise(hull) ? 1 : 0 },
      { label: 'edges(hull)', value: polygonEdges(hull).length },
      { label: 'contains probe', value: polygonContainsWithBoundary(probe, hull) ? 1 : 0 },
      { label: 'probe distance', value: Math.sqrt(closest.distanceSq) },
    );
  }
  if (state.mode === 'construction') {
    const regular = regularPolygon({ center: origin, radius: Math.min(bounds.width, bounds.height) * 0.12, sides: 7, rotation: state.rotation });
    const star = starPolygon({ center: origin, outerRadius: Math.min(bounds.width, bounds.height) * 0.18, innerRadius: Math.min(bounds.width, bounds.height) * 0.08, points: 5 });
    const iso = isometricQuad({ origin: { x: origin.x - 80, y: origin.y - 60 }, width: 160, height: 110, skewX: 0.28, skewY: 0.12 });
    const stepped = steppedPolygon({ origin: { x: origin.x - 120, y: origin.y + 80 }, stepWidth: 32, stepHeight: 24, steps: 4 });
    construction = { regular, star, isometric: iso, stepped };
    rows.splice(0, rows.length,
      { label: 'regular vertices', value: regular.length },
      { label: 'regular area', value: polygonArea(regular) },
      { label: 'star vertices', value: star.length },
      { label: 'star area', value: polygonArea(star) },
      { label: 'isometric area', value: polygonArea(iso) },
      { label: 'stepped vertices', value: stepped.length },
      { label: 'stepped area', value: polygonArea(stepped) },
    );
  }
  if (state.mode === 'offset') {
    const base = regularPolygon({ center: origin, radius: Math.min(bounds.width, bounds.height) * 0.18, sides: 6, rotation: Math.PI / 6 });
    const expanded = polygonOffset(base, 28, { join: 'round', arcSegments: 6 });
    const shrunk = polygonShrink(base, 24);
    const rounded = roundPolygonCorners(base, 18, { segments: 5 });
    offset = { base, expanded, shrunk, rounded };
    rows.splice(0, rows.length,
      { label: 'base area', value: polygonArea(base) },
      { label: 'expanded vertices', value: expanded.length },
      { label: 'expanded area', value: polygonArea(expanded) },
      { label: 'shrunk vertices', value: shrunk.length },
      { label: 'shrunk area', value: polygonArea(shrunk) },
      { label: 'rounded vertices', value: rounded.length },
    );
  }
  if (state.mode === 'intersection') {
    const circle = { type: 'circle' as const, center: origin, radius: Math.min(bounds.width, bounds.height) * 0.16 };
    const ray = { origin: { x: origin.x - 220, y: origin.y - 28 }, direction: { x: 1, y: 0.18 } };
    const box = {
      x: origin.x - 70,
      y: origin.y - 90,
      width: 180,
      height: 170,
    };
    const rayCircle = rayCircleIntersection(ray, circle);
    const rayBox = rayAABBIntersection(ray, {
      minX: box.x,
      minY: box.y,
      maxX: box.x + box.width,
      maxY: box.y + box.height,
    });
    const otherCircle = {
      type: 'circle',
      center: { x: origin.x + 110, y: origin.y },
      radius: Math.min(bounds.width, bounds.height) * 0.14,
    } as const;
    const circleCircle = circleIntersections(circle, otherCircle);
    intersection = {
      circle,
      otherCircle,
      ray,
      rayEnd: { x: ray.origin.x + ray.direction.x * 440, y: ray.origin.y + ray.direction.y * 440 },
      box,
      rayCirclePoints: rayCircle.points,
      rayBoxPoints: rayBox.points,
      circleCirclePoints: circleCircle.points,
    };
    rows.splice(0, rows.length,
      { label: 'ray-circle points', value: rayCircle.points.length },
      { label: 'ray-circle t0', value: rayCircle.t[0] ?? Number.NaN },
      { label: 'ray-AABB points', value: rayBox.points.length },
      { label: 'circle-circle points', value: circleCircle.points.length },
    );
  }

  return {
    mode: state.mode,
    bounds,
    origin,
    vectorA,
    vectorB,
    vectorAEnd: endpoint(origin, vectorA, state.scale),
    vectorBEnd: endpoint(origin, vectorB, state.scale),
    normalizedAEnd: endpoint(origin, normalizedA, state.scale),
    perpendicularAEnd: endpoint(origin, perpendicularA, state.scale),
    projectionEnd: endpoint(origin, projection, state.scale),
    reflectionEnd: endpoint(origin, reflection, state.scale),
    rotatedEnd: endpoint(origin, rotated, state.scale),
    clampedEnd: endpoint(origin, clamped, state.scale),
    angle,
    vec3,
    bezier,
    boolean,
    triangulation,
    polygon,
    construction,
    offset,
    intersection,
    rows,
    stats: [
      `mode: ${state.mode}`,
      `a: (${formatValue(vectorA.x)}, ${formatValue(vectorA.y)})`,
      `b: (${formatValue(vectorB.x)}, ${formatValue(vectorB.y)})`,
      `angleBetween: ${formatValue(rows[5]?.value ?? Number.NaN)}`,
      ...(angle ? [`angle diff: ${formatValue(angleDifference(state.angleA, state.angleB))}`] : []),
      ...(vec3 ? [`vec3 hits: ${vec3.rayBox.points.length}`, `planes: ${vec3.boxPlanes.length}`] : []),
      ...(bezier ? [`bezier length: ${formatValue(cubicBezierLength(bezier.curve))}`] : []),
      ...(boolean ? [`boolean: ${boolean.operation}`, `output area: ${formatValue(polygonSetArea(boolean.output))}`] : []),
      ...(triangulation ? [`triangulation: ${triangulation.kind}`, `triangles: ${triangulation.mesh.triangles.length / 3}`] : []),
    ],
  };
}

function polygonUtilityFixture(bounds: Rect): Vec2[] {
  const center = { x: bounds.x + bounds.width * 0.5, y: bounds.y + bounds.height * 0.5 };
  return Array.from({ length: 28 }, (_, index) => {
    const angle = (index / 28) * Math.PI * 2;
    const radius = Math.min(bounds.width, bounds.height) * (0.2 + 0.1 * hash01(913, index, 0));
    return {
      x: center.x + Math.cos(angle) * radius + (hash01(913, index, 1) - 0.5) * 42,
      y: center.y + Math.sin(angle) * radius + (hash01(913, index, 2) - 0.5) * 42,
    };
  });
}

function buildGeometryAngleScene(origin: Vec2, angleA: number, angleB: number, scale: number): GeometryAngleSceneData {
  const length = Math.max(48, scale);
  return {
    angleAEnd: endpoint(origin, vec2FromAngle(angleA, 1), length),
    angleBEnd: endpoint(origin, vec2FromAngle(angleB, 1), length),
  };
}

function buildGeometryVec3Scene(
  origin: Vec2,
  vectorA2: Vec2,
  vectorB2: Vec2,
  scale: number,
  rotation: number,
  clampLength: number,
): GeometryVec3SceneData {
  const vectorA = { x: vectorA2.x, y: vectorA2.y, z: 1.25 };
  const vectorB = { x: vectorB2.x, y: vectorB2.y, z: -0.75 };
  const cross = vec3Cross(vectorA, vectorB);
  const normalizedA = vec3Normalize(vectorA);
  const projection = vec3Project(vectorA, vectorB);
  const reflection = vec3Reflect(vectorA, vectorB);
  const rotated = vec3RotateAroundAxis(vectorA, { x: 0, y: 1, z: 0 }, rotation);
  const clamped = vec3ClampLength(vectorA, clampLength);
  const basis = basis3FromNormal(vec3Add(normalizedA, { x: 0.15, y: 0.55, z: 0.35 }));
  const boxShape = {
    type: 'box3' as const,
    center: { x: 0, y: 0, z: 0 },
    size: { x: 3.2, y: 2.2, z: 2.8 },
  };
  const boxAABB = aabb3ForShape(boxShape);
  const boxPlanes = orientedBoxPlanes3({
    center: boxShape.center,
    width: boxShape.size.x,
    height: boxShape.size.y,
    depth: boxShape.size.z,
    normal: basis.up,
  });
  const vertices = aabb3Vertices(boxAABB);
  const project = (point: Vec3) => projectVec3(origin, point, scale);
  const boxEdges = aabb3EdgeIndices().map(([a, b]) => [
    project(indexed(vertices, a, 'AABB3 vertex')),
    project(indexed(vertices, b, 'AABB3 vertex')),
  ] as [Vec2, Vec2]);
  const ray = {
    origin: { x: -3.2, y: 0.35, z: -2.2 },
    direction: { x: 1, y: -0.08, z: 0.62 },
  };
  const rayBox = rayAABB3Intersection(ray, boxAABB);
  return {
    vectorA,
    vectorB,
    cross,
    normalizedA,
    projection,
    reflection,
    rotated,
    clamped,
    basis,
    boxAABB,
    boxPlanes,
    boxEdges,
    vectorAEnd: project(vec3Scale(vectorA, 0.85)),
    vectorBEnd: project(vec3Scale(vectorB, 0.85)),
    crossEnd: project(vec3Scale(vec3ClampLength(cross, 2.2), 0.65)),
    projectedBasis: {
      right: project(vec3Scale(basis.right, 1.7)),
      up: project(vec3Scale(basis.up, 1.7)),
      forward: project(vec3Scale(basis.forward, 1.7)),
    },
    ray,
    rayStart: project(ray.origin),
    rayEnd: project(vec3Add(ray.origin, vec3Scale(ray.direction, 7))),
    rayBox,
    rayBoxPoints: rayBox.points.map(project),
  };
}

function buildGeometryBezierScene(params: Readonly<ModuleLabParams>, bounds: Rect): GeometryBezierSceneData {
  const state = params.geometry;
  const curve = cubicBezier(
    normalizedPointToCanvas(state.bezierP0, bounds),
    normalizedPointToCanvas(state.bezierC0, bounds),
    normalizedPointToCanvas(state.bezierC1, bounds),
    normalizedPointToCanvas(state.bezierP1, bounds),
  );
  const t = Math.min(1, Math.max(0, state.bezierT));
  const samplePoint = cubicBezierPoint(curve, t);
  const tangent = cubicBezierTangent(curve, t);
  const normal = cubicBezierNormal(curve, t);
  const tangentLength = vec2Length(tangent);
  const tangentUnit = tangentLength === 0 ? { x: 0, y: 0 } : vec2Scale(tangent, 1 / tangentLength);
  const fixedPolyline = cubicBezierToPolyline(curve, { segments: state.bezierSegments });
  const adaptivePolyline = adaptiveCubicBezierToPolyline(curve, { tolerance: state.bezierAdaptiveTolerance });
  return {
    curve,
    controlPoints: [curve.p0, curve.c0, curve.c1, curve.p1],
    fixedPolyline,
    adaptivePolyline,
    curveBounds: aabbToRect(cubicBezierBounds(curve)),
    samplePoint,
    sampleTangentEnd: vec2Add(samplePoint, vec2Scale(tangentUnit, 46)),
    sampleNormalEnd: vec2Add(samplePoint, vec2Scale(normal, 46)),
  };
}

function buildGeometryBooleanScene(params: Readonly<ModuleLabParams>, bounds: Rect): GeometryBooleanSceneData {
  const state = params.geometry;
  const fixture = booleanFixture(bounds, state.booleanFixture);
  const inputA = fixture.inputA;
  const inputB = translatePolygonSet(fixture.inputB, state.booleanOffsetX, state.booleanOffsetY);
  const options = { epsilon: state.booleanEpsilon };
  const operation = state.booleanOperation;
  const output = operation === 'union'
    ? polygonUnion(inputA, inputB, options)
    : operation === 'intersection'
      ? polygonIntersection(inputA, inputB, options)
      : operation === 'difference'
        ? polygonDifference(inputA, inputB, options)
        : operation === 'xor'
          ? polygonXor(inputA, inputB, options)
          : clipPolygonToAABB(inputA, polygonSetBounds(inputB), options);
  return {
    operation,
    inputA,
    inputB,
    output,
    probe: fixture.probe,
    containsProbe: polygonSetContains(output, fixture.probe),
    outputBounds: aabbToRect(polygonSetBounds(output)),
  };
}

function buildGeometryTriangulationScene(params: Readonly<ModuleLabParams>, bounds: Rect): GeometryTriangulationSceneData {
  const state = params.geometry;
  if (state.triangulationKind === 'delaunay') {
    const points = delaunayFixture(bounds, state.triangulationPointFixture, state.triangulationPointCount, state.triangulationJitter, params.seed);
    const delaunay = delaunayTriangulate(points, { epsilon: state.triangulationEpsilon });
    return {
      kind: 'delaunay',
      points,
      mesh: delaunay,
      delaunay,
      triangles: triangleMeshTriangles(delaunay),
      meshBounds: aabbToRect(triangleMeshBounds(delaunay)),
    };
  }

  const polygonInput = triangulationPolygonFixture(bounds, state.triangulationPolygonFixture);
  const mesh = triangulatePolygonSet(polygonInput, { epsilon: state.triangulationEpsilon });
  return {
    kind: 'polygon',
    polygonInput,
    points: mesh.vertices,
    mesh,
    triangles: triangleMeshTriangles(mesh),
    meshBounds: aabbToRect(triangleMeshBounds(mesh)),
  };
}

function booleanFixture(bounds: Rect, fixture: Readonly<ModuleLabParams>['geometry']['booleanFixture']): {
  inputA: PolygonSet;
  inputB: PolygonSet;
  probe: Vec2;
} {
  const x = bounds.x;
  const y = bounds.y;
  const w = bounds.width;
  const h = bounds.height;
  const a = rectRing(x + w * 0.2, y + h * 0.23, w * 0.42, h * 0.48);
  const b = rectRing(x + w * 0.42, y + h * 0.34, w * 0.36, h * 0.42);
  if (fixture === 'hole') {
    const outer = rectRing(x + w * 0.18, y + h * 0.18, w * 0.64, h * 0.62);
    const inner = rectRing(x + w * 0.39, y + h * 0.37, w * 0.22, h * 0.22);
    return {
      inputA: polygonSetFromRing(outer),
      inputB: polygonSetFromRing(inner),
      probe: { x: x + w * 0.5, y: y + h * 0.48 },
    };
  }
  if (fixture === 'concave') {
    return {
      inputA: polygonSetFromRing([
        { x: x + w * 0.18, y: y + h * 0.18 },
        { x: x + w * 0.76, y: y + h * 0.18 },
        { x: x + w * 0.76, y: y + h * 0.76 },
        { x: x + w * 0.5, y: y + h * 0.56 },
        { x: x + w * 0.18, y: y + h * 0.76 },
      ]),
      inputB: polygonSetFromRing(b),
      probe: { x: x + w * 0.5, y: y + h * 0.5 },
    };
  }
  if (fixture === 'disjoint') {
    return {
      inputA: polygonSetFromRing(a),
      inputB: polygonSetFromRing(rectRing(x + w * 0.66, y + h * 0.28, w * 0.2, h * 0.36)),
      probe: { x: x + w * 0.5, y: y + h * 0.5 },
    };
  }
  if (fixture === 'edgeTouching') {
    const left = rectRing(x + w * 0.2, y + h * 0.25, w * 0.3, h * 0.5);
    const right = rectRing(x + w * 0.5, y + h * 0.25, w * 0.3, h * 0.5);
    return {
      inputA: polygonSetFromRing(left),
      inputB: polygonSetFromRing(right),
      probe: { x: x + w * 0.5, y: y + h * 0.5 },
    };
  }
  return {
    inputA: polygonSetFromRing(a),
    inputB: polygonSetFromRing(b),
    probe: { x: x + w * 0.5, y: y + h * 0.5 },
  };
}

function translatePolygonSet(set: PolygonSet, dx: number, dy: number): PolygonSet {
  return {
    regions: set.regions.map((region) => ({
      outer: translateRing(region.outer, dx, dy),
      holes: region.holes?.map((hole) => translateRing(hole, dx, dy)),
    })),
  };
}

function translateRing(ring: readonly Vec2[], dx: number, dy: number): readonly Vec2[] {
  return ring.map((point) => ({ x: point.x + dx, y: point.y + dy }));
}

function rectRing(x: number, y: number, width: number, height: number): readonly Vec2[] {
  return [
    { x, y },
    { x: x + width, y },
    { x: x + width, y: y + height },
    { x, y: y + height },
  ];
}

function triangulationPolygonFixture(
  bounds: Rect,
  fixture: Readonly<ModuleLabParams>['geometry']['triangulationPolygonFixture'],
): PolygonSet {
  const x = bounds.x;
  const y = bounds.y;
  const w = bounds.width;
  const h = bounds.height;
  if (fixture === 'concave') {
    return polygonSetFromRing([
      { x: x + w * 0.18, y: y + h * 0.18 },
      { x: x + w * 0.82, y: y + h * 0.22 },
      { x: x + w * 0.76, y: y + h * 0.78 },
      { x: x + w * 0.52, y: y + h * 0.55 },
      { x: x + w * 0.24, y: y + h * 0.82 },
    ]);
  }
  if (fixture === 'hole') {
    return {
      regions: [{
        outer: rectRing(x + w * 0.16, y + h * 0.16, w * 0.68, h * 0.68),
        holes: [rectRing(x + w * 0.39, y + h * 0.38, w * 0.22, h * 0.24)],
      }],
    };
  }
  if (fixture === 'disjoint') {
    return {
      regions: [
        { outer: rectRing(x + w * 0.16, y + h * 0.22, w * 0.28, h * 0.46) },
        { outer: rectRing(x + w * 0.58, y + h * 0.3, w * 0.28, h * 0.4) },
      ],
    };
  }
  if (fixture === 'booleanOutput') {
    const base = booleanFixture(bounds, 'hole');
    return polygonDifference(base.inputA, base.inputB);
  }
  return polygonSetFromRing([
    { x: x + w * 0.22, y: y + h * 0.18 },
    { x: x + w * 0.78, y: y + h * 0.2 },
    { x: x + w * 0.84, y: y + h * 0.72 },
    { x: x + w * 0.34, y: y + h * 0.84 },
    { x: x + w * 0.16, y: y + h * 0.5 },
  ]);
}

function delaunayFixture(
  bounds: Rect,
  fixture: Readonly<ModuleLabParams>['geometry']['triangulationPointFixture'],
  count: number,
  jitter: number,
  seed: number,
): Vec2[] {
  const safeCount = Math.max(0, Math.min(240, Math.round(count)));
  if (safeCount === 0) return [];
  if (fixture === 'ring') return ringPoints(bounds, safeCount);
  if (fixture === 'clustered') return clusteredPoints(bounds, safeCount, seed);
  return gridPoints(bounds, safeCount, fixture === 'jitteredGrid' ? jitter : 0, seed);
}

function gridPoints(bounds: Rect, count: number, jitter: number, seed: number): Vec2[] {
  const cols = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / cols);
  const inset = Math.min(bounds.width, bounds.height) * 0.08;
  const cellW = (bounds.width - inset * 2) / Math.max(1, cols - 1);
  const cellH = (bounds.height - inset * 2) / Math.max(1, rows - 1);
  const points: Vec2[] = [];
  for (let row = 0; row < rows && points.length < count; row++) {
    for (let col = 0; col < cols && points.length < count; col++) {
      const index = row * cols + col;
      const jx = (hash01(seed, index, 0) - 0.5) * cellW * jitter;
      const jy = (hash01(seed, index, 1) - 0.5) * cellH * jitter;
      points.push({
        x: bounds.x + inset + col * cellW + jx,
        y: bounds.y + inset + row * cellH + jy,
      });
    }
  }
  return points;
}

function ringPoints(bounds: Rect, count: number): Vec2[] {
  const cx = bounds.x + bounds.width * 0.5;
  const cy = bounds.y + bounds.height * 0.5;
  const radius = Math.min(bounds.width, bounds.height) * 0.34;
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2;
    const ripple = 1 + Math.sin(index * 2.1) * 0.08;
    return {
      x: cx + Math.cos(angle) * radius * ripple,
      y: cy + Math.sin(angle) * radius * ripple,
    };
  });
}

function clusteredPoints(bounds: Rect, count: number, seed: number): Vec2[] {
  const centers = [
    { x: bounds.x + bounds.width * 0.32, y: bounds.y + bounds.height * 0.36 },
    { x: bounds.x + bounds.width * 0.66, y: bounds.y + bounds.height * 0.34 },
    { x: bounds.x + bounds.width * 0.5, y: bounds.y + bounds.height * 0.68 },
  ];
  const radius = Math.min(bounds.width, bounds.height) * 0.16;
  return Array.from({ length: count }, (_, index) => {
    const center = centers[index % centers.length] ?? { x: bounds.x + bounds.width * 0.5, y: bounds.y + bounds.height * 0.5 };
    const angle = hash01(seed, index, 2) * Math.PI * 2;
    const distance = Math.sqrt(hash01(seed, index, 3)) * radius;
    return {
      x: center.x + Math.cos(angle) * distance,
      y: center.y + Math.sin(angle) * distance,
    };
  });
}

function hash01(seed: number, index: number, channel: number): number {
  const value = Math.sin(seed * 12.9898 + index * 78.233 + channel * 37.719) * 43758.5453;
  return value - Math.floor(value);
}

function normalizedPointToCanvas(point: Vec2, bounds: Rect): Vec2 {
  return {
    x: bounds.x + point.x * bounds.width,
    y: bounds.y + point.y * bounds.height,
  };
}

function projectVec3(origin: Vec2, point: Vec3, scale: number): Vec2 {
  return {
    x: origin.x + (point.x - point.z * 0.55) * scale,
    y: origin.y + (-point.y + point.z * 0.38) * scale,
  };
}

function aabb3Vertices(aabb: AABB3): Vec3[] {
  return [
    { x: aabb.minX, y: aabb.minY, z: aabb.minZ },
    { x: aabb.maxX, y: aabb.minY, z: aabb.minZ },
    { x: aabb.maxX, y: aabb.maxY, z: aabb.minZ },
    { x: aabb.minX, y: aabb.maxY, z: aabb.minZ },
    { x: aabb.minX, y: aabb.minY, z: aabb.maxZ },
    { x: aabb.maxX, y: aabb.minY, z: aabb.maxZ },
    { x: aabb.maxX, y: aabb.maxY, z: aabb.maxZ },
    { x: aabb.minX, y: aabb.maxY, z: aabb.maxZ },
  ];
}

function aabb3EdgeIndices(): Array<readonly [number, number]> {
  return [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 0],
    [4, 5],
    [5, 6],
    [6, 7],
    [7, 4],
    [0, 4],
    [1, 5],
    [2, 6],
    [3, 7],
  ];
}

function indexed<T>(items: readonly T[], index: number, label: string): T {
  const item = items[index];
  if (!item) throw new Error(`${label} at index ${index} is missing`);
  return item;
}

function endpoint(origin: Vec2, vector: Vec2, scale: number): Vec2 {
  return vec2Add(origin, vec2Scale({ x: vector.x, y: -vector.y }, scale));
}

function formatValue(value: number): string {
  if (Number.isNaN(value)) return 'NaN';
  if (!Number.isFinite(value)) return String(value);
  return Math.abs(value) >= 100 ? value.toFixed(2) : value.toFixed(4);
}
