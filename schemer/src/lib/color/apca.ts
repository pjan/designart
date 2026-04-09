// APCA-W3 (Advanced Perceptual Contrast Algorithm) implementation
// Based on SAPC-APCA version 0.0.98G-4g by Andrew Somers / Myndex
//
// Unlike WCAG 2.x, APCA is polarity-aware: dark text on light backgrounds
// produces a different (higher) contrast value than light text on dark backgrounds
// for the same luminance pair. This matches human visual perception.

// ============================================================================
// Constants (SA98G specification)
// ============================================================================

// sRGB luminance coefficients (same as WCAG)
const sRco = 0.2126729;
const sGco = 0.7151522;
const sBco = 0.072175;

// Monitor gamma (simple power curve, NOT piecewise sRGB TRC)
const mainTRC = 2.4;

// Normal polarity exponents (dark text on light background)
const normBG = 0.56;
const normTXT = 0.57;

// Reverse polarity exponents (light text on dark background)
const revBG = 0.65;
const revTXT = 0.62;

// Black soft-clamp
const blkThrs = 0.022;
const blkClmp = 1.414;

// Output scaling
const scaleBoW = 1.14;
const scaleWoB = 1.14;
const loBoWoffset = 0.027;
const loWoBoffset = 0.027;
const loClip = 0.1;
const deltaYmin = 0.0005;

// ============================================================================
// Screen luminance from sRGB
// ============================================================================

/**
 * Compute APCA screen luminance Y from sRGB [0,1] values.
 *
 * Note: APCA uses a simple pow(2.4) gamma, NOT the piecewise sRGB transfer
 * function. This models real monitor behavior rather than the encoding spec.
 */
export function screenLuminance(srgb: [number, number, number]): number {
  const [r, g, b] = srgb;
  return (
    sRco * Math.pow(Math.max(0, r), mainTRC) +
    sGco * Math.pow(Math.max(0, g), mainTRC) +
    sBco * Math.pow(Math.max(0, b), mainTRC)
  );
}

// ============================================================================
// Soft clamp for near-black luminance
// ============================================================================

export function apcaSoftClamp(Y: number): number {
  if (Y < 0) return 0;
  if (Y < blkThrs) return Y + Math.pow(blkThrs - Y, blkClmp);
  return Y;
}

// ============================================================================
// APCA contrast (Lc value)
// ============================================================================

/**
 * Compute APCA contrast (Lc) between text and background colors.
 *
 * @param textSrgb - Text color as sRGB [0,1] array
 * @param bgSrgb - Background color as sRGB [0,1] array
 * @returns Lc value. Positive = normal polarity (dark on light),
 *          negative = reverse polarity (light on dark).
 *          Magnitude indicates contrast strength.
 */
export function apcaContrast(
  textSrgb: [number, number, number],
  bgSrgb: [number, number, number],
): number {
  const txtY = apcaSoftClamp(screenLuminance(textSrgb));
  const bgY = apcaSoftClamp(screenLuminance(bgSrgb));
  return apcaContrastFromY(txtY, bgY);
}

/**
 * Compute APCA contrast (Lc) from pre-computed screen luminances.
 *
 * @param txtY - Text screen luminance (after soft clamp)
 * @param bgY - Background screen luminance (after soft clamp)
 * @returns Lc value
 */
export function apcaContrastFromY(txtY: number, bgY: number): number {
  if (Math.abs(bgY - txtY) < deltaYmin) return 0;

  let SAPC: number;

  if (bgY > txtY) {
    // Normal polarity: dark text on light background
    SAPC = (Math.pow(bgY, normBG) - Math.pow(txtY, normTXT)) * scaleBoW;

    if (SAPC < loClip) return 0;
    return (SAPC - loBoWoffset) * 100;
  } else {
    // Reverse polarity: light text on dark background
    SAPC = (Math.pow(bgY, revBG) - Math.pow(txtY, revTXT)) * scaleWoB;

    if (SAPC > -loClip) return 0;
    return (SAPC + loWoBoffset) * 100;
  }
}

/**
 * Compute the absolute APCA contrast between two luminances,
 * regardless of which is text and which is background.
 * Always returns a non-negative value.
 */
export function apcaContrastAbs(Y1: number, Y2: number): number {
  const clamped1 = apcaSoftClamp(Y1);
  const clamped2 = apcaSoftClamp(Y2);
  return Math.abs(apcaContrastFromY(clamped1, clamped2));
}

// ============================================================================
// Luminance from sRGB for APCA (convenience)
// ============================================================================

/**
 * Compute soft-clamped screen luminance from sRGB [0,1].
 * This is the value that goes into apcaContrastFromY.
 */
export function screenLuminanceClamped(srgb: [number, number, number]): number {
  return apcaSoftClamp(screenLuminance(srgb));
}
