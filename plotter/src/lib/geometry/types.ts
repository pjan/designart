export interface Vec2 {
  x: number;
  y: number;
}

export type Vec2Like = Vec2;
export type Vec2Tuple = readonly [number, number];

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
