export type SeedInput = number | string;

export interface RngLike {
  next(): number;
}

export interface WeightedEntry<T> {
  value: T;
  weight: number;
}

export interface RandomStream extends RngLike {
  readonly seed: number;
  readonly label: string;

  next(): number;
  float(min: number, max: number): number;
  int(min: number, max: number): number;
  bool(probability?: number): boolean;
  percent(percent?: number): boolean;
  choice<T>(values: readonly T[]): T;
  weighted<T>(entries: readonly WeightedEntry<T>[]): T;
  shuffle<T>(values: readonly T[]): T[];
  mutateShuffle<T>(values: T[]): T[];
  gaussian(mean?: number, stdDev?: number): number;
  fork(label: string): RandomStream;
}

export interface RandomRoot {
  readonly masterSeed: number;
  readonly algorithm?: string;

  stream(label: string): RandomStream;
  seedFor(label: string): number;
}
