export type CompiledFormulaExpression = (...args: unknown[]) => unknown;

const DEFAULT_CACHE = new Map<string, CompiledFormulaExpression | null>();

export const FORMULA_MATH_ARG_NAMES = [
  'sin',
  'cos',
  'tan',
  'atan2',
  'sqrt',
  'abs',
  'PI',
  'TWO_PI',
  'HALF_PI',
  'min',
  'max',
  'pow',
  'log',
  'exp',
  'floor',
  'ceil',
  'round',
] as const;

export const FORMULA_MATH_ARG_VALUES = [
  Math.sin,
  Math.cos,
  Math.tan,
  Math.atan2,
  Math.sqrt,
  Math.abs,
  Math.PI,
  Math.PI * 2,
  Math.PI / 2,
  Math.min,
  Math.max,
  Math.pow,
  Math.log,
  Math.exp,
  Math.floor,
  Math.ceil,
  Math.round,
] as const;

export function compileFormulaExpression(
  expression: string,
  argNames: readonly string[],
  cache: Map<string, CompiledFormulaExpression | null> = DEFAULT_CACHE,
): CompiledFormulaExpression | null {
  const key = `${argNames.join(',')}\u0000${expression}`;
  const cached = cache.get(key);
  if (cached !== undefined) return cached;
  try {
    const fn = new Function(
      ...argNames,
      `"use strict"; return ${expression};`,
    ) as CompiledFormulaExpression;
    cache.set(key, fn);
    return fn;
  } catch {
    cache.set(key, null);
    return null;
  }
}

export function finiteFormulaNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}
