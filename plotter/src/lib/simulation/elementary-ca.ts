import { assertPositiveInteger } from './utils.ts';
import type { ElementaryCaRow, ElementaryCaRowOptions, ElementaryCaStepOptions, SimulationRuntime } from './types.ts';

export function createElementaryCaRow(options: ElementaryCaRowOptions): ElementaryCaRow {
  assertPositiveInteger(options.width, 'width');
  if (!Number.isInteger(options.rule) || options.rule < 0 || options.rule > 255) throw new Error('rule must be 0-255');
  const current = new Uint8Array(options.width);
  current.fill(options.fill ?? 0);
  return { width: options.width, current, next: new Uint8Array(options.width), rule: options.rule, generation: 0 };
}

export function elementaryCaRuleLookup(rule: number): Uint8Array {
  if (!Number.isInteger(rule) || rule < 0 || rule > 255) throw new Error('rule must be 0-255');
  const lookup = new Uint8Array(8);
  for (let pattern = 0; pattern < 8; pattern++) lookup[pattern] = (rule >> pattern) & 1;
  return lookup;
}

export function randomizeElementaryCaRow(row: ElementaryCaRow, probability: number, runtime: SimulationRuntime): void {
  for (let index = 0; index < row.width; index++) row.current[index] = runtime.rng.next() < probability ? 1 : 0;
}

export function seedElementaryCaCenter(row: ElementaryCaRow, value = 1): void {
  row.current.fill(0);
  row.current[Math.floor(row.width / 2)] = value;
}

function sample(row: ElementaryCaRow, index: number, boundary: ElementaryCaStepOptions['boundary']): number {
  if (boundary === 'wrap') return row.current[((index % row.width) + row.width) % row.width] ?? 0;
  return index < 0 || index >= row.width ? 0 : row.current[index] ?? 0;
}

export function stepElementaryCa(row: ElementaryCaRow, options: ElementaryCaStepOptions = {}): void {
  const lookup = elementaryCaRuleLookup(row.rule);
  for (let index = 0; index < row.width; index++) {
    const pattern = (sample(row, index - 1, options.boundary) << 2) | (sample(row, index, options.boundary) << 1) | sample(row, index + 1, options.boundary);
    row.next[index] = lookup[pattern] ?? 0;
  }
  if (options.swap !== false) {
    const current = row.current;
    row.current = row.next;
    row.next = current;
    row.generation++;
  }
}

export function elementaryCaAliveCells(row: ElementaryCaRow): readonly number[] {
  const cells: number[] = [];
  for (let index = 0; index < row.width; index++) if ((row.current[index] ?? 0) > 0) cells.push(index);
  return cells;
}
