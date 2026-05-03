/**
 * Phase R1: Width profile tests — TDD before implementation.
 */
import { describe, expect, it } from 'vitest';
import {
  normalizeWidthProfile,
  sampleRibbonWidths,
  scalarAtT,
  widthAtT,
} from '../../src/lib/ribbons/width-profiles.ts';
import type { RibbonWidthProfile } from '../../src/lib/ribbons/types.ts';

// ─── constant ────────────────────────────────────────────────────────────────

describe('widthAtT: constant', () => {
  const profile: RibbonWidthProfile = { type: 'constant', width: 20 };

  it('returns the constant width at any t', () => {
    expect(widthAtT(profile, 0)).toBe(20);
    expect(widthAtT(profile, 0.5)).toBe(20);
    expect(widthAtT(profile, 1)).toBe(20);
  });

  it('clamps t outside [0,1]', () => {
    expect(widthAtT(profile, -0.5)).toBe(20);
    expect(widthAtT(profile, 1.5)).toBe(20);
  });
});

// ─── triangle ────────────────────────────────────────────────────────────────

describe('widthAtT: triangle', () => {
  it('peaks at peakT=0.5 and returns 0 at tips with linear curve', () => {
    const p: RibbonWidthProfile = { type: 'triangle', maxWidth: 10, curve: 'linear' };
    expect(widthAtT(p, 0)).toBeCloseTo(0, 4);
    expect(widthAtT(p, 0.5)).toBeCloseTo(10, 4);
    expect(widthAtT(p, 1)).toBeCloseTo(0, 4);
  });

  it('peaks at custom peakT', () => {
    const p: RibbonWidthProfile = { type: 'triangle', maxWidth: 10, peakT: 0.3, curve: 'linear' };
    expect(widthAtT(p, 0.3)).toBeCloseTo(10, 4);
    expect(widthAtT(p, 0)).toBeCloseTo(0, 4);
    expect(widthAtT(p, 1)).toBeCloseTo(0, 4);
  });

  it('respects startWidth and endWidth', () => {
    const p: RibbonWidthProfile = { type: 'triangle', maxWidth: 10, startWidth: 2, endWidth: 3, curve: 'linear' };
    expect(widthAtT(p, 0)).toBeCloseTo(2, 4);
    expect(widthAtT(p, 1)).toBeCloseTo(3, 4);
    expect(widthAtT(p, 0.5)).toBeCloseTo(10, 4);
  });
});

// ─── trapezoid ───────────────────────────────────────────────────────────────

describe('widthAtT: trapezoid', () => {
  const p: RibbonWidthProfile = {
    type: 'trapezoid',
    maxWidth: 10,
    plateauStartT: 0.2,
    plateauEndT: 0.8,
    curve: 'linear',
  };

  it('is maxWidth in the plateau', () => {
    expect(widthAtT(p, 0.2)).toBeCloseTo(10, 4);
    expect(widthAtT(p, 0.5)).toBeCloseTo(10, 4);
    expect(widthAtT(p, 0.8)).toBeCloseTo(10, 4);
  });

  it('tapers to 0 at tips by default', () => {
    expect(widthAtT(p, 0)).toBeCloseTo(0, 4);
    expect(widthAtT(p, 1)).toBeCloseTo(0, 4);
  });

  it('is monotonically increasing in the rise', () => {
    const v0 = widthAtT(p, 0);
    const v1 = widthAtT(p, 0.1);
    const v2 = widthAtT(p, 0.2);
    expect(v1).toBeGreaterThan(v0);
    expect(v2).toBeGreaterThanOrEqual(v1);
  });

  it('respects startWidth and endWidth', () => {
    const pCustom: RibbonWidthProfile = {
      type: 'trapezoid',
      maxWidth: 10,
      plateauStartT: 0.2,
      plateauEndT: 0.8,
      startWidth: 3,
      endWidth: 4,
      curve: 'linear',
    };
    expect(widthAtT(pCustom, 0)).toBeCloseTo(3, 4);
    expect(widthAtT(pCustom, 1)).toBeCloseTo(4, 4);
  });

  it('normalizes inverted plateau', () => {
    const inverted: RibbonWidthProfile = {
      type: 'trapezoid',
      maxWidth: 10,
      plateauStartT: 0.8,  // inverted
      plateauEndT: 0.2,
      curve: 'linear',
    };
    const normalized = normalizeWidthProfile(inverted);
    // Access trapezoid-specific fields after type narrowing
    expect(normalized.type).toBe('trapezoid');
    if (normalized.type === 'trapezoid') {
      expect(normalized.plateauStartT).toBeCloseTo(0.2, 4);
      expect(normalized.plateauEndT).toBeCloseTo(0.8, 4);
    }
  });
});

// ─── samples ─────────────────────────────────────────────────────────────────

describe('widthAtT: samples', () => {
  const p: RibbonWidthProfile = {
    type: 'samples',
    samples: [
      { t: 0, width: 0 },
      { t: 0.5, width: 10 },
      { t: 1, width: 5 },
    ],
    interpolation: 'linear',
  };

  it('interpolates between sample points', () => {
    expect(widthAtT(p, 0)).toBeCloseTo(0, 4);
    expect(widthAtT(p, 0.25)).toBeCloseTo(5, 4);
    expect(widthAtT(p, 0.5)).toBeCloseTo(10, 4);
    expect(widthAtT(p, 0.75)).toBeCloseTo(7.5, 4);
    expect(widthAtT(p, 1)).toBeCloseTo(5, 4);
  });

  it('works with out-of-order samples (normalizeWidthProfile sorts them)', () => {
    const unsorted: RibbonWidthProfile = {
      type: 'samples',
      samples: [
        { t: 1, width: 5 },
        { t: 0, width: 0 },
        { t: 0.5, width: 10 },
      ],
      interpolation: 'linear',
    };
    const norm = normalizeWidthProfile(unsorted);
    expect(widthAtT(norm, 0.25)).toBeCloseTo(5, 4);
  });

  it('clamps below first sample', () => {
    expect(widthAtT(p, -0.1)).toBeCloseTo(0, 4);
  });

  it('clamps above last sample', () => {
    expect(widthAtT(p, 1.5)).toBeCloseTo(5, 4);
  });
});

// ─── modulated: sine ─────────────────────────────────────────────────────────

describe('widthAtT: modulated with sine', () => {
  const base: RibbonWidthProfile = { type: 'constant', width: 10 };
  const p: RibbonWidthProfile = {
    type: 'modulated',
    base,
    modulation: {
      type: 'sine',
      amplitude: 2,
      wavelength: 0.5,
      phase: 0,
    },
  };

  it('oscillates around base width', () => {
    const at0 = widthAtT(p, 0);
    const at025 = widthAtT(p, 0.25);
    // sin(0) = 0 → width = 10; sin(π) = 0; varies between 8 and 12
    expect(at0).toBeGreaterThanOrEqual(8);
    expect(at0).toBeLessThanOrEqual(12);
    expect(at025).toBeGreaterThanOrEqual(8);
    expect(at025).toBeLessThanOrEqual(12);
  });

  it('fades in/out correctly', () => {
    const pFade: RibbonWidthProfile = {
      type: 'modulated',
      base,
      modulation: {
        type: 'sine',
        amplitude: 5,
        wavelength: 0.5,
        phase: 0,
        fadeInT: 0.1,
        fadeOutT: 0.9,
      },
    };
    // At t=0 the modulation should be nearly zero (faded out)
    const atStart = widthAtT(pFade, 0);
    const atMiddle = widthAtT(pFade, 0.5);
    // At start the modulation amplitude is ~0, so width ≈ base = 10
    expect(Math.abs(atStart - 10)).toBeLessThan(1);
    // At middle, full modulation applies
    expect(Math.abs(atMiddle - 10)).toBeGreaterThan(0);
  });
});

// ─── modulated: calligraphic ─────────────────────────────────────────────────

describe('widthAtT: modulated calligraphic', () => {
  it('requires spine tangents to be meaningful — widthAtT alone returns maxWidth fallback', () => {
    // calligraphic requires the tangent angle, which widthAtT doesn't have.
    // Without tangent info it should return maxWidth as a safe fallback.
    const p: RibbonWidthProfile = {
      type: 'modulated',
      base: { type: 'constant', width: 0 },
      modulation: {
        type: 'calligraphic',
        nibAngle: 0,
        maxWidth: 10,
        minWidth: 1,
      },
    };
    const w = widthAtT(p, 0.5);
    expect(w).toBeGreaterThanOrEqual(1);
    expect(w).toBeLessThanOrEqual(10);
  });
});

// ─── sampleRibbonWidths ──────────────────────────────────────────────────────

describe('sampleRibbonWidths', () => {
  it('returns one sample per spine point', () => {
    const spine = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 20, y: 0 },
      { x: 30, y: 0 },
    ];
    const profile: RibbonWidthProfile = { type: 'constant', width: 8 };
    const samples = sampleRibbonWidths(spine, profile);
    expect(samples).toHaveLength(4);
  });

  it('t values are normalized to [0,1]', () => {
    const spine = Array.from({ length: 5 }, (_, i) => ({ x: i * 10, y: 0 }));
    const profile: RibbonWidthProfile = { type: 'constant', width: 5 };
    const samples = sampleRibbonWidths(spine, profile);
    expect(samples[0]!.t).toBeCloseTo(0, 4);
    expect(samples[samples.length - 1]!.t).toBeCloseTo(1, 4);
  });

  it('distance is cumulative arc length', () => {
    const spine = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 20, y: 0 },
    ];
    const profile: RibbonWidthProfile = { type: 'constant', width: 5 };
    const samples = sampleRibbonWidths(spine, profile);
    expect(samples[0]!.distance).toBeCloseTo(0, 4);
    expect(samples[1]!.distance).toBeCloseTo(10, 4);
    expect(samples[2]!.distance).toBeCloseTo(20, 4);
  });

  it('widths are non-negative', () => {
    const spine = Array.from({ length: 10 }, (_, i) => ({ x: i * 5, y: 0 }));
    const profile: RibbonWidthProfile = { type: 'triangle', maxWidth: 10, curve: 'linear' };
    const samples = sampleRibbonWidths(spine, profile);
    for (const s of samples) {
      expect(s.width).toBeGreaterThanOrEqual(0);
    }
  });

  it('handles single-point spine', () => {
    const spine = [{ x: 0, y: 0 }];
    const profile: RibbonWidthProfile = { type: 'constant', width: 5 };
    const samples = sampleRibbonWidths(spine, profile);
    expect(samples).toHaveLength(1);
    expect(samples[0]!.t).toBe(0);
    expect(samples[0]!.distance).toBe(0);
  });

  it('handles empty spine', () => {
    const samples = sampleRibbonWidths([], { type: 'constant', width: 5 });
    expect(samples).toHaveLength(0);
  });

  it('samples optional opacity profile as a clamped scalar channel', () => {
    const spine = [{ x: 0, y: 0 }, { x: 10, y: 0 }];
    const samples = sampleRibbonWidths(
      spine,
      { type: 'constant', width: 5 },
      { type: 'constant', width: 1.5 },
    );
    expect(samples[0]!.opacity).toBe(1);
    expect(samples[1]!.opacity).toBe(1);
  });
});

// ─── TaperCurve shapes ────────────────────────────────────────────────────────

describe('TaperCurve shapes', () => {
  const profiles: Array<[string, RibbonWidthProfile]> = [
    ['linear', { type: 'triangle', maxWidth: 10, curve: 'linear' }],
    ['smoothstep', { type: 'triangle', maxWidth: 10, curve: 'smoothstep' }],
    ['smootherstep', { type: 'triangle', maxWidth: 10, curve: 'smootherstep' }],
    ['sine', { type: 'triangle', maxWidth: 10, curve: 'sine' }],
    ['exponential', { type: 'triangle', maxWidth: 10, curve: 'exponential' }],
    ['gaussian', { type: 'triangle', maxWidth: 10, curve: 'gaussian' }],
  ];

  for (const [name, profile] of profiles) {
    it(`${name} curve: peaks near maxWidth at t=0.5 and is >=0 at all t`, () => {
      const mid = widthAtT(profile, 0.5);
      expect(mid).toBeGreaterThan(5);  // at least half of maxWidth
      expect(mid).toBeLessThanOrEqual(10 + 0.001);
      for (let t = 0; t <= 1; t += 0.1) {
        expect(widthAtT(profile, t)).toBeGreaterThanOrEqual(0);
      }
    });
  }

  it('gaussian taper keeps explicit zero-width tips at zero', () => {
    const profile: RibbonWidthProfile = { type: 'triangle', maxWidth: 10, curve: 'gaussian' };
    expect(widthAtT(profile, 0)).toBeCloseTo(0, 6);
    expect(widthAtT(profile, 1)).toBeCloseTo(0, 6);
  });
});

describe('scalarAtT', () => {
  it('can clamp scalar profile output to [0,1]', () => {
    expect(scalarAtT({ type: 'constant', width: 2 }, 0.5, true)).toBe(1);
    expect(scalarAtT({ type: 'constant', width: 0.25 }, 0.5, true)).toBe(0.25);
  });
});
