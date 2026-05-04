import type { TrichroParams, TrichroStructureState } from './params.ts';
import {
  createGridMetrics,
  gridHeightToPx,
  gridWidthToPx,
  gridXToPx,
  gridYToPx,
  type GridMetrics,
} from './grid-math.ts';
import { getNoiseStats, ValueNoise3D } from '$lib/scalarfield';
import { createRandomRoot, type RandomStream } from '$lib/random';
import { mapRangeClamped } from '$lib/math';
import { TRICHRO_RANDOM_STREAMS } from './random-streams.ts';
import { resolvePaletteState, type ResolvedPaletteState } from './palettes.ts';
import {
  ALL_DIRECTIONS,
  buildBoxFrontFace,
  buildCutCornerFrontFace,
  buildSteppedFrontFace,
  collectEmptyGridCells,
  collectFrontierCells,
  DIAGONAL_DIRECTIONS,
  directionVector,
  extrudePolygonFaces,
  type GridOccupancySnapshot,
  pointInPolygon,
  polygonCentroid,
  type DiagonalDirectionName,
  type DirectionName,
  type PolygonFace,
} from './geometry.ts';
import { gridCellHasPolygonSample, rectHasPolygonSample } from './geometry.ts';

export const TRICHRO_DESIGN_WIDTH = 2000;
export const TRICHRO_DESIGN_HEIGHT = 3000;

export interface TrichroSceneGroup {
  polygons: PolygonFace[];
  centroid: [number, number];
  depthSort: number;
  useSecondaryPalette: boolean;
  paletteAnchor: [number, number] | null;
}

export interface TrichroScene {
  grid: GridMetrics;
  noise: ValueNoise3D;
  paletteState: ResolvedPaletteState;
  groups: TrichroSceneGroup[];
  useDiagonalLabelOffsets: boolean;
}

interface ShapeConfig {
  gx: number;
  gy: number;
  gw: number;
  gh: number;
  extrusionDirection: DirectionName;
  extrusionLength: number;
  stepCount: number;
  stepDirection: DiagonalDirectionName;
  shapeType: 'box' | 'stepped' | 'cutCorner';
}

interface SceneBuildContext {
  totalGridCells: number;
  candidateDirections: DiagonalDirectionName[];
  directionHistogram: Partial<Record<string, number>>;
  directionStats: { min: number; max: number };
  widthStats: { min: number; max: number };
  heightStats: { min: number; max: number };
}

function coerceDiagonalDirection(
  direction: DirectionName | null,
  fallback: DiagonalDirectionName,
): DiagonalDirectionName {
  return direction && DIAGONAL_DIRECTIONS.includes(direction as DiagonalDirectionName)
    ? (direction as DiagonalDirectionName)
    : fallback;
}

function rotateArrayMany<T>(values: readonly T[], count: number): T[] {
  if (values.length === 0) return [];
  const normalized = ((count % values.length) + values.length) % values.length;
  if (normalized === 0) return [...values];
  return values
    .slice(values.length - normalized)
    .concat(values.slice(0, values.length - normalized));
}

function remapClamped(
  value: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number,
): number {
  return mapRangeClamped(value, inMin, inMax, outMin, outMax);
}

export function sampleShapeDimensionNoise(
  noise: ValueNoise3D,
  gridX: number,
  gridY: number,
  sampleScale: number,
  zOffset: number,
): number {
  const scale = Math.max(1, sampleScale);
  return noise.sample(gridX / scale, gridY / scale, zOffset);
}

function chooseShapeType(
  random: RandomStream,
  config: Readonly<TrichroStructureState>,
): ShapeConfig['shapeType'] {
  return random.weighted([
    { weight: config.boxShapeWeight, value: 'box' },
    { weight: config.steppedShapeWeight, value: 'stepped' },
    { weight: config.cutCornerShapeWeight, value: 'cutCorner' },
  ]);
}

function shuffleCopy<T>(values: readonly T[], random: RandomStream): T[] {
  return random.shuffle(values);
}

function buildBackgroundPolygon(grid: GridMetrics): Array<[number, number]> {
  return [
    [0, 0],
    [gridWidthToPx(grid, grid.columns), 0],
    [gridWidthToPx(grid, grid.columns), gridHeightToPx(grid, grid.rows)],
    [0, gridHeightToPx(grid, grid.rows)],
  ];
}

function groupTouchesBackgroundFrame(group: TrichroSceneGroup, grid: GridMetrics): boolean {
  const background = buildBackgroundPolygon(grid);
  for (const polygon of group.polygons) {
    for (const point of polygon.points) {
      if (pointInPolygon(point, background)) {
        return true;
      }
    }
  }
  return false;
}

function shouldSkipGroupAtFrame(
  group: TrichroSceneGroup,
  config: Readonly<TrichroStructureState>,
  noise: ValueNoise3D,
  grid: GridMetrics,
  random: RandomStream,
): boolean {
  if (!config.rejectNearFrame && config.groupSkipChance <= 0) {
    return false;
  }

  if (config.rejectNearFrame) {
    const frameNoiseStats = getNoiseStats(noise, grid, config.frameNoiseScale, 0);
    for (const polygon of group.polygons) {
      for (const [pointX, pointY] of polygon.points) {
        const frameOffset = remapClamped(
          noise.sample(
            pointX / config.frameNoiseScale,
            pointY / config.frameNoiseScale,
            0,
          ),
          frameNoiseStats.min,
          frameNoiseStats.max,
          -grid.cellWidthPx * config.frameThresholdWarp,
          grid.cellWidthPx * config.frameThresholdWarp,
        );
        if (
          pointX < config.frameThresholdPx - grid.marginX + frameOffset ||
          pointX >
            TRICHRO_DESIGN_WIDTH - config.frameThresholdPx + grid.marginX + frameOffset ||
          pointY < config.frameThresholdPx - grid.marginY + frameOffset ||
          pointY >
            TRICHRO_DESIGN_HEIGHT -
              config.frameThresholdPx +
              grid.marginY +
              frameOffset ||
          pointX < config.frameThresholdPx - grid.marginX ||
          pointX > TRICHRO_DESIGN_WIDTH - config.frameThresholdPx + grid.marginX ||
          pointY < config.frameThresholdPx - grid.marginY ||
          pointY > TRICHRO_DESIGN_HEIGHT - config.frameThresholdPx + grid.marginY
        ) {
          return true;
        }
      }
    }
  }

  return random.percent(config.groupSkipChance);
}

function replicateGroups(
  groups: readonly TrichroSceneGroup[],
  config: Readonly<TrichroStructureState>,
  grid: GridMetrics,
  random: RandomStream,
): TrichroSceneGroup[] {
  if (!config.enableGridReplication) {
    return [...groups];
  }

  const [tileWidth, tileHeight] = config.replicationTileSize;
  if (tileWidth <= 0 || tileHeight <= 0) {
    return [...groups];
  }

  const baseTileGroups = groups.filter((group) =>
    group.polygons.some((polygon) =>
      rectHasPolygonSample(polygon, grid, 0, 0, tileWidth, tileHeight),
    ),
  );

  if (baseTileGroups.length === 0) {
    return [...groups];
  }

  const replicatedGroups: TrichroSceneGroup[] = [];
  const columnLimit = Math.floor(grid.columns + 2 * tileWidth);
  const rowLimit = Math.floor(grid.rows + 2 * tileHeight);

  for (let gridX = 0; gridX <= columnLimit; gridX += tileWidth) {
    for (let gridY = 0; gridY <= rowLimit; gridY += tileHeight) {
      const rotatedGroups = shuffleCopy(baseTileGroups, random);
      for (const group of rotateArrayMany(rotatedGroups, gridX + gridY)) {
        replicatedGroups.push(
          cloneGroup(group, [gridWidthToPx(grid, gridX), gridHeightToPx(grid, gridY)]),
        );
      }
    }
  }

  return replicatedGroups;
}

function buildShapePolygons(
  random: RandomStream,
  grid: GridMetrics,
  shape: ShapeConfig,
): PolygonFace[] {
  if (shape.shapeType === 'stepped') {
    const allowedDirections: Record<DiagonalDirectionName, DirectionName[]> = {
      upLeft: ['upRight', 'downLeft'],
      upRight: ['upLeft', 'downRight'],
      downLeft: ['upLeft', 'downRight'],
      downRight: ['upRight', 'downLeft'],
    };
    let extrusionDirection = shape.extrusionDirection;
    if (!allowedDirections[shape.stepDirection].includes(extrusionDirection)) {
      extrusionDirection = random.choice(allowedDirections[shape.stepDirection]);
    }
    const front = buildSteppedFrontFace(
      grid,
      [shape.gx, shape.gy],
      shape.gw,
      shape.gh,
      shape.stepCount,
      shape.stepDirection,
    );
    const sides =
      shape.extrusionLength > 0
        ? extrudePolygonFaces(front.points, extrusionDirection, shape.extrusionLength, grid)
        : [];
    return [...sides, front];
  }

  if (shape.shapeType === 'cutCorner') {
    const front = buildCutCornerFrontFace(
      grid,
      shape.gx,
      shape.gy,
      shape.gw,
      shape.gh,
      shape.extrusionDirection as DiagonalDirectionName,
    );
    const sides =
      shape.extrusionLength > 0
        ? extrudePolygonFaces(front.points, shape.extrusionDirection, shape.extrusionLength, grid)
        : [];
    return [...sides, front];
  }

  const front = buildBoxFrontFace(grid, shape.gx, shape.gy, shape.gw, shape.gh);
  const sides =
    shape.extrusionLength > 0
      ? extrudePolygonFaces(front.points, shape.extrusionDirection, shape.extrusionLength, grid)
      : [];
  return [...sides, front];
}

function createGroup(
  polygons: PolygonFace[],
  random: RandomStream,
  config: Readonly<TrichroStructureState>,
): TrichroSceneGroup {
  const centroid = polygonCentroid(polygons.flatMap((polygon) => polygon.points));
  return {
    polygons,
    centroid,
    depthSort: centroid[1],
    useSecondaryPalette: config.separatePaletteVariants && random.percent(50),
    paletteAnchor: random.percent(config.centroidChance) ? centroid : null,
  };
}

function cloneGroup(group: TrichroSceneGroup, offset: [number, number]): TrichroSceneGroup {
  const polygons: PolygonFace[] = group.polygons.map((polygon) => ({
    label: polygon.label,
    points: polygon.points.map(([x, y]) => [x + offset[0], y + offset[1]] as [number, number]),
  }));
  const centroid: [number, number] = [group.centroid[0] + offset[0], group.centroid[1] + offset[1]];
  return {
    polygons,
    centroid,
    depthSort: centroid[1],
    useSecondaryPalette: group.useSecondaryPalette,
    paletteAnchor: group.paletteAnchor
      ? [group.paletteAnchor[0] + offset[0], group.paletteAnchor[1] + offset[1]]
      : null,
  };
}

function createSceneBuildContext(
  config: Readonly<TrichroStructureState>,
  random: RandomStream,
  noise: ValueNoise3D,
  grid: GridMetrics,
): SceneBuildContext {
  return {
    totalGridCells: Math.max(1, Math.round(grid.columns * grid.rows)),
    directionHistogram: {},
    candidateDirections: rotateArrayMany(
      DIAGONAL_DIRECTIONS,
      random.int(0, ALL_DIRECTIONS.length - 2),
    ),
    directionStats: getNoiseStats(
      noise,
      grid,
      Math.max(1, config.extrusionNoiseScale),
      250,
    ),
    widthStats: getNoiseStats(noise, grid, Math.max(1, config.widthNoiseScale), 100),
    heightStats: getNoiseStats(
      noise,
      grid,
      Math.max(1, config.heightNoiseScale),
      1000,
    ),
  };
}

function selectFrontierCell(
  frontierCells: Array<{ pt: [number, number]; dir: DirectionName }>,
  context: SceneBuildContext,
  random: RandomStream,
  grid: GridMetrics,
): { pt: [number, number]; dir: DirectionName } {
  const fallbackFrontier = {
    pt: [random.int(0, Math.floor(grid.columns)), random.int(0, Math.floor(grid.rows))] as [
      number,
      number,
    ],
    dir: random.choice(context.candidateDirections),
  };
  return random.weighted([
    { weight: frontierCells.length > 0 ? 8 : 0, value: frontierCells[0] ?? fallbackFrontier },
    { weight: frontierCells.length > 0 ? 0 : 1, value: fallbackFrontier },
  ]);
}

function resolveExtrusionDirection(
  config: Readonly<TrichroStructureState>,
  noise: ValueNoise3D,
  grid: GridMetrics,
  context: SceneBuildContext,
  gridX: number,
  gridY: number,
): DirectionName {
  const extrusionNoise = noise.sample(
    gridXToPx(grid, gridX) / Math.max(1, config.extrusionNoiseScale),
    gridYToPx(grid, gridY) / Math.max(1, config.extrusionNoiseScale),
    250,
  );
  return (
    config.forcedExtrusionDirection ??
    context.candidateDirections[
      Math.floor(
        remapClamped(
          extrusionNoise,
          context.directionStats.min,
          context.directionStats.max,
          0,
          context.candidateDirections.length - 1,
        ),
      )
    ] ??
    context.candidateDirections[0] ??
    'downRight'
  );
}

function createShapeConfigAtFrontier(
  config: Readonly<TrichroStructureState>,
  random: RandomStream,
  noise: ValueNoise3D,
  grid: GridMetrics,
  context: SceneBuildContext,
  frontierPoint: [number, number],
): ShapeConfig {
  const [gridX, gridY] = frontierPoint;
  const extrusionDirection = resolveExtrusionDirection(config, noise, grid, context, gridX, gridY);
  context.directionHistogram[extrusionDirection] =
    (context.directionHistogram[extrusionDirection] ?? 0) + 1;

  const widthNoise = sampleShapeDimensionNoise(
    noise,
    gridX,
    gridY,
    config.widthNoiseScale,
    100,
  );
  const heightNoise = sampleShapeDimensionNoise(
    noise,
    gridX,
    gridY,
    config.heightNoiseScale,
    1000,
  );
  const shapeType = chooseShapeType(random, config);

  const shapeConfig: ShapeConfig = {
    gx: Math.round(gridX),
    gy: Math.round(gridY),
    gw: Math.max(
      1,
      Math.floor(
        remapClamped(
          widthNoise,
          context.widthStats.min,
          context.widthStats.max,
          1,
          config.maxShapeWidthCells,
        ),
      ),
    ),
    gh: Math.max(
      1,
      Math.floor(
        remapClamped(
          heightNoise,
          context.heightStats.min,
          context.heightStats.max,
          1,
          config.maxShapeHeightCells,
        ),
      ),
    ),
    extrusionDirection,
    extrusionLength: random.weighted(
      (config.allowFractionalExtrusions
        ? config.extrusionLengthWeights
        : config.extrusionLengthWeights.filter(([, length]) => length % 1 === 0))
        .map(([weight, value]) => ({ weight, value })),
    ),
    stepCount: random.int(2, config.maxStepCount),
    stepDirection: coerceDiagonalDirection(
      config.forcedStepDirection ?? config.forcedExtrusionDirection,
      coerceDiagonalDirection(extrusionDirection, 'downRight'),
    ),
    shapeType,
  };

  if (shapeType === 'cutCorner') {
    shapeConfig.gw = 1;
    shapeConfig.gh = 1;
  }
  if (shapeType === 'stepped') {
    shapeConfig.gw = 2;
    shapeConfig.gh = 1;
  }

  return shapeConfig;
}

function createGeneratedGroups(
  primaryGroup: TrichroSceneGroup,
  config: Readonly<TrichroStructureState>,
  random: RandomStream,
  candidateDirections: readonly DirectionName[],
  grid: GridMetrics,
): TrichroSceneGroup[] {
  const generatedGroups: TrichroSceneGroup[] = [];
  if (random.percent(config.echoCopyChance)) {
    const echoDirection = random.choice(candidateDirections);
    const echoDistanceCells = random.choice([2, 4]);
    const [dxCells, dyCells] = directionVector(echoDirection, echoDistanceCells);
    const [dx, dy] = [dxCells * grid.cellSize, dyCells * grid.cellSize] as [number, number];
    const copyCount = random.int(1, config.maxEchoCopies);
    for (let copyIndex = 0; copyIndex <= copyCount; copyIndex += 1) {
      generatedGroups.push(cloneGroup(primaryGroup, [dx * copyIndex, dy * copyIndex]));
    }
  }
  return generatedGroups;
}

function appendPrunedGroups(
  groups: TrichroSceneGroup[],
  primaryGroup: TrichroSceneGroup,
  generatedGroups: TrichroSceneGroup[],
  config: Readonly<TrichroStructureState>,
  random: RandomStream,
): void {
  for (const group of [primaryGroup, ...generatedGroups.reverse()]) {
    if (random.percent(config.polygonPruneChance) && group.polygons.length > 1) {
      const pruneCount = Math.floor(group.polygons.length - 1);
      for (let pruneIndex = 0; pruneIndex < pruneCount; pruneIndex += 1) {
        group.polygons.splice(random.int(0, group.polygons.length - 1), 1);
        if (group.polygons.length <= 1) {
          break;
        }
      }
    }
    groups.push(group);
  }
}

function finalizeSceneGroups(
  groups: TrichroSceneGroup[],
  config: Readonly<TrichroStructureState>,
  random: RandomStream,
  noise: ValueNoise3D,
  grid: GridMetrics,
): TrichroSceneGroup[] {
  let finalizedGroups = config.enableGridReplication
    ? replicateGroups(groups, config, grid, random)
    : shuffleCopy(groups, random);

  finalizedGroups = finalizedGroups
    .filter((group) => group.polygons.length > 0)
    .filter((group) => groupTouchesBackgroundFrame(group, grid))
    .filter((group) => !shouldSkipGroupAtFrame(group, config, noise, grid, random))
    .map((group, index) => ({
      ...group,
      depthSort: index,
    }));

  return finalizedGroups;
}

function resolveUseDiagonalLabelOffsets(directionHistogram: Partial<Record<string, number>>): boolean {
  const histogramValues = Object.values(directionHistogram);
  const meanCount =
    histogramValues.length > 0
      ? histogramValues.reduce((sum: number, n) => sum + (n ?? 0), 0) / histogramValues.length
      : 0;
  return (directionHistogram['upLeft'] ?? 0) > meanCount;
}

function buildSceneGroups(
  config: Readonly<TrichroStructureState>,
  random: RandomStream,
  noise: ValueNoise3D,
  grid: GridMetrics,
): { groups: TrichroSceneGroup[]; useDiagonalLabelOffsets: boolean } {
  const groups: TrichroSceneGroup[] = [];
  let occupancySnapshot: GridOccupancySnapshot = collectEmptyGridCells([], grid);
  let { emptyCells, occupiedCache } = occupancySnapshot;
  const context = createSceneBuildContext(config, random, noise, grid);
  let attemptsRemaining = 1e8;

  while (
    (context.totalGridCells - emptyCells.length) / context.totalGridCells <
      config.targetFillPercent / 100 &&
    attemptsRemaining-- > 0
  ) {
    const frontierCells = collectFrontierCells(grid, occupiedCache);
    const selectedFrontier = selectFrontierCell(frontierCells, context, random, grid);

    const shapeConfig = createShapeConfigAtFrontier(
      config,
      random,
      noise,
      grid,
      context,
      selectedFrontier.pt,
    );

    const polygons = buildShapePolygons(random, grid, shapeConfig);
    if (polygons.length === 0) {
      continue;
    }

    const primaryGroup = createGroup(polygons, random, config);
    const generatedGroups = createGeneratedGroups(
      primaryGroup,
      config,
      random,
      context.candidateDirections,
      grid,
    );
    appendPrunedGroups(groups, primaryGroup, generatedGroups, config, random);

    occupancySnapshot = collectEmptyGridCells(
      groups.map((group) => group.polygons),
      grid,
      occupancySnapshot,
    );
    ({ emptyCells, occupiedCache } = occupancySnapshot);
  }

  const finalizedGroups = finalizeSceneGroups(groups, config, random, noise, grid);
  const useDiagonalLabelOffsets = resolveUseDiagonalLabelOffsets(context.directionHistogram);

  return { groups: finalizedGroups, useDiagonalLabelOffsets };
}

function assignDetailPass(
  groups: TrichroSceneGroup[],
  config: Readonly<TrichroStructureState>,
  noise: ValueNoise3D,
  grid: GridMetrics,
): void {
  if (!config.applyDetailPass) return;

  const scale = Math.max(0.001, config.detailNoiseScale);
  const threshold = 1 - config.detailNoiseThreshold;
  const noiseStats = getNoiseStats(noise, grid, scale);

  for (const group of groups) {
    for (const polygon of group.polygons) {
      if (polygon.label === 'bg') continue;
      outer: for (let row = 0; row < grid.rows; row++) {
        for (let col = 0; col < grid.columns; col++) {
          const rawNoise = noise.sample(gridXToPx(grid, col) / scale, gridYToPx(grid, row) / scale);
          const remapped =
            noiseStats.max === noiseStats.min
              ? 0
              : (rawNoise - noiseStats.min) / (noiseStats.max - noiseStats.min);
          if (remapped > threshold && gridCellHasPolygonSample(polygon, grid, col, row)) {
            polygon.detail = 3;
            break outer;
          }
        }
      }
    }
  }
}

export function generateScene(
  params: Readonly<TrichroParams>,
  onProgress?: (phase: string) => void,
): TrichroScene {
  const structureRoot = createRandomRoot(params.structure.seed, { algorithm: 'trichro' });
  const paletteRoot = createRandomRoot(params.palette.seed, { algorithm: 'trichro' });
  const structureRng = structureRoot.stream(TRICHRO_RANDOM_STREAMS.sceneStructure);
  const paletteRng = paletteRoot.stream(TRICHRO_RANDOM_STREAMS.scenePalette);
  const noise = new ValueNoise3D(structureRng);
  const grid = createGridMetrics(
    TRICHRO_DESIGN_WIDTH,
    TRICHRO_DESIGN_HEIGHT,
    params.structure.gridCellSize,
  );
  const paletteState = resolvePaletteState(params.palette, paletteRng);
  onProgress?.('Generating shapes');
  const { groups, useDiagonalLabelOffsets } = buildSceneGroups(params.structure, structureRng, noise, grid);
  onProgress?.('Adding detail');
  assignDetailPass(groups, params.structure, noise, grid);

  return {
    grid,
    noise,
    paletteState,
    groups,
    useDiagonalLabelOffsets,
  };
}
