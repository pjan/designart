/* eslint-disable @typescript-eslint/no-non-null-assertion --
   Array accesses are bounds-checked by loop conditions and length guards throughout. */
import { clamp01, smootherstep, smoothstep } from '$lib/math';
import type {
  RibbonScalarProfile,
  RibbonWidthModulation,
  RibbonWidthProfile,
  RibbonWidthSample,
  TaperCurve,
} from './types.ts';

// ─── Taper curve evaluation ───────────────────────────────────────────────────

/** Apply a taper curve shape to t ∈ [0,1]. Returns a value in [0,1]. */
function applyTaperCurve(t: number, curve: TaperCurve): number {
  const s = clamp01(t);
  switch (curve) {
    case 'linear':
      return s;
    case 'smoothstep':
      return smoothstep(0, 1, s);
    case 'smootherstep':
      return smootherstep(0, 1, s);
    case 'sine':
      return Math.sin(s * Math.PI * 0.5);
    case 'exponential':
      // Convex: fast change near the tip, slows toward the plateau.
      // At s=0: 0; at s=1: 1. Using (e^s - 1)/(e - 1).
      return (Math.exp(s) - 1) / (Math.E - 1);
    case 'gaussian': {
      // Gaussian centered at s=1 (plateau end), normalized so explicit
      // zero-width tips remain zero while still producing an organic falloff.
      const sigma = 0.35;
      const min = Math.exp(-0.5 * (1 / sigma) ** 2);
      const raw = Math.exp(-0.5 * ((1 - s) / sigma) ** 2);
      return (raw - min) / (1 - min);
    }
  }
}

/** Interpolate between fromWidth and toWidth using taperCurve, at position t ∈ [0,1] along the taper. */
function interpolateTaper(
  t: number,
  fromWidth: number,
  toWidth: number,
  curve: TaperCurve,
): number {
  const f = applyTaperCurve(t, curve);
  return fromWidth + (toWidth - fromWidth) * f;
}

// ─── normalizeWidthProfile ────────────────────────────────────────────────────

/**
 * Normalize a width profile to canonical form.
 * - Sorts `samples` by t ascending.
 * - Ensures `trapezoid` has plateauStartT <= plateauEndT.
 */
export function normalizeWidthProfile(profile: RibbonWidthProfile): RibbonWidthProfile {
  switch (profile.type) {
    case 'trapezoid': {
      const s = Math.min(profile.plateauStartT, profile.plateauEndT);
      const e = Math.max(profile.plateauStartT, profile.plateauEndT);
      if (s === profile.plateauStartT && e === profile.plateauEndT) return profile;
      return { ...profile, plateauStartT: s, plateauEndT: e };
    }
    case 'samples': {
      const sorted = [...profile.samples].sort((a, b) => a.t - b.t);
      // Check if already sorted
      if (sorted.every((s, i) => s === profile.samples[i])) return profile;
      return { ...profile, samples: sorted };
    }
    default:
      return profile;
  }
}

/** Normalize a scalar profile (alias of normalizeWidthProfile). */
export const normalizeScalarProfile = normalizeWidthProfile;

// ─── widthAtT ────────────────────────────────────────────────────────────────

/**
 * Evaluate a width profile at normalized arc-length t ∈ [0,1].
 * Returns a non-negative width in design/canvas units.
 *
 * Note: calligraphic modulation requires tangent angle information, which is
 * not available here. It returns maxWidth as a safe fallback when called
 * without a tangent. Use sampleRibbonWidths for tangent-aware evaluation.
 */
export function widthAtT(profile: RibbonWidthProfile, t: number): number {
  return Math.max(0, evaluateProfile(profile, Math.max(0, Math.min(1, t)), null));
}

/**
 * Evaluate a scalar profile at normalized arc-length t ∈ [0,1].
 * For opacity profiles the result is additionally clamped to [0,1].
 */
export function scalarAtT(profile: RibbonScalarProfile, t: number, clampUnit = false): number {
  const v = Math.max(0, evaluateProfile(profile, Math.max(0, Math.min(1, t)), null));
  return clampUnit ? Math.min(1, v) : v;
}

// ─── Internal evaluator ───────────────────────────────────────────────────────

/**
 * Internal: evaluate the profile. tangentAngle is used only by calligraphic modulation.
 * Pass null when the tangent is unavailable.
 */
function evaluateProfile(
  profile: RibbonWidthProfile,
  t: number,
  tangentAngle: number | null,
): number {
  switch (profile.type) {
    case 'constant':
      return profile.width;

    case 'triangle': {
      const peakT = profile.peakT ?? 0.5;
      const maxW = profile.maxWidth;
      const startW = profile.startWidth ?? 0;
      const endW = profile.endWidth ?? 0;
      const curve = profile.curve ?? 'linear';
      if (t <= peakT) {
        const localT = peakT > 0 ? t / peakT : 1;
        return interpolateTaper(localT, startW, maxW, curve);
      } else {
        const localT = peakT < 1 ? (t - peakT) / (1 - peakT) : 1;
        return interpolateTaper(localT, maxW, endW, curve);
      }
    }

    case 'trapezoid': {
      const s = Math.min(profile.plateauStartT, profile.plateauEndT);
      const e = Math.max(profile.plateauStartT, profile.plateauEndT);
      const maxW = profile.maxWidth;
      const startW = profile.startWidth ?? 0;
      const endW = profile.endWidth ?? 0;
      const curve = profile.curve ?? 'linear';
      if (t <= s) {
        const localT = s > 0 ? t / s : 1;
        return interpolateTaper(localT, startW, maxW, curve);
      } else if (t >= e) {
        const localT = e < 1 ? (t - e) / (1 - e) : 1;
        return interpolateTaper(localT, maxW, endW, curve);
      } else {
        return maxW;
      }
    }

    case 'samples': {
      const { samples, interpolation = 'linear' } = profile;
      if (samples.length === 0) return 0;
      if (samples.length === 1) return samples[0]!.width;

      // Find surrounding samples (assume sorted — normalizeWidthProfile enforces this)
      let lo = 0;
      let hi = samples.length - 1;
      if (t <= samples[lo]!.t) return samples[lo]!.width;
      if (t >= samples[hi]!.t) return samples[hi]!.width;

      for (let i = 0; i < samples.length - 1; i++) {
        const a = samples[i]!;
        const b = samples[i + 1]!;
        if (t >= a.t && t <= b.t) {
          lo = i;
          hi = i + 1;
          break;
        }
      }

      const a = samples[lo]!;
      const b = samples[hi]!;
      const span = b.t - a.t;
      if (span <= 0) return a.width;

      const localT = (t - a.t) / span;
      switch (interpolation) {
        case 'step':
          return a.width;
        case 'smoothstep': {
          const f = applyTaperCurve(localT, 'smoothstep');
          return a.width + (b.width - a.width) * f;
        }
        default: // linear
          return a.width + (b.width - a.width) * localT;
      }
    }

    case 'modulated': {
      const baseWidth = evaluateProfile(profile.base, t, tangentAngle);
      return applyModulation(baseWidth, profile.modulation, t, tangentAngle);
    }
  }
}

function applyModulation(
  base: number,
  mod: RibbonWidthModulation,
  t: number,
  tangentAngle: number | null,
): number {
  switch (mod.type) {
    case 'sine': {
      const { amplitude, wavelength, phase = 0, fadeInT, fadeOutT } = mod;
      // wavelength is in normalized t units; avoid division by zero
      const freq = wavelength > 0 ? (2 * Math.PI) / wavelength : 0;
      const sineValue = Math.sin(t * freq + phase);
      let fade = 1;
      if (fadeInT !== undefined && fadeInT > 0 && t < fadeInT) {
        fade *= t / fadeInT;
      }
      if (fadeOutT !== undefined && fadeOutT < 1 && t > fadeOutT) {
        fade *= (1 - t) / (1 - fadeOutT);
      }
      return base + amplitude * sineValue * fade;
    }

    case 'callback': {
      const sample: RibbonWidthSample = { t, distance: 0, width: base };
      const delta = mod.fn(sample);
      return base + mod.amount * delta;
    }

    case 'calligraphic': {
      const { nibAngle, maxWidth, minWidth = 0 } = mod;
      if (tangentAngle === null) {
        // No tangent available — return maxWidth as safe fallback
        return maxWidth;
      }
      const raw = maxWidth * Math.abs(Math.sin(tangentAngle - nibAngle));
      return Math.max(minWidth, raw);
    }
  }
}

// ─── sampleRibbonWidths ───────────────────────────────────────────────────────

/**
 * Sample the width profile at each spine point, computing arc-length t for each.
 * Tangent angles are computed from consecutive spine segments for calligraphic modulation.
 */
export function sampleRibbonWidths(
  spine: readonly { x: number; y: number }[],
  profile: RibbonWidthProfile,
  opacityProfile?: RibbonScalarProfile,
): readonly RibbonWidthSample[] {
  if (spine.length === 0) return [];
  if (spine.length === 1) {
    const opacity = opacityProfile === undefined ? undefined : scalarAtT(opacityProfile, 0, true);
    const sample = { t: 0, distance: 0, width: evaluateProfile(profile, 0, null) };
    return opacity === undefined ? [sample] : [{ ...sample, opacity }];
  }

  // Compute cumulative arc lengths
  const distances = new Float64Array(spine.length);
  distances[0] = 0;
  for (let i = 1; i < spine.length; i++) {
    const dx = spine[i]!.x - spine[i - 1]!.x;
    const dy = spine[i]!.y - spine[i - 1]!.y;
    distances[i] = distances[i - 1]! + Math.sqrt(dx * dx + dy * dy);
  }
  const totalLength = distances[spine.length - 1]!;

  const samples: RibbonWidthSample[] = [];
  for (let i = 0; i < spine.length; i++) {
    const distance = distances[i]!;
    const t = totalLength > 0 ? distance / totalLength : 0;

    // Compute tangent angle for calligraphic modulation
    let tangentAngle: number | null = null;
    if (i < spine.length - 1) {
      const dx = spine[i + 1]!.x - spine[i]!.x;
      const dy = spine[i + 1]!.y - spine[i]!.y;
      tangentAngle = Math.atan2(dy, dx);
    } else if (i > 0) {
      const dx = spine[i]!.x - spine[i - 1]!.x;
      const dy = spine[i]!.y - spine[i - 1]!.y;
      tangentAngle = Math.atan2(dy, dx);
    }

    const width = Math.max(0, evaluateProfile(profile, t, tangentAngle));
    const opacity = opacityProfile === undefined
      ? undefined
      : Math.max(0, Math.min(1, evaluateProfile(opacityProfile, t, tangentAngle)));
    const sample = { t, distance, width };
    samples.push(opacity === undefined ? sample : { ...sample, opacity });
  }
  return samples;
}
