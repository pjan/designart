import {
  boundingRadiusForShape,
  polygonCentroid,
  sdfForShape,
  type Shape2D,
  type Vec2,
} from '$lib/geometry';

/** Options that control how a shape deflects the flow field. */
export interface ObstacleOptions {
  /**
   * 0 = soft repulsion only (field barely deflected at surface)
   * 1 = strict no-penetration (flow is tangent to surface)
   * Default: 0.8
   */
  hardness?: number;
  /**
   * Circulation around the obstacle. 0 = no swirl (default).
   * Positive = counter-clockwise, negative = clockwise.
   * Magnitude ~1.0 produces a visible swirl effect.
   */
  spin?: number;
  /**
   * Canvas units beyond the obstacle surface where the field is deflected.
   * Default: boundingRadius * 0.5 (SDF-defined zone, matches shape topology).
   */
  influenceDistance?: number;
}

/** Compiled obstacle resolved from a geometry shape and flowfield-specific options. */
export interface Obstacle {
  sdf: (x: number, y: number) => number;
  centroid: Vec2;
  boundingRadius: number;
  influenceDistance: number;
  hardness: number;
  spin: number;
}

function centroidForShape(shape: Shape2D): Vec2 {
  switch (shape.type) {
    case 'circle':
    case 'ellipse':
      return shape.center;
    case 'polygon':
      return polygonCentroid(shape.points);
  }
}

export function obstacleFromShape(shape: Shape2D, opts: ObstacleOptions = {}): Obstacle {
  const boundingRadius = boundingRadiusForShape(shape);
  return {
    sdf: sdfForShape(shape),
    centroid: centroidForShape(shape),
    boundingRadius,
    influenceDistance: opts.influenceDistance ?? boundingRadius * 0.5,
    hardness: opts.hardness ?? 0.8,
    spin: opts.spin ?? 0,
  };
}
