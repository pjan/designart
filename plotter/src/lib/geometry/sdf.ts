import { distPointToSegmentXY } from './distance.ts';
import { polygonCentroid } from './polygon.ts';
import type { Circle, Ellipse, Polygon, Shape2D, Vec2 } from './types.ts';

export type SignedDistanceFn = (x: number, y: number) => number;

export function sdfCircle(circle: Circle): SignedDistanceFn {
  return (x, y) => Math.hypot(x - circle.center.x, y - circle.center.y) - circle.radius;
}

export function sdfEllipse(ellipse: Ellipse): SignedDistanceFn {
  const rotation = ellipse.rotation ?? 0;
  return (x, y) => {
    let lx = x - ellipse.center.x;
    let ly = y - ellipse.center.y;
    if (rotation !== 0) {
      const cos = Math.cos(-rotation);
      const sin = Math.sin(-rotation);
      const tx = lx * cos - ly * sin;
      const ty = lx * sin + ly * cos;
      lx = tx;
      ly = ty;
    }

    if (Math.abs(ellipse.rx - ellipse.ry) < 1e-6) {
      return Math.hypot(lx, ly) - ellipse.rx;
    }

    const px = Math.abs(lx);
    const py = Math.abs(ly);
    let theta = Math.atan2(py / ellipse.ry, px / ellipse.rx);

    for (let iter = 0; iter < 8; iter++) {
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);
      const ex = ellipse.rx * cos;
      const ey = ellipse.ry * sin;
      const dx = px - ex;
      const dy = py - ey;
      const fx = ellipse.rx * sin * dx - ellipse.ry * cos * dy;
      const dfx =
        ellipse.rx * cos * dx +
        ellipse.rx * ellipse.rx * sin * sin +
        ellipse.ry * sin * dy +
        ellipse.ry * ellipse.ry * cos * cos;
      if (Math.abs(dfx) < 1e-12) break;
      theta -= fx / dfx;
    }

    const closestX = ellipse.rx * Math.cos(theta);
    const closestY = ellipse.ry * Math.sin(theta);
    const dist = Math.hypot(px - closestX, py - closestY);
    const inside = (px / ellipse.rx) ** 2 + (py / ellipse.ry) ** 2 <= 1 ? -1 : 1;
    return dist * inside;
  };
}

function cross2D(a: Vec2, b: Vec2, p: Vec2): number {
  return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
}

function polygonBoundingRadius(points: readonly Vec2[], centroid: Vec2): number {
  let max = 0;
  for (const point of points) {
    max = Math.max(max, (point.x - centroid.x) ** 2 + (point.y - centroid.y) ** 2);
  }
  return Math.sqrt(max);
}

function safeCornerRadius(points: readonly Vec2[], cornerRadius: number): number {
  if (cornerRadius <= 0 || points.length < 3) return 0;
  const centroid = polygonCentroid(points);
  let minEdgeDist = Infinity;
  for (let index = 0; index < points.length; index++) {
    const start = points[index];
    const end = points[(index + 1) % points.length];
    if (!start || !end) continue;
    minEdgeDist = Math.min(
      minEdgeDist,
      distPointToSegmentXY(centroid.x, centroid.y, start.x, start.y, end.x, end.y),
    );
  }
  return Math.min(cornerRadius, minEdgeDist);
}

export function sdfPolygon(polygon: Polygon): SignedDistanceFn {
  const points = polygon.points;
  if (points.length < 3) return () => 0;
  const radius = safeCornerRadius(points, polygon.cornerRadius ?? 0);

  return (x, y) => {
    let minDist = Infinity;
    let windingSum = 0;
    const point = { x, y };

    for (let index = 0; index < points.length; index++) {
      const start = points[index];
      const end = points[(index + 1) % points.length];
      if (!start || !end) continue;

      minDist = Math.min(minDist, distPointToSegmentXY(x, y, start.x, start.y, end.x, end.y));

      if (start.y <= y) {
        if (end.y > y && cross2D(start, end, point) > 0) windingSum++;
      } else if (end.y <= y && cross2D(start, end, point) < 0) {
        windingSum--;
      }
    }

    return (windingSum !== 0 ? -1 : 1) * minDist - radius;
  };
}

export function sdfForShape(shape: Shape2D): SignedDistanceFn {
  switch (shape.type) {
    case 'circle':
      return sdfCircle(shape);
    case 'ellipse':
      return sdfEllipse(shape);
    case 'polygon':
      return sdfPolygon(shape);
  }
}

export function boundingRadiusForShape(shape: Shape2D): number {
  switch (shape.type) {
    case 'circle':
      return shape.radius;
    case 'ellipse':
      return Math.max(shape.rx, shape.ry);
    case 'polygon':
      return polygonBoundingRadius(shape.points, polygonCentroid(shape.points)) + (shape.cornerRadius ?? 0);
  }
}
