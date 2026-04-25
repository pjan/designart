// ─── IntegrationModifiers ─────────────────────────────────────────────────────

/**
 * Per-step modifiers applied during curve integration.
 *
 * These operate on sampled field values (angle + speed) and the base step size
 * to produce the effective angle and step size for each growth step.
 *
 * Execution order: gravityDrift → quantizeSteps → adaptiveStep → useFieldSpeed
 */
export interface IntegrationModifiers {
  /**
   * Constant angle added per step, accumulating over the life of the curve.
   * Units: radians per step.
   * Positive = clockwise drift; negative = counter-clockwise.
   * Typical range: ±0.0001–±0.0008 rad/step.
   * Default: 0 (no drift)
   */
  gravityDrift: number;

  /**
   * Snap the working angle to multiples of π/quantizeSteps after all other
   * angle modifications have been applied.
   * 0 = disabled (no snapping).
   * 4 = snap to 45° steps. 8 = 22.5°. 10 = 18°.
   * Default: 0
   */
  quantizeSteps: number;

  /**
   * When true, reduce step size in high-curvature regions.
   * Curvature is estimated from the angle change relative to the previous step.
   * Step is halved when |angleDelta| > π/8 per step; quartered when > π/4.
   * Default: false
   */
  adaptiveStep: boolean;

  /**
   * Multiplier applied to the base step size every step.
   * Combined with adaptiveStep: baseStep × stepMultiplier × adaptiveFactor.
   * Default: 1.0
   */
  stepMultiplier: number;

  /**
   * When true, the effective step is further scaled by the field speed.
   * effectiveStep = baseStep × stepMultiplier × adaptiveFactor × fieldSpeed
   * Default: false
   */
  useFieldSpeed: boolean;
}

export function defaultIntegrationModifiers(): IntegrationModifiers {
  return {
    gravityDrift: 0,
    quantizeSteps: 0,
    adaptiveStep: false,
    stepMultiplier: 1.0,
    useFieldSpeed: false,
  };
}

// ─── applyIntegrationModifiers ────────────────────────────────────────────────

/**
 * Apply integration modifiers to a sampled field angle and return the
 * effective angle and step size for this growth step.
 *
 * @param sampledAngle     - Angle sampled from the precomputed field grid
 * @param sampledSpeed     - Speed sampled from the field grid (1.0 = nominal)
 * @param baseStepSize     - The algorithm's configured base step size
 * @param modifiers        - IntegrationModifiers configuration
 * @param cumulativeDrift  - Accumulated drift so far (sum of all previous gravityDrift additions)
 * @param previousAngle    - Angle from the previous step (used for adaptiveStep). Pass 0 or
 *                           undefined if no previous step exists (start of curve).
 *
 * @returns { angle, stepSize, cumulativeDrift }
 *   angle            - effective angle for this step
 *   stepSize         - effective step distance for this step
 *   cumulativeDrift  - updated cumulative drift (pass to next step's cumulativeDrift)
 */
export function applyIntegrationModifiers(
  sampledAngle: number,
  sampledSpeed: number,
  baseStepSize: number,
  modifiers: IntegrationModifiers,
  cumulativeDrift: number,
  previousAngle?: number,
): { angle: number; stepSize: number; cumulativeDrift: number } {
  // 1. Apply gravity drift
  const newDrift = cumulativeDrift + modifiers.gravityDrift;
  let angle = sampledAngle + newDrift;

  // 2. Quantize angle
  if (modifiers.quantizeSteps > 0) {
    const quantum = Math.PI / modifiers.quantizeSteps;
    angle = Math.round(angle / quantum) * quantum;
  }

  // 3. Compute step size
  let stepSize = baseStepSize * modifiers.stepMultiplier;

  // 3a. Adaptive step: reduce on high curvature
  if (modifiers.adaptiveStep && previousAngle !== undefined) {
    let angleDelta = Math.abs(angle - previousAngle);
    // Normalise delta to [0, π]
    while (angleDelta > Math.PI) angleDelta = Math.abs(angleDelta - Math.PI * 2);
    if (angleDelta > Math.PI / 4) {
      stepSize *= 0.25;
    } else if (angleDelta > Math.PI / 8) {
      stepSize *= 0.5;
    }
  }

  // 3b. Scale by field speed
  if (modifiers.useFieldSpeed) {
    stepSize *= sampledSpeed;
  }

  return { angle, stepSize, cumulativeDrift: newDrift };
}
