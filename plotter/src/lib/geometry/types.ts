export interface Vec2 {
  x: number;
  y: number;
}

export type Vec2Like = Vec2;
export type Vec2Tuple = readonly [number, number];

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type Vec3Like = Vec3;
export type Vec3Tuple = readonly [number, number, number];

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface AABB {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface AABB3 {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

export interface Segment {
  a: Vec2;
  b: Vec2;
}

export interface Arc {
  center: Vec2;
  radius: number;
  startAngle: number;
  endAngle: number;
}

export interface Ray {
  origin: Vec2;
  direction: Vec2;
}

export interface Line {
  a: Vec2;
  b: Vec2;
}

export interface Segment3 {
  a: Vec3;
  b: Vec3;
}

export interface Ray3 {
  origin: Vec3;
  direction: Vec3;
}

export interface Line3 {
  a: Vec3;
  b: Vec3;
}

export interface Plane3 {
  point: Vec3;
  normal: Vec3;
}

export interface Basis3 {
  right: Vec3;
  up: Vec3;
  forward: Vec3;
}

export interface Circle {
  type: 'circle';
  center: Vec2;
  radius: number;
}

export interface Ellipse {
  type: 'ellipse';
  center: Vec2;
  rx: number;
  ry: number;
  rotation?: number;
}

export interface Polygon {
  type: 'polygon';
  points: readonly Vec2[];
  cornerRadius?: number;
}

export type Shape2D = Circle | Ellipse | Polygon;

export interface Sphere3 {
  type: 'sphere';
  center: Vec3;
  radius: number;
}

export interface Box3 {
  type: 'box3';
  center: Vec3;
  size: Vec3;
}

export interface ConvexPolyhedron3 {
  type: 'convexPolyhedron3';
  planes: readonly Plane3[];
}

export type Shape3D = Sphere3 | Box3 | ConvexPolyhedron3;
