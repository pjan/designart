import { GRID_DIRECTIONS_4 } from './constants.ts';
import { directionOffset, oppositeDirection } from './directions.ts';
import { cloneGridOccupancy, isInsideOccupancy, occupancyIndex } from './occupancy.ts';
import { cellsTouchedBySegment } from './rasterize.ts';
import type {
  GridCoord,
  GridDirection4,
  GridOccupancy,
  GridWalkRejectionReason,
  GridWalkResult,
  GridWalkSegment,
  GridWalkStep,
  GridWalkTermination,
  LayoutRuntime,
  RandomOrthogonalWalkOptions,
} from './types.ts';

function assertPositiveInteger(value: number, name: string): void {
  if (!Number.isInteger(value) || value <= 0) throw new Error(`${name} must be a positive integer`);
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function coordEquals(a: GridCoord, b: GridCoord): boolean {
  return a.col === b.col && a.row === b.row;
}

function withinPaddedBounds(grid: GridOccupancy, coord: GridCoord, padding: number): boolean {
  return (
    coord.col >= grid.originCol - padding &&
    coord.row >= grid.originRow - padding &&
    coord.col <= grid.originCol + grid.columns - 1 + padding &&
    coord.row <= grid.originRow + grid.rows - 1 + padding
  );
}

function clampToPaddedBounds(grid: GridOccupancy, coord: GridCoord, padding: number): GridCoord {
  return {
    col: clamp(coord.col, grid.originCol - padding, grid.originCol + grid.columns - 1 + padding),
    row: clamp(coord.row, grid.originRow - padding, grid.originRow + grid.rows - 1 + padding),
  };
}

function directionBlockedByWindow(
  direction: GridDirection4,
  acceptedDirections: readonly GridDirection4[],
  window: number,
): boolean {
  if (window <= 0) return false;
  const start = Math.max(0, acceptedDirections.length - window);
  for (let index = start; index < acceptedDirections.length; index++) {
    if (oppositeDirection(acceptedDirections[index] ?? direction) === direction) return true;
  }
  return false;
}

function allDirectionsBlocked(acceptedDirections: readonly GridDirection4[], window: number): boolean {
  return GRID_DIRECTIONS_4.every((direction) => directionBlockedByWindow(direction, acceptedDirections, window));
}

function segmentBlocked(occupancy: GridOccupancy, segment: GridWalkSegment): boolean {
  for (const cell of cellsTouchedBySegment(segment)) {
    if (coordEquals(cell, segment.from)) continue;
    const index = occupancyIndex(occupancy, cell);
    if (index !== null && occupancy.values[index] === 1) return true;
  }
  return false;
}

function markSegmentInPlace(occupancy: GridOccupancy, segment: GridWalkSegment): void {
  for (const cell of cellsTouchedBySegment(segment)) {
    const index = occupancyIndex(occupancy, cell);
    if (index !== null) occupancy.values[index] = 1;
  }
}

export function randomOrthogonalWalk(
  options: RandomOrthogonalWalkOptions,
  runtime: LayoutRuntime,
): GridWalkResult {
  assertPositiveInteger(options.steps, 'steps');
  const stepLength = options.stepLength ?? 1;
  assertPositiveInteger(stepLength, 'stepLength');
  if (!isInsideOccupancy(options.occupancy, options.start)) {
    throw new Error('walk start must be inside occupancy');
  }

  const maxAttempts = options.maxAttempts ?? Math.max(options.steps * 8, options.steps);
  const padding = Math.max(0, Math.floor(options.paddingCells ?? 0));
  const antiReversalWindow = Math.max(0, Math.floor(options.antiReversalWindow ?? 0));
  const clampBounds = options.clampToBounds ?? true;
  const avoidOccupied = options.avoidOccupied ?? false;
  const markVisited = options.markVisited ?? false;
  const occupancy = markVisited ? cloneGridOccupancy(options.occupancy) : options.occupancy;
  const segments: GridWalkSegment[] = [];
  const steps: GridWalkStep[] = [];
  const visitedCells: GridCoord[] = [options.start];
  const acceptedDirections: GridDirection4[] = [];
  let current = options.start;
  let attempts = 0;
  let rejected = 0;
  let terminatedBy: GridWalkTermination = 'maxAttempts';

  while (segments.length < options.steps && attempts < maxAttempts) {
    if (allDirectionsBlocked(acceptedDirections, antiReversalWindow)) {
      terminatedBy = 'antiReversal';
      break;
    }

    attempts++;
    const direction = runtime.rng.choice(GRID_DIRECTIONS_4);
    const offset = directionOffset(direction, stepLength);
    let target = { col: current.col + offset.col, row: current.row + offset.row };

    let rejectedBy: GridWalkRejectionReason | undefined;
    if (directionBlockedByWindow(direction, acceptedDirections, antiReversalWindow)) {
      rejectedBy = 'antiReversal';
    }

    if (!rejectedBy && !withinPaddedBounds(options.occupancy, target, padding)) {
      if (clampBounds) {
        target = clampToPaddedBounds(options.occupancy, target, padding);
        if (coordEquals(target, current)) rejectedBy = 'zeroLength';
      } else {
        rejectedBy = 'bounds';
      }
    }

    const segment: GridWalkSegment = { from: current, to: target, direction };
    if (!rejectedBy && avoidOccupied && segmentBlocked(occupancy, segment)) {
      rejectedBy = 'blocked';
    }

    const step: GridWalkStep = {
      from: current,
      to: target,
      direction,
      accepted: rejectedBy === undefined,
      ...(rejectedBy ? { rejectedBy } : {}),
    };
    steps.push(step);

    if (rejectedBy) {
      rejected++;
      if (rejectedBy === 'bounds' && options.stopOnBounds) {
        terminatedBy = 'bounds';
        break;
      }
      if (rejectedBy === 'blocked' && options.stopOnBlocked) {
        terminatedBy = 'blocked';
        break;
      }
      continue;
    }

    segments.push(segment);
    acceptedDirections.push(direction);
    current = target;
    visitedCells.push(target);
    if (markVisited) markSegmentInPlace(occupancy, segment);
  }

  if (segments.length >= options.steps) terminatedBy = 'steps';

  return {
    segments,
    steps,
    visitedCells,
    occupancy,
    start: options.start,
    end: current,
    attempts,
    accepted: segments.length,
    rejected,
    terminatedBy,
  };
}
