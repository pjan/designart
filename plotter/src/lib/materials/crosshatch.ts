import { clampByte, cloneRgbaBuffer, luminance255, pixelIndex } from './buffer.ts';
import type { CrosshatchGrainOptions, MaterialRuntime, RgbaBuffer } from './types.ts';

/**
 * Applies oriented luminance grain in crosshatch pattern to an existing buffer.
 * Two angles create crosshatch. Noise modulation varies line spacing/position.
 * This is a buffer transform, not a fill generator.
 */
export function applyCrosshatchGrain(
  buffer: RgbaBuffer,
  options: CrosshatchGrainOptions,
  runtime: MaterialRuntime,
): RgbaBuffer {
  const angle = options.angle ?? Math.PI / 4;
  const spacing = Math.max(1, options.spacing ?? 4);
  const amount = options.amount ?? 15;
  const noiseAmount = options.noiseAmount ?? 0.3;
  const secondAngle = options.secondAngle ?? (angle + Math.PI / 2);
  const mask = options.mask;

  if (amount <= 0) return cloneRgbaBuffer(buffer);

  const out = cloneRgbaBuffer(buffer);
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const cosB = Math.cos(secondAngle);
  const sinB = Math.sin(secondAngle);

  for (let y = 0; y < out.height; y++) {
    for (let x = 0; x < out.width; x++) {
      const maskValue = mask ? mask.sample(x, y) : 1;
      if (maskValue <= 0) continue;

      // Project pixel onto direction perpendicular to hatch lines
      const projA = x * cosA + y * sinA;
      const projB = x * cosB + y * sinB;

      // Noise modulation per pixel
      const noiseA = (runtime.rng.next() - 0.5) * noiseAmount * spacing;
      const noiseB = (runtime.rng.next() - 0.5) * noiseAmount * spacing;

      // Distance to nearest hatch line, modulated by noise
      const distA = Math.abs(((projA + noiseA) % spacing + spacing) % spacing - spacing / 2);
      const distB = Math.abs(((projB + noiseB) % spacing + spacing) % spacing - spacing / 2);

      // Combine both hatch directions — closer to a line = stronger effect
      const halfSpacing = spacing / 2;
      const intensityA = Math.max(0, 1 - distA / halfSpacing);
      const intensityB = Math.max(0, 1 - distB / halfSpacing);
      const intensity = Math.max(intensityA, intensityB);

      const i = pixelIndex(out, x, y);
      const lum = luminance255(out.data[i] ?? 0, out.data[i + 1] ?? 0, out.data[i + 2] ?? 0) / 255;
      // Darker areas get more crosshatch
      const darkBias = 1 - lum * 0.5;
      const delta = -amount * intensity * darkBias * maskValue;

      out.data[i] = clampByte((out.data[i] ?? 0) + delta);
      out.data[i + 1] = clampByte((out.data[i + 1] ?? 0) + delta);
      out.data[i + 2] = clampByte((out.data[i + 2] ?? 0) + delta);
    }
  }

  return out;
}
