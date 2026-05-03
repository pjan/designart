import type { Basis3, Vec3 } from './types.ts';
import { vec3Cross, vec3Dot, vec3LengthSq, vec3Normalize } from './vec3.ts';

function leastAlignedAxis(forward: Vec3): Vec3 {
  const ax = Math.abs(forward.x);
  const ay = Math.abs(forward.y);
  const az = Math.abs(forward.z);
  if (ax <= ay && ax <= az) return { x: 1, y: 0, z: 0 };
  if (ay <= ax && ay <= az) return { x: 0, y: 1, z: 0 };
  return { x: 0, y: 0, z: 1 };
}

export function basis3FromForward(forwardInput: Vec3, upHint?: Vec3): Basis3 {
  const forward = vec3Normalize(forwardInput);
  if (vec3LengthSq(forward) === 0) {
    return {
      right: { x: 1, y: 0, z: 0 },
      up: { x: 0, y: 1, z: 0 },
      forward: { x: 0, y: 0, z: 1 },
    };
  }

  let hint = upHint ? vec3Normalize(upHint) : leastAlignedAxis(forward);
  if (vec3LengthSq(hint) === 0 || Math.abs(vec3Dot(hint, forward)) > 0.999) {
    hint = leastAlignedAxis(forward);
  }

  const right = vec3Normalize(vec3Cross(hint, forward));
  const up = vec3Normalize(vec3Cross(forward, right));
  return { right, up, forward };
}

export function basis3FromNormal(normal: Vec3): Basis3 {
  return basis3FromForward(normal);
}

export function basis3Normalize(basis: Basis3): Basis3 {
  return basis3FromForward(basis.forward, basis.up);
}
