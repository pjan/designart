export type MathCurveKind =
  | 'linear'
  | 'smoothstep'
  | 'smootherstep'
  | 'easeByPower'
  | 'easeInSine'
  | 'easeOutSine'
  | 'easeInOutSine'
  | 'easeInQuad'
  | 'easeOutQuad'
  | 'easeInOutQuad'
  | 'easeInCubic'
  | 'easeOutCubic'
  | 'easeInOutCubic'
  | 'easeInExpo'
  | 'easeOutExpo'
  | 'easeInOutExpo'
  | 'easeInCirc'
  | 'easeOutCirc'
  | 'easeInOutCirc';

export interface MathCurveSample {
  readonly t: number;
  readonly value: number;
}
