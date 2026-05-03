import type { AABB, Circle, Ellipse, Polygon, Rect, Shape2D, Vec2 } from './types.ts';

export function normalizeAABB(aabb: AABB): AABB {
  return {
    minX: Math.min(aabb.minX, aabb.maxX),
    minY: Math.min(aabb.minY, aabb.maxY),
    maxX: Math.max(aabb.minX, aabb.maxX),
    maxY: Math.max(aabb.minY, aabb.maxY),
  };
}

export function rectToAABB(rect: Rect): AABB {
  return normalizeAABB({
    minX: rect.x,
    minY: rect.y,
    maxX: rect.x + rect.width,
    maxY: rect.y + rect.height,
  });
}

export function aabbToRect(aabb: AABB): Rect {
  const normalized = normalizeAABB(aabb);
  return {
    x: normalized.minX,
    y: normalized.minY,
    width: normalized.maxX - normalized.minX,
    height: normalized.maxY - normalized.minY,
  };
}

export function expandAABB(aabb: AABB, padding: number): AABB {
  const normalized = normalizeAABB(aabb);
  return {
    minX: normalized.minX - padding,
    minY: normalized.minY - padding,
    maxX: normalized.maxX + padding,
    maxY: normalized.maxY + padding,
  };
}

export function unionAABB(a: AABB, b: AABB): AABB {
  const left = normalizeAABB(a);
  const right = normalizeAABB(b);
  return {
    minX: Math.min(left.minX, right.minX),
    minY: Math.min(left.minY, right.minY),
    maxX: Math.max(left.maxX, right.maxX),
    maxY: Math.max(left.maxY, right.maxY),
  };
}

export function aabbIntersects(a: AABB, b: AABB): boolean {
  const left = normalizeAABB(a);
  const right = normalizeAABB(b);
  return (
    left.minX <= right.maxX &&
    left.maxX >= right.minX &&
    left.minY <= right.maxY &&
    left.maxY >= right.minY
  );
}

export function aabbContainsPoint(aabb: AABB, point: Vec2): boolean {
  const normalized = normalizeAABB(aabb);
  return (
    point.x >= normalized.minX &&
    point.x <= normalized.maxX &&
    point.y >= normalized.minY &&
    point.y <= normalized.maxY
  );
}

export function aabbForSegment(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  padding = 0,
): AABB {
  return {
    minX: Math.min(x1, x2) - padding,
    minY: Math.min(y1, y2) - padding,
    maxX: Math.max(x1, x2) + padding,
    maxY: Math.max(y1, y2) + padding,
  };
}

export function aabbForCircle(circle: Circle): AABB {
  return {
    minX: circle.center.x - circle.radius,
    minY: circle.center.y - circle.radius,
    maxX: circle.center.x + circle.radius,
    maxY: circle.center.y + circle.radius,
  };
}

export function aabbForEllipse(ellipse: Ellipse): AABB {
  const rotation = ellipse.rotation ?? 0;
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  const halfWidth = Math.sqrt((ellipse.rx * cos) ** 2 + (ellipse.ry * sin) ** 2);
  const halfHeight = Math.sqrt((ellipse.rx * sin) ** 2 + (ellipse.ry * cos) ** 2);
  return {
    minX: ellipse.center.x - halfWidth,
    minY: ellipse.center.y - halfHeight,
    maxX: ellipse.center.x + halfWidth,
    maxY: ellipse.center.y + halfHeight,
  };
}

export function aabbForPolygon(polygon: Polygon): AABB {
  if (polygon.points.length === 0) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const point of polygon.points) {
    minX = Math.min(minX, point.x);
    minY = Math.min(minY, point.y);
    maxX = Math.max(maxX, point.x);
    maxY = Math.max(maxY, point.y);
  }
  return expandAABB({ minX, minY, maxX, maxY }, polygon.cornerRadius ?? 0);
}

export function aabbForShape(shape: Shape2D): AABB {
  switch (shape.type) {
    case 'circle':
      return aabbForCircle(shape);
    case 'ellipse':
      return aabbForEllipse(shape);
    case 'polygon':
      return aabbForPolygon(shape);
  }
}
