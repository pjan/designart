import type { Rect } from '$lib/geometry';
import {
  buildRectAdjacencyGraph,
  collectBoundaryCells,
  collectFrontierCells,
  componentAdjacencyGraph,
  componentToGridRects,
  connectedComponents,
  connectedEmptyComponents,
  connectedOccupiedComponents,
  createGridFrame,
  createGridOccupancy,
  flattenSubdivision,
  gridDistanceMap,
  gridBounds,
  gridRectToRect,
  gridRegionToOutlineSegments,
  gridRegionToPolygons,
  gridWalkSegmentToLayoutSegment,
  markGridRect,
  mergeRectRun,
  occupancyStats,
  placeGridRects,
  processEndcaps,
  randomOrthogonalWalk,
  rectsToOutlineSegments,
  segmentToCanvasSegment,
  splitGridRectByRatios,
  stripRects,
  subdivideGridRect,
  type ComponentAdjacencyGraph,
  type ConnectedComponentsResult,
  type FrontierCell,
  type GridCoord,
  type GridDistanceMap,
  type GridFrame,
  type GridOccupancy,
  type GridRegionPolygon,
  type GridRect,
  type GridWalkResult,
  type LayoutRect,
  type LayoutSegment,
  type RectAdjacencyGraph,
  type RectPlacementResult,
  type RectSizeChoice,
  type SubdivisionNode,
} from '$lib/layout';
import { createRandomRoot, type RandomStream } from '$lib/random';
import type { ModuleLabParams } from '../params.ts';

export interface LayoutSceneData {
  readonly frame: GridFrame;
  readonly bounds: Rect;
  readonly rects: readonly GridRect[];
  readonly canvasRects: readonly LayoutRect[];
  readonly occupancy: GridOccupancy;
  readonly frontier: readonly FrontierCell[];
  readonly boundary: readonly GridCoord[];
  readonly adjacency: RectAdjacencyGraph;
  readonly outlineSegments: readonly LayoutSegment[];
  readonly canvasOutlineSegments: readonly LayoutSegment[];
  readonly subdivision?: SubdivisionNode;
  readonly placement?: RectPlacementResult;
  readonly components?: ConnectedComponentsResult;
  readonly componentGraph?: ComponentAdjacencyGraph;
  readonly distanceMap?: GridDistanceMap;
  readonly walk?: GridWalkResult;
  readonly regionPolygons?: readonly GridRegionPolygon[];
  readonly stats: readonly string[];
}

export function buildLayoutScene(params: Readonly<ModuleLabParams>): LayoutSceneData {
  const bounds = layoutBounds(params);
  const frame = createFrame(params, bounds);
  const root = createRandomRoot(params.seed, { algorithm: 'module-lab.layout' });
  const base: GridRect = {
    col: frame.originCol,
    row: frame.originRow,
    columns: frame.columns,
    rows: frame.rows,
    id: 'root',
  };

  let subdivision: SubdivisionNode | undefined;
  let placement: RectPlacementResult | undefined;
  let components: ConnectedComponentsResult | undefined;
  let componentGraph: ComponentAdjacencyGraph | undefined;
  let distanceMap: GridDistanceMap | undefined;
  let walk: GridWalkResult | undefined;
  let regionPolygons: readonly GridRegionPolygon[] | undefined;
  let rects = rectsForMode(params, base, root.stream('layout'), (node) => {
    subdivision = node;
  }, (result) => {
    placement = result;
  });

  if (params.layout.mode === 'frontier' && rects.length === 1) {
    rects = splitGridRectByRatios(base, 'vertical', [1, 1, 1]).parts.map((rect, index) => ({
      ...rect,
      rows: Math.max(1, Math.floor(base.rows / 2)),
      id: `frontier-${index}`,
    }));
  }

  let occupancy = occupancyForRects(frame, rects, placement?.occupancy);
  if (params.layout.mode === 'walk') {
    walk = randomOrthogonalWalk({
      occupancy,
      start: {
        col: base.col + Math.floor(base.columns * 0.5),
        row: base.row + Math.floor(base.rows * 0.5),
      },
      steps: Math.max(8, Math.min(48, Math.floor(base.columns + base.rows))),
      maxAttempts: Math.max(80, Math.floor((base.columns + base.rows) * 8)),
      markVisited: true,
      avoidOccupied: false,
    }, { rng: root.stream('layout.walk') });
    occupancy = walk.occupancy;
    rects = componentToGridRects(walk.visitedCells).map((rect, index) => ({ ...rect, id: `walk-${index}` }));
  }

  if (params.layout.mode === 'components') {
    components = connectedComponents(occupancy, { value: 1, mode: params.layout.neighborMode });
    componentGraph = componentAdjacencyGraph([
      connectedEmptyComponents(occupancy, { mode: params.layout.neighborMode }),
      connectedOccupiedComponents(occupancy, { mode: params.layout.neighborMode }),
    ]);
  }

  if (params.layout.mode === 'distance') {
    const source = { col: base.col + 1, row: base.row + Math.floor(base.rows * 0.5) };
    distanceMap = gridDistanceMap(occupancy, {
      sourceValue: (_value, coord) => coord.col === source.col && coord.row === source.row,
      passableValue: (value, coord) => value === 0 || (coord.col === source.col && coord.row === source.row),
      mode: params.layout.neighborMode,
    });
  }

  if (params.layout.mode === 'regions') {
    regionPolygons = gridRegionToPolygons(occupiedCells(occupancy));
  }

  const frontier = collectFrontierCells(occupancy, {
    mode: params.layout.neighborMode,
    includeOutside: params.layout.includeOutside,
    boundsPadding: params.layout.includeOutside ? 1 : 0,
  });
  const boundary = collectBoundaryCells(occupancy, { mode: params.layout.neighborMode });
  const adjacency = buildRectAdjacencyGraph(rects, 'touching');
  const outlineSegments = outlineSegmentsForScene(params, rects, occupancy, walk);
  const canvasOutlineSegments = outlineSegments.map((segment) => segmentToCanvasSegment(frame, segment));
  const canvasRects = rects.map((rect) => gridRectToRect(frame, rect));
  const stats = statsForScene(params, frame, rects, occupancy, frontier, adjacency, {
    placement,
    components,
    componentGraph,
    distanceMap,
    walk,
    regionPolygons,
  });

  return {
    frame,
    bounds,
    rects,
    canvasRects,
    occupancy,
    frontier,
    boundary,
    adjacency,
    outlineSegments,
    canvasOutlineSegments,
    subdivision,
    placement,
    components,
    componentGraph,
    distanceMap,
    walk,
    regionPolygons,
    stats,
  };
}

function layoutBounds(params: Readonly<ModuleLabParams>): Rect {
  const margin = Math.max(48, Math.min(params.canvasWidth, params.canvasHeight) * 0.08);
  return {
    x: margin,
    y: margin,
    width: params.canvasWidth - margin * 2,
    height: params.canvasHeight - margin * 2,
  };
}

function createFrame(params: Readonly<ModuleLabParams>, bounds: Rect): GridFrame {
  if (params.layout.frameMode === 'fitByCellSize') {
    return createGridFrame({
      bounds,
      cellSize: params.layout.cellSize,
      mode: 'fitByCellSize',
      originCol: params.layout.originCol,
      originRow: params.layout.originRow,
      alignX: 'center',
      alignY: 'center',
    });
  }
  return createGridFrame({
    bounds,
    columns: Math.max(1, Math.floor(params.layout.columns)),
    rows: Math.max(1, Math.floor(params.layout.rows)),
    mode: 'stretchToCellCount',
    originCol: params.layout.originCol,
    originRow: params.layout.originRow,
  });
}

function rectsForMode(
  params: Readonly<ModuleLabParams>,
  base: GridRect,
  rng: RandomStream,
  setSubdivision: (node: SubdivisionNode) => void,
  setPlacement: (result: RectPlacementResult) => void,
): readonly GridRect[] {
  switch (params.layout.mode) {
    case 'frame':
      return [base];
    case 'subdivision': {
      const node = subdivideGridRect(base, {
        maxDepth: Math.floor(params.layout.subdivisionDepth),
        minColumns: Math.floor(params.layout.minColumns),
        minRows: Math.floor(params.layout.minRows),
        splitPolicy: params.layout.splitPolicy,
        ratio: params.layout.splitRatio,
      }, { rng });
      setSubdivision(node);
      return flattenSubdivision(node);
    }
    case 'strip': {
      let rects = stripRects({
        base,
        orientation: params.layout.stripOrientation,
        count: Math.min(Math.max(1, Math.floor(params.layout.stripCount)), params.layout.stripOrientation === 'horizontal' ? base.columns : base.rows),
      });
      if (params.layout.skipEvery > 1) {
        rects = rects.filter((_rect, index) => (index + 1) % Math.floor(params.layout.skipEvery) !== 0);
      }
      if (params.layout.mergeCount > 1 && rects.length >= params.layout.mergeStart + params.layout.mergeCount) {
        const start = Math.max(0, Math.floor(params.layout.mergeStart));
        const count = Math.max(1, Math.floor(params.layout.mergeCount));
        rects = mergeRectRun(rects, start, count);
      }
      return rects;
    }
    case 'occupancy':
      return checkerRects(base);
    case 'components':
      return checkerRects(base).map((rect, index) => ({ ...rect, id: `component-seed-${index}` }));
    case 'distance':
      return distanceFixtureRects(base);
    case 'regions':
      return regionFixtureRects(base);
    case 'walk':
      return [];
    case 'frontier':
      return [{ ...base, columns: Math.max(1, Math.floor(base.columns * 0.55)), rows: Math.max(1, Math.floor(base.rows * 0.55)) }];
    case 'adjacency':
      return [
        { col: base.col, row: base.row, columns: Math.max(1, Math.floor(base.columns / 3)), rows: Math.max(1, Math.floor(base.rows / 2)), id: 'a' },
        { col: base.col + Math.max(1, Math.floor(base.columns / 3)), row: base.row, columns: Math.max(1, Math.floor(base.columns / 3)), rows: Math.max(1, Math.floor(base.rows / 2)), id: 'b' },
        { col: base.col, row: base.row + Math.max(1, Math.floor(base.rows / 2)), columns: Math.max(1, Math.floor(base.columns / 3)), rows: Math.max(1, Math.floor(base.rows / 2)), id: 'c' },
      ];
    case 'outlines': {
      const strips = stripRects({ base, orientation: params.layout.stripOrientation, count: Math.max(2, Math.min(8, params.layout.stripCount)) });
      const capped = processEndcaps({
        rects: strips,
        orientation: params.layout.stripOrientation,
        size: Math.max(1, Math.min(params.layout.endcapSize, 2)),
        doubleCap: params.layout.doubleCap,
        atStart: params.layout.atStart,
      });
      return capped.rects.map((rect, index) => ({ ...rect, id: `outline-${index}` }));
    }
    case 'placement':
    default: {
      const occupancy = createGridOccupancy({
        columns: base.columns,
        rows: base.rows,
        originCol: base.col,
        originRow: base.row,
      });
      const result = placeGridRects({
        occupancy,
        sizes: sizeChoices(params, base),
        count: Math.floor(params.layout.placementCount),
        maxAttempts: Math.floor(params.layout.maxAttempts),
        mode: params.layout.placementMode,
        requireAspect: params.layout.aspect,
      }, params.layout.placementMode === 'scan' || params.layout.placementMode === 'skyline' ? undefined : { rng });
      setPlacement(result);
      return result.rects;
    }
  }
}

function occupiedCells(occupancy: GridOccupancy): readonly GridCoord[] {
  const cells: GridCoord[] = [];
  for (let row = 0; row < occupancy.rows; row++) {
    for (let col = 0; col < occupancy.columns; col++) {
      const index = row * occupancy.columns + col;
      if (occupancy.values[index] !== 1) continue;
      cells.push({ col: occupancy.originCol + col, row: occupancy.originRow + row });
    }
  }
  return cells;
}

function distanceFixtureRects(base: GridRect): readonly GridRect[] {
  const midRow = base.row + Math.floor(base.rows * 0.5);
  const wallCol = base.col + Math.floor(base.columns * 0.48);
  return [
    { col: base.col + 1, row: midRow, columns: 1, rows: 1, id: 'distance-source' },
    { col: wallCol, row: base.row, columns: 1, rows: Math.max(1, midRow - base.row - 1), id: 'distance-wall-a' },
    {
      col: wallCol,
      row: midRow + 2,
      columns: 1,
      rows: Math.max(1, base.row + base.rows - (midRow + 2)),
      id: 'distance-wall-b',
    },
  ];
}

function regionFixtureRects(base: GridRect): readonly GridRect[] {
  const size = Math.max(5, Math.min(base.columns, base.rows, 9));
  const col = base.col + Math.floor((base.columns - size) * 0.5);
  const row = base.row + Math.floor((base.rows - size) * 0.5);
  const rects: GridRect[] = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const onOuter = x === 0 || y === 0 || x === size - 1 || y === size - 1;
      const island = x === Math.floor(size * 0.5) && y === Math.floor(size * 0.5);
      if (!onOuter && !island) continue;
      rects.push({ col: col + x, row: row + y, columns: 1, rows: 1, id: `region-${rects.length}` });
    }
  }
  return rects;
}

function outlineSegmentsForScene(
  params: Readonly<ModuleLabParams>,
  rects: readonly GridRect[],
  occupancy: GridOccupancy,
  walk?: GridWalkResult,
): readonly LayoutSegment[] {
  if (params.layout.mode === 'walk' && walk) {
    return walk.segments.map((segment) => gridWalkSegmentToLayoutSegment(segment));
  }
  if (params.layout.mode === 'regions') {
    return gridRegionToOutlineSegments(occupiedCells(occupancy));
  }
  return rectsToOutlineSegments(rects, {
    includeInteriorEdges: params.layout.includeInteriorEdges,
    extendFullSpanBy: params.layout.extendFullSpanBy,
  });
}

function checkerRects(base: GridRect): readonly GridRect[] {
  const rects: GridRect[] = [];
  const w = Math.max(1, Math.floor(base.columns / 6));
  const h = Math.max(1, Math.floor(base.rows / 4));
  for (let row = base.row; row < base.row + base.rows; row += h * 2) {
    for (let col = base.col; col < base.col + base.columns; col += w * 2) {
      rects.push({
        col,
        row,
        columns: Math.min(w, base.col + base.columns - col),
        rows: Math.min(h, base.row + base.rows - row),
        id: `cell-${rects.length}`,
      });
    }
  }
  return rects;
}

function sizeChoices(params: Readonly<ModuleLabParams>, base: GridRect): readonly RectSizeChoice[] {
  const minColumns = Math.max(1, Math.min(params.layout.rectMinColumns, base.columns));
  const maxColumns = Math.max(minColumns, Math.min(params.layout.rectMaxColumns, base.columns));
  const minRows = Math.max(1, Math.min(params.layout.rectMinRows, base.rows));
  const maxRows = Math.max(minRows, Math.min(params.layout.rectMaxRows, base.rows));
  const sizes: RectSizeChoice[] = [];
  for (let columns = minColumns; columns <= maxColumns; columns++) {
    for (let rows = minRows; rows <= maxRows; rows++) {
      const area = columns * rows;
      sizes.push({
        columns,
        rows,
        weight: area === 1 ? 1 : Math.sqrt(area),
      });
    }
  }
  return sizes;
}

function occupancyForRects(frame: GridFrame, rects: readonly GridRect[], placement?: GridOccupancy): GridOccupancy {
  if (placement) return placement;
  let occupancy = createGridOccupancy({
    columns: frame.columns,
    rows: frame.rows,
    originCol: frame.originCol,
    originRow: frame.originRow,
  });
  for (const rect of rects) occupancy = markGridRect(occupancy, rect, 1);
  return occupancy;
}

function statsForScene(
  params: Readonly<ModuleLabParams>,
  frame: GridFrame,
  rects: readonly GridRect[],
  occupancy: GridOccupancy,
  frontier: readonly FrontierCell[],
  adjacency: RectAdjacencyGraph,
  extra: {
    readonly placement?: RectPlacementResult;
    readonly components?: ConnectedComponentsResult;
    readonly componentGraph?: ComponentAdjacencyGraph;
    readonly distanceMap?: GridDistanceMap;
    readonly walk?: GridWalkResult;
    readonly regionPolygons?: readonly GridRegionPolygon[];
  },
): readonly string[] {
  const stats = occupancyStats(occupancy);
  const bounds = gridBounds(frame);
  const lines = [
    `layout: ${params.layout.mode} / ${frame.mode}`,
    `grid: ${frame.columns}x${frame.rows} origin ${frame.originCol},${frame.originRow}`,
    `bounds: ${Math.round(bounds.maxX - bounds.minX)}x${Math.round(bounds.maxY - bounds.minY)} px`,
    `rects/frontier/edges: ${rects.length}/${frontier.length}/${adjacency.edges.length}`,
    `occupancy: ${stats.occupied}/${stats.total} (${Math.round(stats.coverage * 100)}%)`,
    extra.placement ? `placement: ${params.layout.placementMode} accepted ${extra.placement.accepted}, rejected ${extra.placement.rejected}, ${extra.placement.terminatedBy}` : `outline: ${params.layout.includeInteriorEdges ? 'with' : 'without'} interiors`,
  ];
  if (extra.components) lines.push(`components: ${extra.components.componentCount} occupied, included ${extra.components.includedComponentIds.length}`);
  if (extra.componentGraph) lines.push(`component adjacency: ${extra.componentGraph.nodes.length} nodes, ${extra.componentGraph.edges.length} edges`);
  if (extra.distanceMap) lines.push(`distance: max ${extra.distanceMap.maxDistance}`);
  if (extra.walk) lines.push(`walk: ${extra.walk.accepted}/${extra.walk.attempts} accepted, ${extra.walk.terminatedBy}`);
  if (extra.regionPolygons) lines.push(`regions: ${extra.regionPolygons.length} polygons`);
  return lines;
}
