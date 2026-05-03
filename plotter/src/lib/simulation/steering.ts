import { angleDifference } from '$lib/math';
import { limitPair } from './utils.ts';
import type { ArriveSteeringOptions, SimulationRuntime, Vec2, WanderSteeringOptions } from './types.ts';

export function limitVector(x: number, y: number, maxLength: number): Vec2 {
  return limitPair(x, y, maxLength);
}

export function seekSteering(
  x: number,
  y: number,
  vx: number,
  vy: number,
  target: Vec2,
  maxSpeed: number,
  maxForce: number,
): Vec2 {
  const dx = target.x - x;
  const dy = target.y - y;
  const length = Math.hypot(dx, dy);
  if (length <= 1e-9) return { x: 0, y: 0 };
  return limitPair(dx / length * maxSpeed - vx, dy / length * maxSpeed - vy, maxForce);
}

export function fleeSteering(
  x: number,
  y: number,
  vx: number,
  vy: number,
  threat: Vec2,
  maxSpeed: number,
  maxForce: number,
): Vec2 {
  return seekSteering(x, y, vx, vy, { x: x * 2 - threat.x, y: y * 2 - threat.y }, maxSpeed, maxForce);
}

export function arriveSteering(options: ArriveSteeringOptions): Vec2 {
  const dx = options.target.x - options.x;
  const dy = options.target.y - options.y;
  const distance = Math.hypot(dx, dy);
  if (distance <= 1e-9) return { x: 0, y: 0 };
  const speed = distance < options.arrivalRadius ? options.maxSpeed * distance / options.arrivalRadius : options.maxSpeed;
  return limitPair(dx / distance * speed - options.vx, dy / distance * speed - options.vy, options.maxForce);
}

export function wanderSteering(options: WanderSteeringOptions, runtime: SimulationRuntime): Vec2 {
  const angle = Math.atan2(options.vy, options.vx) + runtime.rng.float(-options.wanderJitter, options.wanderJitter);
  const target = {
    x: options.x + Math.cos(angle) * options.wanderDistance + Math.cos(angle) * options.wanderRadius,
    y: options.y + Math.sin(angle) * options.wanderDistance + Math.sin(angle) * options.wanderRadius,
  };
  return seekSteering(options.x, options.y, options.vx, options.vy, target, options.wanderRadius, options.maxForce);
}

export function constrainTurn(currentAngle: number, targetAngle: number, maxTurn: number): number {
  const delta = angleDifference(currentAngle, targetAngle);
  const clamped = Math.max(-maxTurn, Math.min(maxTurn, delta));
  return currentAngle + clamped;
}
