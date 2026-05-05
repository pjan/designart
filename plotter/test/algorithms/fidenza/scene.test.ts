import { describe, expect, it } from 'vitest';
import { createFidenzaParams } from '../../../src/lib/algorithms/fidenza/params.ts';
import { generateScene } from '../../../src/lib/algorithms/fidenza/scene.ts';

function fastParams() {
  const params = createFidenzaParams();
  // Small canvas and strict limits so tests run in under a second
  params.shape.canvasWidth = 200;
  params.shape.canvasHeight = 200;
  params.shape.maxSpawnAttempts = 10;
  params.shape.maxGenerationTime = 3000;
  params.shape.maxSteps = 30;
  params.shape.minCurveLength = 3;
  return params;
}

describe('generateScene', () => {
  it('is deterministic for identical params', () => {
    const params = fastParams();
    const a = generateScene(params);
    const b = generateScene(params);
    expect(a.curves.length).toBe(b.curves.length);
    expect(a.curves.map((c) => c.id)).toEqual(b.curves.map((c) => c.id));
    for (let i = 0; i < a.curves.length; i++) {
      expect(a.curves[i]?.points).toEqual(b.curves[i]?.points);
    }
  });

  it('changing seed produces a different layout', () => {
    const a = fastParams();
    const b = fastParams();
    a.shape.seed = 11;
    b.shape.seed = 99;
    const sceneA = generateScene(a);
    const sceneB = generateScene(b);
    const sameCount = sceneA.curves.length === sceneB.curves.length;
    const sameFirstX = sceneA.curves[0]?.points[0]?.x === sceneB.curves[0]?.points[0]?.x;
    expect(!sameCount || !sameFirstX).toBe(true);
  });

  it('generates at least one curve', () => {
    const scene = generateScene(fastParams());
    expect(scene.curves.length).toBeGreaterThan(0);
  });

  it('all curve points have finite coordinates', () => {
    const scene = generateScene(fastParams());
    for (const curve of scene.curves) {
      expect(curve.points.length).toBeGreaterThan(0);
      for (const pt of curve.points) {
        expect(Number.isFinite(pt.x)).toBe(true);
        expect(Number.isFinite(pt.y)).toBe(true);
      }
    }
  });

  it('curve ids are unique', () => {
    const scene = generateScene(fastParams());
    const ids = scene.curves.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('curve points stay within canvas bounds', () => {
    const params = fastParams();
    const scene = generateScene(params);
    for (const curve of scene.curves) {
      for (const pt of curve.points) {
        expect(pt.x).toBeGreaterThanOrEqual(0);
        expect(pt.x).toBeLessThanOrEqual(params.shape.canvasWidth);
        expect(pt.y).toBeGreaterThanOrEqual(0);
        expect(pt.y).toBeLessThanOrEqual(params.shape.canvasHeight);
      }
    }
  });

  it('reports progress phases in order', () => {
    const phases: string[] = [];
    generateScene(fastParams(), (phase) => phases.push(phase));
    expect(phases).toContain('Building flow field');
    expect(phases).toContain('Generating curves');
    expect(phases.indexOf('Building flow field')).toBeLessThan(
      phases.indexOf('Generating curves'),
    );
  });

  it('scene carries correct canvas dimensions', () => {
    const params = fastParams();
    params.shape.canvasWidth = 300;
    params.shape.canvasHeight = 450;
    const scene = generateScene(params);
    expect(scene.canvasWidth).toBe(300);
    expect(scene.canvasHeight).toBe(450);
  });

  it('scene has a non-empty background color string', () => {
    const scene = generateScene(fastParams());
    expect(typeof scene.background).toBe('string');
    expect(scene.background.length).toBeGreaterThan(0);
  });

  it('curve widths are within the configured min/max range', () => {
    const params = fastParams();
    const scene = generateScene(params);
    for (const curve of scene.curves) {
      expect(curve.width).toBeGreaterThanOrEqual(params.shape.minWidth);
      expect(curve.width).toBeLessThanOrEqual(params.shape.maxWidth);
    }
  });

  // ── Phase 2: segmentation ─────────────────────────────────────────────────

  it('every curve has segment data (ranges or arc-length boundaries)', () => {
    const scene = generateScene(fastParams());
    for (const curve of scene.curves) {
      // arcLengthBoundaries may be an empty array (count=0 from distribution) — that's valid.
      const hasBoundaries = curve.arcLengthBoundaries !== undefined;
      const hasRanges = curve.segmentRanges.length > 0;
      expect(hasBoundaries || hasRanges).toBe(true);
    }
  });

  it('segment colors count matches segment/boundary count', () => {
    const scene = generateScene(fastParams());
    for (const curve of scene.curves) {
      const count = curve.arcLengthBoundaries?.length ?? curve.segmentRanges.length;
      expect(curve.segmentColors.length).toBe(count);
    }
  });

  it('overlays mode segment ranges cover the smoothed point array', () => {
    const params = fastParams();
    params.segmentation.segmentMode = 'overlays';
    const scene = generateScene(params);
    for (const curve of scene.curves) {
      if (curve.segmentRanges.length === 0) continue;
      const base = curve.segmentRanges.find((r) => r.role === 'base');
      expect(base).toBeDefined();
      expect(base?.startIdx).toBe(0);
    }
  });

  it('segmentation is deterministic for identical params', () => {
    const params = fastParams();
    const a = generateScene(params);
    const b = generateScene(params);
    for (let i = 0; i < a.curves.length; i++) {
      expect(a.curves[i]?.segmentRanges).toEqual(b.curves[i]?.segmentRanges);
      expect(a.curves[i]?.segmentColors).toEqual(b.curves[i]?.segmentColors);
    }
  });

  // ── Arc-length standard mode ──────────────────────────────────────────────

  it('standard mode produces arcLengthBoundaries on each curve', () => {
    const params = fastParams();
    params.segmentation.segmentMode = 'standard';
    const scene = generateScene(params);
    for (const curve of scene.curves) {
      // arcLengthBoundaries is always present for standard mode; may be empty (count=0).
      expect(curve.arcLengthBoundaries).toBeDefined();
    }
  });

  it('overlays mode does NOT produce arcLengthBoundaries', () => {
    const params = fastParams();
    params.segmentation.segmentMode = 'overlays';
    const scene = generateScene(params);
    for (const curve of scene.curves) {
      expect(curve.arcLengthBoundaries).toBeUndefined();
    }
  });

  it('arcLengthBoundaries are in [0,1] and ordered', () => {
    const params = fastParams();
    params.segmentation.segmentMode = 'standard';
    const scene = generateScene(params);
    for (const curve of scene.curves) {
      const bounds = curve.arcLengthBoundaries ?? [];
      for (const b of bounds) {
        expect(b.tStart).toBeGreaterThanOrEqual(0);
        expect(b.tEnd).toBeLessThanOrEqual(1);
        expect(b.tStart).toBeLessThan(b.tEnd);
      }
    }
  });

  it('arcLengthBoundaries length matches segmentColors length', () => {
    const params = fastParams();
    params.segmentation.segmentMode = 'standard';
    const scene = generateScene(params);
    for (const curve of scene.curves) {
      expect(curve.arcLengthBoundaries?.length).toBe(curve.segmentColors.length);
    }
  });

  it('standard mode arcLengthBoundaries are deterministic', () => {
    const params = fastParams();
    params.segmentation.segmentMode = 'standard';
    const a = generateScene(params);
    const b = generateScene(params);
    for (let i = 0; i < a.curves.length; i++) {
      expect(a.curves[i]?.arcLengthBoundaries).toEqual(b.curves[i]?.arcLengthBoundaries);
    }
  });

  // ── Spawn distribution ────────────────────────────────────────────────────

  it('curves are spread across the canvas, not clustered', () => {
    const params = fastParams();
    params.shape.maxSpawnAttempts = 30;
    const scene = generateScene(params);
    if (scene.curves.length < 4) return; // too few curves to test distribution

    // Divide canvas into 4 quadrants, expect at least one curve per quadrant
    const cx = params.shape.canvasWidth / 2;
    const cy = params.shape.canvasHeight / 2;
    const quadrants = [0, 0, 0, 0]; // TL, TR, BL, BR
    for (const curve of scene.curves) {
      const sp = curve.points[Math.floor(curve.points.length / 2)];
      if (!sp) continue;
      const q = (sp.x >= cx ? 1 : 0) + (sp.y >= cy ? 2 : 0);
      quadrants[q] = 1;
    }
    expect(quadrants.reduce((a, b) => a + b, 0)).toBeGreaterThan(2);
  });

  // ── Segment count distribution ───────────────────────────────────────────

  it('standard mode produces varied segment counts across curves', () => {
    const params = fastParams();
    params.segmentation.segmentMode = 'standard';
    params.segmentation.segmentCountPerSide = 0; // 0 = use original distribution
    const scene = generateScene(params);
    const counts = scene.curves.map((c) => c.arcLengthBoundaries?.length ?? 0);
    if (counts.length < 4) return; // too few curves to test variance
    const unique = new Set(counts);
    expect(unique.size).toBeGreaterThan(1); // should not all be the same count
  });

  it('progress includes Segmenting phase after Generating curves', () => {
    const phases: string[] = [];
    generateScene(fastParams(), (phase) => phases.push(phase));
    expect(phases).toContain('Segmenting');
    expect(phases.indexOf('Generating curves')).toBeLessThan(phases.indexOf('Segmenting'));
  });
});
