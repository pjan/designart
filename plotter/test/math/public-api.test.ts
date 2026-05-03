import { describe, expect, it } from 'vitest';
import * as math from '../../src/lib/math';

describe('math public API', () => {
  it('exports the stable math surface', () => {
    expect(math.TAU).toBe(Math.PI * 2);
    expect(math.HALF_PI).toBe(Math.PI / 2);
    expect(typeof math.clamp).toBe('function');
    expect(typeof math.clamp01).toBe('function');
    expect(typeof math.saturate).toBe('function');
    expect(typeof math.clampInt).toBe('function');
    expect(typeof math.clamp255).toBe('function');
    expect(typeof math.fract).toBe('function');
    expect(typeof math.mod).toBe('function');
    expect(typeof math.wrap).toBe('function');
    expect(typeof math.step).toBe('function');
    expect(typeof math.lerp).toBe('function');
    expect(typeof math.inverseLerp).toBe('function');
    expect(typeof math.mapRange).toBe('function');
    expect(typeof math.mapRangeClamped).toBe('function');
    expect(typeof math.remap).toBe('function');
    expect(typeof math.unlerp).toBe('function');
    expect(typeof math.smoothstep).toBe('function');
    expect(typeof math.smootherstep).toBe('function');
    expect(typeof math.easeInOutSine).toBe('function');
    expect(typeof math.easeInExpo).toBe('function');
    expect(typeof math.easeInCirc).toBe('function');
    expect(typeof math.radians).toBe('function');
    expect(typeof math.degrees).toBe('function');
    expect(typeof math.normalizeAngle).toBe('function');
    expect(typeof math.normalizeAngleSigned).toBe('function');
    expect(typeof math.angleDifference).toBe('function');
    expect(typeof math.angleDistance).toBe('function');
    expect(typeof math.lerpAngle).toBe('function');
  });
});
