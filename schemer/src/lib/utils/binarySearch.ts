/**
 * Generic binary search over a monotone function.
 *
 * Finds the value in [lo, hi] where fn(mid) crosses the target threshold.
 * After `iters` bisections, returns the midpoint of the final bracket.
 *
 * Convention: the search narrows toward the region where fn(mid) >= target.
 * Pass `flip: true` to reverse the direction (narrows toward fn(mid) <= target).
 *
 * @param fn - Monotone function to evaluate
 * @param lo - Lower bound of search range
 * @param hi - Upper bound of search range
 * @param target - Target value to cross
 * @param iters - Number of bisection iterations
 * @param flip - Reverse bracket direction
 * @returns Approximate solution
 */
export function binarySearch(
  fn: (mid: number) => number,
  lo: number,
  hi: number,
  target: number,
  iters: number = 48,
  flip: boolean = false,
): number {
  for (let i = 0; i < iters; i++) {
    const mid = (lo + hi) / 2;
    const val = fn(mid);
    if (flip ? val > target : val < target) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return (lo + hi) / 2;
}
