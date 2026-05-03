import type { PackedSiblingCircle, PackCircleSiblingsResult, PackingRuntime } from './types.ts';

const EPSILON = 1e-7;

interface FrontChainNode {
  circle: PackedSiblingCircle;
  previous: FrontChainNode;
  next: FrontChainNode;
}

export function packCircleSiblings(
  radii: readonly number[],
  options: { readonly shuffle?: boolean } = {},
  runtime?: PackingRuntime,
): PackCircleSiblingsResult {
  validateRadii(radii);
  if (options.shuffle && !runtime) throw new Error('shuffle requires PackingRuntime');
  const ordered = options.shuffle && runtime ? shuffleRadii(radii, runtime) : radii.slice();

  if (ordered.length === 0) return { circles: [], enclosingRadius: 0 };
  if (ordered.length === 1)
    return { circles: [{ x: 0, y: 0, radius: ordered[0] ?? 0 }], enclosingRadius: ordered[0] ?? 0 };

  const circles = frontChainPack(ordered);

  const enclosing = encloseCircles(circles);
  const translated = circles.map((circle) => ({
    x: circle.x - enclosing.x,
    y: circle.y - enclosing.y,
    radius: circle.radius,
  }));
  return { circles: translated, enclosingRadius: enclosing.radius };
}

export function encloseCircles(circles: readonly PackedSiblingCircle[]): PackedSiblingCircle {
  validateCircles(circles);
  if (circles.length === 0) return { x: 0, y: 0, radius: 0 };
  const shuffled = fixedShuffle(circles);
  let enclosure: PackedSiblingCircle | null = null;

  for (let i = 0; i < shuffled.length; i++) {
    const a = shuffled[i];
    if (!a || (enclosure && encloses(enclosure, a))) continue;
    enclosure = { ...a };
    for (let j = 0; j < i; j++) {
      const b = shuffled[j];
      if (!b || encloses(enclosure, b)) continue;
      enclosure = encloseBasis2(a, b);
      for (let k = 0; k < j; k++) {
        const c = shuffled[k];
        if (!c || encloses(enclosure, c)) continue;
        enclosure = encloseBasis3Safe(a, b, c);
      }
    }
  }

  return enclosure ?? { x: 0, y: 0, radius: 0 };
}

function frontChainPack(radii: readonly number[]): PackedSiblingCircle[] {
  const first = { x: 0, y: 0, radius: radii[0] ?? 0 };
  const second = {
    x: (radii[0] ?? 0) + (radii[1] ?? 0),
    y: 0,
    radius: radii[1] ?? 0,
  };
  if (radii.length === 2) return [first, second];

  first.x = -second.radius;
  second.x = first.radius;
  const third = { x: 0, y: 0, radius: radii[2] ?? 0 };
  placeTangent(second, first, third);
  const circles: PackedSiblingCircle[] = [first, second, third];

  const firstNode = frontChainNode(first);
  const secondNode = frontChainNode(second);
  const thirdNode = frontChainNode(third);
  firstNode.next = thirdNode;
  firstNode.previous = secondNode;
  secondNode.next = firstNode;
  secondNode.previous = thirdNode;
  thirdNode.next = secondNode;
  thirdNode.previous = firstNode;

  let a = firstNode;
  let b = secondNode;

  pack: for (let index = 3; index < radii.length; index++) {
    const candidateCircle = { x: 0, y: 0, radius: radii[index] ?? 0 };
    placeTangent(b.circle, a.circle, candidateCircle);
    const candidate = frontChainNode(candidateCircle);

    let forward = b.next;
    let backward = a.previous;
    let forwardRadius = b.circle.radius;
    let backwardRadius = a.circle.radius;

    do {
      if (forwardRadius <= backwardRadius) {
        if (circlesIntersect(forward.circle, candidate.circle)) {
          b = forward;
          a.next = b;
          b.previous = a;
          index--;
          continue pack;
        }
        forwardRadius += forward.circle.radius;
        forward = forward.next;
      } else {
        if (circlesIntersect(backward.circle, candidate.circle)) {
          a = backward;
          a.next = b;
          b.previous = a;
          index--;
          continue pack;
        }
        backwardRadius += backward.circle.radius;
        backward = backward.previous;
      }
    } while (backward !== forward.previous);

    circles.push(candidate.circle);
    candidate.previous = a;
    candidate.next = b;
    a.next = candidate;
    b.previous = candidate;
    b = candidate;

    let best = b;
    let bestScore = frontChainScore(b);
    let cursor = b.next;
    while (cursor !== b) {
      const score = frontChainScore(cursor);
      if (score < bestScore) {
        best = cursor;
        bestScore = score;
      }
      cursor = cursor.next;
    }
    b = best;
    a = b.previous;
  }

  return circles;
}

function frontChainNode(circle: PackedSiblingCircle): FrontChainNode {
  const node = { circle } as FrontChainNode;
  node.previous = node;
  node.next = node;
  return node;
}

function placeTangent(
  a: PackedSiblingCircle,
  b: PackedSiblingCircle,
  c: PackedSiblingCircle,
): void {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distanceSq = dx * dx + dy * dy;
  if (distanceSq <= EPSILON) {
    c.x = a.x + a.radius + c.radius;
    c.y = a.y;
    return;
  }

  const ar = a.radius + c.radius;
  const br = b.radius + c.radius;

  if (ar * ar > br * br) {
    const x = (distanceSq + br * br - ar * ar) / (2 * distanceSq);
    const y = Math.sqrt(Math.max(0, (br * br) / distanceSq - x * x));
    c.x = b.x - x * dx - y * dy;
    c.y = b.y - x * dy + y * dx;
  } else {
    const x = (distanceSq + ar * ar - br * br) / (2 * distanceSq);
    const y = Math.sqrt(Math.max(0, (ar * ar) / distanceSq - x * x));
    c.x = a.x + x * dx - y * dy;
    c.y = a.y + x * dy + y * dx;
  }
}

function circlesIntersect(a: PackedSiblingCircle, b: PackedSiblingCircle): boolean {
  const minDistance = a.radius + b.radius - 1e-6;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return minDistance > 0 && minDistance * minDistance > dx * dx + dy * dy;
}

function frontChainScore(node: FrontChainNode): number {
  const a = node.circle;
  const b = node.next.circle;
  const radiusSum = a.radius + b.radius;
  const x = (a.x * b.radius + b.x * a.radius) / radiusSum;
  const y = (a.y * b.radius + b.y * a.radius) / radiusSum;
  return x * x + y * y;
}

function encloseBasis2(a: PackedSiblingCircle, b: PackedSiblingCircle): PackedSiblingCircle {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distance = Math.hypot(dx, dy);
  if (distance <= EPSILON) {
    return a.radius >= b.radius ? { ...a } : { ...b };
  }
  const radius = (distance + a.radius + b.radius) / 2;
  const t = (radius - a.radius) / distance;
  return {
    x: a.x + dx * t,
    y: a.y + dy * t,
    radius,
  };
}

function encloseBasis3Safe(
  a: PackedSiblingCircle,
  b: PackedSiblingCircle,
  c: PackedSiblingCircle,
): PackedSiblingCircle {
  const basis = encloseBasis3(a, b, c);
  if (basis && encloses(basis, a) && encloses(basis, b) && encloses(basis, c)) return basis;
  const candidates = [encloseBasis2(a, b), encloseBasis2(a, c), encloseBasis2(b, c)];
  candidates.sort((left, right) => left.radius - right.radius);
  return (
    candidates.find(
      (circle) => encloses(circle, a) && encloses(circle, b) && encloses(circle, c),
    ) ??
    candidates[candidates.length - 1] ?? { ...a }
  );
}

function encloseBasis3(
  a: PackedSiblingCircle,
  b: PackedSiblingCircle,
  c: PackedSiblingCircle,
): PackedSiblingCircle | null {
  const a1 = 2 * (b.x - a.x);
  const b1 = 2 * (b.y - a.y);
  const c1 = -2 * (b.radius - a.radius);
  const d1 =
    b.x * b.x + b.y * b.y - a.x * a.x - a.y * a.y + a.radius * a.radius - b.radius * b.radius;
  const a2 = 2 * (c.x - a.x);
  const b2 = 2 * (c.y - a.y);
  const c2 = -2 * (c.radius - a.radius);
  const d2 =
    c.x * c.x + c.y * c.y - a.x * a.x - a.y * a.y + a.radius * a.radius - c.radius * c.radius;
  const determinant = a1 * b2 - a2 * b1;
  if (Math.abs(determinant) <= EPSILON) return null;

  const baseX = (d1 * b2 - d2 * b1) / determinant;
  const baseY = (a1 * d2 - a2 * d1) / determinant;
  const slopeX = (-c1 * b2 + c2 * b1) / determinant;
  const slopeY = (-a1 * c2 + a2 * c1) / determinant;

  const dx = baseX - a.x;
  const dy = baseY - a.y;
  const qa = slopeX * slopeX + slopeY * slopeY - 1;
  const qb = 2 * (dx * slopeX + dy * slopeY + a.radius);
  const qc = dx * dx + dy * dy - a.radius * a.radius;
  const roots = solveQuadratic(qa, qb, qc).filter(
    (radius) =>
      Number.isFinite(radius) && radius >= Math.max(a.radius, b.radius, c.radius) - EPSILON,
  );
  if (roots.length === 0) return null;
  const radius = Math.min(...roots);
  return {
    x: baseX + slopeX * radius,
    y: baseY + slopeY * radius,
    radius,
  };
}

function solveQuadratic(a: number, b: number, c: number): number[] {
  if (Math.abs(a) <= EPSILON) {
    if (Math.abs(b) <= EPSILON) return [];
    return [-c / b];
  }
  const discriminant = b * b - 4 * a * c;
  if (discriminant < -EPSILON) return [];
  const root = Math.sqrt(Math.max(0, discriminant));
  return [(-b - root) / (2 * a), (-b + root) / (2 * a)];
}

function encloses(container: PackedSiblingCircle, circle: PackedSiblingCircle): boolean {
  return (
    Math.hypot(container.x - circle.x, container.y - circle.y) + circle.radius <=
    container.radius + 1e-6
  );
}

function fixedShuffle(circles: readonly PackedSiblingCircle[]): PackedSiblingCircle[] {
  const result = circles.map((circle) => ({ ...circle }));
  let state = 0x9e3779b9;
  for (let i = result.length - 1; i > 0; i--) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    const j = state % (i + 1);
    const temp = result[i];
    result[i] = result[j] as PackedSiblingCircle;
    result[j] = temp as PackedSiblingCircle;
  }
  return result;
}

function shuffleRadii(radii: readonly number[], runtime: PackingRuntime): number[] {
  const values = radii.slice();
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(runtime.rng.next() * (i + 1));
    const temp = values[i];
    values[i] = values[j] as number;
    values[j] = temp as number;
  }
  return values;
}

function validateRadii(radii: readonly number[]): void {
  for (const radius of radii) {
    if (!Number.isFinite(radius) || radius <= 0)
      throw new Error('radii must be positive and finite');
  }
}

function validateCircles(circles: readonly PackedSiblingCircle[]): void {
  for (const circle of circles) {
    if (
      !Number.isFinite(circle.x) ||
      !Number.isFinite(circle.y) ||
      !Number.isFinite(circle.radius) ||
      circle.radius < 0
    ) {
      throw new Error('circles must be finite with non-negative radius');
    }
  }
}
