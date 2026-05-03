<script lang="ts">
  import type { ExpertPanelProps } from '$algorithms/types.ts';
  import Button from '$lib/components/primitives/Button.svelte';
  import ChipSelectorControl from '$lib/components/primitives/ChipSelectorControl.svelte';
  import ChipSelectorControlGroup from '$lib/components/primitives/ChipSelectorControlGroup.svelte';
  import Field from '$lib/components/primitives/Field.svelte';
  import FieldGroup from '$lib/components/primitives/FieldGroup.svelte';
  import NumberInput from '$lib/components/primitives/NumberInput.svelte';
  import Select from '$lib/components/primitives/Select.svelte';
  import Slider from '$lib/components/primitives/Slider.svelte';
  import ToggleSwitch from '$lib/components/primitives/ToggleSwitch.svelte';
  import {
    FILL_PATTERN_KINDS,
    FILL_REGION_KINDS,
    MATERIAL_MARK_FILL_KINDS,
    STIPPLE_METHODS,
    TILE_LATTICES,
  } from '$lib/fills';
  import {
    FIELD_TYPES,
    FIELD_TYPE_SCHEMA,
    type FieldLayer,
    type NumericMeta,
    type SymmetryMode,
  } from '$lib/flowfield';
  import type {
    ModuleLabColorRamp,
    ModuleLabFillDensityMode,
    ModuleLabFillMaterialMark,
    ModuleLabFillOrientationMode,
    ModuleLabFillPattern,
    ModuleLabFillRegion,
    ModuleLabFillRoleStrategy,
    ModuleLabFillStippleMethod,
    ModuleLabFillTileLattice,
    ModuleLabFlowfieldGrowthDir,
    ModuleLabFlowfieldImportance,
    ModuleLabFlowfieldObstacleMode,
    ModuleLabFlowfieldPlacementMode,
    ModuleLabFlowfieldPlacementPolicy,
    ModuleLabFlowfieldSamplerMode,
    ModuleLabFlowfieldSeedGenerator,
    ModuleLabFlowfieldType,
    ModuleLabGeometryBooleanFixture,
    ModuleLabGeometryBooleanOperation,
    ModuleLabGeometryMode,
    ModuleLabGeometryTriangulationKind,
    ModuleLabGeometryTriangulationPointFixture,
    ModuleLabGeometryTriangulationPolygonFixture,
    ModuleLabMaterialBlendMode,
    ModuleLabMaterialDither,
    ModuleLabMaterialMarkType,
    ModuleLabMaterialMaskType,
    ModuleLabMaterialMode,
    ModuleLabMaterialPreset,
    ModuleLabDisplacementKind,
    ModuleLabMathCurve,
    ModuleLabLayoutAspect,
    ModuleLabLayoutFrameMode,
    ModuleLabLayoutMode,
    ModuleLabLayoutNeighborMode,
    ModuleLabLayoutOrientation,
    ModuleLabLayoutPlacementMode,
    ModuleLabLayoutSplitPolicy,
    ModuleLabPackingCandidateFixture,
    ModuleLabPackingMode,
    ModuleLabPackingPolygonFixture,
    ModuleLabPackingSdfFixture,
    ModuleLabPackingSeededFixture,
    ModuleLabParams,
    ModuleLabObstacleInfluenceMode,
    ModuleLabPathJoinType,
    ModuleLabPathSimplifyAlgorithm,
    ModuleLabPathSmoothKernel,
    ModuleLabPathSource,
    ModuleLabRandomDistribution,
    ModuleLabRasterfxBlendMode,
    ModuleLabRasterfxEdgeMode,
    ModuleLabRasterfxInterpolation,
    ModuleLabRasterfxMode,
    ModuleLabRasterfxPixelSortAxis,
    ModuleLabRasterfxPixelSortKey,
    ModuleLabRasterfxSource,
    ModuleLabRibbonCapType,
    ModuleLabRibbonSegmentMode,
    ModuleLabRibbonTaperCurve,
    ModuleLabRibbonWidthType,
    ModuleLabSamplingVoronoiFixture,
    ModuleLabSamplingType,
    ModuleLabScalarFieldType,
    ModuleLabSceneId,
    ModuleLabSimulationMode,
    ModuleLabSimulationAttractorKind,
    ModuleLabSimulationBoundaryMode,
    ModuleLabSimulationCellularBoundary,
    ModuleLabSimulationCellularNeighborhood,
    ModuleLabSimulationDlaNeighborhood,
    ModuleLabSimulationDlaSpawnMode,
    ModuleLabSimulationDifferentialGrowthFixture,
    ModuleLabSimulationEmitterMode,
    ModuleLabSimulationForceFalloff,
    ModuleLabSimulationGrayScottPreset,
    ModuleLabSimulationGrayScottScalar,
    ModuleLabSimulationIntegrationMethod,
    ModuleLabSimulationParticleForceMode,
  } from './params.ts';
  import {
    packingAnimationOrderOptions,
    simulationStepsPerFrameRange,
    simulationSupportsTrails,
  } from './animation-controls.ts';

  let { store, onRegenerate }: ExpertPanelProps<ModuleLabParams> = $props();

  const fieldOptions: Array<{
    value: ModuleLabScalarFieldType;
    label: string;
    description?: string;
  }> = [
    {
      value: 'linearGradient',
      label: 'Linear gradient',
      description: 'A simple left-to-right value ramp',
    },
    {
      value: 'radialGradient',
      label: 'Radial gradient',
      description: 'Values radiating from a center point',
    },
    {
      value: 'angularGradient',
      label: 'Angular gradient',
      description: 'Values based on angle around the center',
    },
    {
      value: 'distance',
      label: 'Distance field',
      description: 'Distance from the center, normalized to the canvas',
    },
    {
      value: 'sdfCircle',
      label: 'Circle SDF',
      description: 'Signed distance from a circular boundary',
    },
    {
      value: 'sdfPolygon',
      label: 'Polygon SDF',
      description: 'Signed distance from a polygon boundary',
    },
    { value: 'white', label: 'White noise', description: 'Independent random values per sample' },
    { value: 'value', label: 'Value noise', description: 'Interpolated lattice noise' },
    { value: 'perlin', label: 'Perlin noise', description: 'Smooth coherent noise' },
    {
      value: 'transformedNoise',
      label: 'Transformed noise',
      description: 'Noise remapped through shaping functions',
    },
    {
      value: 'composite',
      label: 'Composite field',
      description: 'Multiple scalar sources combined together',
    },
    { value: 'formula', label: 'Formula', description: 'A custom expression evaluated per point' },
  ];

  const rampOptions: Array<{ value: ModuleLabColorRamp; label: string }> = [
    { value: 'terrain', label: 'Terrain' },
    { value: 'ink', label: 'Ink' },
    { value: 'blueRed', label: 'Blue / Red' },
    { value: 'grayscale', label: 'Grayscale' },
  ];

  const sceneOptions: Array<{ value: ModuleLabSceneId; label: string; description?: string }> = [
    { value: 'math', label: 'Math', description: 'Ranges, interpolation curves, angles' },
    { value: 'random', label: 'Random', description: 'Seeds, streams, distributions' },
    {
      value: 'geometry',
      label: 'Geometry',
      description: 'Vectors, angles, curves, polygons, triangulation',
    },
    {
      value: 'scalarfield',
      label: 'Scalar fields',
      description: 'Gradients, noise, signed distance fields, formulas',
    },
    { value: 'sampling', label: 'Sampling', description: 'Spatial point distributions' },
    {
      value: 'flowfield',
      label: 'Flow fields',
      description: 'Vector fields, streamlines, obstacles',
    },
    { value: 'paths', label: 'Paths', description: 'Polyline metrics, frames, offsets, dashing' },
    {
      value: 'ribbons',
      label: 'Ribbons',
      description: 'Variable-width strokes, chunks, caps, mesh',
    },
    {
      value: 'fills',
      label: 'Fills',
      description: 'Hatching, stippling, tiles, contours, flow hatches, marks',
    },
    {
      value: 'materials',
      label: 'Materials',
      description: 'Buffers, masks, marks, print effects, grain, presets',
    },
    {
      value: 'rasterfx',
      label: 'Raster FX',
      description: 'Pixel-buffer displacement, feedback, sorting, and filters',
    },
    {
      value: 'layout',
      label: 'Layout',
      description: 'Grid frames, occupancy, frontier, adjacency, placement, outlines',
    },
    {
      value: 'packing',
      label: 'Packing',
      description: 'Circle packing, SDF bubbles, polygon fills, tangent siblings',
    },
    {
      value: 'simulation',
      label: 'Simulation',
      description: 'Particles, forces, automata, reaction diffusion, growth systems',
    },
  ];

  const simulationModeOptions: Array<{
    value: ModuleLabSimulationMode;
    label: string;
    description?: string;
  }> = [
    {
      value: 'particles',
      label: 'Particles',
      description: 'Emit, force, integrate, and wrap particles',
    },
    { value: 'forces', label: 'Forces', description: 'Radial force composition over particles' },
    { value: 'field', label: 'Field force', description: 'Vector-field-driven particle motion' },
    { value: 'boids', label: 'Boids', description: 'Separation, alignment, and cohesion' },
    { value: 'particleLife', label: 'Particle life', description: 'Species force matrix dynamics' },
    { value: 'cellular', label: 'Cellular', description: 'Life-like cellular automata' },
    { value: 'elementaryCa', label: 'Elementary CA', description: 'One-dimensional Wolfram rules' },
    { value: 'dla', label: 'DLA', description: 'Diffusion-limited aggregation walkers' },
    {
      value: 'reactionDiffusion',
      label: 'Reaction diffusion',
      description: 'Gray-Scott double-buffer grid',
    },
    { value: 'attractors', label: 'Attractors', description: 'Chaotic map trajectory sampling' },
    { value: 'physarum', label: 'Physarum', description: 'Agent trail deposition and diffusion' },
    { value: 'constraints', label: 'Constraints', description: 'Distance-constraint relaxation' },
    {
      value: 'differentialGrowth',
      label: 'Differential growth',
      description: 'Repulsion plus subdivision',
    },
    {
      value: 'spaceColonization',
      label: 'Space colonization',
      description: 'Attractor-driven branch growth',
    },
  ];

  const simulationDifferentialGrowthFixtureOptions: Array<{
    value: ModuleLabSimulationDifferentialGrowthFixture;
    label: string;
    description?: string;
  }> = [
    { value: 'noisyLoop', label: 'Noisy loop', description: 'Seeded perturbed closed curve' },
    { value: 'circle', label: 'Circle', description: 'Even circular loop for baseline comparisons' },
    { value: 'ellipse', label: 'Ellipse', description: 'Stretched loop with aspect control' },
    { value: 'star', label: 'Star', description: 'Radial lobes that quickly fold and subdivide' },
    { value: 'line', label: 'Line', description: 'Open horizontal strand' },
    { value: 'arc', label: 'Arc', description: 'Open partial loop' },
    { value: 'spiral', label: 'Spiral', description: 'Open curling strand' },
  ];

  const simulationBoundaryOptions: Array<{
    value: ModuleLabSimulationBoundaryMode;
    label: string;
    description?: string;
  }> = [
    {
      value: 'none',
      label: 'None',
      description: 'Do not constrain particles to the preview bounds',
    },
    { value: 'wrap', label: 'Wrap', description: 'Re-enter from the opposite edge' },
    { value: 'reflect', label: 'Reflect', description: 'Bounce off the preview bounds' },
    { value: 'clamp', label: 'Clamp', description: 'Pin positions to the preview bounds' },
    { value: 'kill', label: 'Kill', description: 'Deactivate particles outside the bounds' },
  ];

  const simulationIntegrationOptions: Array<{
    value: ModuleLabSimulationIntegrationMethod;
    label: string;
    description?: string;
  }> = [
    {
      value: 'semiImplicitEuler',
      label: 'Semi-implicit',
      description: 'Stable velocity-first Euler integration',
    },
    {
      value: 'explicitEuler',
      label: 'Explicit Euler',
      description: 'Position-first Euler integration',
    },
    { value: 'verlet', label: 'Verlet', description: 'Position-history integration' },
  ];

  const simulationEmitterOptions: Array<{
    value: ModuleLabSimulationEmitterMode;
    label: string;
    description?: string;
  }> = [
    {
      value: 'random',
      label: 'Random',
      description: 'Scatter initial particles across the bounds',
    },
    { value: 'point', label: 'Point', description: 'Start all particles at the center' },
    { value: 'line', label: 'Line', description: 'Distribute particles across a horizontal line' },
    { value: 'circle', label: 'Circle', description: 'Sample inside a centered disk' },
    { value: 'ring', label: 'Ring', description: 'Sample inside a centered annulus' },
    { value: 'grid', label: 'Grid', description: 'Place initial particles on a regular grid' },
  ];

  const simulationParticleForceOptions: Array<{
    value: ModuleLabSimulationParticleForceMode;
    label: string;
    description?: string;
  }> = [
    { value: 'gravity', label: 'Gravity', description: 'Constant downward acceleration' },
    { value: 'attractor', label: 'Attractor', description: 'Radial pull toward the center' },
    { value: 'vortex', label: 'Vortex', description: 'Tangential center swirl' },
    { value: 'spiral', label: 'Spiral', description: 'Combined radial and tangential force' },
    { value: 'field', label: 'Field', description: 'Trigonometric vector-field force' },
    { value: 'matrix', label: 'Matrix', description: 'Linear transform force around the center' },
  ];

  const simulationFalloffOptions: Array<{
    value: ModuleLabSimulationForceFalloff;
    label: string;
    description?: string;
  }> = [
    { value: 'none', label: 'None' },
    { value: 'linear', label: 'Linear' },
    { value: 'inverseDistance', label: 'Inverse distance' },
    { value: 'inverseSquare', label: 'Inverse square' },
    { value: 'smoothstep', label: 'Smoothstep' },
  ];

  const simulationCellularNeighborhoodOptions: Array<{
    value: ModuleLabSimulationCellularNeighborhood;
    label: string;
  }> = [
    { value: 'moore', label: 'Moore' },
    { value: 'vonNeumann', label: 'Von Neumann' },
  ];

  const simulationCellularBoundaryOptions: Array<{
    value: ModuleLabSimulationCellularBoundary;
    label: string;
  }> = [
    { value: 'dead', label: 'Dead' },
    { value: 'wrap', label: 'Wrap' },
    { value: 'clamp', label: 'Clamp' },
  ];

  const simulationElementaryBoundaryOptions: Array<{ value: 'dead' | 'wrap'; label: string }> = [
    { value: 'dead', label: 'Dead' },
    { value: 'wrap', label: 'Wrap' },
  ];

  const simulationDlaSpawnOptions: Array<{
    value: ModuleLabSimulationDlaSpawnMode;
    label: string;
  }> = [
    { value: 'circle', label: 'Circle' },
    { value: 'edge', label: 'Edge' },
    { value: 'rect', label: 'Rect' },
  ];

  const simulationDlaNeighborhoodOptions: Array<{
    value: ModuleLabSimulationDlaNeighborhood;
    label: string;
  }> = [
    { value: '8', label: '8-way' },
    { value: '4', label: '4-way' },
  ];

  const simulationGrayScottPresetOptions: Array<{
    value: ModuleLabSimulationGrayScottPreset;
    label: string;
    description?: string;
  }> = [
    { value: 'coral', label: 'Coral', description: 'Branching coral-like Gray-Scott preset' },
    { value: 'mitosis', label: 'Mitosis', description: 'Splitting blob preset' },
    { value: 'worms', label: 'Worms', description: 'Long filament preset' },
    { value: 'custom', label: 'Custom', description: 'Use the feed/kill/diffusion sliders' },
  ];

  const simulationGrayScottScalarOptions: Array<{
    value: ModuleLabSimulationGrayScottScalar;
    label: string;
  }> = [
    { value: 'b', label: 'B' },
    { value: 'a', label: 'A' },
    { value: 'difference', label: 'Difference' },
    { value: 'bMinusA', label: 'B - A' },
  ];

  const simulationAttractorOptions: Array<{
    value: ModuleLabSimulationAttractorKind;
    label: string;
  }> = [
    { value: 'clifford', label: 'Clifford' },
    { value: 'dejong', label: 'De Jong' },
    { value: 'hopalong', label: 'Hopalong' },
    { value: 'svensson', label: 'Svensson' },
    { value: 'bedhead', label: 'Bedhead' },
    { value: 'fractalDream', label: 'Fractal dream' },
    { value: 'ikeda', label: 'Ikeda' },
    { value: 'gumowskiMira', label: 'Gumowski-Mira' },
    { value: 'tinkerbell', label: 'Tinkerbell' },
  ];

  const mathCurveOptions: Array<{
    value: ModuleLabMathCurve;
    label: string;
    description?: string;
  }> = [
    { value: 'linear', label: 'Linear' },
    { value: 'smoothstep', label: 'Smoothstep', description: 'Cubic Hermite clamp' },
    { value: 'smootherstep', label: 'Smootherstep', description: 'Quintic Perlin fade' },
    { value: 'easeByPower', label: 'Power', description: 'Compact t^power curve' },
    { value: 'easeInSine', label: 'In sine' },
    { value: 'easeOutSine', label: 'Out sine' },
    { value: 'easeInOutSine', label: 'In-out sine' },
    { value: 'easeInQuad', label: 'In quad' },
    { value: 'easeOutQuad', label: 'Out quad' },
    { value: 'easeInOutQuad', label: 'In-out quad' },
    { value: 'easeInCubic', label: 'In cubic' },
    { value: 'easeOutCubic', label: 'Out cubic' },
    { value: 'easeInOutCubic', label: 'In-out cubic' },
    { value: 'easeInExpo', label: 'In expo' },
    { value: 'easeOutExpo', label: 'Out expo' },
    { value: 'easeInOutExpo', label: 'In-out expo' },
    { value: 'easeInCirc', label: 'In circ' },
    { value: 'easeOutCirc', label: 'Out circ' },
    { value: 'easeInOutCirc', label: 'In-out circ' },
  ];

  const geometryModeOptions: Array<{
    value: ModuleLabGeometryMode;
    label: string;
    description?: string;
  }> = [
    { value: 'vec2', label: 'Vec2', description: 'Object-based 2D vector helpers' },
    { value: 'vec3', label: 'Vec3', description: '3D vectors, bases, planes, bounds, and intersections' },
    {
      value: 'angle',
      label: 'Angle',
      description: 'Scalar angle wrapping and shortest-arc helpers',
    },
    {
      value: 'bezier',
      label: 'Bezier',
      description: 'Cubic curve evaluation, bounds, and flattening',
    },
    {
      value: 'boolean',
      label: 'Boolean',
      description: 'Polygon sets, holes, clipping, and boolean operations',
    },
    {
      value: 'triangulation',
      label: 'Triangulation',
      description: 'Polygon meshes and point-set Delaunay topology',
    },
    {
      value: 'polygon',
      label: 'Polygon',
      description: 'Hull, perimeter, convexity, containment, and closest boundary',
    },
    {
      value: 'construction',
      label: 'Construction',
      description: 'Regular, star, isometric, and stepped polygon constructors',
    },
    {
      value: 'offset',
      label: 'Offset',
      description: 'Polygon offset, shrink, and corner rounding helpers',
    },
    {
      value: 'intersection',
      label: 'Intersection',
      description: 'Ray, circle, AABB, and arc intersection helpers',
    },
  ];

  const geometryBooleanOperationOptions: Array<{
    value: ModuleLabGeometryBooleanOperation;
    label: string;
    description?: string;
  }> = [
    { value: 'union', label: 'Union' },
    { value: 'intersection', label: 'Intersection' },
    { value: 'difference', label: 'Difference' },
    { value: 'xor', label: 'XOR' },
    { value: 'clipAABB', label: 'Clip AABB' },
  ];

  const geometryBooleanFixtureOptions: Array<{
    value: ModuleLabGeometryBooleanFixture;
    label: string;
    description?: string;
  }> = [
    { value: 'overlap', label: 'Overlapping rects' },
    { value: 'hole', label: 'Hole' },
    { value: 'concave', label: 'Concave notch' },
    { value: 'disjoint', label: 'Disjoint islands' },
    { value: 'edgeTouching', label: 'Edge touching' },
  ];

  const geometryTriangulationKindOptions: Array<{
    value: ModuleLabGeometryTriangulationKind;
    label: string;
    description?: string;
  }> = [
    { value: 'polygon', label: 'Polygon mesh' },
    { value: 'delaunay', label: 'Delaunay' },
  ];

  const geometryTriangulationPolygonFixtureOptions: Array<{
    value: ModuleLabGeometryTriangulationPolygonFixture;
    label: string;
    description?: string;
  }> = [
    { value: 'convex', label: 'Convex' },
    { value: 'concave', label: 'Concave notch' },
    { value: 'hole', label: 'Hole' },
    { value: 'disjoint', label: 'Disjoint set' },
    { value: 'booleanOutput', label: 'Boolean output' },
  ];

  const geometryTriangulationPointFixtureOptions: Array<{
    value: ModuleLabGeometryTriangulationPointFixture;
    label: string;
    description?: string;
  }> = [
    { value: 'grid', label: 'Grid' },
    { value: 'jitteredGrid', label: 'Jittered grid' },
    { value: 'ring', label: 'Ring' },
    { value: 'clustered', label: 'Clustered' },
  ];

  type FlowfieldNumericKey = Extract<
    keyof FieldLayer,
    | 'weight'
    | 'noiseScale'
    | 'angleMultiplier'
    | 'angle'
    | 'spiralRamp'
    | 'frequency'
    | 'frequency2'
    | 'phaseOffset'
    | 'warpAmount'
    | 'obstacleRadius'
    | 'centerX'
    | 'centerY'
    | 'centerX2'
    | 'centerY2'
    | 'fbmOctaves'
    | 'fbmGain'
    | 'cReal'
    | 'cImag'
    | 'iterations'
    | 'folds'
    | 'harmonics'
    | 'portraitA'
    | 'portraitB'
  >;

  const fieldDescriptions: Partial<Record<ModuleLabFlowfieldType, string>> = {
    constant: 'Uniform direction everywhere',
    perlin: 'Noise-driven angle field',
    curl: 'Flow perpendicular to scalar gradients',
    vortex: 'Circular flow around a center',
    spiral: 'Vortex with radial angular ramp',
    sinusoidal: 'Periodic wave direction field',
    dipole: 'Two opposing radial poles',
    perlinVortex: 'Blend of noise and central vortex',
    domainWarp: 'Noise field sampled through warped coordinates',
    streamFunction: 'Analytic divergence-light flow',
    ridged: 'Ridged scalar noise converted to angles',
    cylinder: 'Potential-flow style cylinder obstacle',
    beltrami: 'Beltrami-inspired periodic vector field',
    custom: 'Formula-driven angle field',
    fbm: 'Layered fractal noise direction field',
    concentricRipples: 'Radial sine wave angle field',
    julia: 'Fractal iteration angle field',
    nFoldLattice: 'Repeated directional lattice',
    gravitationalLens: 'Radial angular warp around a mass',
    harmonicSeries: 'Overtone sum direction field',
    phaseField: 'Coupled oscillator direction field',
    phasePortrait: 'Dynamical system phase portrait',
  };

  const flowfieldOptions = FIELD_TYPES.map((value) => ({
    value,
    label: labelForKey(value),
    description: fieldDescriptions[value],
  })) satisfies Array<{ value: ModuleLabFlowfieldType; label: string; description?: string }>;

  const obstacleOptions: Array<{
    value: ModuleLabFlowfieldObstacleMode;
    label: string;
    description?: string;
  }> = [
    { value: 'none', label: 'None', description: 'No obstacle deflection' },
    { value: 'circle', label: 'Circle', description: 'Draggable circular obstacle' },
    { value: 'ellipse', label: 'Ellipse', description: 'Draggable rotated ellipse' },
    { value: 'box', label: 'Box', description: 'Draggable rectangular obstacle' },
    { value: 'polygon', label: 'Polygon', description: 'Draggable generated polygon' },
    {
      value: 'customPolygon',
      label: 'Custom polygon',
      description: 'Click to add vertices; drag to edit',
    },
  ];

  const samplerModeOptions: Array<{
    value: ModuleLabFlowfieldSamplerMode;
    label: string;
    description?: string;
  }> = [
    {
      value: 'computed',
      label: 'Computed grid',
      description: 'Precomputes a grid so symmetry and divergence diagnostics are available',
    },
    {
      value: 'live',
      label: 'Live sampler',
      description: 'Samples the field directly for sharper detail and less preprocessing',
    },
  ];

  const symmetryOptions: Array<{ value: SymmetryMode; label: string; description?: string }> = [
    { value: 'none', label: 'None' },
    { value: 'mirrorH', label: 'Mirror H' },
    { value: 'mirrorV', label: 'Mirror V' },
    { value: 'radial4', label: 'Radial 4' },
    { value: 'rotational180', label: 'Rotational 180' },
  ];

  const growthDirOptions: Array<{
    value: ModuleLabFlowfieldGrowthDir;
    label: string;
    description?: string;
  }> = [
    { value: 'both', label: 'Both', description: 'Trace forward and backward from each seed' },
    { value: 'forward', label: 'Forward' },
    { value: 'backward', label: 'Backward' },
  ];

  const placementModeOptions: Array<{
    value: ModuleLabFlowfieldPlacementMode;
    label: string;
    description?: string;
  }> = [
    {
      value: 'direct',
      label: 'Direct traces',
      description: 'Evenly distributed seeds traced independently',
    },
    {
      value: 'placement',
      label: 'Packed streamlines',
      description: 'Places streamlines with spacing, collision, and importance rules',
    },
  ];

  const seedGeneratorOptions: Array<{
    value: ModuleLabFlowfieldSeedGenerator;
    label: string;
    description?: string;
  }> = [
    { value: 'random', label: 'Random' },
    { value: 'halton', label: 'Halton' },
    { value: 'jitteredGrid', label: 'Jittered grid' },
    { value: 'hexGrid', label: 'Hex grid' },
    { value: 'phyllotaxis', label: 'Phyllotaxis' },
    { value: 'poissonDisk', label: 'Poisson disk' },
    { value: 'variablePoissonDisk', label: 'Variable Poisson' },
    { value: 'edge', label: 'Edges' },
  ];

  const placementPolicyOptions: Array<{
    value: ModuleLabFlowfieldPlacementPolicy;
    label: string;
    description?: string;
  }> = [
    { value: 'acceptAll', label: 'Accept all', description: 'Keep every traced candidate' },
    {
      value: 'randomReject',
      label: 'Random reject',
      description: 'Randomly reject colliding candidates',
    },
    {
      value: 'occupancyMask',
      label: 'Occupancy mask',
      description: 'Reject candidates that enter occupied cells',
    },
    {
      value: 'longestOfK',
      label: 'Longest of K',
      description: 'Trace several candidates and keep the longest',
    },
    {
      value: 'jobardLefer',
      label: 'Even spacing',
      description: 'Classic separated streamline placement',
    },
    {
      value: 'farthestPoint',
      label: 'Farthest point',
      description: 'Prefer candidates far from existing lines',
    },
    {
      value: 'hierarchical',
      label: 'Hierarchical',
      description: 'Place coarse lines first, then add denser levels',
    },
  ];

  const importanceOptions: Array<{
    value: ModuleLabFlowfieldImportance;
    label: string;
    description?: string;
  }> = [
    { value: 'none', label: 'None' },
    { value: 'speed', label: 'Speed' },
    { value: 'inverseSpeed', label: 'Inverse speed' },
    { value: 'vorticity', label: 'Vorticity' },
    { value: 'divergence', label: 'Divergence' },
    { value: 'absDivergence', label: 'Abs divergence' },
    { value: 'curvature', label: 'Curvature' },
    { value: 'fieldCoherence', label: 'Field coherence' },
    { value: 'entropy', label: 'Entropy' },
    { value: 'sdfDistance', label: 'Obstacle distance' },
  ];

  const influenceModeOptions: Array<{
    value: ModuleLabObstacleInfluenceMode;
    label: string;
    description?: string;
  }> = [
    { value: 'auto', label: 'Auto', description: 'Uses the obstacle bounding radius' },
    { value: 'manual', label: 'Manual', description: 'Explicit canvas-unit influence distance' },
  ];

  const juliaVariantOptions = [
    { value: 'julia', label: 'Julia' },
    { value: 'mandelbrot', label: 'Mandelbrot' },
  ];

  const phasePortraitVariantOptions = [
    { value: 'vanDerPol', label: 'Van der Pol' },
    { value: 'lorenz2d', label: 'Lorenz 2D' },
    { value: 'lotkaVolterra', label: 'Lotka-Volterra' },
  ];

  const pathSourceOptions: Array<{
    value: ModuleLabPathSource;
    label: string;
    description?: string;
  }> = [
    { value: 'wave', label: 'Wave', description: 'Open sine-driven path' },
    { value: 'loop', label: 'Loop', description: 'Closed radial loop' },
    { value: 'cornered', label: 'Cornered', description: 'Polyline with sharp turns' },
    { value: 'spiral', label: 'Spiral', description: 'Open spiral path' },
  ];

  const smoothKernelOptions: Array<{
    value: ModuleLabPathSmoothKernel;
    label: string;
    description?: string;
  }> = [
    {
      value: 'fidenza9',
      label: 'Weighted 9-point',
      description: 'Soft weighted smoothing that preserves broad shape',
    },
    { value: 'chaikin', label: 'Chaikin', description: 'Corner-cutting subdivision' },
    { value: 'laplacian', label: 'Laplacian', description: 'Neighbor averaging' },
    { value: 'gaussian', label: 'Gaussian', description: 'Gaussian weighted smoothing' },
  ];

  const simplifyAlgorithmOptions: Array<{
    value: ModuleLabPathSimplifyAlgorithm;
    label: string;
    description?: string;
  }> = [
    { value: 'rdp', label: 'RDP', description: 'Ramer-Douglas-Peucker simplification' },
    { value: 'visvalingam', label: 'Visvalingam', description: 'Area-based visual simplification' },
  ];

  const joinTypeOptions: Array<{
    value: ModuleLabPathJoinType;
    label: string;
    description?: string;
  }> = [
    { value: 'miter', label: 'Miter', description: 'Implemented offset join' },
    {
      value: 'bevel',
      label: 'Bevel',
      description: 'Not implemented yet; selecting it shows the offset error state',
    },
    {
      value: 'round',
      label: 'Round',
      description: 'Not implemented yet; selecting it shows the offset error state',
    },
  ];

  const ribbonWidthOptions: Array<{
    value: ModuleLabRibbonWidthType;
    label: string;
    description?: string;
  }> = [
    { value: 'constant', label: 'Constant', description: 'Uniform width along the spine' },
    { value: 'trapezoid', label: 'Trapezoid', description: 'Taper in, plateau, taper out' },
    { value: 'triangle', label: 'Triangle', description: 'Single peak width profile' },
    { value: 'samples', label: 'Samples', description: 'Interpolated width keyframes' },
    {
      value: 'sineModulated',
      label: 'Sine modulated',
      description: 'Base profile plus width oscillation',
    },
    {
      value: 'calligraphic',
      label: 'Calligraphic',
      description: 'Nib-angle width based on tangent direction',
    },
  ];

  const ribbonTaperOptions: Array<{
    value: ModuleLabRibbonTaperCurve;
    label: string;
    description?: string;
  }> = [
    { value: 'linear', label: 'Linear' },
    { value: 'smoothstep', label: 'Smoothstep' },
    { value: 'smootherstep', label: 'Smootherstep' },
    { value: 'sine', label: 'Sine' },
    { value: 'exponential', label: 'Exponential' },
    { value: 'gaussian', label: 'Gaussian' },
  ];

  const ribbonCapOptions: Array<{
    value: ModuleLabRibbonCapType;
    label: string;
    description?: string;
  }> = [
    { value: 'butt', label: 'Butt', description: 'Straight end cap' },
    { value: 'square', label: 'Square', description: 'Extends by half width' },
    { value: 'round', label: 'Round', description: 'Semicircular cap' },
    { value: 'taper', label: 'Taper', description: 'Pointed cap to the spine' },
  ];

  const ribbonSegmentModeOptions: Array<{
    value: ModuleLabRibbonSegmentMode;
    label: string;
    description?: string;
  }> = [
    { value: 'standard', label: 'Standard', description: 'Base body plus side overlays' },
    { value: 'superBlocks', label: 'Super blocks', description: 'Larger quantized side overlays' },
    {
      value: 'chunkedBlocks',
      label: 'Chunked blocks',
      description: 'Sequential chunks along the spine',
    },
    { value: 'square', label: 'Square chunks', description: 'Chunk lengths target ribbon width' },
    { value: 'singleBody', label: 'Single body', description: 'One full-length ribbon chunk' },
  ];

  const samplingOptions: Array<{
    value: ModuleLabSamplingType;
    label: string;
    description?: string;
  }> = [
    { value: 'rect', label: 'Random rect', description: 'Uniform random points in a rectangle' },
    { value: 'circle', label: 'Random circle', description: 'Uniform random points in a circle' },
    { value: 'polygon', label: 'Random polygon', description: 'Rejection-sampled polygon points' },
    { value: 'halton', label: 'Halton', description: 'Low-discrepancy sequence' },
    { value: 'r2', label: 'R2', description: 'Roberts quasirandom sequence' },
    {
      value: 'jitteredR2',
      label: 'Jittered R2',
      description: 'Deterministic blue-noise-like sequence',
    },
    { value: 'grid', label: 'Grid', description: 'Square grid points' },
    { value: 'hexGrid', label: 'Hex grid', description: 'Hexagonal grid points' },
    { value: 'phyllotaxis', label: 'Phyllotaxis', description: 'Golden-angle spiral' },
    {
      value: 'weighted',
      label: 'Weighted rejection',
      description: 'Scalarfield-density rejection',
    },
    { value: 'poisson', label: 'Poisson disk', description: 'Fixed-radius blue noise' },
    {
      value: 'variablePoisson',
      label: 'Variable Poisson',
      description: 'Density-dependent radius',
    },
    {
      value: 'bestCandidate',
      label: 'Best candidate',
      description: 'Progressive approximate blue noise',
    },
    { value: 'rectEdge', label: 'Rect edge', description: 'Points along rectangle edges' },
    { value: 'polyline', label: 'Polyline', description: 'Points along a path' },
    { value: 'contour', label: 'Contour', description: 'Points along scalar contours' },
    { value: 'voronoi', label: 'Voronoi', description: 'Bounded Voronoi cells around seed points' },
    { value: 'lloyd', label: 'Lloyd', description: 'Centroidal Voronoi relaxation' },
    { value: 'clustered', label: 'Clustered', description: 'Cluster points around centers' },
    { value: 'concentricRings', label: 'Concentric rings', description: 'Equal-area polar rings' },
    { value: 'polarGrid', label: 'Polar grid', description: 'Radial and angular grid points' },
    { value: 'spiral', label: 'Spiral', description: 'Parametric spiral point distribution' },
    { value: 'lattice', label: 'Lattice', description: 'Square, shifted, hex, and triangular lattices' },
    { value: 'rasterMask', label: 'Raster mask', description: 'Density mask sampling via CDF inversion' },
  ];

  const voronoiFixtureOptions: Array<{
    value: ModuleLabSamplingVoronoiFixture;
    label: string;
    description?: string;
  }> = [
    { value: 'random', label: 'Random', description: 'Uniform random seed sites' },
    { value: 'jitteredGrid', label: 'Jittered grid', description: 'Grid seed sites with jitter' },
    { value: 'poisson', label: 'Poisson', description: 'Blue-noise seed sites' },
    { value: 'r2', label: 'R2', description: 'Quasirandom seed sites' },
  ];

  const distributionOptions: Array<{
    value: ModuleLabRandomDistribution;
    label: string;
    description?: string;
  }> = [
    { value: 'uniform', label: 'Uniform', description: 'Raw next() values' },
    { value: 'gaussian', label: 'Gaussian', description: 'Box-Muller normal samples' },
    { value: 'triangular', label: 'Triangular', description: 'Bounded samples around a mode' },
    { value: 'power', label: 'Power', description: 'Skewed bounded samples' },
    { value: 'exponential', label: 'Exponential', description: 'Positive decay distribution' },
    { value: 'logNormal', label: 'Log-normal', description: 'Organic positive-only variation' },
    { value: 'weighted', label: 'Weighted index', description: 'Index from numeric weights' },
    { value: 'categorical', label: 'Categorical', description: 'Weighted category values' },
    {
      value: 'withoutReplacement',
      label: 'Without replacement',
      description: 'Deterministic unique subsets',
    },
    { value: 'forked', label: 'Forked', description: 'Per-sample child streams' },
  ];

  const materialModeOptions: Array<{
    value: ModuleLabMaterialMode;
    label: string;
    description?: string;
  }> = [
    { value: 'preset', label: 'Preset', description: 'Applies a named material recipe' },
    {
      value: 'buffer',
      label: 'Buffer blend',
      description: 'Composites an offscreen texture layer',
    },
    { value: 'grain', label: 'Grain', description: 'Seeded per-pixel grain' },
    { value: 'filmGrain', label: 'Film grain', description: 'Clustered chromatic grain' },
    {
      value: 'luminanceSpeckle',
      label: 'Luminance speckle',
      description: 'Speckles independent of pixel luminance',
    },
    { value: 'mezzotint', label: 'Mezzotint', description: 'Inverted-luminance dark texture' },
    {
      value: 'textureOverlay',
      label: 'Texture overlay',
      description: 'Blends a repeated texture layer',
    },
    { value: 'colorRamp', label: 'Color ramp', description: 'Maps luminance through color stops' },
    { value: 'canvasWeave', label: 'Canvas weave', description: 'Warp/weave texture impression' },
    { value: 'vignette', label: 'Vignette', description: 'Radial darkening or tinting' },
    { value: 'emboss', label: 'Emboss', description: 'Raised-edge lighting from image contrast' },
    { value: 'bokashiGradient', label: 'Bokashi', description: 'Axis-constrained gradient blur' },
    { value: 'scanlines', label: 'Scanlines', description: 'Digital line darkening' },
    { value: 'registrationOffset', label: 'Registration', description: 'Print channel offsets' },
    { value: 'halftone', label: 'Halftone', description: 'Dot-screen tone transform' },
    {
      value: 'dither',
      label: 'Dither',
      description: 'Threshold, Bayer, blue-noise, or error diffusion',
    },
    { value: 'glaze', label: 'Glaze', description: 'Transparent color overlay' },
    { value: 'neighborWash', label: 'Neighbor wash', description: 'Local blur/wash diffusion' },
    { value: 'masks', label: 'Masks', description: 'Visualizes material mask construction' },
    { value: 'marks', label: 'Marks', description: 'Render-neutral texture mark generators' },
    {
      value: 'assignment',
      label: 'Assignment',
      description: 'Noise cache, directional labels, HSL jitter',
    },
  ];

  const materialPresetOptions: Array<{
    value: ModuleLabMaterialPreset;
    label: string;
    description?: string;
  }> = [
    { value: 'paperGrain', label: 'Paper grain' },
    { value: 'canvasWeave', label: 'Canvas weave' },
    { value: 'filmGrain', label: 'Film grain' },
    { value: 'wornPrint', label: 'Worn print' },
    { value: 'concrete', label: 'Concrete' },
    { value: 'risograph', label: 'Risograph' },
    { value: 'watercolorWash', label: 'Watercolor wash' },
    { value: 'mezzotint', label: 'Mezzotint' },
    { value: 'cyanotype', label: 'Cyanotype' },
    { value: 'scanlines', label: 'Scanlines' },
  ];

  const materialMaskOptions: Array<{
    value: ModuleLabMaterialMaskType;
    label: string;
    description?: string;
  }> = [
    { value: 'constant', label: 'Constant', description: 'Uniform mask value' },
    { value: 'radial', label: 'Radial', description: 'Center-weighted smooth mask' },
    { value: 'linear', label: 'Linear', description: 'Directional gradient mask' },
    { value: 'noise', label: 'Noise', description: 'Scalarfield-driven mask' },
    { value: 'raster', label: 'Raster', description: 'Precomputed mask samples' },
  ];

  const materialMarkOptions: Array<{
    value: ModuleLabMaterialMarkType;
    label: string;
    description?: string;
  }> = [
    { value: 'speckle', label: 'Speckle', description: 'Random dot marks' },
    { value: 'microdot', label: 'Microdot', description: 'Tiny blend-mode dots' },
    { value: 'sparkle', label: 'Sparkle', description: 'Clustered bright dots' },
    { value: 'scratch', label: 'Scratch', description: 'Short linear scratches' },
    { value: 'streak', label: 'Brush streak', description: 'Long dry brush streaks' },
    { value: 'ring', label: 'Ring', description: 'Circular/elliptical ring marks' },
    { value: 'particleTrail', label: 'Particle trail', description: 'Fading particle chains' },
    { value: 'pigment', label: 'Pigment segment', description: 'Dots distributed along a segment' },
  ];

  const materialDitherOptions: Array<{
    value: ModuleLabMaterialDither;
    label: string;
    description?: string;
  }> = [
    { value: 'threshold', label: 'Threshold' },
    { value: 'bayer2', label: 'Bayer 2' },
    { value: 'bayer4', label: 'Bayer 4' },
    { value: 'bayer8', label: 'Bayer 8' },
    { value: 'blueNoise', label: 'Blue noise' },
    { value: 'floydSteinberg', label: 'Floyd-Steinberg' },
  ];

  const materialBlendOptions: Array<{
    value: ModuleLabMaterialBlendMode;
    label: string;
    description?: string;
  }> = [
    { value: 'normal', label: 'Normal' },
    { value: 'multiply', label: 'Multiply' },
    { value: 'screen', label: 'Screen' },
    { value: 'overlay', label: 'Overlay' },
    { value: 'burn', label: 'Burn' },
    { value: 'dodge', label: 'Dodge' },
    { value: 'add', label: 'Add' },
    { value: 'subtract', label: 'Subtract' },
  ];

  const rasterfxModeOptions: Array<{ value: ModuleLabRasterfxMode; label: string; description?: string }> = [
    { value: 'displacement', label: 'Displacement', description: 'Coordinate remapping effects' },
    { value: 'rgbSplit', label: 'RGB split', description: 'Channel offset and chromatic aberration' },
    { value: 'feedback', label: 'Feedback', description: 'Copy-offset multi-pass compositing' },
    { value: 'pixelSort', label: 'Pixel sort', description: 'Thresholded row or column sorting' },
    { value: 'pixelate', label: 'Pixelate', description: 'Block-average mosaic transform' },
    { value: 'posterize', label: 'Posterize', description: 'Reduce color levels' },
    { value: 'blur', label: 'Blur', description: 'Separable approximate blur' },
    { value: 'morphology', label: 'Morphology', description: 'Erode/dilate raster features' },
    { value: 'voronoi', label: 'Voronoi', description: 'Raster cell color filter' },
    { value: 'analysis', label: 'Analysis', description: 'Sobel edge magnitude preview' },
  ];

  const rasterfxDisplacementOptions: Array<{ value: ModuleLabDisplacementKind; label: string }> = [
    { value: 'noise', label: 'Noise' },
    { value: 'curl', label: 'Curl' },
    { value: 'attractor', label: 'Attractor' },
    { value: 'wave', label: 'Wave' },
    { value: 'lens', label: 'Lens' },
    { value: 'scanline', label: 'Scanline' },
  ];

  const rasterfxSourceOptions: Array<{ value: ModuleLabRasterfxSource; label: string }> = [
    { value: 'gradient', label: 'Gradient' },
    { value: 'checker', label: 'Checker' },
    { value: 'rings', label: 'Rings' },
    { value: 'noise', label: 'Noise' },
    { value: 'modulePreview', label: 'Module preview' },
  ];

  const rasterfxEdgeOptions: Array<{ value: ModuleLabRasterfxEdgeMode; label: string }> = [
    { value: 'transparent', label: 'Transparent' },
    { value: 'clamp', label: 'Clamp' },
    { value: 'wrap', label: 'Wrap' },
    { value: 'mirror', label: 'Mirror' },
  ];

  const rasterfxInterpolationOptions: Array<{ value: ModuleLabRasterfxInterpolation; label: string }> = [
    { value: 'nearest', label: 'Nearest' },
    { value: 'bilinear', label: 'Bilinear' },
  ];

  const rasterfxPixelSortAxisOptions: Array<{ value: ModuleLabRasterfxPixelSortAxis; label: string }> = [
    { value: 'x', label: 'Rows' },
    { value: 'y', label: 'Columns' },
  ];

  const rasterfxPixelSortKeyOptions: Array<{ value: ModuleLabRasterfxPixelSortKey; label: string }> = [
    { value: 'luminance', label: 'Luminance' },
    { value: 'red', label: 'Red' },
    { value: 'green', label: 'Green' },
    { value: 'blue', label: 'Blue' },
    { value: 'alpha', label: 'Alpha' },
    { value: 'hue', label: 'Hue' },
    { value: 'saturation', label: 'Saturation' },
  ];

  const rasterfxBlendOptions: Array<{ value: ModuleLabRasterfxBlendMode; label: string }> = [
    ...materialBlendOptions,
    { value: 'difference', label: 'Difference' },
    { value: 'darken', label: 'Darken' },
    { value: 'lighten', label: 'Lighten' },
    { value: 'hardLight', label: 'Hard light' },
    { value: 'softLight', label: 'Soft light' },
  ];

  const fillPatternOptions = FILL_PATTERN_KINDS.map((value) => ({
    value,
    label: labelForKey(value),
    description: {
      hatch: 'Parallel clipped line fills',
      crossHatch: 'Multiple hatch passes with role metadata',
      stipple: 'Point fills using stochastic stipple methods',
      stripe: 'Wide alternating stripe fills',
      tile: 'Tile placements on reusable lattices',
      contour: 'Scalar-field contour fill lines',
      flowHatch: 'Short hatches advected through a vector sampler',
      materialMarks: 'Material mark generators inside a fill region',
    }[value],
  })) satisfies Array<{ value: ModuleLabFillPattern; label: string; description?: string }>;

  const fillRegionOptions = FILL_REGION_KINDS.map((value) => ({
    value,
    label: labelForKey(value),
  })) satisfies Array<{ value: ModuleLabFillRegion; label: string }>;

  const fillDensityOptions: Array<{
    value: ModuleLabFillDensityMode;
    label: string;
    description?: string;
  }> = [
    {
      value: 'scalarField',
      label: 'Scalar field',
      description: 'Density sampled from deterministic scalar noise',
    },
    { value: 'constant', label: 'Constant', description: 'Uniform acceptance probability' },
  ];

  const fillOrientationOptions: Array<{
    value: ModuleLabFillOrientationMode;
    label: string;
    description?: string;
  }> = [
    { value: 'angle', label: 'Fixed angle' },
    { value: 'scalarGradient', label: 'Scalar gradient' },
    { value: 'vectorField', label: 'Vector field' },
  ];

  const fillRoleStrategyOptions: Array<{
    value: ModuleLabFillRoleStrategy;
    label: string;
    description?: string;
  }> = [
    {
      value: 'alternating',
      label: 'Alternating',
      description: 'Alternate stripe roles across bands',
    },
    { value: 'index', label: 'By index', description: 'Assign roles from each stripe index' },
    { value: 'single', label: 'Single role', description: 'Use one role for every stripe' },
  ];

  const fillStippleOptions = STIPPLE_METHODS.map((value) => ({
    value,
    label: labelForKey(value),
  })) satisfies Array<{ value: ModuleLabFillStippleMethod; label: string }>;

  const fillTileOptions = TILE_LATTICES.map((value) => ({
    value,
    label: labelForKey(value),
  })) satisfies Array<{ value: ModuleLabFillTileLattice; label: string }>;

  const fillMarkOptions = MATERIAL_MARK_FILL_KINDS.map((value) => ({
    value,
    label: labelForKey(value),
  })) satisfies Array<{ value: ModuleLabFillMaterialMark; label: string }>;

  const layoutModeOptions: Array<{
    value: ModuleLabLayoutMode;
    label: string;
    description?: string;
  }> = [
    { value: 'frame', label: 'Frame' },
    { value: 'subdivision', label: 'Subdivision' },
    { value: 'strip', label: 'Strip' },
    { value: 'occupancy', label: 'Occupancy' },
    { value: 'frontier', label: 'Frontier' },
    { value: 'adjacency', label: 'Adjacency' },
    { value: 'placement', label: 'Placement' },
    { value: 'outlines', label: 'Outlines' },
    { value: 'walk', label: 'Walk' },
    { value: 'components', label: 'Components' },
    { value: 'distance', label: 'Distance' },
    { value: 'regions', label: 'Regions' },
  ];

  const layoutFrameModeOptions: Array<{
    value: ModuleLabLayoutFrameMode;
    label: string;
    description?: string;
  }> = [
    { value: 'stretchToCellCount', label: 'Stretch to count' },
    { value: 'fitByCellSize', label: 'Fit by cell size' },
  ];

  const layoutSplitPolicyOptions: Array<{
    value: ModuleLabLayoutSplitPolicy;
    label: string;
    description?: string;
  }> = [
    { value: 'longestSide', label: 'Longest side' },
    { value: 'shortestSide', label: 'Shortest side' },
    { value: 'alternating', label: 'Alternating' },
    { value: 'random', label: 'Random' },
  ];

  const layoutOrientationOptions: Array<{
    value: ModuleLabLayoutOrientation;
    label: string;
    description?: string;
  }> = [
    { value: 'horizontal', label: 'Horizontal' },
    { value: 'vertical', label: 'Vertical' },
  ];

  const layoutPlacementOptions: Array<{
    value: ModuleLabLayoutPlacementMode;
    label: string;
    description?: string;
  }> = [
    { value: 'scan', label: 'Scan' },
    { value: 'shuffledScan', label: 'Shuffled scan' },
    { value: 'random', label: 'Random' },
    { value: 'bestCandidate', label: 'Best candidate' },
    { value: 'skyline', label: 'Skyline' },
  ];

  const layoutAspectOptions: Array<{
    value: ModuleLabLayoutAspect;
    label: string;
    description?: string;
  }> = [
    { value: 'any', label: 'Any' },
    { value: 'square', label: 'Square' },
    { value: 'double', label: '2:1' },
    { value: 'half', label: '1:2' },
  ];

  const layoutNeighborOptions: Array<{
    value: ModuleLabLayoutNeighborMode;
    label: string;
    description?: string;
  }> = [
    { value: '4', label: '4-way' },
    { value: '8', label: '8-way' },
  ];

  const packingModeOptions: Array<{
    value: ModuleLabPackingMode;
    label: string;
    description?: string;
  }> = [
    {
      value: 'rectCircles',
      label: 'Rect circles',
      description: 'Stochastic circle packing inside the rectangular canvas domain',
    },
    {
      value: 'circleContainer',
      label: 'Circle domain',
      description: 'Same packing loop constrained by a circular container',
    },
    {
      value: 'sdfBubbles',
      label: 'SDF bubbles',
      description: 'Packing inside a negative-inside signed-distance domain',
    },
    {
      value: 'polygonCircles',
      label: 'Polygon circles',
      description: 'Circle packing inside a boundary-sampled polygon',
    },
    {
      value: 'siblings',
      label: 'Siblings',
      description: 'Front-chain tangent circle cluster layout',
    },
  ];

  const basePackingRadiusSamplerOptions = [
    {
      value: 'grow',
      label: 'Grow',
      description: 'Use the largest radius that fits each candidate',
    },
    {
      value: 'uniform',
      label: 'Uniform',
      description: 'Sample target radii evenly between min and max',
    },
    {
      value: 'logUniform',
      label: 'Log uniform',
      description: 'Sample more small radii while still allowing large circles',
    },
    {
      value: 'exponential',
      label: 'Exponential',
      description: 'Strongly favors small radii for dense late-stage fills',
    },
  ];

  const packingRadiusSamplerOptions = $derived(
    basePackingRadiusSamplerOptions.map((option) => ({
      ...option,
      disabled: store.packing.mode === 'polygonCircles' && option.value === 'grow',
      description:
        store.packing.mode === 'polygonCircles' && option.value === 'grow'
          ? 'Polygon mode cannot compute exact clearance, so grow falls back to uniform'
          : option.description,
    })),
  );

  const packingCandidateOptions: Array<{
    value: ModuleLabPackingCandidateFixture;
    label: string;
    description?: string;
  }> = [
    {
      value: 'default',
      label: 'Default',
      description: 'Internal center-biased sampler; constrained modes retry outside-domain samples',
    },
    {
      value: 'uniform',
      label: 'Uniform',
      description: 'Pure random candidates across the active bounds',
    },
    {
      value: 'r2',
      label: 'R2',
      description: 'Low-discrepancy sequence for even full-domain coverage',
    },
    { value: 'halton', label: 'Halton', description: 'Base-2/base-3 low-discrepancy coverage' },
    {
      value: 'jitteredGrid',
      label: 'Jittered grid',
      description: 'Scans a grid of jittered cells to reduce missed gaps',
    },
    { value: 'edge', label: 'Edges', description: 'Samples near the rectangular domain edges' },
    {
      value: 'corners',
      label: 'Corners',
      description: 'Samples near rectangle corners to counter center-heavy fills',
    },
    {
      value: 'leftBand',
      label: 'Left band',
      description: 'Restricts candidates to the left third',
    },
    {
      value: 'diagonal',
      label: 'Diagonal band',
      description: 'Samples a narrow top-left to bottom-right band',
    },
    {
      value: 'ring',
      label: 'Ring',
      description: 'Samples an annulus around the domain center',
    },
    {
      value: 'bestClearance',
      label: 'Best clearance',
      description: 'Tests several default/domain-aware candidates and places the largest fit',
    },
  ];

  const packingSeededOptions: Array<{
    value: ModuleLabPackingSeededFixture;
    label: string;
    description?: string;
  }> = [
    { value: 'none', label: 'None', description: 'Start with no fixed circles' },
    {
      value: 'center',
      label: 'Center',
      description: 'Insert one fixed anchor circle at the domain center',
    },
    {
      value: 'corners',
      label: 'Corners',
      description: 'Insert fixed anchor circles near the four quadrants',
    },
  ];

  const packingSdfOptions: Array<{
    value: ModuleLabPackingSdfFixture;
    label: string;
    description?: string;
  }> = [
    { value: 'circle', label: 'Circle', description: 'Single negative-inside circular field' },
    { value: 'polygon', label: 'Polygon', description: 'Star-polygon signed-distance domain' },
    { value: 'ring', label: 'Ring', description: 'Circular shell with an excluded center hole' },
    { value: 'blobs', label: 'Blobs', description: 'Union of two overlapping circular fields' },
  ];

  const packingPolygonOptions: Array<{
    value: ModuleLabPackingPolygonFixture;
    label: string;
    description?: string;
  }> = [
    { value: 'convex', label: 'Convex', description: 'Five-sided convex boundary' },
    {
      value: 'concave',
      label: 'Concave',
      description: 'Indented polygon that exposes boundary-check limits',
    },
    { value: 'star', label: 'Star', description: 'Highly concave star-shaped boundary' },
  ];

  function setScene(value: ModuleLabSceneId): void {
    store.scene = value;
  }

  function setFieldType(value: ModuleLabScalarFieldType): void {
    store.scalarfield.fieldType = value;
  }

  function setColorRamp(value: ModuleLabColorRamp): void {
    store.scalarfield.colorRamp = value;
  }

  function setMathCurve(value: ModuleLabMathCurve): void {
    store.math.curveKind = value;
  }

  function setGeometryMode(value: ModuleLabGeometryMode): void {
    store.geometry.mode = value;
  }

  function setGeometryBooleanOperation(value: ModuleLabGeometryBooleanOperation): void {
    store.geometry.booleanOperation = value;
  }

  function setGeometryBooleanFixture(value: ModuleLabGeometryBooleanFixture): void {
    store.geometry.booleanFixture = value;
  }

  function setGeometryTriangulationKind(value: ModuleLabGeometryTriangulationKind): void {
    store.geometry.triangulationKind = value;
  }

  function setGeometryTriangulationPolygonFixture(
    value: ModuleLabGeometryTriangulationPolygonFixture,
  ): void {
    store.geometry.triangulationPolygonFixture = value;
  }

  function setGeometryTriangulationPointFixture(
    value: ModuleLabGeometryTriangulationPointFixture,
  ): void {
    store.geometry.triangulationPointFixture = value;
  }

  function setDistribution(value: ModuleLabRandomDistribution): void {
    store.random.distribution = value;
  }

  function setSamplingType(value: ModuleLabSamplingType): void {
    store.sampling.type = value;
  }

  function setVoronoiFixture(value: ModuleLabSamplingVoronoiFixture): void {
    store.sampling.voronoiFixture = value;
  }

  function isVoronoiSamplingType(type: ModuleLabSamplingType): boolean {
    return type === 'voronoi' || type === 'lloyd';
  }

  function samplingSpacingRelevant(
    type: ModuleLabSamplingType,
    fixture: ModuleLabSamplingVoronoiFixture,
  ): boolean {
    return (
      ['grid', 'hexGrid', 'poisson', 'rectEdge', 'polyline', 'contour', 'polarGrid', 'lattice'].includes(type) ||
      (isVoronoiSamplingType(type) && ['jitteredGrid', 'poisson'].includes(fixture))
    );
  }

  function samplingJitterRelevant(
    type: ModuleLabSamplingType,
    fixture: ModuleLabSamplingVoronoiFixture,
  ): boolean {
    return (
      ['grid', 'hexGrid', 'jitteredR2', 'rectEdge', 'concentricRings', 'polarGrid', 'lattice'].includes(type) ||
      (isVoronoiSamplingType(type) && fixture === 'jitteredGrid')
    );
  }

  function samplingCandidatesRelevant(
    type: ModuleLabSamplingType,
    fixture: ModuleLabSamplingVoronoiFixture,
  ): boolean {
    return (
      ['poisson', 'variablePoisson', 'bestCandidate'].includes(type) ||
      (isVoronoiSamplingType(type) && fixture === 'poisson')
    );
  }

  function samplingMaxAttemptsRelevant(
    type: ModuleLabSamplingType,
    fixture: ModuleLabSamplingVoronoiFixture,
  ): boolean {
    return (
      ['polygon', 'weighted', 'poisson', 'variablePoisson', 'rasterMask'].includes(type) ||
      (isVoronoiSamplingType(type) && fixture === 'poisson')
    );
  }

  function setFlowfieldType(value: ModuleLabFlowfieldType): void {
    store.flowfield.fieldType = value;
    if (value === 'julia' && !['julia', 'mandelbrot'].includes(store.flowfield.variant)) {
      store.flowfield.variant = 'julia';
    }
    if (
      value === 'phasePortrait' &&
      !['vanDerPol', 'lorenz2d', 'lotkaVolterra'].includes(store.flowfield.variant)
    ) {
      store.flowfield.variant = 'vanDerPol';
    }
  }

  function setSamplerMode(value: ModuleLabFlowfieldSamplerMode): void {
    store.flowfield.samplerMode = value;
  }

  function setSymmetry(value: SymmetryMode): void {
    store.flowfield.symmetry = value;
  }

  function setGrowthDir(value: ModuleLabFlowfieldGrowthDir): void {
    store.flowfield.growthDir = value;
  }

  function setPlacementMode(value: ModuleLabFlowfieldPlacementMode): void {
    store.flowfield.placementMode = value;
  }

  function setSeedGenerator(value: ModuleLabFlowfieldSeedGenerator): void {
    store.flowfield.seedGenerator = value;
  }

  function setPlacementPolicy(value: ModuleLabFlowfieldPlacementPolicy): void {
    store.flowfield.placementPolicy = value;
  }

  function setImportance(value: ModuleLabFlowfieldImportance): void {
    store.flowfield.importance = value;
  }

  function setInfluenceMode(value: ModuleLabObstacleInfluenceMode): void {
    store.flowfield.obstacleInfluenceMode = value;
  }

  function setPathSource(value: ModuleLabPathSource): void {
    store.paths.source = value;
  }

  function setSmoothKernel(value: ModuleLabPathSmoothKernel): void {
    store.paths.smoothKernel = value;
  }

  function setSimplifyAlgorithm(value: ModuleLabPathSimplifyAlgorithm): void {
    store.paths.simplifyAlgorithm = value;
  }

  function setJoinType(value: ModuleLabPathJoinType): void {
    store.paths.joinType = value;
  }

  function setRibbonSource(value: ModuleLabPathSource): void {
    store.ribbons.source = value;
  }

  function setRibbonWidthType(value: ModuleLabRibbonWidthType): void {
    store.ribbons.widthType = value;
  }

  function setRibbonTaperCurve(value: ModuleLabRibbonTaperCurve): void {
    store.ribbons.taperCurve = value;
  }

  function setRibbonCapStart(value: ModuleLabRibbonCapType): void {
    store.ribbons.capStart = value;
  }

  function setRibbonCapEnd(value: ModuleLabRibbonCapType): void {
    store.ribbons.capEnd = value;
  }

  function setRibbonSegmentMode(value: ModuleLabRibbonSegmentMode): void {
    store.ribbons.segmentMode = value;
  }

  function setMaterialMode(value: ModuleLabMaterialMode): void {
    store.materials.mode = value;
  }

  function setMaterialPreset(value: ModuleLabMaterialPreset): void {
    store.materials.preset = value;
  }

  function setMaterialMaskType(value: ModuleLabMaterialMaskType): void {
    store.materials.maskType = value;
  }

  function setMaterialMarkType(value: ModuleLabMaterialMarkType): void {
    store.materials.markType = value;
  }

  function setMaterialDither(value: ModuleLabMaterialDither): void {
    store.materials.dither = value;
  }

  function setMaterialBlendMode(value: ModuleLabMaterialBlendMode): void {
    store.materials.blendMode = value;
  }

  function setRasterfxMode(value: ModuleLabRasterfxMode): void {
    store.rasterfx.mode = value;
  }

  function setRasterfxDisplacementKind(value: ModuleLabDisplacementKind): void {
    store.rasterfx.displacementKind = value;
  }

  function setRasterfxSource(value: ModuleLabRasterfxSource): void {
    store.rasterfx.source = value;
  }

  function setRasterfxBlendMode(value: ModuleLabRasterfxBlendMode): void {
    store.rasterfx.blendMode = value;
  }

  function setRasterfxEdge(value: ModuleLabRasterfxEdgeMode): void {
    store.rasterfx.edge = value;
  }

  function setRasterfxInterpolation(value: ModuleLabRasterfxInterpolation): void {
    store.rasterfx.interpolation = value;
  }

  function setRasterfxPixelSortAxis(value: ModuleLabRasterfxPixelSortAxis): void {
    store.rasterfx.pixelSortAxis = value;
  }

  function setRasterfxPixelSortKey(value: ModuleLabRasterfxPixelSortKey): void {
    store.rasterfx.pixelSortKey = value;
  }

  function setFillPattern(value: ModuleLabFillPattern): void {
    store.fills.patternKind = value;
  }

  function setFillRegion(value: ModuleLabFillRegion): void {
    store.fills.regionKind = value;
  }

  function setFillDensityMode(value: ModuleLabFillDensityMode): void {
    store.fills.densityMode = value;
  }

  function setFillOrientationMode(value: ModuleLabFillOrientationMode): void {
    store.fills.orientationMode = value;
  }

  function setFillRoleStrategy(value: ModuleLabFillRoleStrategy): void {
    store.fills.roleStrategy = value;
  }

  function setFillStippleMethod(value: ModuleLabFillStippleMethod): void {
    store.fills.stippleMethod = value;
  }

  function setFillTileLattice(value: ModuleLabFillTileLattice): void {
    store.fills.tileLattice = value;
  }

  function setFillMarkKind(value: ModuleLabFillMaterialMark): void {
    store.fills.markKind = value;
  }

  function setLayoutMode(value: ModuleLabLayoutMode): void {
    store.layout.mode = value;
  }

  function setLayoutFrameMode(value: ModuleLabLayoutFrameMode): void {
    store.layout.frameMode = value;
  }

  function setLayoutSplitPolicy(value: ModuleLabLayoutSplitPolicy): void {
    store.layout.splitPolicy = value;
  }

  function setLayoutOrientation(value: ModuleLabLayoutOrientation): void {
    store.layout.stripOrientation = value;
  }

  function setLayoutPlacementMode(value: ModuleLabLayoutPlacementMode): void {
    store.layout.placementMode = value;
  }

  function setLayoutAspect(value: ModuleLabLayoutAspect): void {
    store.layout.aspect = value;
  }

  function setLayoutNeighborMode(value: ModuleLabLayoutNeighborMode): void {
    store.layout.neighborMode = value;
  }

  function setObstacleMode(value: ModuleLabFlowfieldObstacleMode): void {
    store.flowfield.obstacleMode = value;
    if (value === 'none') {
      store.flowfield.showSdfHeatmap = false;
    }
  }

  function setPackingMode(value: ModuleLabPackingMode): void {
    store.packing.mode = value;
    if (value === 'polygonCircles' && store.packing.radiusSampler === 'grow') {
      store.packing.radiusSampler = 'uniform';
    }
    normalizePackingAnimation();
  }

  function setSimulationMode(value: ModuleLabSimulationMode): void {
    store.simulation.mode = value;
    normalizeSimulationAnimation();
  }

  function setDifferentialGrowthFixture(value: ModuleLabSimulationDifferentialGrowthFixture): void {
    store.simulation.differentialGrowth.fixture = value;
    if (['line', 'arc', 'spiral'].includes(value)) {
      store.simulation.differentialGrowth.closed = false;
    } else {
      store.simulation.differentialGrowth.closed = true;
    }
  }

  function normalizeSimulationAnimation(): void {
    const range = simulationStepsPerFrameRange(store.simulation.mode);
    store.simulation.animation.stepsPerFrame = Math.max(
      range.min,
      Math.min(range.max, Math.round(store.simulation.animation.stepsPerFrame)),
    );
    store.simulation.animation.speed = Math.max(0.1, Math.min(4, store.simulation.animation.speed));
    store.simulation.animation.trailFade = Math.max(
      0,
      Math.min(1, store.simulation.animation.trailFade),
    );
    if (!simulationSupportsTrails(store.simulation.mode)) {
      store.simulation.animation.showTrails = false;
    }
  }

  function normalizePackingAnimation(): void {
    if (!packingAnimationOrderOptions.some((option) => option.value === store.packing.animation.order)) {
      store.packing.animation.order = 'attempt';
    }
    const itemsPerFrame = Math.max(1, Math.min(250, Math.round(store.packing.animation.itemsPerFrame)));
    if (store.packing.animation.itemsPerFrame !== itemsPerFrame) {
      store.packing.animation.itemsPerFrame = itemsPerFrame;
    }
    const speed = Math.max(0.1, Math.min(4, store.packing.animation.speed));
    if (store.packing.animation.speed !== speed) store.packing.animation.speed = speed;
  }

  function packingUsesCenterBias(): boolean {
    return ['default', 'bestClearance'].includes(store.packing.candidateSamplerFixture);
  }

  function packingUsesDomainRetries(): boolean {
    return ['circleContainer', 'sdfBubbles', 'polygonCircles'].includes(store.packing.mode);
  }

  function packingUsesCircleDomainControls(): boolean {
    return (
      store.packing.mode === 'circleContainer' ||
      (store.packing.mode === 'sdfBubbles' &&
        ['circle', 'ring', 'blobs'].includes(store.packing.sdfFixture))
    );
  }

  function simulationUsesCount(mode: ModuleLabSimulationMode): boolean {
    return [
      'particles',
      'forces',
      'field',
      'boids',
      'particleLife',
      'dla',
      'attractors',
      'physarum',
    ].includes(mode);
  }

  function simulationUsesSteps(mode: ModuleLabSimulationMode): boolean {
    return !['attractors', 'constraints'].includes(mode);
  }

  function simulationUsesParticleSettings(mode: ModuleLabSimulationMode): boolean {
    return ['particles', 'forces', 'field'].includes(mode);
  }

  function simulationUsesBoundary(mode: ModuleLabSimulationMode): boolean {
    return ['particles', 'forces', 'field', 'boids', 'particleLife', 'physarum'].includes(mode);
  }

  function simulationHasGrid(mode: ModuleLabSimulationMode): boolean {
    return ['cellular', 'elementaryCa', 'dla', 'reactionDiffusion', 'physarum'].includes(mode);
  }

  function simulationHasPoints(mode: ModuleLabSimulationMode): boolean {
    return [
      'particles',
      'forces',
      'field',
      'boids',
      'particleLife',
      'attractors',
      'physarum',
      'constraints',
      'spaceColonization',
    ].includes(mode);
  }

  function simulationHasSegments(mode: ModuleLabSimulationMode): boolean {
    return [
      'particles',
      'forces',
      'field',
      'boids',
      'particleLife',
      'constraints',
      'differentialGrowth',
      'spaceColonization',
    ].includes(mode);
  }

  function simulationForceUsesFalloff(mode: ModuleLabSimulationParticleForceMode): boolean {
    return ['attractor', 'vortex', 'spiral'].includes(mode);
  }

  function resetCustomPolygon(): void {
    store.flowfield.customPolygon = [
      { x: 0.36, y: 0.34 },
      { x: 0.64, y: 0.36 },
      { x: 0.7, y: 0.63 },
      { x: 0.42, y: 0.72 },
      { x: 0.28, y: 0.52 },
    ];
  }

  function labelForKey(key: string): string {
    return key
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, (c) => c.toUpperCase())
      .replace('Fbm', 'FBM')
      .replace('N fold', 'N-fold');
  }

  const flowfieldSchemaEntries = $derived(
    Object.entries(FIELD_TYPE_SCHEMA[store.flowfield.fieldType]) as Array<
      [FlowfieldNumericKey, NumericMeta]
    >,
  );
  const currentSceneLabel = $derived(
    sceneOptions.find((option) => option.value === store.scene)?.label ?? labelForKey(store.scene),
  );

  $effect(() => {
    if (store.geometry.clampLength < 0) store.geometry.clampLength = 0;
    if (store.geometry.angleThreshold < 0) store.geometry.angleThreshold = 0;
    if (store.geometry.triangulationPointCount < 3) store.geometry.triangulationPointCount = 3;

    const mergeStart = Math.min(
      Math.max(0, store.layout.mergeStart),
      Math.max(0, store.layout.stripCount - 1),
    );
    const mergeCount = Math.min(
      Math.max(1, store.layout.mergeCount),
      Math.max(1, store.layout.stripCount),
    );
    if (store.layout.mergeStart !== mergeStart) store.layout.mergeStart = mergeStart;
    if (store.layout.mergeCount !== mergeCount) store.layout.mergeCount = mergeCount;

    if (store.packing.mode === 'polygonCircles' && store.packing.radiusSampler === 'grow') {
      store.packing.radiusSampler = 'uniform';
    }
    normalizePackingAnimation();
    if (store.flowfield.obstacleMode === 'none') {
      store.flowfield.showSdfHeatmap = false;
    }
  });

  function flowfieldValue(key: FlowfieldNumericKey): number {
    return store.flowfield[key];
  }

  function setFlowfieldValue(key: FlowfieldNumericKey, value: number): void {
    store.flowfield[key] = value;
  }
</script>

<div class="expert-stack">
  <FieldGroup
    label="Module Lab"
    description="Explore the reusable building blocks behind the generative-art system."
    variant="section"
  >
    <div class="field-stack">
      <Field
        label="Seed"
        description="Controls every deterministic random choice in the current module."
      >
        {#snippet children(control)}
          <NumberInput
            bind:value={store.seed}
            id={control.id}
            aria-describedby={control.describedBy}
            showSteppers={false}
            step={1}
          />
        {/snippet}
      </Field>

      <Field label="Module" description="Selects the module visualization." labelAs="span">
        {#snippet children(control)}
          <Select
            bind:value={store.scene}
            options={sceneOptions}
            id={control.id}
            aria-labelledby={control.labelId}
            aria-describedby={control.describedBy}
            invalid={control.invalid}
            onchange={setScene}
          />
        {/snippet}
      </Field>
    </div>
  </FieldGroup>

  {#if store.scene === 'scalarfield'}
    <FieldGroup
      label="Field"
      description="Build a grayscale value field, then inspect its color ramp, contours, and gradient vectors."
      variant="section"
    >
      <div class="field-stack">
        <Field
          label="Type"
          description="Chooses the scalar field source to preview."
          labelAs="span"
        >
          {#snippet children(control)}
            <Select
              bind:value={store.scalarfield.fieldType}
              options={fieldOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              searchable
              onchange={setFieldType}
            />
          {/snippet}
        </Field>

        {#if ['perlin', 'value', 'white', 'transformedNoise', 'composite'].includes(store.scalarfield.fieldType)}
          <Field
            label="Frequency"
            description="Controls feature scale. Higher values produce smaller, denser variation."
            labelAs="span"
            headerValue={{ value: store.scalarfield.frequency, decimals: 3 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.scalarfield.frequency}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.001}
                max={0.03}
                step={0.001}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Amplitude"
            description="Scales the field output before transforms or composition."
            labelAs="span"
            headerValue={{ value: store.scalarfield.amplitude, decimals: 1 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.scalarfield.amplitude}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.1}
                max={3}
                step={0.1}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Z"
            description="Third coordinate for slicing 3D-capable noise sources."
            labelAs="span"
            headerValue={{ value: store.scalarfield.z, decimals: 1 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.scalarfield.z}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={10}
                step={0.1}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.scalarfield.fieldType === 'formula'}
          <Field
            label="Expression"
            description="Expression evaluated with x and y coordinates plus common math helpers."
          >
            {#snippet children(control)}
              <textarea
                class="formula"
                id={control.id}
                aria-describedby={control.describedBy}
                rows="4"
                bind:value={store.scalarfield.formula}
              ></textarea>
            {/snippet}
          </Field>
        {/if}
      </div>
    </FieldGroup>

    <FieldGroup label="Rendering" variant="section">
      <div class="field-stack">
        <Field label="Color ramp" labelAs="span">
          {#snippet children(control)}
            <Select
              bind:value={store.scalarfield.colorRamp}
              options={rampOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              onchange={setColorRamp}
            />
          {/snippet}
        </Field>

        <Field
          label="Resolution"
          description="Raster preview resolution."
          labelAs="span"
          headerValue={{ value: store.scalarfield.resolution, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.scalarfield.resolution}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={48}
              max={320}
              step={4}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Normalize"
          description="Map sampled min/max to the full color ramp."
          labelAs="span"
        >
          {#snippet children(control)}
            <ToggleSwitch
              bind:checked={store.scalarfield.normalize}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              labelOn="On"
              labelOff="Off"
              size="sm"
            />
          {/snippet}
        </Field>
      </div>
    </FieldGroup>

    <FieldGroup label="Overlays" variant="section">
      <div class="field-stack">
        <ChipSelectorControlGroup chipSize={116}>
          <ChipSelectorControl bind:checked={store.scalarfield.contourEnabled} label="Contours" />
          <ChipSelectorControl
            bind:checked={store.scalarfield.gradientEnabled}
            label="Gradient vectors"
          />
        </ChipSelectorControlGroup>

        <Field
          label="Contour levels"
          labelAs="span"
          headerValue={{ value: store.scalarfield.contourLevels, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.scalarfield.contourLevels}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={1}
              max={24}
              step={1}
              disabled={!store.scalarfield.contourEnabled}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Gradient spacing"
          labelAs="span"
          headerValue={{ value: store.scalarfield.gradientStep, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.scalarfield.gradientStep}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={16}
              max={96}
              step={4}
              disabled={!store.scalarfield.gradientEnabled}
              numericInput
            />
          {/snippet}
        </Field>
      </div>
    </FieldGroup>
  {:else if store.scene === 'math'}
    <FieldGroup
      label="Math"
      description="Preview interpolation curves, range remapping, and angle wrapping behavior."
      variant="section"
    >
      <div class="field-stack">
        {#if store.math.showCurve}
          <Field
            label="Curve"
            description="Selects the curve sampled in the preview."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.math.curveKind}
                options={mathCurveOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                searchable
                onchange={setMathCurve}
              />
            {/snippet}
          </Field>

          <Field
            label="Samples"
            description="Number of points used to draw the curve."
            labelAs="span"
            headerValue={{ value: store.math.sampleCount, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.math.sampleCount}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={2}
                max={256}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>

          {#if store.math.curveKind === 'easeByPower'}
            <Field
              label="Power"
              description="Exponent used by the custom power curve."
              labelAs="span"
              headerValue={{ value: store.math.power, decimals: 2 }}
            >
              {#snippet children(control)}
                <Slider
                  bind:value={store.math.power}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  min={0.1}
                  max={8}
                  step={0.05}
                  numericInput
                />
              {/snippet}
            </Field>
          {/if}
        {/if}

        {#if store.math.showRangeTable}
          <Field
            label="Range input"
            description="Input value used in the range helper table."
            labelAs="span"
            headerValue={{ value: store.math.rangeInput, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.math.rangeInput}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={-1}
                max={2}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.math.showAngleTable}
          <Field
            label="Angle A"
            description="First angle in radians; unnormalized values document endpoint behavior."
            labelAs="span"
            headerValue={{ value: store.math.angleA, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.math.angleA}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={-7}
                max={7}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Angle B"
            description="Second angle in radians for the comparison rows."
            labelAs="span"
            headerValue={{ value: store.math.angleB, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.math.angleB}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={-7}
                max={7}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}
      </div>
    </FieldGroup>

    <FieldGroup
      label="Rendering"
      description="Toggles the math preview artifacts."
      variant="section"
    >
      <ChipSelectorControlGroup chipSize={96}>
        <ChipSelectorControl bind:checked={store.math.showCurve} label="Curve plot" />
        <ChipSelectorControl bind:checked={store.math.showRangeTable} label="Range table" />
        <ChipSelectorControl bind:checked={store.math.showAngleTable} label="Angle table" />
      </ChipSelectorControlGroup>
    </FieldGroup>
  {:else if store.scene === 'geometry'}
    <FieldGroup
      label="Geometry"
      description="Inspect vectors, angles, Bezier curves, polygon booleans, and triangulation."
      variant="section"
    >
      <div class="field-stack">
        <Field label="Mode" description="Selects the geometry primitive family." labelAs="span">
          {#snippet children(control)}
            <Select
              bind:value={store.geometry.mode}
              options={geometryModeOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              onchange={setGeometryMode}
            />
          {/snippet}
        </Field>

        {#if store.geometry.mode === 'vec2' || store.geometry.mode === 'vec3'}
          <Field
            label="Vector A x"
            description="X component for the primary input vector."
            labelAs="span"
            headerValue={{ value: store.geometry.vectorA.x, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.geometry.vectorA.x}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={-3}
                max={3}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Vector A y"
            description="Y component for the primary input vector."
            labelAs="span"
            headerValue={{ value: store.geometry.vectorA.y, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.geometry.vectorA.y}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={-3}
                max={3}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Vector B x"
            description="X component for the secondary vector and reflect normal."
            labelAs="span"
            headerValue={{ value: store.geometry.vectorB.x, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.geometry.vectorB.x}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={-3}
                max={3}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Vector B y"
            description="Y component for the secondary vector and reflect normal."
            labelAs="span"
            headerValue={{ value: store.geometry.vectorB.y, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.geometry.vectorB.y}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={-3}
                max={3}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.geometry.mode === 'vec2' || store.geometry.mode === 'vec3' || store.geometry.mode === 'angle'}
          <Field
            label="Origin x"
            description="Normalized horizontal placement of the preview origin."
            labelAs="span"
            headerValue={{ value: store.geometry.origin.x, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.geometry.origin.x}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Origin y"
            description="Normalized vertical placement of the preview origin."
            labelAs="span"
            headerValue={{ value: store.geometry.origin.y, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.geometry.origin.y}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Scale"
            description="Canvas pixels per vector unit."
            labelAs="span"
            headerValue={{ value: store.geometry.scale, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.geometry.scale}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={24}
                max={180}
                step={2}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.geometry.mode === 'vec2'}
          <Field
            label="Rotation"
            description="Rotates vector A by this many radians."
            labelAs="span"
            headerValue={{ value: store.geometry.rotation, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.geometry.rotation}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={-3.14}
                max={3.14}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Clamp length"
            description="Maximum vector length after clamping."
            labelAs="span"
            headerValue={{ value: store.geometry.clampLength, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.geometry.clampLength}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={3}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.geometry.mode === 'angle'}
          <Field
            label="Angle A"
            description="First scalar angle in radians for geometry angle helpers."
            labelAs="span"
            headerValue={{ value: store.geometry.angleA, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.geometry.angleA}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={-7}
                max={7}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Angle B"
            description="Second scalar angle in radians for difference, distance, and directional rows."
            labelAs="span"
            headerValue={{ value: store.geometry.angleB, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.geometry.angleB}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={-7}
                max={7}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Angle threshold"
            description="Maximum angular distance that still counts as within range."
            labelAs="span"
            headerValue={{ value: store.geometry.angleThreshold, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.geometry.angleThreshold}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={3.5}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.geometry.mode === 'bezier'}
          <Field
            label="Bezier P0 x"
            description="Normalized cubic start point x."
            labelAs="span"
            headerValue={{ value: store.geometry.bezierP0.x, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.geometry.bezierP0.x}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Bezier P0 y"
            description="Normalized cubic start point y."
            labelAs="span"
            headerValue={{ value: store.geometry.bezierP0.y, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.geometry.bezierP0.y}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Bezier C0 x"
            description="Normalized first cubic control point x."
            labelAs="span"
            headerValue={{ value: store.geometry.bezierC0.x, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.geometry.bezierC0.x}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Bezier C0 y"
            description="Normalized first cubic control point y."
            labelAs="span"
            headerValue={{ value: store.geometry.bezierC0.y, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.geometry.bezierC0.y}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Bezier C1 x"
            description="Normalized second cubic control point x."
            labelAs="span"
            headerValue={{ value: store.geometry.bezierC1.x, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.geometry.bezierC1.x}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Bezier C1 y"
            description="Normalized second cubic control point y."
            labelAs="span"
            headerValue={{ value: store.geometry.bezierC1.y, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.geometry.bezierC1.y}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Bezier P1 x"
            description="Normalized cubic end point x."
            labelAs="span"
            headerValue={{ value: store.geometry.bezierP1.x, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.geometry.bezierP1.x}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Bezier P1 y"
            description="Normalized cubic end point y."
            labelAs="span"
            headerValue={{ value: store.geometry.bezierP1.y, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.geometry.bezierP1.y}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Bezier t"
            description="Normalized sample location for point, tangent, and normal."
            labelAs="span"
            headerValue={{ value: store.geometry.bezierT, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.geometry.bezierT}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Bezier segments"
            description="Fixed polyline segment count."
            labelAs="span"
            headerValue={{ value: store.geometry.bezierSegments, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.geometry.bezierSegments}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={1}
                max={96}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Bezier tolerance"
            description="Adaptive flattening tolerance in canvas pixels."
            labelAs="span"
            headerValue={{ value: store.geometry.bezierAdaptiveTolerance, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.geometry.bezierAdaptiveTolerance}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={8}
                step={0.05}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.geometry.mode === 'boolean'}
          <Field
            label="Operation"
            description="Polygon boolean operation used for output."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.geometry.booleanOperation}
                options={geometryBooleanOperationOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setGeometryBooleanOperation}
              />
            {/snippet}
          </Field>

          <Field
            label="Fixture"
            description="Input polygon-set fixture for boolean exploration."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.geometry.booleanFixture}
                options={geometryBooleanFixtureOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setGeometryBooleanFixture}
              />
            {/snippet}
          </Field>

          <Field
            label="Shape B offset x"
            description="Canvas-space horizontal offset applied to fixture B."
            labelAs="span"
            headerValue={{ value: store.geometry.booleanOffsetX, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.geometry.booleanOffsetX}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={-160}
                max={160}
                step={2}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Shape B offset y"
            description="Canvas-space vertical offset applied to fixture B."
            labelAs="span"
            headerValue={{ value: store.geometry.booleanOffsetY, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.geometry.booleanOffsetY}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={-160}
                max={160}
                step={2}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Epsilon"
            description="Point cleanup and clipping precision."
            labelAs="span"
            headerValue={{ value: store.geometry.booleanEpsilon, decimals: 9 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.geometry.booleanEpsilon}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={0.000001}
                step={0.000000001}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.geometry.mode === 'triangulation'}
          <Field
            label="Kind"
            description="Chooses polygon triangulation or point-set Delaunay."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.geometry.triangulationKind}
                options={geometryTriangulationKindOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setGeometryTriangulationKind}
              />
            {/snippet}
          </Field>

          {#if store.geometry.triangulationKind === 'polygon'}
            <Field
              label="Polygon fixture"
              description="Input polygon-set fixture for triangulation."
              labelAs="span"
            >
              {#snippet children(control)}
                <Select
                  bind:value={store.geometry.triangulationPolygonFixture}
                  options={geometryTriangulationPolygonFixtureOptions}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  onchange={setGeometryTriangulationPolygonFixture}
                />
              {/snippet}
            </Field>
          {/if}

          {#if store.geometry.triangulationKind === 'delaunay'}
            <Field
              label="Point fixture"
              description="Point-set fixture for Delaunay triangulation."
              labelAs="span"
            >
              {#snippet children(control)}
                <Select
                  bind:value={store.geometry.triangulationPointFixture}
                  options={geometryTriangulationPointFixtureOptions}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  onchange={setGeometryTriangulationPointFixture}
                />
              {/snippet}
            </Field>

            <Field
              label="Point count"
              description="Number of candidate input points."
              labelAs="span"
              headerValue={{ value: store.geometry.triangulationPointCount, decimals: 0 }}
            >
              {#snippet children(control)}
                <Slider
                  bind:value={store.geometry.triangulationPointCount}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  min={3}
                  max={180}
                  step={1}
                  numericInput
                />
              {/snippet}
            </Field>

            {#if store.geometry.triangulationPointFixture === 'jitteredGrid'}
              <Field
                label="Jitter"
                description="Per-cell random displacement as a fraction of cell size."
                labelAs="span"
                headerValue={{ value: store.geometry.triangulationJitter, decimals: 2 }}
              >
                {#snippet children(control)}
                  <Slider
                    bind:value={store.geometry.triangulationJitter}
                    id={control.id}
                    aria-labelledby={control.labelId}
                    aria-describedby={control.describedBy}
                    invalid={control.invalid}
                    min={0}
                    max={0.9}
                    step={0.01}
                    numericInput
                  />
                {/snippet}
              </Field>
            {/if}
          {/if}

          <Field
            label="Epsilon"
            description="Duplicate and degenerate cleanup tolerance."
            labelAs="span"
            headerValue={{ value: store.geometry.triangulationEpsilon, decimals: 9 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.geometry.triangulationEpsilon}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={0.000001}
                step={0.000000001}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}
      </div>
    </FieldGroup>

    <FieldGroup
      label="Rendering"
      description="Toggles the geometry preview artifacts."
      variant="section"
    >
      <ChipSelectorControlGroup chipSize={96}>
        {#if store.geometry.mode === 'vec2' || store.geometry.mode === 'vec3' || store.geometry.mode === 'angle'}
          <ChipSelectorControl bind:checked={store.geometry.showBasis} label="Basis vectors" />
        {/if}
        {#if store.geometry.mode === 'vec2'}
          <ChipSelectorControl bind:checked={store.geometry.showProjection} label="Projection" />
          <ChipSelectorControl bind:checked={store.geometry.showReflection} label="Reflection" />
        {/if}
        {#if store.geometry.mode === 'boolean'}
          <ChipSelectorControl
            bind:checked={store.geometry.showBooleanInputs}
            label="Input shapes"
          />
          <ChipSelectorControl
            bind:checked={store.geometry.showBooleanOutput}
            label="Result shape"
          />
          <ChipSelectorControl bind:checked={store.geometry.showBooleanHoles} label="Holes" />
        {/if}
        {#if store.geometry.mode === 'triangulation'}
          <ChipSelectorControl
            bind:checked={store.geometry.showTriangulationInput}
            label="Source shape"
          />
          <ChipSelectorControl
            bind:checked={store.geometry.showTriangulationTriangles}
            label="Triangles"
          />
          <ChipSelectorControl
            bind:checked={store.geometry.showTriangulationVertices}
            label="Vertices"
          />
          {#if store.geometry.triangulationKind === 'polygon'}
            <ChipSelectorControl
              bind:checked={store.geometry.showTriangulationHoles}
              label="Holes"
            />
          {/if}
          {#if store.geometry.triangulationKind === 'delaunay'}
            <ChipSelectorControl
              bind:checked={store.geometry.showTriangulationHull}
              label="Convex hull"
            />
            <ChipSelectorControl
              bind:checked={store.geometry.showTriangulationHalfedges}
              label="Half-edges"
            />
          {/if}
        {/if}
        <ChipSelectorControl bind:checked={store.geometry.showStats} label="Stats" />
      </ChipSelectorControlGroup>
    </FieldGroup>
  {:else if store.scene === 'flowfield'}
    <FieldGroup
      label="Flow Field"
      description="Vector field type and field-specific parameters."
      variant="section"
    >
      <div class="field-stack">
        <Field label="Type" description="Chooses the vector-field evaluator." labelAs="span">
          {#snippet children(control)}
            <Select
              bind:value={store.flowfield.fieldType}
              options={flowfieldOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              searchable
              onchange={setFlowfieldType}
            />
          {/snippet}
        </Field>

        {#each flowfieldSchemaEntries as [key, meta] (key)}
          <Field
            label={meta.label}
            description={`${labelForKey(key)} parameter for the ${labelForKey(store.flowfield.fieldType)} field.`}
            labelAs="span"
            headerValue={{ value: flowfieldValue(key), decimals: meta.step < 0.01 ? 4 : 2 }}
          >
            {#snippet children(control)}
              <Slider
                value={flowfieldValue(key)}
                oninput={(value) => setFlowfieldValue(key, value)}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={meta.min}
                max={meta.max}
                step={meta.step}
                numericInput
              />
            {/snippet}
          </Field>
        {/each}

        {#if store.flowfield.fieldType === 'julia'}
          <Field
            label="Variant"
            description="Chooses Julia-set or Mandelbrot-style iteration."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.flowfield.variant}
                options={juliaVariantOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.flowfield.fieldType === 'phasePortrait'}
          <Field
            label="Variant"
            description="Chooses the dynamical system used by the phase portrait."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.flowfield.variant}
                options={phasePortraitVariantOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.flowfield.fieldType === 'custom'}
          <Field
            label="Formula"
            description="Formula expression evaluated as the field angle. Supports x, y, noise(...), math helpers, and dist(...)."
          >
            {#snippet children(control)}
              <textarea
                class="formula"
                bind:value={store.flowfield.formula}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                rows="4"
              ></textarea>
            {/snippet}
          </Field>
        {/if}
      </div>
    </FieldGroup>

    <FieldGroup
      label="Evaluation"
      description="Controls computed-grid sampling, symmetry, and layer composition."
      variant="section"
    >
      <div class="field-stack">
        <Field
          label="Sampler"
          description="Chooses whether the field is sampled live or precomputed onto a grid."
          labelAs="span"
        >
          {#snippet children(control)}
            <Select
              bind:value={store.flowfield.samplerMode}
              options={samplerModeOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              onchange={setSamplerMode}
            />
          {/snippet}
        </Field>

        <Field
          label="Cell size"
          description="Grid resolution for computed sampling and heatmap diagnostics."
          labelAs="span"
          headerValue={{ value: store.flowfield.cellSize, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.flowfield.cellSize}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={8}
              max={80}
              step={2}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Symmetry"
          description="Applies symmetry to the computed field grid before streamlines are traced."
          labelAs="span"
        >
          {#snippet children(control)}
            <Select
              bind:value={store.flowfield.symmetry}
              options={symmetryOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              onchange={setSymmetry}
            />
          {/snippet}
        </Field>

        <Field
          label="Layer weight"
          description="Weight of the active layer in the composition vector sum."
          labelAs="span"
          headerValue={{ value: store.flowfield.weight, decimals: 2 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.flowfield.weight}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={0}
              max={3}
              step={0.05}
              numericInput
            />
          {/snippet}
        </Field>
      </div>
    </FieldGroup>

    <FieldGroup label="Tracing" variant="section">
      <div class="field-stack">
        <Field
          label="Streamlines"
          description="Number of deterministic seed traces."
          labelAs="span"
          headerValue={{ value: store.flowfield.streamlineCount, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.flowfield.streamlineCount}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={12}
              max={360}
              step={12}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Length"
          description="Maximum arc length traced from each seed."
          labelAs="span"
          headerValue={{ value: store.flowfield.streamlineLength, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.flowfield.streamlineLength}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={60}
              max={700}
              step={10}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Step size"
          description="Integration distance per trace step."
          labelAs="span"
          headerValue={{ value: store.flowfield.stepSize, decimals: 1 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.flowfield.stepSize}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={2}
              max={14}
              step={0.5}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Growth direction"
          description="Controls whether each seed traces forward, backward, or both."
          labelAs="span"
        >
          {#snippet children(control)}
            <Select
              bind:value={store.flowfield.growthDir}
              options={growthDirOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              onchange={setGrowthDir}
            />
          {/snippet}
        </Field>

        <Field
          label="Max steps"
          description="Hard cap on integration steps per streamline."
          labelAs="span"
          headerValue={{ value: store.flowfield.maxSteps, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.flowfield.maxSteps}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={40}
              max={1600}
              step={20}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Min step"
          description="Stops adaptive integration when effective step size falls below this threshold."
          labelAs="span"
          headerValue={{ value: store.flowfield.minStepSize, decimals: 2 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.flowfield.minStepSize}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={0.1}
              max={4}
              step={0.1}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Stagnation"
          description="Stops tracing when sampled speed drops below this threshold."
          labelAs="span"
          headerValue={{ value: store.flowfield.stagnationThreshold, decimals: 3 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.flowfield.stagnationThreshold}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={0}
              max={0.2}
              step={0.005}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Gravity drift"
          description="Accumulated angle drift added at every integration step."
          labelAs="span"
          headerValue={{ value: store.flowfield.gravityDrift, decimals: 4 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.flowfield.gravityDrift}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={-0.01}
              max={0.01}
              step={0.0005}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Quantize"
          description="Snaps integration angles to π / value increments. Zero disables snapping."
          labelAs="span"
          headerValue={{ value: store.flowfield.quantizeSteps, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.flowfield.quantizeSteps}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={0}
              max={16}
              step={1}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Step multiplier"
          description="Multiplier applied to the base step size before adaptive or speed scaling."
          labelAs="span"
          headerValue={{ value: store.flowfield.stepMultiplier, decimals: 2 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.flowfield.stepMultiplier}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={0.25}
              max={3}
              step={0.05}
              numericInput
            />
          {/snippet}
        </Field>

        <ChipSelectorControlGroup chipSize={112}>
          <ChipSelectorControl bind:checked={store.flowfield.adaptiveStep} label="Adaptive step" />
          <ChipSelectorControl
            bind:checked={store.flowfield.useFieldSpeed}
            label="Speed-scaled steps"
          />
          <ChipSelectorControl bind:checked={store.flowfield.detectLoops} label="Loop detection" />
        </ChipSelectorControlGroup>

        {#if store.flowfield.detectLoops}
          <Field
            label="Loop cell size"
            description="Spatial hash cell size used to detect returning streamlines."
            labelAs="span"
            headerValue={{ value: store.flowfield.loopCellSize, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.flowfield.loopCellSize}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={4}
                max={48}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        <Field
          label="Vector spacing"
          description="Distance between preview vector samples."
          labelAs="span"
          headerValue={{ value: store.flowfield.vectorSpacing, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.flowfield.vectorSpacing}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={18}
              max={96}
              step={2}
              numericInput
            />
          {/snippet}
        </Field>
      </div>
    </FieldGroup>

    <FieldGroup
      label="Placement"
      description="Switches from simple seed tracing to the flowfield placement pipeline."
      variant="section"
    >
      <div class="field-stack">
        <Field
          label="Mode"
          description="Direct mode traces independent seeds; packed mode spaces streamlines apart."
          labelAs="span"
        >
          {#snippet children(control)}
            <Select
              bind:value={store.flowfield.placementMode}
              options={placementModeOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              onchange={setPlacementMode}
            />
          {/snippet}
        </Field>

        {#if store.flowfield.placementMode === 'placement'}
          <Field
            label="Seed generator"
            description="How candidate streamline start points are distributed."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.flowfield.seedGenerator}
                options={seedGeneratorOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setSeedGenerator}
              />
            {/snippet}
          </Field>

          <Field
            label="Policy"
            description="Rule used to keep, reject, or prioritize candidate streamlines."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.flowfield.placementPolicy}
                options={placementPolicyOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setPlacementPolicy}
              />
            {/snippet}
          </Field>

          <Field
            label="Importance"
            description="Optional importance map used by weighted seed generation and placement."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.flowfield.importance}
                options={importanceOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setImportance}
              />
            {/snippet}
          </Field>

          <Field
            label="Spacing"
            description="Primary separation distance for seed generation and placement policy."
            labelAs="span"
            headerValue={{ value: store.flowfield.placementSpacing, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.flowfield.placementSpacing}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={8}
                max={100}
                step={2}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Candidates"
            description="Maximum candidate seed count considered before filtering."
            labelAs="span"
            headerValue={{ value: store.flowfield.placementCandidates, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.flowfield.placementCandidates}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={24}
                max={1400}
                step={24}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="D-test ratio"
            description="Collision test distance as a ratio of spacing."
            labelAs="span"
            headerValue={{ value: store.flowfield.placementDTestRatio, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.flowfield.placementDTestRatio}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.1}
                max={1.25}
                step={0.05}
                numericInput
              />
            {/snippet}
          </Field>

          {#if store.flowfield.placementPolicy === 'longestOfK'}
            <Field
              label="K"
              description="Number of candidates tested together by longest-of-K policy."
              labelAs="span"
              headerValue={{ value: store.flowfield.placementK, decimals: 0 }}
            >
              {#snippet children(control)}
                <Slider
                  bind:value={store.flowfield.placementK}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  min={1}
                  max={12}
                  step={1}
                  numericInput
                />
              {/snippet}
            </Field>
          {/if}

          {#if store.flowfield.placementPolicy === 'hierarchical'}
            <Field
              label="Hierarchy levels"
              description="Number of spacing levels used by hierarchical placement."
              labelAs="span"
              headerValue={{ value: store.flowfield.hierarchyLevels, decimals: 0 }}
            >
              {#snippet children(control)}
                <Slider
                  bind:value={store.flowfield.hierarchyLevels}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  min={1}
                  max={6}
                  step={1}
                  numericInput
                />
              {/snippet}
            </Field>
          {/if}
        {/if}
      </div>
    </FieldGroup>

    <FieldGroup
      label="Obstacles"
      description="Drag generated obstacles. In custom polygon mode, click to add vertices, drag vertices/body, alt-click a vertex to remove it."
      variant="section"
    >
      <div class="field-stack">
        <Field label="Mode" labelAs="span">
          {#snippet children(control)}
            <Select
              bind:value={store.flowfield.obstacleMode}
              options={obstacleOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              onchange={setObstacleMode}
            />
          {/snippet}
        </Field>

        {#if store.flowfield.obstacleMode !== 'none'}
          <Field
            label="Hardness"
            description="How strongly the obstacle deflects incoming flow."
            labelAs="span"
            headerValue={{ value: store.flowfield.obstacleHardness, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.flowfield.obstacleHardness}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.05}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Spin"
            description="Adds circulation around the obstacle boundary."
            labelAs="span"
            headerValue={{ value: store.flowfield.obstacleSpin, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.flowfield.obstacleSpin}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={-1.5}
                max={1.5}
                step={0.05}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Influence"
            description="Controls the distance beyond the obstacle surface where deflection is applied."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.flowfield.obstacleInfluenceMode}
                options={influenceModeOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setInfluenceMode}
              />
            {/snippet}
          </Field>

          {#if store.flowfield.obstacleInfluenceMode === 'manual'}
            <Field
              label="Influence distance"
              description="Canvas-unit influence radius beyond the obstacle surface."
              labelAs="span"
              headerValue={{ value: store.flowfield.obstacleInfluenceDistance, decimals: 0 }}
            >
              {#snippet children(control)}
                <Slider
                  bind:value={store.flowfield.obstacleInfluenceDistance}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  min={0}
                  max={360}
                  step={5}
                  numericInput
                />
              {/snippet}
            </Field>
          {/if}
        {/if}

        {#if store.flowfield.obstacleMode === 'circle'}
          <Field
            label="Circle center X"
            description="Normalized horizontal obstacle position."
            labelAs="span"
            headerValue={{ value: store.flowfield.circleCenter.x, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.flowfield.circleCenter.x}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Circle center Y"
            description="Normalized vertical obstacle position."
            labelAs="span"
            headerValue={{ value: store.flowfield.circleCenter.y, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.flowfield.circleCenter.y}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Circle radius"
            description="Obstacle radius as a fraction of the flow domain."
            labelAs="span"
            headerValue={{ value: store.flowfield.circleRadius, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.flowfield.circleRadius}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.04}
                max={0.32}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.flowfield.obstacleMode === 'ellipse'}
          <Field
            label="Ellipse center X"
            description="Normalized horizontal obstacle position."
            labelAs="span"
            headerValue={{ value: store.flowfield.ellipseCenter.x, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.flowfield.ellipseCenter.x}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Ellipse center Y"
            description="Normalized vertical obstacle position."
            labelAs="span"
            headerValue={{ value: store.flowfield.ellipseCenter.y, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.flowfield.ellipseCenter.y}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Ellipse radius X"
            description="Horizontal ellipse radius as a fraction of the flow domain width."
            labelAs="span"
            headerValue={{ value: store.flowfield.ellipseRadiusX, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.flowfield.ellipseRadiusX}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.04}
                max={0.42}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Ellipse radius Y"
            description="Vertical ellipse radius as a fraction of the flow domain height."
            labelAs="span"
            headerValue={{ value: store.flowfield.ellipseRadiusY, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.flowfield.ellipseRadiusY}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.04}
                max={0.42}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Ellipse rotation"
            description="Ellipse rotation in radians."
            labelAs="span"
            headerValue={{ value: store.flowfield.ellipseRotation, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.flowfield.ellipseRotation}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={6.283}
                step={0.05}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.flowfield.obstacleMode === 'box'}
          <Field
            label="Box center X"
            description="Normalized horizontal obstacle position."
            labelAs="span"
            headerValue={{ value: store.flowfield.boxCenter.x, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.flowfield.boxCenter.x}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Box center Y"
            description="Normalized vertical obstacle position."
            labelAs="span"
            headerValue={{ value: store.flowfield.boxCenter.y, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.flowfield.boxCenter.y}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Box width"
            description="Box width as a fraction of the flow domain."
            labelAs="span"
            headerValue={{ value: store.flowfield.boxWidth, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.flowfield.boxWidth}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.08}
                max={0.65}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Box height"
            description="Box height as a fraction of the flow domain."
            labelAs="span"
            headerValue={{ value: store.flowfield.boxHeight, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.flowfield.boxHeight}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.08}
                max={0.65}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.flowfield.obstacleMode === 'polygon'}
          <Field
            label="Polygon center X"
            description="Normalized horizontal obstacle position."
            labelAs="span"
            headerValue={{ value: store.flowfield.polygonCenter.x, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.flowfield.polygonCenter.x}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Polygon center Y"
            description="Normalized vertical obstacle position."
            labelAs="span"
            headerValue={{ value: store.flowfield.polygonCenter.y, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.flowfield.polygonCenter.y}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.flowfield.obstacleMode === 'customPolygon'}
          <Button variant="full" onclick={resetCustomPolygon}>Reset custom polygon</Button>

          {#each store.flowfield.customPolygon as vertex, index (index)}
            <Field
              label={`Vertex ${index + 1} X`}
              description="Normalized custom polygon vertex x-position."
              labelAs="span"
              headerValue={{ value: vertex.x, decimals: 2 }}
            >
              {#snippet children(control)}
                <Slider
                  bind:value={vertex.x}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  min={0}
                  max={1}
                  step={0.01}
                  numericInput
                />
              {/snippet}
            </Field>

            <Field
              label={`Vertex ${index + 1} Y`}
              description="Normalized custom polygon vertex y-position."
              labelAs="span"
              headerValue={{ value: vertex.y, decimals: 2 }}
            >
              {#snippet children(control)}
                <Slider
                  bind:value={vertex.y}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  min={0}
                  max={1}
                  step={0.01}
                  numericInput
                />
              {/snippet}
            </Field>
          {/each}
        {/if}
      </div>
    </FieldGroup>

    <FieldGroup label="Rendering" variant="section">
      <ChipSelectorControlGroup chipSize={108}>
        <ChipSelectorControl bind:checked={store.flowfield.showVectors} label="Vectors" />
        <ChipSelectorControl bind:checked={store.flowfield.showStreamlines} label="Streamlines" />
        <ChipSelectorControl bind:checked={store.flowfield.showSeeds} label="Seed points" />
        <ChipSelectorControl bind:checked={store.flowfield.showObstacles} label="Obstacles" />
        <ChipSelectorControl
          bind:checked={store.flowfield.showSpeedHeatmap}
          label="Speed heatmap"
        />
        <ChipSelectorControl
          bind:checked={store.flowfield.showDivergenceHeatmap}
          label="Divergence map"
        />
        <ChipSelectorControl
          bind:checked={store.flowfield.showSdfHeatmap}
          label="Obstacle SDF"
          disabled={store.flowfield.obstacleMode === 'none'}
        />
      </ChipSelectorControlGroup>
    </FieldGroup>
  {:else if store.scene === 'paths'}
    <FieldGroup
      label="Path Source"
      description="Base polyline used to exercise the paths module."
      variant="section"
    >
      <div class="field-stack">
        <Field label="Source" description="Chooses the generated source path shape." labelAs="span">
          {#snippet children(control)}
            <Select
              bind:value={store.paths.source}
              options={pathSourceOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              onchange={setPathSource}
            />
          {/snippet}
        </Field>

        <Field
          label="Closed"
          description="Treats the path as closed for metrics, frames, dashing, and resampling."
          labelAs="span"
        >
          {#snippet children(control)}
            <ToggleSwitch
              bind:checked={store.paths.closed}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              labelOn="On"
              labelOff="Off"
              size="sm"
            />
          {/snippet}
        </Field>

        <Field
          label="Point count"
          description="Number of generated source vertices for wave, loop, and spiral paths."
          labelAs="span"
          headerValue={{ value: store.paths.pointCount, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.paths.pointCount}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={4}
              max={96}
              step={1}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Amplitude"
          description="Shape amplitude used by wave and loop sources."
          labelAs="span"
          headerValue={{ value: store.paths.amplitude, decimals: 2 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.paths.amplitude}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={0}
              max={0.65}
              step={0.01}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Frequency"
          description="Oscillation count for wave, loop, and spiral source generation."
          labelAs="span"
          headerValue={{ value: store.paths.frequency, decimals: 2 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.paths.frequency}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={0.5}
              max={8}
              step={0.1}
              numericInput
            />
          {/snippet}
        </Field>
      </div>
    </FieldGroup>

    <FieldGroup
      label="Sampling & Frames"
      description="Arc-length sampling, resampling, frames, stamps, corners, and inflections."
      variant="section"
    >
      <div class="field-stack">
        <Field
          label="Sample T"
          description="Normalized arc-length sample shown as the large white handle."
          labelAs="span"
          headerValue={{ value: store.paths.sampleT, decimals: 2 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.paths.sampleT}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={0}
              max={1}
              step={0.01}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Resample spacing"
          description="Distance used by resampleBySpacing."
          labelAs="span"
          headerValue={{ value: store.paths.resampleSpacing, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.paths.resampleSpacing}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={8}
              max={120}
              step={2}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Resample count"
          description="Target point count used by resampleByCount and path morphing."
          labelAs="span"
          headerValue={{ value: store.paths.resampleCount, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.paths.resampleCount}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={4}
              max={180}
              step={2}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Stamp spacing"
          description="Distance between stamp markers and the visible frame samples."
          labelAs="span"
          headerValue={{ value: store.paths.stampSpacing, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.paths.stampSpacing}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={16}
              max={180}
              step={2}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Corner threshold"
          description="Angle change required before a vertex is marked as a corner."
          labelAs="span"
          headerValue={{ value: store.paths.cornerThreshold, decimals: 2 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.paths.cornerThreshold}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={0.1}
              max={2.8}
              step={0.05}
              numericInput
            />
          {/snippet}
        </Field>
      </div>
    </FieldGroup>

    <FieldGroup
      label="Smooth & Simplify"
      description="Smoothing kernels and path simplification algorithms."
      variant="section"
    >
      <div class="field-stack">
        <Field
          label="Smooth kernel"
          description="Smoothing method applied to the source path."
          labelAs="span"
        >
          {#snippet children(control)}
            <Select
              bind:value={store.paths.smoothKernel}
              options={smoothKernelOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              onchange={setSmoothKernel}
            />
          {/snippet}
        </Field>

        <Field
          label="Iterations"
          description="Number of smoothing passes."
          labelAs="span"
          headerValue={{ value: store.paths.smoothIterations, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.paths.smoothIterations}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={0}
              max={8}
              step={1}
              numericInput
            />
          {/snippet}
        </Field>

        {#if store.paths.smoothKernel === 'gaussian'}
          <Field
            label="Gaussian sigma"
            description="Sigma value used by the Gaussian smoothing kernel."
            labelAs="span"
            headerValue={{ value: store.paths.gaussianSigma, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.paths.gaussianSigma}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.3}
                max={4}
                step={0.1}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        <Field
          label="Simplify"
          description="Method used to remove low-impact vertices."
          labelAs="span"
        >
          {#snippet children(control)}
            <Select
              bind:value={store.paths.simplifyAlgorithm}
              options={simplifyAlgorithmOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              onchange={setSimplifyAlgorithm}
            />
          {/snippet}
        </Field>

        <Field
          label="Tolerance"
          description="Simplification tolerance. RDP uses distance; Visvalingam uses triangle area."
          labelAs="span"
          headerValue={{ value: store.paths.simplifyTolerance, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.paths.simplifyTolerance}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={0}
              max={250}
              step={2}
              numericInput
            />
          {/snippet}
        </Field>
      </div>
    </FieldGroup>

    <FieldGroup
      label="Segments & Offsets"
      description="Dashing, slicing, contained vertices, offset paths, and fixed-width edges."
      variant="section"
    >
      <div class="field-stack">
        <Field
          label="Dash on"
          description="Length of each visible dash segment."
          labelAs="span"
          headerValue={{ value: store.paths.dashOn, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.paths.dashOn}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={0}
              max={220}
              step={2}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Dash off"
          description="Length of each gap between dashes."
          labelAs="span"
          headerValue={{ value: store.paths.dashOff, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.paths.dashOff}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={0}
              max={220}
              step={2}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Dash phase"
          description="Canvas-unit dash phase offset."
          labelAs="span"
          headerValue={{ value: store.paths.dashPhase, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.paths.dashPhase}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={0}
              max={220}
              step={2}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Slice range"
          description="Normalized arc-length interval shown as the highlighted path slice."
          labelAs="span"
          headerValue={{ value: store.paths.sliceStartT, decimals: 2 }}
        >
          {#snippet children(control)}
            <Slider
              range
              bind:valueLow={store.paths.sliceStartT}
              bind:valueHigh={store.paths.sliceEndT}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={0}
              max={1}
              step={0.01}
            />
          {/snippet}
        </Field>

        <Field
          label="Offset distance"
          description="Distance between the source path and its left/right offset curves."
          labelAs="span"
          headerValue={{ value: store.paths.offsetDistance, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.paths.offsetDistance}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={0}
              max={120}
              step={2}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Join type"
          description="Corner join style for offset curves. Only miter is currently implemented."
          labelAs="span"
        >
          {#snippet children(control)}
            <Select
              bind:value={store.paths.joinType}
              options={joinTypeOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              onchange={setJoinType}
            />
          {/snippet}
        </Field>

        <Field
          label="Half width"
          description="Half of the generated fixed-width stroke."
          labelAs="span"
          headerValue={{ value: store.paths.fixedHalfWidth, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.paths.fixedHalfWidth}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={1}
              max={90}
              step={1}
              numericInput
            />
          {/snippet}
        </Field>
      </div>
    </FieldGroup>

    <FieldGroup
      label="Transform & Similarity"
      description="Path reversal/orientation, interpolation, Hausdorff, and discrete Fréchet distance."
      variant="section"
    >
      <div class="field-stack">
        <Field
          label="Morph T"
          description="Blend amount between the source path and target path."
          labelAs="span"
          headerValue={{ value: store.paths.morphT, decimals: 2 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.paths.morphT}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={0}
              max={1}
              step={0.01}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Similarity samples"
          description="Resample count used before Hausdorff and discrete Fréchet distance."
          labelAs="span"
          headerValue={{ value: store.paths.similarityResampleCount, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.paths.similarityResampleCount}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={8}
              max={220}
              step={4}
              numericInput
            />
          {/snippet}
        </Field>
      </div>
    </FieldGroup>

    <FieldGroup label="Rendering" variant="section">
      <ChipSelectorControlGroup chipSize={108}>
        <ChipSelectorControl bind:checked={store.paths.showOriginal} label="Source path" />
        <ChipSelectorControl bind:checked={store.paths.showSmoothed} label="Smoothed path" />
        <ChipSelectorControl bind:checked={store.paths.showResampled} label="Resampled points" />
        <ChipSelectorControl bind:checked={store.paths.showSimplified} label="Simplified path" />
        <ChipSelectorControl bind:checked={store.paths.showFrames} label="Frames" />
        <ChipSelectorControl bind:checked={store.paths.showNormals} label="Normals" />
        <ChipSelectorControl bind:checked={store.paths.showStamps} label="Stamp points" />
        <ChipSelectorControl bind:checked={store.paths.showDashes} label="Dashes" />
        <ChipSelectorControl bind:checked={store.paths.showSlice} label="Sliced path" />
        <ChipSelectorControl bind:checked={store.paths.showOffsets} label="Offset paths" />
        <ChipSelectorControl bind:checked={store.paths.showFixedWidth} label="Fixed-width stroke" />
        <ChipSelectorControl bind:checked={store.paths.showMorph} label="Morph path" />
        <ChipSelectorControl bind:checked={store.paths.showSimilarityTarget} label="Morph target" />
      </ChipSelectorControlGroup>
    </FieldGroup>
  {:else if store.scene === 'ribbons'}
    <FieldGroup
      label="Ribbon Spine"
      description="Generated centerline that the ribbon body follows."
      variant="section"
    >
      <div class="field-stack">
        <Field label="Source" description="Chooses the generated spine shape." labelAs="span">
          {#snippet children(control)}
            <Select
              bind:value={store.ribbons.source}
              options={pathSourceOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              onchange={setRibbonSource}
            />
          {/snippet}
        </Field>

        <Field
          label="Source points"
          description="Number of raw spine vertices before resampling."
          labelAs="span"
          headerValue={{ value: store.ribbons.spinePointCount, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.ribbons.spinePointCount}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={4}
              max={120}
              step={1}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Resample count"
          description="Target point count used before ribbon construction."
          labelAs="span"
          headerValue={{ value: store.ribbons.resampleCount, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.ribbons.resampleCount}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={4}
              max={220}
              step={2}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Smooth passes"
          description="Smoothing passes applied to the resampled spine."
          labelAs="span"
          headerValue={{ value: store.ribbons.smoothIterations, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.ribbons.smoothIterations}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={0}
              max={8}
              step={1}
              numericInput
            />
          {/snippet}
        </Field>
      </div>
    </FieldGroup>

    <FieldGroup
      label="Width"
      description="Width profiles, scalar opacity profile, and edge displacement."
      variant="section"
    >
      <div class="field-stack">
        <Field label="Type" description="Chooses the RibbonWidthProfile variant." labelAs="span">
          {#snippet children(control)}
            <Select
              bind:value={store.ribbons.widthType}
              options={ribbonWidthOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              onchange={setRibbonWidthType}
            />
          {/snippet}
        </Field>

        <Field
          label="Max width"
          description="Primary ribbon width in canvas units."
          labelAs="span"
          headerValue={{ value: store.ribbons.width, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.ribbons.width}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={2}
              max={180}
              step={1}
              numericInput
            />
          {/snippet}
        </Field>

        {#if store.ribbons.widthType !== 'constant' && store.ribbons.widthType !== 'calligraphic'}
          <Field
            label="Taper curve"
            description="Curve used by trapezoid and triangle taper regions."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.ribbons.taperCurve}
                options={ribbonTaperOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setRibbonTaperCurve}
              />
            {/snippet}
          </Field>

          <Field
            label="Start width"
            description="Width at t=0 for tapered profiles."
            labelAs="span"
            headerValue={{ value: store.ribbons.startWidth, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.ribbons.startWidth}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={120}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="End width"
            description="Width at t=1 for tapered profiles."
            labelAs="span"
            headerValue={{ value: store.ribbons.endWidth, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.ribbons.endWidth}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={120}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.ribbons.widthType === 'trapezoid' || store.ribbons.widthType === 'sineModulated'}
          <Field
            label="Plateau"
            description="Normalized t range where trapezoid width stays at max width."
            labelAs="span"
            headerValue={{ value: store.ribbons.plateauStartT, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                range
                bind:valueLow={store.ribbons.plateauStartT}
                bind:valueHigh={store.ribbons.plateauEndT}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.ribbons.widthType === 'triangle'}
          <Field
            label="Peak T"
            description="Normalized t position of the triangle profile peak."
            labelAs="span"
            headerValue={{ value: store.ribbons.peakT, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.ribbons.peakT}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.05}
                max={0.95}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.ribbons.widthType === 'sineModulated'}
          <Field
            label="Mod amplitude"
            description="Sine modulation amplitude added to the base profile."
            labelAs="span"
            headerValue={{ value: store.ribbons.modulationAmplitude, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.ribbons.modulationAmplitude}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={60}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Mod wavelength"
            description="Sine modulation wavelength in normalized t units."
            labelAs="span"
            headerValue={{ value: store.ribbons.modulationWavelength, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.ribbons.modulationWavelength}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.04}
                max={0.8}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Mod phase"
            description="Phase offset for sine width modulation."
            labelAs="span"
            headerValue={{ value: store.ribbons.modulationPhase, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.ribbons.modulationPhase}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={6.28}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.ribbons.widthType === 'calligraphic'}
          <Field
            label="Nib angle"
            description="Calligraphic nib angle in radians; width follows tangent-angle difference."
            labelAs="span"
            headerValue={{ value: store.ribbons.nibAngle, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.ribbons.nibAngle}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={3.14}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        <Field
          label="Min width"
          description="Lower width clamp used by geometry construction and calligraphic modulation."
          labelAs="span"
          headerValue={{ value: store.ribbons.minWidth, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.ribbons.minWidth}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={0}
              max={40}
              step={1}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Opacity profile"
          description="Adds a scalar profile sampled into mesh vertex opacity."
          labelAs="span"
        >
          {#snippet children(control)}
            <ToggleSwitch
              bind:checked={store.ribbons.opacityEnabled}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              labelOn="On"
              labelOff="Off"
              size="sm"
            />
          {/snippet}
        </Field>

        {#if store.ribbons.opacityEnabled}
          <Field
            label="Start opacity"
            description="Opacity at the start of the ribbon."
            labelAs="span"
            headerValue={{ value: store.ribbons.opacityStart, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.ribbons.opacityStart}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="End opacity"
            description="Opacity at the end of the ribbon."
            labelAs="span"
            headerValue={{ value: store.ribbons.opacityEnd, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.ribbons.opacityEnd}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        <Field
          label="Edge jitter"
          description="Deterministic normal displacement applied independently to left and right edges."
          labelAs="span"
          headerValue={{ value: store.ribbons.edgeJitter, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.ribbons.edgeJitter}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={0}
              max={36}
              step={1}
              numericInput
            />
          {/snippet}
        </Field>
      </div>
    </FieldGroup>

    <FieldGroup
      label="Caps & Chunks"
      description="Cap generation, segment range modes, chunk meshes, and adjacency."
      variant="section"
    >
      <div class="field-stack">
        <Field
          label="Start cap"
          description="Shape used to close the beginning of the ribbon."
          labelAs="span"
        >
          {#snippet children(control)}
            <Select
              bind:value={store.ribbons.capStart}
              options={ribbonCapOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              onchange={setRibbonCapStart}
            />
          {/snippet}
        </Field>

        <Field
          label="End cap"
          description="Shape used to close the end of the ribbon."
          labelAs="span"
        >
          {#snippet children(control)}
            <Select
              bind:value={store.ribbons.capEnd}
              options={ribbonCapOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              onchange={setRibbonCapEnd}
            />
          {/snippet}
        </Field>

        <Field
          label="Round segments"
          description="Approximation segment count for round caps."
          labelAs="span"
          headerValue={{ value: store.ribbons.roundSegments, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.ribbons.roundSegments}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={2}
              max={32}
              step={1}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Segment mode"
          description="How side chunks and body segments are generated."
          labelAs="span"
        >
          {#snippet children(control)}
            <Select
              bind:value={store.ribbons.segmentMode}
              options={ribbonSegmentModeOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              onchange={setRibbonSegmentMode}
            />
          {/snippet}
        </Field>

        {#if store.ribbons.segmentMode === 'standard' || store.ribbons.segmentMode === 'superBlocks'}
          <Field
            label="Segments / side"
            description="Overlay segment count per side for side-overlay modes."
            labelAs="span"
            headerValue={{ value: store.ribbons.segmentCountPerSide, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.ribbons.segmentCountPerSide}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={6}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Segment span"
            description="How far overlay segments reach toward the ribbon center."
            labelAs="span"
            headerValue={{ value: store.ribbons.segmentSpan, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.ribbons.segmentSpan}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.03}
                max={0.45}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Span variance"
            description="Randomized variation applied to overlay segment reach."
            labelAs="span"
            headerValue={{ value: store.ribbons.segmentSpanVariance, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.ribbons.segmentSpanVariance}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Center bias"
            description="Protected center-body fraction for side overlay generation."
            labelAs="span"
            headerValue={{ value: store.ribbons.centerBodyBias, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.ribbons.centerBodyBias}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Symmetry"
            description="Blend between mirrored and independent left/right segment depths."
            labelAs="span"
            headerValue={{ value: store.ribbons.segmentSymmetry, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.ribbons.segmentSymmetry}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.ribbons.segmentMode === 'chunkedBlocks'}
          <Field
            label="Chunk scale"
            description="Min/max chunk length scale in width units for chunkedBlocks."
            labelAs="span"
            headerValue={{ value: store.ribbons.chunkMinScale, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                range
                bind:valueLow={store.ribbons.chunkMinScale}
                bind:valueHigh={store.ribbons.chunkMaxScale}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.1}
                max={5}
                step={0.1}
              />
            {/snippet}
          </Field>

          <Field
            label="Chunk skew"
            description="Skews chunk-length randomization toward shorter or longer chunks."
            labelAs="span"
            headerValue={{ value: store.ribbons.chunkSkew, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.ribbons.chunkSkew}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={-1}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        <Field
          label="Step length"
          description="Design step length used by segment-range and safe-bound calculations."
          labelAs="span"
          headerValue={{ value: store.ribbons.stepLength, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.ribbons.stepLength}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={1}
              max={40}
              step={1}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Adjacency radius"
          description="Distance used to detect neighboring chunks."
          labelAs="span"
          headerValue={{ value: store.ribbons.adjacencySearchRadius, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.ribbons.adjacencySearchRadius}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={0}
              max={260}
              step={2}
              numericInput
            />
          {/snippet}
        </Field>
      </div>
    </FieldGroup>

    <FieldGroup
      label="Mesh, Dots & Bounds"
      description="Triangulation, stamp dots, clipping, safe bounds, and spatial index probe."
      variant="section"
    >
      <div class="field-stack">
        <Field
          label="Dot spacing"
          description="Spacing between dots placed along ribbon chunks."
          labelAs="span"
          headerValue={{ value: store.ribbons.dotSpacing, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.ribbons.dotSpacing}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={8}
              max={180}
              step={2}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Dot radius scale"
          description="Dot radius multiplier relative to local ribbon width."
          labelAs="span"
          headerValue={{ value: store.ribbons.dotRadiusFromWidth, decimals: 2 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.ribbons.dotRadiusFromWidth}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={0.05}
              max={0.75}
              step={0.01}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Spatial cell"
          description="Cell size for the chunk lookup grid."
          labelAs="span"
          headerValue={{ value: store.ribbons.spatialCellSize, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.ribbons.spatialCellSize}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={8}
              max={160}
              step={2}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Clip inset"
          description="Inset from the scene bounds used for spine and polygon clipping."
          labelAs="span"
          headerValue={{ value: store.ribbons.clipInset, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.ribbons.clipInset}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={0}
              max={220}
              step={2}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Simplify tolerance"
          description="How aggressively the simplified ribbon outline removes detail."
          labelAs="span"
          headerValue={{ value: store.ribbons.simplifyTolerance, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.ribbons.simplifyTolerance}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={0}
              max={100}
              step={1}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Chunk-local V"
          description="Resets triangulated mesh v coordinates per chunk."
          labelAs="span"
        >
          {#snippet children(control)}
            <ToggleSwitch
              bind:checked={store.ribbons.chunkLocalV}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              labelOn="On"
              labelOff="Off"
              size="sm"
            />
          {/snippet}
        </Field>
      </div>
    </FieldGroup>

    <FieldGroup
      label="Rendering"
      description="Toggle each generated ribbon artifact independently."
      variant="section"
    >
      <ChipSelectorControlGroup chipSize={108}>
        <ChipSelectorControl bind:checked={store.ribbons.showPolygon} label="Ribbon fill" />
        <ChipSelectorControl bind:checked={store.ribbons.showChunks} label="Segment chunks" />
        <ChipSelectorControl bind:checked={store.ribbons.showEdges} label="Boundary edges" />
        <ChipSelectorControl bind:checked={store.ribbons.showSpine} label="Spine" />
        <ChipSelectorControl bind:checked={store.ribbons.showCaps} label="Caps" />
        <ChipSelectorControl bind:checked={store.ribbons.showDots} label="Sample dots" />
        <ChipSelectorControl bind:checked={store.ribbons.showMesh} label="Triangle mesh" />
        <ChipSelectorControl bind:checked={store.ribbons.showVertices} label="Vertices" />
        <ChipSelectorControl bind:checked={store.ribbons.showClipped} label="Clipped output" />
        <ChipSelectorControl bind:checked={store.ribbons.showSafeBounds} label="Safe bounds" />
        <ChipSelectorControl bind:checked={store.ribbons.showSimplified} label="Simplified spine" />
        <ChipSelectorControl bind:checked={store.ribbons.showSpatialProbe} label="Spatial probe" />
      </ChipSelectorControlGroup>
    </FieldGroup>
  {:else if store.scene === 'packing'}
    <FieldGroup
      label="Packing"
      description="Explores circle-domain packing, SDF and polygon constraints, seeded anchors, and tangent sibling clusters."
      variant="section"
    >
      <div class="field-stack">
        <Field
          label="Mode"
          description="Chooses the domain model or switches to deterministic tangent-circle sibling layout."
          labelAs="span"
        >
          {#snippet children(control)}
            <Select
              bind:value={store.packing.mode}
              options={packingModeOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              onchange={setPackingMode}
            />
          {/snippet}
        </Field>
        {#if store.packing.mode !== 'siblings'}
          {#if store.packing.mode === 'sdfBubbles'}
            <Field
              label="SDF fixture"
              description="The zero contour defines the boundary; negative values are inside the packed region."
              labelAs="span"
            >
              {#snippet children(control)}
                <Select
                  bind:value={store.packing.sdfFixture}
                  options={packingSdfOptions}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                />
              {/snippet}
            </Field>
            {#if store.packing.sdfFixture === 'polygon'}
              <Field
                label="SDF polygon"
                description="Polygon fixture converted into the signed-distance domain."
                labelAs="span"
              >
                {#snippet children(control)}
                  <Select
                    bind:value={store.packing.sdfPolygonFixture}
                    options={packingPolygonOptions}
                    id={control.id}
                    aria-labelledby={control.labelId}
                    aria-describedby={control.describedBy}
                    invalid={control.invalid}
                  />
                {/snippet}
              </Field>
            {/if}
          {/if}
          {#if store.packing.mode === 'polygonCircles'}
            <Field
              label="Polygon"
              description="Polygon boundary used for candidate centers and perimeter checks."
              labelAs="span"
            >
              {#snippet children(control)}
                <Select
                  bind:value={store.packing.polygonFixture}
                  options={packingPolygonOptions}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                />
              {/snippet}
            </Field>
          {/if}
          {#if packingUsesCircleDomainControls()}
            <Field
              label="Circle radius"
              description="Circle-domain radius as a fraction of the shorter packing bounds side."
              labelAs="span"
              headerValue={{ value: store.packing.circleRadiusRatio, decimals: 2 }}
            >
              {#snippet children(control)}
                <Slider
                  bind:value={store.packing.circleRadiusRatio}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  min={0.05}
                  max={0.49}
                  step={0.01}
                  numericInput
                />
              {/snippet}
            </Field>
          {/if}
          {#if store.packing.mode === 'sdfBubbles'}
            {#if store.packing.sdfFixture === 'ring'}
              <Field
                label="Inner radius"
                description="Excluded center-hole radius as a fraction of the outer SDF circle radius."
                labelAs="span"
                headerValue={{ value: store.packing.sdfRingInnerRatio, decimals: 2 }}
              >
                {#snippet children(control)}
                  <Slider
                    bind:value={store.packing.sdfRingInnerRatio}
                    id={control.id}
                    aria-labelledby={control.labelId}
                    aria-describedby={control.describedBy}
                    invalid={control.invalid}
                    min={0.05}
                    max={0.95}
                    step={0.01}
                    numericInput
                  />
                {/snippet}
              </Field>
            {/if}
            {#if store.packing.sdfFixture === 'blobs'}
              <Field
                label="Blob offset"
                description="Horizontal blob separation as a fraction of the base SDF circle radius."
                labelAs="span"
                headerValue={{ value: store.packing.sdfBlobOffsetRatio, decimals: 2 }}
              >
                {#snippet children(control)}
                  <Slider
                    bind:value={store.packing.sdfBlobOffsetRatio}
                    id={control.id}
                    aria-labelledby={control.labelId}
                    aria-describedby={control.describedBy}
                    invalid={control.invalid}
                    min={0}
                    max={1}
                    step={0.01}
                    numericInput
                  />
                {/snippet}
              </Field>
              <Field
                label="Blob radii"
                description="Left and right blob radii as fractions of the base SDF circle radius."
                labelAs="span"
                headerValue={{
                  value: `${store.packing.sdfBlobLeftRadiusRatio.toFixed(2)}-${store.packing.sdfBlobRightRadiusRatio.toFixed(2)}`,
                }}
              >
                {#snippet children(control)}
                  <Slider
                    range
                    bind:valueLow={store.packing.sdfBlobLeftRadiusRatio}
                    bind:valueHigh={store.packing.sdfBlobRightRadiusRatio}
                    id={control.id}
                    aria-labelledby={control.labelId}
                    aria-describedby={control.describedBy}
                    invalid={control.invalid}
                    min={0.05}
                    max={1.5}
                    step={0.01}
                  />
                {/snippet}
              </Field>
            {/if}
          {/if}
          {#if store.packing.mode === 'polygonCircles'}
            <Field
              label="Boundary checks"
              description="Number of points sampled around each candidate circle. Higher values catch narrow concave leaks more reliably."
              labelAs="span"
              headerValue={{ value: store.packing.boundaryCheckPoints, decimals: 0 }}
            >
              {#snippet children(control)}
                <Slider
                  bind:value={store.packing.boundaryCheckPoints}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  min={3}
                  max={64}
                  step={1}
                  numericInput
                />
              {/snippet}
            </Field>
          {/if}
          <Field
            label="Bounds margin"
            description="Margin around the packing preview as a fraction of the shorter canvas side."
            labelAs="span"
            headerValue={{ value: store.packing.boundsMarginRatio, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.packing.boundsMarginRatio}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={0.35}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}
      </div>
    </FieldGroup>

    {#if store.packing.mode !== 'siblings'}
      <FieldGroup
        label="Stochastic Packing"
        description="Controls the rejection/growth loop used by rectangle, circle, SDF, and polygon packing."
        variant="section"
      >
        <div class="field-stack">
          <Field
            label="Count"
            description="Target number of generated circles. Seeded circles are added on top of this count."
            labelAs="span"
            headerValue={{ value: store.packing.count, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.packing.count}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={10000}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>
          <Field
            label="Radius"
            description="Allowed radius range. Grow mode caps fitted circles at the maximum; sampled modes draw from this range."
            labelAs="span"
            headerValue={{
              value: `${store.packing.minRadius.toFixed(0)}-${store.packing.maxRadius.toFixed(0)}`,
            }}
          >
            {#snippet children(control)}
              <Slider
                range
                bind:valueLow={store.packing.minRadius}
                bind:valueHigh={store.packing.maxRadius}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={1}
                max={64}
                step={1}
              />
            {/snippet}
          </Field>
          <Field
            label="Spacing"
            description="Extra clearance required from boundaries and neighboring circles."
            labelAs="span"
            headerValue={{ value: store.packing.spacing, decimals: 1 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.packing.spacing}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={18}
                step={0.5}
                numericInput
              />
            {/snippet}
          </Field>
          <Field
            label="Max attempts"
            description="Total candidate attempts before the packing loop stops, even if the count is not reached."
            labelAs="span"
            headerValue={{ value: store.packing.maxAttempts, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.packing.maxAttempts}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={30000}
                step={100}
                numericInput
              />
            {/snippet}
          </Field>
          <Field
            label="Reject streak"
            description="Stops after this many consecutive rejected candidates, which indicates local saturation."
            labelAs="span"
            headerValue={{ value: store.packing.maxConsecutiveRejects, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.packing.maxConsecutiveRejects}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={10000}
                step={100}
                numericInput
              />
            {/snippet}
          </Field>
          {#if packingUsesCenterBias()}
            <Field
              label="Center bias"
              description="Pulls internal/default candidates toward the center. High values can starve edges unless paired with best-clearance probes."
              labelAs="span"
              headerValue={{ value: store.packing.centerBias, decimals: 0 }}
            >
              {#snippet children(control)}
                <Slider
                  bind:value={store.packing.centerBias}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  min={0}
                  max={8}
                  step={1}
                  numericInput
                />
              {/snippet}
            </Field>
          {/if}
          <Field
            label="Overlap"
            description="Chance to allow circle-circle overlap. Domain boundaries are still enforced."
            labelAs="span"
            headerValue={{ value: store.packing.overlapProbability, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.packing.overlapProbability}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>
          <Field
            label="Radius sampler"
            description="Chooses how target radii are produced. Grow uses available clearance; polygon mode maps grow to uniform."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.packing.radiusSampler}
                options={packingRadiusSamplerOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
              />
            {/snippet}
          </Field>
          <Field
            label="Candidates"
            description="Chooses where candidate centers are proposed. SDF, circle, and polygon modes retry candidates outside the active domain."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.packing.candidateSamplerFixture}
                options={packingCandidateOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
              />
            {/snippet}
          </Field>
          {#if store.packing.candidateSamplerFixture === 'bestClearance'}
            <Field
              label="Candidate probes"
              description="Number of domain-aware candidates tested per placement; the candidate with the largest fitted radius wins."
              labelAs="span"
              headerValue={{ value: store.packing.candidatesPerAttempt, decimals: 0 }}
            >
              {#snippet children(control)}
                <Slider
                  bind:value={store.packing.candidatesPerAttempt}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  min={1}
                  max={128}
                  step={1}
                  numericInput
                />
              {/snippet}
            </Field>
          {/if}
          {#if store.packing.radiusSampler !== 'grow'}
            <Field
              label="Shrink to fit"
              description="For sampled radius modes, shrink oversized candidates into available clearance instead of rejecting."
              labelAs="span"
            >
              {#snippet children(control)}
                <ToggleSwitch
                  bind:checked={store.packing.shrinkToFit}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  labelOn="On"
                  labelOff="Off"
                  size="sm"
                />
              {/snippet}
            </Field>
          {/if}
          {#if packingUsesDomainRetries()}
            <Field
              label="Domain retries"
              description="How many candidate centers to retry when a constrained domain rejects the sampled center."
              labelAs="span"
              headerValue={{ value: store.packing.candidateDomainRetries, decimals: 0 }}
            >
              {#snippet children(control)}
                <Slider
                  bind:value={store.packing.candidateDomainRetries}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  min={1}
                  max={512}
                  step={1}
                  numericInput
                />
              {/snippet}
            </Field>
          {/if}
          <Field
            label="Seeded circles"
            description="Optional fixed anchor circles inserted before the stochastic loop. Invalid anchors are filtered per domain."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.packing.seededCirclesFixture}
                options={packingSeededOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
              />
            {/snippet}
          </Field>
        </div>
      </FieldGroup>

      {#if ['edge', 'corners', 'diagonal', 'ring'].includes(store.packing.candidateSamplerFixture)}
        <FieldGroup
          label="Candidate Shape"
          description="Controls fixture-specific candidate center placement."
          variant="section"
        >
          <div class="field-stack">
            {#if store.packing.candidateSamplerFixture === 'edge'}
              <Field
                label="Edge inset"
                description="Distance from the rectangular bounds edge used by the edge candidate sampler."
                labelAs="span"
                headerValue={{ value: store.packing.edgeInsetRatio, decimals: 2 }}
              >
                {#snippet children(control)}
                  <Slider
                    bind:value={store.packing.edgeInsetRatio}
                    id={control.id}
                    aria-labelledby={control.labelId}
                    aria-describedby={control.describedBy}
                    invalid={control.invalid}
                    min={0}
                    max={0.4}
                    step={0.01}
                    numericInput
                  />
                {/snippet}
              </Field>
            {/if}
            {#if store.packing.candidateSamplerFixture === 'corners'}
              <Field
                label="Corner jitter"
                description="Random corner spread as a fraction of the shorter packing bounds side."
                labelAs="span"
                headerValue={{ value: store.packing.cornerJitterRatio, decimals: 2 }}
              >
                {#snippet children(control)}
                  <Slider
                    bind:value={store.packing.cornerJitterRatio}
                    id={control.id}
                    aria-labelledby={control.labelId}
                    aria-describedby={control.describedBy}
                    invalid={control.invalid}
                    min={0}
                    max={0.5}
                    step={0.01}
                    numericInput
                  />
                {/snippet}
              </Field>
            {/if}
            {#if store.packing.candidateSamplerFixture === 'diagonal'}
              <Field
                label="Band width"
                description="Diagonal candidate band width as a fraction of the shorter packing bounds side."
                labelAs="span"
                headerValue={{ value: store.packing.diagonalBandRatio, decimals: 2 }}
              >
                {#snippet children(control)}
                  <Slider
                    bind:value={store.packing.diagonalBandRatio}
                    id={control.id}
                    aria-labelledby={control.labelId}
                    aria-describedby={control.describedBy}
                    invalid={control.invalid}
                    min={0}
                    max={0.8}
                    step={0.01}
                    numericInput
                  />
                {/snippet}
              </Field>
            {/if}
            {#if store.packing.candidateSamplerFixture === 'ring'}
              <Field
                label="Candidate ring"
                description="Inner and outer radii for annular candidate placement."
                labelAs="span"
                headerValue={{
                  value: `${store.packing.ringInnerRatio.toFixed(2)}-${store.packing.ringOuterRatio.toFixed(2)}`,
                }}
              >
                {#snippet children(control)}
                  <Slider
                    range
                    bind:valueLow={store.packing.ringInnerRatio}
                    bind:valueHigh={store.packing.ringOuterRatio}
                    id={control.id}
                    aria-labelledby={control.labelId}
                    aria-describedby={control.describedBy}
                    invalid={control.invalid}
                    min={0}
                    max={0.5}
                    step={0.01}
                  />
                {/snippet}
              </Field>
            {/if}
          </div>
        </FieldGroup>
      {/if}

      {#if store.packing.seededCirclesFixture !== 'none'}
        <FieldGroup
          label="Seeded Anchors"
          description="Controls fixed circles inserted before stochastic packing starts."
          variant="section"
        >
          <div class="field-stack">
            <Field
              label="Seed radius"
              description="Seeded-circle radius as a fraction of the shorter packing bounds side."
              labelAs="span"
              headerValue={{ value: store.packing.seededRadiusRatio, decimals: 3 }}
            >
              {#snippet children(control)}
                <Slider
                  bind:value={store.packing.seededRadiusRatio}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  min={0.005}
                  max={0.25}
                  step={0.005}
                  numericInput
                />
              {/snippet}
            </Field>
            {#if store.packing.seededCirclesFixture === 'corners'}
              <Field
                label="Corner inset"
                description="Corner anchor inset as a fraction of packing bounds."
                labelAs="span"
                headerValue={{ value: store.packing.seededCornerInset, decimals: 2 }}
              >
                {#snippet children(control)}
                  <Slider
                    bind:value={store.packing.seededCornerInset}
                    id={control.id}
                    aria-labelledby={control.labelId}
                    aria-describedby={control.describedBy}
                    invalid={control.invalid}
                    min={0.02}
                    max={0.48}
                    step={0.01}
                    numericInput
                  />
                {/snippet}
              </Field>
            {/if}
          </div>
        </FieldGroup>
      {/if}

    {/if}

    {#if store.packing.mode === 'siblings'}
      <FieldGroup
        label="Sibling Layout"
        description="Controls deterministic front-chain tangent-circle layout and its enclosing circle."
        variant="section"
      >
        <div class="field-stack">
          <Field
            label="Count"
            description="Number of radii generated for the tangent sibling cluster."
            labelAs="span"
            headerValue={{ value: store.packing.siblingsCount, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.packing.siblingsCount}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={1}
                max={80}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>
          <Field
            label="Sibling radii"
            description="Radius ramp used by the sibling layout, from the largest circle down to the smallest."
            labelAs="span"
            headerValue={{
              value: `${store.packing.siblingsMinRadius.toFixed(0)}-${store.packing.siblingsMaxRadius.toFixed(0)}`,
            }}
          >
            {#snippet children(control)}
              <Slider
                range
                bind:valueLow={store.packing.siblingsMinRadius}
                bind:valueHigh={store.packing.siblingsMaxRadius}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={1}
                max={64}
                step={1}
              />
            {/snippet}
          </Field>
          <ChipSelectorControlGroup chipSize={116}>
            <ChipSelectorControl
              bind:checked={store.packing.siblingsShuffle}
              label="Shuffle radii"
            />
            <ChipSelectorControl
              bind:checked={store.packing.showEnclosingCircle}
              label="Enclosing circle"
            />
          </ChipSelectorControlGroup>
        </div>
      </FieldGroup>
    {/if}

    <FieldGroup label="Rendering" description="Toggles packing scene artifacts." variant="section">
      <ChipSelectorControlGroup chipSize={116}>
        {#if store.packing.mode !== 'siblings'}
          <ChipSelectorControl bind:checked={store.packing.showDomain} label="Domain boundary" />
          <ChipSelectorControl bind:checked={store.packing.showCircles} label="Packed circles" />
          {#if store.packing.seededCirclesFixture !== 'none'}
            <ChipSelectorControl
              bind:checked={store.packing.showSeededCircles}
              label="Seed circles"
            />
          {/if}
          <ChipSelectorControl bind:checked={store.packing.showClearance} label="Clearance rings" />
        {/if}
        <ChipSelectorControl bind:checked={store.packing.showRejectedStats} label="Packing stats" />
      </ChipSelectorControlGroup>
    </FieldGroup>
  {:else if store.scene === 'simulation'}
    <FieldGroup
      label="Simulation"
      description="Explores the simulation module algorithms with deterministic seeds and compact previews."
      variant="section"
    >
      <div class="field-stack">
        <Field
          label="Mode"
          description="Selects the simulation family rendered in the preview."
          labelAs="span"
        >
          {#snippet children(control)}
            <Select
              bind:value={store.simulation.mode}
              options={simulationModeOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              onchange={setSimulationMode}
            />
          {/snippet}
        </Field>
        {#if simulationUsesCount(store.simulation.mode)}
          <Field
            label="Count"
            description="Particle, agent, walker, or sample count used by modes that allocate moving entities."
            labelAs="span"
            headerValue={{ value: store.simulation.count, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.simulation.count}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={1}
                max={3000}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}
        {#if simulationUsesSteps(store.simulation.mode)}
          <Field
            label="Steps"
            description="Deterministic steps applied before a static render or before animated playback starts."
            labelAs="span"
            headerValue={{ value: store.simulation.steps, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.simulation.steps}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={600}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}
        {#if simulationUsesSteps(store.simulation.mode) && store.simulation.mode !== 'cellular' && store.simulation.mode !== 'elementaryCa' && store.simulation.mode !== 'dla' && store.simulation.mode !== 'reactionDiffusion' && store.simulation.mode !== 'spaceColonization'}
          <Field
            label="Time step"
            description="Delta time passed into each simulation step."
            labelAs="span"
            headerValue={{ value: store.simulation.dt, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.simulation.dt}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.05}
                max={4}
                step={0.05}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}
        {#if simulationUsesBoundary(store.simulation.mode)}
          <Field
            label="Boundary"
            description="Policy applied when moving particles or agents leave the preview bounds."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.simulation.boundaryMode}
                options={simulationBoundaryOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
              />
            {/snippet}
          </Field>
        {/if}
      </div>
    </FieldGroup>

    {#if simulationUsesParticleSettings(store.simulation.mode)}
      <FieldGroup
        label="Particle System"
        description="Controls initial placement, integration, and force composition for particle previews."
        variant="section"
      >
        <div class="field-stack">
          <Field label="Emitter" description="Initial particle placement pattern." labelAs="span">
            {#snippet children(control)}
              <Select
                bind:value={store.simulation.particle.emitterMode}
                options={simulationEmitterOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
              />
            {/snippet}
          </Field>
          <Field label="Integration" description="Particle integration method." labelAs="span">
            {#snippet children(control)}
              <Select
                bind:value={store.simulation.integrationMethod}
                options={simulationIntegrationOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
              />
            {/snippet}
          </Field>
          <Field
            label="Initial speed"
            description="Random speed range assigned to particles at creation."
            labelAs="span"
            headerValue={{
              value: `${store.simulation.particle.initialSpeedMin.toFixed(1)}-${store.simulation.particle.initialSpeedMax.toFixed(1)}`,
            }}
          >
            {#snippet children(control)}
              <Slider
                range
                bind:valueLow={store.simulation.particle.initialSpeedMin}
                bind:valueHigh={store.simulation.particle.initialSpeedMax}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={8}
                step={0.1}
              />
            {/snippet}
          </Field>
          <Field
            label="Particle radius"
            description="Random rendered particle radius range."
            labelAs="span"
            headerValue={{
              value: `${store.simulation.particle.radiusMin.toFixed(1)}-${store.simulation.particle.radiusMax.toFixed(1)}`,
            }}
          >
            {#snippet children(control)}
              <Slider
                range
                bind:valueLow={store.simulation.particle.radiusMin}
                bind:valueHigh={store.simulation.particle.radiusMax}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.25}
                max={10}
                step={0.25}
              />
            {/snippet}
          </Field>
          <Field
            label="Damping"
            description="Velocity damping applied each particle step."
            labelAs="span"
            headerValue={{ value: store.simulation.damping, decimals: 3 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.simulation.damping}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.85}
                max={1}
                step={0.001}
                numericInput
              />
            {/snippet}
          </Field>
          <Field
            label="Max speed"
            description="Velocity cap applied during particle integration."
            labelAs="span"
            headerValue={{ value: store.simulation.maxSpeed, decimals: 1 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.simulation.maxSpeed}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.5}
                max={16}
                step={0.1}
                numericInput
              />
            {/snippet}
          </Field>
          <Field
            label="Force"
            description="Force field applied to each particle step."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.simulation.particle.forceMode}
                options={simulationParticleForceOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
              />
            {/snippet}
          </Field>
          <Field
            label="Force strength"
            description="Magnitude of the selected particle force."
            labelAs="span"
            headerValue={{ value: store.simulation.particle.forceStrength, decimals: 3 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.simulation.particle.forceStrength}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={-0.2}
                max={0.2}
                step={0.001}
                numericInput
              />
            {/snippet}
          </Field>
          {#if simulationForceUsesFalloff(store.simulation.particle.forceMode)}
            <Field
              label="Falloff"
              description="Distance attenuation for center-based forces."
              labelAs="span"
            >
              {#snippet children(control)}
                <Select
                  bind:value={store.simulation.particle.falloff}
                  options={simulationFalloffOptions}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                />
              {/snippet}
            </Field>
          {/if}
          {#if store.simulation.particle.forceMode === 'field' || store.simulation.mode === 'field'}
            <Field
              label="Field frequency"
              description="Spatial frequency of the trigonometric vector-field force."
              labelAs="span"
              headerValue={{ value: store.simulation.particle.fieldFrequency, decimals: 3 }}
            >
              {#snippet children(control)}
                <Slider
                  bind:value={store.simulation.particle.fieldFrequency}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  min={0.002}
                  max={0.08}
                  step={0.001}
                  numericInput
                />
              {/snippet}
            </Field>
          {/if}
        </div>
      </FieldGroup>
    {/if}

    {#if store.simulation.mode === 'boids'}
      <FieldGroup
        label="Boids"
        description="Controls flocking neighborhood, weights, and speed limits."
        variant="section"
      >
        <div class="field-stack">
          <Field
            label="Perception"
            labelAs="span"
            headerValue={{ value: store.simulation.boids.perceptionRadius, decimals: 0 }}
          >
            {#snippet children(control)}<Slider
                bind:value={store.simulation.boids.perceptionRadius}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={4}
                max={160}
                step={1}
                numericInput
              />{/snippet}
          </Field>
          <Field
            label="Separation radius"
            labelAs="span"
            headerValue={{ value: store.simulation.boids.separationRadius, decimals: 0 }}
          >
            {#snippet children(control)}<Slider
                bind:value={store.simulation.boids.separationRadius}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={2}
                max={80}
                step={1}
                numericInput
              />{/snippet}
          </Field>
          <Field
            label="Separation"
            labelAs="span"
            headerValue={{ value: store.simulation.boids.separationWeight, decimals: 3 }}
          >
            {#snippet children(control)}<Slider
                bind:value={store.simulation.boids.separationWeight}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.001}
                numericInput
              />{/snippet}
          </Field>
          <Field
            label="Alignment"
            labelAs="span"
            headerValue={{ value: store.simulation.boids.alignmentWeight, decimals: 3 }}
          >
            {#snippet children(control)}<Slider
                bind:value={store.simulation.boids.alignmentWeight}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={0.5}
                step={0.001}
                numericInput
              />{/snippet}
          </Field>
          <Field
            label="Cohesion"
            labelAs="span"
            headerValue={{ value: store.simulation.boids.cohesionWeight, decimals: 3 }}
          >
            {#snippet children(control)}<Slider
                bind:value={store.simulation.boids.cohesionWeight}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={0.2}
                step={0.001}
                numericInput
              />{/snippet}
          </Field>
          <Field
            label="Target pull"
            labelAs="span"
            headerValue={{ value: store.simulation.boids.targetWeight, decimals: 4 }}
          >
            {#snippet children(control)}<Slider
                bind:value={store.simulation.boids.targetWeight}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={0.01}
                step={0.0001}
                numericInput
              />{/snippet}
          </Field>
          <Field
            label="Max speed"
            labelAs="span"
            headerValue={{ value: store.simulation.boids.maxSpeed, decimals: 1 }}
          >
            {#snippet children(control)}<Slider
                bind:value={store.simulation.boids.maxSpeed}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.5}
                max={12}
                step={0.1}
                numericInput
              />{/snippet}
          </Field>
          <Field
            label="Max force"
            labelAs="span"
            headerValue={{ value: store.simulation.boids.maxForce, decimals: 3 }}
          >
            {#snippet children(control)}<Slider
                bind:value={store.simulation.boids.maxForce}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.01}
                max={1}
                step={0.01}
                numericInput
              />{/snippet}
          </Field>
          <Field label="Match species" labelAs="span">
            {#snippet children(control)}<ToggleSwitch
                bind:checked={store.simulation.boids.matchSpecies}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                labelOn="On"
                labelOff="Off"
                size="sm"
              />{/snippet}
          </Field>
        </div>
      </FieldGroup>
    {/if}

    {#if store.simulation.mode === 'particleLife'}
      <FieldGroup
        label="Particle Life"
        description="Controls random species interaction rules and neighbor radii."
        variant="section"
      >
        <div class="field-stack">
          <Field
            label="Species"
            labelAs="span"
            headerValue={{ value: store.simulation.particleLife.speciesCount, decimals: 0 }}
          >
            {#snippet children(control)}<Slider
                bind:value={store.simulation.particleLife.speciesCount}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={1}
                max={8}
                step={1}
                numericInput
              />{/snippet}
          </Field>
          <Field
            label="Force range"
            labelAs="span"
            headerValue={{
              value: `${store.simulation.particleLife.forceMin.toFixed(2)}-${store.simulation.particleLife.forceMax.toFixed(2)}`,
            }}
          >
            {#snippet children(control)}<Slider
                range
                bind:valueLow={store.simulation.particleLife.forceMin}
                bind:valueHigh={store.simulation.particleLife.forceMax}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={-0.3}
                max={0.3}
                step={0.01}
              />{/snippet}
          </Field>
          <Field
            label="Radius range"
            labelAs="span"
            headerValue={{
              value: `${store.simulation.particleLife.radiusMin.toFixed(0)}-${store.simulation.particleLife.radiusMax.toFixed(0)}`,
            }}
          >
            {#snippet children(control)}<Slider
                range
                bind:valueLow={store.simulation.particleLife.radiusMin}
                bind:valueHigh={store.simulation.particleLife.radiusMax}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={4}
                max={140}
                step={1}
              />{/snippet}
          </Field>
          <Field
            label="Friction"
            labelAs="span"
            headerValue={{ value: store.simulation.particleLife.friction, decimals: 3 }}
          >
            {#snippet children(control)}<Slider
                bind:value={store.simulation.particleLife.friction}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.5}
                max={0.999}
                step={0.001}
                numericInput
              />{/snippet}
          </Field>
          <Field
            label="Max speed"
            labelAs="span"
            headerValue={{ value: store.simulation.particleLife.maxSpeed, decimals: 1 }}
          >
            {#snippet children(control)}<Slider
                bind:value={store.simulation.particleLife.maxSpeed}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.5}
                max={16}
                step={0.1}
                numericInput
              />{/snippet}
          </Field>
        </div>
      </FieldGroup>
    {/if}

    {#if store.simulation.mode === 'cellular'}
      <FieldGroup
        label="Cellular Automata"
        description="Controls the life-like cellular automaton rule and grid."
        variant="section"
      >
        <div class="field-stack">
          <Field
            label="Grid columns"
            labelAs="span"
            headerValue={{ value: store.simulation.cellular.columns, decimals: 0 }}
          >
            {#snippet children(control)}<Slider
                bind:value={store.simulation.cellular.columns}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={8}
                max={192}
                step={1}
                numericInput
              />{/snippet}
          </Field>
          <Field
            label="Grid rows"
            labelAs="span"
            headerValue={{ value: store.simulation.cellular.rows, decimals: 0 }}
          >
            {#snippet children(control)}<Slider
                bind:value={store.simulation.cellular.rows}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={8}
                max={192}
                step={1}
                numericInput
              />{/snippet}
          </Field>
          <Field
            label="Initial fill"
            labelAs="span"
            headerValue={{ value: store.simulation.cellular.fill, decimals: 2 }}
          >
            {#snippet children(control)}<Slider
                bind:value={store.simulation.cellular.fill}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />{/snippet}
          </Field>
          <Field label="Neighborhood" labelAs="span">
            {#snippet children(control)}<Select
                bind:value={store.simulation.cellular.neighborhood}
                options={simulationCellularNeighborhoodOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
              />{/snippet}
          </Field>
          <Field label="Boundary" labelAs="span">
            {#snippet children(control)}<Select
                bind:value={store.simulation.cellular.boundary}
                options={simulationCellularBoundaryOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
              />{/snippet}
          </Field>
          <Field
            label="Birth counts"
            description="Comma-separated neighbor counts that create a live cell. Conway uses 3."
          >
            {#snippet children(control)}<textarea
                class="formula"
                bind:value={store.simulation.cellular.birth}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                rows="1"
              ></textarea>{/snippet}
          </Field>
          <Field
            label="Survive counts"
            description="Comma-separated neighbor counts that keep a live cell alive. Conway uses 2,3."
          >
            {#snippet children(control)}<textarea
                class="formula"
                bind:value={store.simulation.cellular.survive}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                rows="1"
              ></textarea>{/snippet}
          </Field>
        </div>
      </FieldGroup>
    {/if}

    {#if store.simulation.mode === 'elementaryCa'}
      <FieldGroup
        label="Elementary CA"
        description="Controls one-dimensional Wolfram-rule evolution."
        variant="section"
      >
        <div class="field-stack">
          <Field
            label="Columns"
            labelAs="span"
            headerValue={{ value: store.simulation.elementaryCa.columns, decimals: 0 }}
          >
            {#snippet children(control)}<Slider
                bind:value={store.simulation.elementaryCa.columns}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={16}
                max={256}
                step={1}
                numericInput
              />{/snippet}
          </Field>
          <Field
            label="Rule"
            labelAs="span"
            headerValue={{ value: store.simulation.elementaryCa.rule, decimals: 0 }}
          >
            {#snippet children(control)}<Slider
                bind:value={store.simulation.elementaryCa.rule}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={255}
                step={1}
                numericInput
              />{/snippet}
          </Field>
          <Field
            label="Seed probability"
            description="Use 0 for a single centered seed; higher values randomize the first row."
            labelAs="span"
            headerValue={{ value: store.simulation.elementaryCa.seedProbability, decimals: 2 }}
          >
            {#snippet children(control)}<Slider
                bind:value={store.simulation.elementaryCa.seedProbability}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />{/snippet}
          </Field>
          <Field label="Boundary" labelAs="span">
            {#snippet children(control)}<Select
                bind:value={store.simulation.elementaryCa.boundary}
                options={simulationElementaryBoundaryOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
              />{/snippet}
          </Field>
        </div>
      </FieldGroup>
    {/if}

    {#if store.simulation.mode === 'dla'}
      <FieldGroup
        label="DLA"
        description="Controls walker spawning, movement, and sticking for diffusion-limited aggregation."
        variant="section"
      >
        <div class="field-stack">
          <Field
            label="Grid columns"
            labelAs="span"
            headerValue={{ value: store.simulation.dla.columns, decimals: 0 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.dla.columns}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={16}
                max={192}
                step={1}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Grid rows"
            labelAs="span"
            headerValue={{ value: store.simulation.dla.rows, decimals: 0 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.dla.rows}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={16}
                max={192}
                step={1}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Walker factor"
            description="Initial walker capacity as a multiplier of Count."
            labelAs="span"
            headerValue={{ value: store.simulation.dla.walkerFactor, decimals: 2 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.dla.walkerFactor}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.05}
                max={4}
                step={0.05}
                numericInput
              />{/snippet}</Field
          >
          <Field label="Spawn mode" labelAs="span"
            >{#snippet children(control)}<Select
                bind:value={store.simulation.dla.spawnMode}
                options={simulationDlaSpawnOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
              />{/snippet}</Field
          >
          <Field label="Neighborhood" labelAs="span"
            >{#snippet children(control)}<Select
                bind:value={store.simulation.dla.neighborhood}
                options={simulationDlaNeighborhoodOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
              />{/snippet}</Field
          >
          <Field
            label="Walker steps"
            labelAs="span"
            headerValue={{ value: store.simulation.dla.walkerStepsPerFrame, decimals: 0 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.dla.walkerStepsPerFrame}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={1}
                max={128}
                step={1}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Launch radius"
            labelAs="span"
            headerValue={{ value: store.simulation.dla.launchRadius, decimals: 0 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.dla.launchRadius}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={2}
                max={120}
                step={1}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Kill radius"
            labelAs="span"
            headerValue={{ value: store.simulation.dla.killRadius, decimals: 0 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.dla.killRadius}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={2}
                max={180}
                step={1}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Stick probability"
            labelAs="span"
            headerValue={{ value: store.simulation.dla.stickProbability, decimals: 2 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.dla.stickProbability}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Spawn count"
            labelAs="span"
            headerValue={{ value: store.simulation.dla.spawnCount, decimals: 0 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.dla.spawnCount}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={64}
                step={1}
                numericInput
              />{/snippet}</Field
          >
        </div>
      </FieldGroup>
    {/if}

    {#if store.simulation.mode === 'reactionDiffusion'}
      <FieldGroup
        label="Reaction Diffusion"
        description="Controls Gray-Scott grid, preset parameters, seed patch, and rendered scalar."
        variant="section"
      >
        <div class="field-stack">
          <Field label="Preset" labelAs="span"
            >{#snippet children(control)}<Select
                bind:value={store.simulation.reactionDiffusion.preset}
                options={simulationGrayScottPresetOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
              />{/snippet}</Field
          >
          <Field label="Scalar" labelAs="span"
            >{#snippet children(control)}<Select
                bind:value={store.simulation.reactionDiffusion.scalarMode}
                options={simulationGrayScottScalarOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
              />{/snippet}</Field
          >
          <Field
            label="Grid columns"
            labelAs="span"
            headerValue={{ value: store.simulation.reactionDiffusion.columns, decimals: 0 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.reactionDiffusion.columns}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={16}
                max={192}
                step={1}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Grid rows"
            labelAs="span"
            headerValue={{ value: store.simulation.reactionDiffusion.rows, decimals: 0 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.reactionDiffusion.rows}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={16}
                max={192}
                step={1}
                numericInput
              />{/snippet}</Field
          >
          {#if store.simulation.reactionDiffusion.preset === 'custom'}
            <Field
              label="Diffusion A"
              labelAs="span"
              headerValue={{ value: store.simulation.reactionDiffusion.diffusionA, decimals: 2 }}
              >{#snippet children(control)}<Slider
                  bind:value={store.simulation.reactionDiffusion.diffusionA}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  min={0}
                  max={2}
                  step={0.01}
                  numericInput
                />{/snippet}</Field
            >
            <Field
              label="Diffusion B"
              labelAs="span"
              headerValue={{ value: store.simulation.reactionDiffusion.diffusionB, decimals: 2 }}
              >{#snippet children(control)}<Slider
                  bind:value={store.simulation.reactionDiffusion.diffusionB}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  min={0}
                  max={2}
                  step={0.01}
                  numericInput
                />{/snippet}</Field
            >
            <Field
              label="Feed"
              labelAs="span"
              headerValue={{ value: store.simulation.reactionDiffusion.feed, decimals: 4 }}
              >{#snippet children(control)}<Slider
                  bind:value={store.simulation.reactionDiffusion.feed}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  min={0.01}
                  max={0.12}
                  step={0.0005}
                  numericInput
                />{/snippet}</Field
            >
            <Field
              label="Kill"
              labelAs="span"
              headerValue={{ value: store.simulation.reactionDiffusion.kill, decimals: 4 }}
              >{#snippet children(control)}<Slider
                  bind:value={store.simulation.reactionDiffusion.kill}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  min={0.03}
                  max={0.09}
                  step={0.0005}
                  numericInput
                />{/snippet}</Field
            >
          {/if}
          <Field
            label="Seed size"
            labelAs="span"
            headerValue={{ value: store.simulation.reactionDiffusion.seedSize, decimals: 0 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.reactionDiffusion.seedSize}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={1}
                max={64}
                step={1}
                numericInput
              />{/snippet}</Field
          >
        </div>
      </FieldGroup>
    {/if}

    {#if store.simulation.mode === 'attractors'}
      <FieldGroup
        label="Attractor"
        description="Controls chaotic map kind, coefficients, burn-in, and sampling density."
        variant="section"
      >
        <div class="field-stack">
          <Field label="Kind" labelAs="span"
            >{#snippet children(control)}<Select
                bind:value={store.simulation.attractors.kind}
                options={simulationAttractorOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
              />{/snippet}</Field
          >
          <Field
            label="A / U"
            labelAs="span"
            headerValue={{ value: store.simulation.attractors.a, decimals: 2 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.attractors.a}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={-4}
                max={4}
                step={0.01}
                numericInput
              />{/snippet}</Field
          >
          {#if store.simulation.attractors.kind !== 'ikeda'}
            <Field
              label="B"
              labelAs="span"
              headerValue={{ value: store.simulation.attractors.b, decimals: 2 }}
              >{#snippet children(control)}<Slider
                  bind:value={store.simulation.attractors.b}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  min={-4}
                  max={4}
                  step={0.01}
                  numericInput
                />{/snippet}</Field
            >
          {/if}
          {#if !['bedhead', 'gumowskiMira', 'ikeda'].includes(store.simulation.attractors.kind)}
            <Field
              label="C"
              labelAs="span"
              headerValue={{ value: store.simulation.attractors.c, decimals: 2 }}
              >{#snippet children(control)}<Slider
                  bind:value={store.simulation.attractors.c}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  min={-4}
                  max={4}
                  step={0.01}
                  numericInput
                />{/snippet}</Field
            >
          {/if}
          {#if !['hopalong', 'bedhead', 'gumowskiMira', 'ikeda'].includes(store.simulation.attractors.kind)}
            <Field
              label="D"
              labelAs="span"
              headerValue={{ value: store.simulation.attractors.d, decimals: 2 }}
              >{#snippet children(control)}<Slider
                  bind:value={store.simulation.attractors.d}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  min={-4}
                  max={4}
                  step={0.01}
                  numericInput
                />{/snippet}</Field
            >
          {/if}
          <Field
            label="Burn-in"
            labelAs="span"
            headerValue={{ value: store.simulation.attractors.burnIn, decimals: 0 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.attractors.burnIn}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={5000}
                step={10}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Sample multiplier"
            labelAs="span"
            headerValue={{ value: store.simulation.attractors.sampleMultiplier, decimals: 0 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.attractors.sampleMultiplier}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={1}
                max={64}
                step={1}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Scale"
            description="Fraction of preview size used to scale attractor coordinates."
            labelAs="span"
            headerValue={{ value: store.simulation.attractors.scale, decimals: 2 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.attractors.scale}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.01}
                max={1}
                step={0.01}
                numericInput
              />{/snippet}</Field
          >
        </div>
      </FieldGroup>
    {/if}

    {#if store.simulation.mode === 'physarum'}
      <FieldGroup
        label="Physarum"
        description="Controls sensor steering, trail deposition, decay, and diffusion."
        variant="section"
      >
        <div class="field-stack">
          <Field
            label="Grid columns"
            labelAs="span"
            headerValue={{ value: store.simulation.physarum.gridColumns, decimals: 0 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.physarum.gridColumns}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={16}
                max={192}
                step={1}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Grid rows"
            labelAs="span"
            headerValue={{ value: store.simulation.physarum.gridRows, decimals: 0 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.physarum.gridRows}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={16}
                max={192}
                step={1}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Sensor distance"
            labelAs="span"
            headerValue={{ value: store.simulation.physarum.sensorDistance, decimals: 1 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.physarum.sensorDistance}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={1}
                max={40}
                step={0.5}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Sensor angle"
            labelAs="span"
            headerValue={{ value: store.simulation.physarum.sensorAngle, decimals: 2 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.physarum.sensorAngle}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.1}
                max={3.14}
                step={0.01}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Turn speed"
            labelAs="span"
            headerValue={{ value: store.simulation.physarum.turnSpeed, decimals: 2 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.physarum.turnSpeed}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.01}
                max={3}
                step={0.01}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Move speed"
            labelAs="span"
            headerValue={{ value: store.simulation.physarum.moveSpeed, decimals: 1 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.physarum.moveSpeed}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.1}
                max={12}
                step={0.1}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Deposit"
            labelAs="span"
            headerValue={{ value: store.simulation.physarum.depositAmount, decimals: 2 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.physarum.depositAmount}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={5}
                step={0.05}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Decay"
            labelAs="span"
            headerValue={{ value: store.simulation.physarum.decayRate, decimals: 3 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.physarum.decayRate}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={0.2}
                step={0.001}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Diffuse radius"
            labelAs="span"
            headerValue={{ value: store.simulation.physarum.diffuseRadius, decimals: 0 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.physarum.diffuseRadius}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={8}
                step={1}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Diffuse weight"
            labelAs="span"
            headerValue={{ value: store.simulation.physarum.diffuseWeight, decimals: 2 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.physarum.diffuseWeight}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />{/snippet}</Field
          >
        </div>
      </FieldGroup>
    {/if}

    {#if store.simulation.mode === 'constraints'}
      <FieldGroup
        label="Constraints"
        description="Controls positional distance-constraint chain generation and solver iterations."
        variant="section"
      >
        <div class="field-stack">
          <Field
            label="Nodes"
            labelAs="span"
            headerValue={{ value: store.simulation.constraints.nodeCount, decimals: 0 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.constraints.nodeCount}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={2}
                max={64}
                step={1}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Rest length"
            labelAs="span"
            headerValue={{ value: store.simulation.constraints.restLengthRatio, decimals: 2 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.constraints.restLengthRatio}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.01}
                max={0.3}
                step={0.01}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Stiffness"
            labelAs="span"
            headerValue={{ value: store.simulation.constraints.stiffness, decimals: 2 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.constraints.stiffness}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Iterations"
            labelAs="span"
            headerValue={{ value: store.simulation.constraints.iterations, decimals: 0 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.constraints.iterations}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={1}
                max={128}
                step={1}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Wave amplitude"
            labelAs="span"
            headerValue={{ value: store.simulation.constraints.waveAmplitude, decimals: 2 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.constraints.waveAmplitude}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={-0.4}
                max={0.4}
                step={0.01}
                numericInput
              />{/snippet}</Field
          >
        </div>
      </FieldGroup>
    {/if}

    {#if store.simulation.mode === 'differentialGrowth'}
      <FieldGroup
        label="Differential Growth"
        description="Controls closed-chain repulsion, subdivision, and constraint relaxation."
        variant="section"
      >
        <div class="field-stack">
          <Field
            label="Initial shape"
            description="Starting curve fixture. Asymmetric fixtures make differential growth visible."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.simulation.differentialGrowth.fixture}
                options={simulationDifferentialGrowthFixtureOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setDifferentialGrowthFixture}
              />
            {/snippet}
          </Field>
          <Field
            label="Initial nodes"
            description="Number of points in the starting curve before subdivision begins."
            labelAs="span"
            headerValue={{ value: store.simulation.differentialGrowth.initialNodes, decimals: 0 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.differentialGrowth.initialNodes}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={3}
                max={128}
                step={1}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Node capacity"
            description="Maximum number of curve nodes allowed after subdivision."
            labelAs="span"
            headerValue={{ value: store.simulation.differentialGrowth.nodeCapacity, decimals: 0 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.differentialGrowth.nodeCapacity}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={16}
                max={3000}
                step={1}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Initial radius"
            description="Starting fixture scale as a fraction of the shorter preview dimension."
            labelAs="span"
            headerValue={{
              value: store.simulation.differentialGrowth.initialRadiusRatio,
              decimals: 2,
            }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.differentialGrowth.initialRadiusRatio}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.04}
                max={0.45}
                step={0.01}
                numericInput
              />{/snippet}</Field
          >
          {#if store.simulation.differentialGrowth.fixture === 'ellipse'}
            <Field
              label="Aspect"
              description="Horizontal stretch applied to the ellipse fixture."
              labelAs="span"
              headerValue={{
                value: store.simulation.differentialGrowth.aspectRatio,
                decimals: 2,
              }}
              >{#snippet children(control)}<Slider
                  bind:value={store.simulation.differentialGrowth.aspectRatio}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  min={0.25}
                  max={3}
                  step={0.01}
                  numericInput
                />{/snippet}</Field
            >
          {/if}
          {#if store.simulation.differentialGrowth.fixture === 'noisyLoop' || store.simulation.differentialGrowth.fixture === 'star'}
            <Field
              label="Lobes"
              description="Radial wave count used by noisy loop and star fixtures."
              labelAs="span"
              headerValue={{
                value: store.simulation.differentialGrowth.waveFrequency,
                decimals: 0,
              }}
              >{#snippet children(control)}<Slider
                  bind:value={store.simulation.differentialGrowth.waveFrequency}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  min={2}
                  max={12}
                  step={1}
                  numericInput
                />{/snippet}</Field
            >
          {/if}
          <Field
            label="Seed roughness"
            description="Seeded perturbation applied to the starting curve. Higher values break symmetry."
            labelAs="span"
            headerValue={{
              value: store.simulation.differentialGrowth.jitter,
              decimals: 2,
            }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.differentialGrowth.jitter}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={0.75}
                step={0.01}
                numericInput
              />{/snippet}</Field
          >
          <Field label="Closed" labelAs="span"
            >{#snippet children(control)}<ToggleSwitch
                bind:checked={store.simulation.differentialGrowth.closed}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                labelOn="On"
                labelOff="Off"
                size="sm"
              />{/snippet}</Field
          >
          <Field
            label="Repulsion radius"
            labelAs="span"
            headerValue={{
              value: store.simulation.differentialGrowth.repulsionRadius,
              decimals: 0,
            }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.differentialGrowth.repulsionRadius}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={2}
                max={120}
                step={1}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Repulsion"
            labelAs="span"
            headerValue={{
              value: store.simulation.differentialGrowth.repulsionStrength,
              decimals: 2,
            }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.differentialGrowth.repulsionStrength}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={2}
                step={0.01}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Max edge"
            labelAs="span"
            headerValue={{ value: store.simulation.differentialGrowth.maxEdgeLength, decimals: 0 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.differentialGrowth.maxEdgeLength}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={2}
                max={100}
                step={1}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Min edge"
            labelAs="span"
            headerValue={{ value: store.simulation.differentialGrowth.minEdgeLength, decimals: 0 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.differentialGrowth.minEdgeLength}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={1}
                max={60}
                step={1}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Constraint iterations"
            labelAs="span"
            headerValue={{
              value: store.simulation.differentialGrowth.constraintIterations,
              decimals: 0,
            }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.differentialGrowth.constraintIterations}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={1}
                max={64}
                step={1}
                numericInput
              />{/snippet}</Field
          >
        </div>
      </FieldGroup>
    {/if}

    {#if store.simulation.mode === 'spaceColonization'}
      <FieldGroup
        label="Space Colonization"
        description="Controls attractor cloud, growth radii, branch length, and per-step growth cap."
        variant="section"
      >
        <div class="field-stack">
          <Field
            label="Node capacity"
            labelAs="span"
            headerValue={{ value: store.simulation.spaceColonization.nodeCapacity, decimals: 0 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.spaceColonization.nodeCapacity}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={2}
                max={5000}
                step={1}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Attractors"
            labelAs="span"
            headerValue={{ value: store.simulation.spaceColonization.attractorCount, decimals: 0 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.spaceColonization.attractorCount}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={1}
                max={5000}
                step={1}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Perception"
            labelAs="span"
            headerValue={{
              value: store.simulation.spaceColonization.perceptionRadius,
              decimals: 0,
            }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.spaceColonization.perceptionRadius}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={2}
                max={200}
                step={1}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Kill distance"
            labelAs="span"
            headerValue={{ value: store.simulation.spaceColonization.killDistance, decimals: 0 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.spaceColonization.killDistance}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={1}
                max={80}
                step={1}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Step length"
            labelAs="span"
            headerValue={{ value: store.simulation.spaceColonization.stepLength, decimals: 1 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.spaceColonization.stepLength}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.5}
                max={40}
                step={0.5}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Angle limit"
            labelAs="span"
            headerValue={{
              value: store.simulation.spaceColonization.branchAngleLimit,
              decimals: 2,
            }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.spaceColonization.branchAngleLimit}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={3.14}
                step={0.01}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Max growth"
            labelAs="span"
            headerValue={{ value: store.simulation.spaceColonization.maxGrowth, decimals: 0 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.spaceColonization.maxGrowth}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={1}
                max={512}
                step={1}
                numericInput
              />{/snippet}</Field
          >
          <Field
            label="Root X"
            description="Horizontal root position as a fraction of the preview width."
            labelAs="span"
            headerValue={{ value: store.simulation.spaceColonization.rootX, decimals: 2 }}
            >{#snippet children(control)}<Slider
                bind:value={store.simulation.spaceColonization.rootX}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />{/snippet}</Field
          >
        </div>
      </FieldGroup>
    {/if}

    <FieldGroup
      label="Rendering"
      description="Toggles rendered simulation artifacts."
      variant="section"
    >
      <ChipSelectorControlGroup chipSize={104}>
        {#if simulationHasPoints(store.simulation.mode)}
          <ChipSelectorControl bind:checked={store.simulation.showPoints} label="Entities" />
        {/if}
        {#if simulationHasSegments(store.simulation.mode)}
          <ChipSelectorControl bind:checked={store.simulation.showSegments} label="Connections" />
        {/if}
        {#if simulationHasGrid(store.simulation.mode)}
          <ChipSelectorControl bind:checked={store.simulation.showGrid} label="Scalar grid" />
        {/if}
        <ChipSelectorControl bind:checked={store.simulation.showStats} label="Run stats" />
      </ChipSelectorControlGroup>
    </FieldGroup>
  {:else if store.scene === 'layout'}
    <FieldGroup
      label="Layout / Grid"
      description="Chooses the layout module feature family and grid frame used by all previews."
      variant="section"
    >
      <div class="field-stack">
        <Field
          label="Mode"
          description="Chooses the layout feature family to preview."
          labelAs="span"
        >
          {#snippet children(control)}
            <Select
              bind:value={store.layout.mode}
              options={layoutModeOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              onchange={setLayoutMode}
            />
          {/snippet}
        </Field>

        <Field
          label="Frame mode"
          description="Chooses whether the grid stretches to a fixed cell count or derives cells from a fixed cell size."
          labelAs="span"
        >
          {#snippet children(control)}
            <Select
              bind:value={store.layout.frameMode}
              options={layoutFrameModeOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              onchange={setLayoutFrameMode}
            />
          {/snippet}
        </Field>

        {#if store.layout.frameMode === 'stretchToCellCount'}
          <Field
            label="Columns"
            description="Grid column count for stretchToCellCount frames."
            labelAs="span"
            headerValue={{ value: store.layout.columns, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.layout.columns}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={2}
                max={48}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Rows"
            description="Grid row count for stretchToCellCount frames."
            labelAs="span"
            headerValue={{ value: store.layout.rows, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.layout.rows}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={2}
                max={36}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.layout.frameMode === 'fitByCellSize'}
          <Field
            label="Cell size"
            description="Target cell size used to fit an integer grid into the scene bounds."
            labelAs="span"
            headerValue={{ value: store.layout.cellSize, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.layout.cellSize}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={8}
                max={120}
                step={2}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        <Field
          label="Origin col"
          description="Grid coordinate assigned to the frame's left edge; negative values preview bleed origins."
          labelAs="span"
          headerValue={{ value: store.layout.originCol, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.layout.originCol}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={-12}
              max={12}
              step={1}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Origin row"
          description="Grid coordinate assigned to the frame's top edge; useful for negative-origin occupancy cases."
          labelAs="span"
          headerValue={{ value: store.layout.originRow, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.layout.originRow}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={-12}
              max={12}
              step={1}
              numericInput
            />
          {/snippet}
        </Field>
      </div>
    </FieldGroup>

    {#if store.layout.mode === 'subdivision'}
      <FieldGroup
        label="Subdivision"
        description="Controls recursive binary subdivision of the grid."
        variant="section"
      >
        <div class="field-stack">
          <Field
            label="Split policy"
            description="Selects how each recursive split chooses horizontal vs vertical orientation."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.layout.splitPolicy}
                options={layoutSplitPolicyOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setLayoutSplitPolicy}
              />
            {/snippet}
          </Field>

          <Field
            label="Depth"
            description="Maximum recursion depth; each successful split creates two child nodes."
            labelAs="span"
            headerValue={{ value: store.layout.subdivisionDepth, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.layout.subdivisionDepth}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={7}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Split ratio"
            description="Target ratio for the split position before integer-cell rounding and min-size clamping."
            labelAs="span"
            headerValue={{ value: store.layout.splitRatio, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.layout.splitRatio}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.15}
                max={0.85}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Min columns"
            description="Minimum leaf width in grid columns."
            labelAs="span"
            headerValue={{ value: store.layout.minColumns, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.layout.minColumns}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={1}
                max={10}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Min rows"
            description="Minimum leaf height in grid rows."
            labelAs="span"
            headerValue={{ value: store.layout.minRows, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.layout.minRows}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={1}
                max={10}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>
        </div>
      </FieldGroup>
    {/if}

    {#if store.layout.mode === 'strip' || store.layout.mode === 'outlines'}
      <FieldGroup
        label="Strips & Endcaps"
        description="Ordered strip rectangles, optional merge/skip, and outline endcap processing."
        variant="section"
      >
        <div class="field-stack">
          <Field
            label="Orientation"
            description="Chooses whether strip rects are arranged left-to-right or top-to-bottom."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.layout.stripOrientation}
                options={layoutOrientationOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setLayoutOrientation}
              />
            {/snippet}
          </Field>

          <Field
            label="Strip count"
            description="Number of equal rects produced by stripRects before optional strip operations."
            labelAs="span"
            headerValue={{ value: store.layout.stripCount, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.layout.stripCount}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={1}
                max={32}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>

          {#if store.layout.mode === 'strip'}
            <Field
              label="Merge start"
              description="First strip index included in the merge run."
              labelAs="span"
              headerValue={{ value: store.layout.mergeStart, decimals: 0 }}
            >
              {#snippet children(control)}
                <Slider
                  bind:value={store.layout.mergeStart}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  min={0}
                  max={Math.max(0, store.layout.stripCount - 1)}
                  step={1}
                  numericInput
                />
              {/snippet}
            </Field>

            <Field
              label="Merge count"
              description="Number of adjacent strips to merge."
              labelAs="span"
              headerValue={{ value: store.layout.mergeCount, decimals: 0 }}
            >
              {#snippet children(control)}
                <Slider
                  bind:value={store.layout.mergeCount}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  min={1}
                  max={store.layout.stripCount}
                  step={1}
                  numericInput
                />
              {/snippet}
            </Field>

            <Field
              label="Skip every"
              description="Drops every Nth strip before adjacency and outline derivation; zero disables skipping."
              labelAs="span"
              headerValue={{ value: store.layout.skipEvery, decimals: 0 }}
            >
              {#snippet children(control)}
                <Slider
                  bind:value={store.layout.skipEvery}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  min={0}
                  max={8}
                  step={1}
                  numericInput
                />
              {/snippet}
            </Field>
          {/if}

          {#if store.layout.mode === 'outlines'}
            <Field
              label="Endcap size"
              description="Size of each generated endcap in grid cells."
              labelAs="span"
              headerValue={{ value: store.layout.endcapSize, decimals: 0 }}
            >
              {#snippet children(control)}
                <Slider
                  bind:value={store.layout.endcapSize}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  min={1}
                  max={6}
                  step={1}
                  numericInput
                />
              {/snippet}
            </Field>

            <ChipSelectorControlGroup chipSize={112}>
              <ChipSelectorControl bind:checked={store.layout.doubleCap} label="Double cap" />
              {#if !store.layout.doubleCap}
                <ChipSelectorControl bind:checked={store.layout.atStart} label="Cap at start" />
              {/if}
            </ChipSelectorControlGroup>
          {/if}
        </div>
      </FieldGroup>
    {/if}

    {#if store.layout.mode === 'placement'}
      <FieldGroup
        label="Placement"
        description="Controls placement strategy, accepted rectangle count, candidate sizes, and aspect filtering."
        variant="section"
      >
        <div class="field-stack">
          <Field
            label="Placement mode"
            description="Selects scan, randomized, best-candidate, or skyline rectangle placement."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.layout.placementMode}
                options={layoutPlacementOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setLayoutPlacementMode}
              />
            {/snippet}
          </Field>

          <Field
            label="Count"
            description="Target number of accepted grid rectangles before placement terminates."
            labelAs="span"
            headerValue={{ value: store.layout.placementCount, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.layout.placementCount}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={1}
                max={180}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>

          {#if store.layout.placementMode !== 'scan' && store.layout.placementMode !== 'skyline'}
            <Field
              label="Max attempts"
              description="Attempt budget for randomized placement modes; scan and skyline terminate from grid traversal."
              labelAs="span"
              headerValue={{ value: store.layout.maxAttempts, decimals: 0 }}
            >
              {#snippet children(control)}
                <Slider
                  bind:value={store.layout.maxAttempts}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  invalid={control.invalid}
                  min={10}
                  max={5000}
                  step={10}
                  numericInput
                />
              {/snippet}
            </Field>
          {/if}

          <Field
            label="Rect columns"
            description="Minimum and maximum candidate rectangle width in grid cells."
            labelAs="span"
            headerValue={{ value: store.layout.rectMinColumns, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                range
                bind:valueLow={store.layout.rectMinColumns}
                bind:valueHigh={store.layout.rectMaxColumns}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={1}
                max={12}
                step={1}
              />
            {/snippet}
          </Field>

          <Field
            label="Rect rows"
            description="Minimum and maximum candidate rectangle height in grid cells."
            labelAs="span"
            headerValue={{ value: store.layout.rectMinRows, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                range
                bind:valueLow={store.layout.rectMinRows}
                bind:valueHigh={store.layout.rectMaxRows}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={1}
                max={10}
                step={1}
              />
            {/snippet}
          </Field>

          <Field
            label="Aspect"
            description="Filters candidate sizes before placement using square, wide, or tall constraints."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.layout.aspect}
                options={layoutAspectOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setLayoutAspect}
              />
            {/snippet}
          </Field>
        </div>
      </FieldGroup>
    {/if}

    {#if store.layout.mode === 'frontier'}
      <FieldGroup
        label="Frontier"
        description="Controls collectFrontierCells and collectBoundaryCells neighbor semantics."
        variant="section"
      >
        <div class="field-stack">
          <Field
            label="Neighbors"
            description="Chooses 4-way or 8-way adjacency for frontier and boundary cell extraction."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.layout.neighborMode}
                options={layoutNeighborOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setLayoutNeighborMode}
              />
            {/snippet}
          </Field>

          <Field
            label="Include outside"
            description="Allows frontier cells outside the occupancy bounds, with one-cell preview padding."
            labelAs="span"
            >{#snippet children(control)}<ToggleSwitch
                bind:checked={store.layout.includeOutside}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                labelOn="On"
                labelOff="Off"
                size="sm"
              />{/snippet}</Field
          >
        </div>
      </FieldGroup>
    {/if}

    {#if store.layout.mode === 'outlines'}
      <FieldGroup
        label="Outlines"
        description="Controls outline extraction and full-span guide extension."
        variant="section"
      >
        <div class="field-stack">
          <Field
            label="Interior edges"
            description="Keeps shared interior edges instead of removing them from the outline segment set."
            labelAs="span"
            >{#snippet children(control)}<ToggleSwitch
                bind:checked={store.layout.includeInteriorEdges}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                labelOn="On"
                labelOff="Off"
                size="sm"
              />{/snippet}</Field
          >

          <Field
            label="Full-span extend"
            description="Extends full-width or full-height outline segments by this many grid cells."
            labelAs="span"
            headerValue={{ value: store.layout.extendFullSpanBy, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.layout.extendFullSpanBy}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={8}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>
        </div>
      </FieldGroup>
    {/if}

    <FieldGroup
      label="Rendering"
      description="Toggles only the artifacts produced by the selected layout preview mode."
      variant="section"
    >
      <ChipSelectorControlGroup chipSize={104}>
        <ChipSelectorControl bind:checked={store.layout.showGrid} label="Grid cells" />
        <ChipSelectorControl bind:checked={store.layout.showRects} label="Rectangles" />
        {#if store.layout.mode === 'occupancy' || store.layout.mode === 'frontier' || store.layout.mode === 'placement'}
          <ChipSelectorControl bind:checked={store.layout.showOccupancy} label="Occupied cells" />
        {/if}
        {#if store.layout.mode === 'frontier'}
          <ChipSelectorControl bind:checked={store.layout.showFrontier} label="Frontier cells" />
        {/if}
        {#if store.layout.mode === 'adjacency'}
          <ChipSelectorControl bind:checked={store.layout.showAdjacency} label="Adjacency edges" />
        {/if}
        {#if store.layout.mode === 'outlines'}
          <ChipSelectorControl bind:checked={store.layout.showOutlines} label="Outline edges" />
        {/if}
      </ChipSelectorControlGroup>
    </FieldGroup>
  {:else if store.scene === 'fills'}
    <FieldGroup
      label="Fill Setup"
      description="Choose a fill pattern, target region, density source, and pattern-specific options."
      variant="section"
    >
      <div class="field-stack">
        <Field label="Pattern" description="Chooses the fill pattern to generate." labelAs="span">
          {#snippet children(control)}
            <Select
              bind:value={store.fills.patternKind}
              options={fillPatternOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              searchable
              onchange={setFillPattern}
            />
          {/snippet}
        </Field>

        <Field
          label="Region"
          description="Chooses the shape that receives the fill."
          labelAs="span"
        >
          {#snippet children(control)}
            <Select
              bind:value={store.fills.regionKind}
              options={fillRegionOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              onchange={setFillRegion}
            />
          {/snippet}
        </Field>

        <Field
          label="Density"
          description="Chooses uniform density or a scalar-field density map."
          labelAs="span"
        >
          {#snippet children(control)}
            <Select
              bind:value={store.fills.densityMode}
              options={fillDensityOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              onchange={setFillDensityMode}
            />
          {/snippet}
        </Field>

        {#if store.fills.patternKind === 'tile'}
          <Field
            label="Orientation"
            description="Chooses fixed angle, scalar gradient, or vector-field orientation source."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.fills.orientationMode}
                options={fillOrientationOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setFillOrientationMode}
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.fills.patternKind === 'stipple'}
          <Field label="Stipple method" description="Method used for stipple fills." labelAs="span">
            {#snippet children(control)}
              <Select
                bind:value={store.fills.stippleMethod}
                options={fillStippleOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setFillStippleMethod}
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.fills.patternKind === 'tile'}
          <Field
            label="Tile lattice"
            description="Grid used to place repeated tiles."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.fills.tileLattice}
                options={fillTileOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setFillTileLattice}
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.fills.patternKind === 'materialMarks'}
          <Field
            label="Mark kind"
            description="Texture mark family used inside the fill region."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.fills.markKind}
                options={fillMarkOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setFillMarkKind}
              />
            {/snippet}
          </Field>
        {/if}
      </div>
    </FieldGroup>

    <FieldGroup
      label="Counts & Spacing"
      description="Shared counts, spacings, angular phase, and size ranges."
      variant="section"
    >
      <div class="field-stack">
        {#if ['stipple', 'tile', 'flowHatch', 'materialMarks'].includes(store.fills.patternKind)}
          <Field
            label="Count"
            labelAs="span"
            headerValue={{ value: store.fills.count, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.fills.count}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={12}
                max={1400}
                step={12}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if ['hatch', 'crossHatch', 'tile', 'stripe'].includes(store.fills.patternKind) || (store.fills.patternKind === 'stipple' && store.fills.stippleMethod === 'poisson')}
          <Field
            label="Spacing"
            description="Hatch spacing, stipple distance, or tile lattice spacing."
            labelAs="span"
            headerValue={{ value: store.fills.spacing, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.fills.spacing}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={4}
                max={120}
                step={2}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if ['hatch', 'crossHatch', 'stripe', 'tile'].includes(store.fills.patternKind) || (store.fills.patternKind === 'materialMarks' && ['scratch', 'particleTrail'].includes(store.fills.markKind))}
          <Field
            label="Angle"
            description="Base angle in radians."
            labelAs="span"
            headerValue={{ value: store.fills.angle, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.fills.angle}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={-3.14}
                max={3.14}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if ['hatch', 'crossHatch', 'stripe'].includes(store.fills.patternKind)}
          <Field
            label="Phase"
            description="Offset along the hatch normal."
            labelAs="span"
            headerValue={{ value: store.fills.phase, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.fills.phase}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={-120}
                max={120}
                step={2}
                numericInput
              />
            {/snippet}
          </Field>

          {#if ['hatch', 'crossHatch'].includes(store.fills.patternKind)}
            <Field
              label="Continuous"
              description="Keeps generating hatch lines up to the configured item cap."
              labelAs="span"
            >
              {#snippet children(control)}
                <ToggleSwitch
                  bind:checked={store.fills.continuous}
                  id={control.id}
                  aria-labelledby={control.labelId}
                  aria-describedby={control.describedBy}
                  labelOn="On"
                  labelOff="Off"
                  size="sm"
                />
              {/snippet}
            </Field>
          {/if}
        {/if}

        {#if ['hatch', 'crossHatch'].includes(store.fills.patternKind)}
          <Field
            label="Hatch scope"
            description="Line-family radius multiplier."
            labelAs="span"
            headerValue={{ value: store.fills.hatchScope, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.fills.hatchScope}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.25}
                max={2}
                step={0.05}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.fills.patternKind === 'flowHatch' || (store.fills.patternKind === 'tile' && store.fills.orientationMode === 'vectorField')}
          <Field
            label="Spacing gradient"
            description="Preview scalar used by vector-field construction."
            labelAs="span"
            headerValue={{ value: store.fills.spacingGradient, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.fills.spacingGradient}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.fills.patternKind === 'stripe'}
          <Field
            label="Role strategy"
            description="How stripe result roles are assigned for diagnostics and downstream styling."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.fills.roleStrategy}
                options={fillRoleStrategyOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setFillRoleStrategy}
              />
            {/snippet}
          </Field>

          <Field
            label="Stripe width"
            labelAs="span"
            headerValue={{ value: store.fills.stripeWidth, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.fills.stripeWidth}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={1}
                max={80}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Gap width"
            labelAs="span"
            headerValue={{ value: store.fills.gapWidth, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.fills.gapWidth}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={100}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if ['stipple', 'tile', 'materialMarks'].includes(store.fills.patternKind)}
          <Field
            label="Radius range"
            description="Point, tile scale, or mark radius range."
            labelAs="span"
            headerValue={{ value: store.fills.radiusMin, decimals: 1 }}
          >
            {#snippet children(control)}
              <Slider
                range
                bind:valueLow={store.fills.radiusMin}
                bind:valueHigh={store.fills.radiusMax}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.5}
                max={24}
                step={0.5}
              />
            {/snippet}
          </Field>
        {/if}
      </div>
    </FieldGroup>

    <FieldGroup
      label="Density, Contours & Flow"
      description="Controls scalar masks, contour extraction, and flow-hatch integration."
      variant="section"
    >
      <div class="field-stack">
        {#if store.fills.densityMode === 'constant'}
          <Field
            label="Density value"
            labelAs="span"
            headerValue={{ value: store.fills.densityValue, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.fills.densityValue}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>
        {:else}
          <Field
            label="Density range"
            description="Scalar remap min/max before optional inversion."
            labelAs="span"
            headerValue={{ value: store.fills.densityMin, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                range
                bind:valueLow={store.fills.densityMin}
                bind:valueHigh={store.fills.densityMax}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
              />
            {/snippet}
          </Field>

          <Field label="Invert density" labelAs="span">
            {#snippet children(control)}
              <ToggleSwitch
                bind:checked={store.fills.invertDensity}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                labelOn="On"
                labelOff="Off"
                size="sm"
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.fills.patternKind === 'stipple' && store.fills.stippleMethod === 'variablePoisson'}
          <Field
            label="Spacing range"
            description="Variable Poisson minimum and maximum spacing."
            labelAs="span"
            headerValue={{
              value: `${store.fills.minSpacing.toFixed(0)}-${store.fills.maxSpacing.toFixed(0)}`,
            }}
          >
            {#snippet children(control)}
              <Slider
                range
                bind:valueLow={store.fills.minSpacing}
                bind:valueHigh={store.fills.maxSpacing}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={2}
                max={140}
                step={2}
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.fills.patternKind === 'contour'}
          <Field
            label="Contour levels"
            labelAs="span"
            headerValue={{ value: store.fills.contourLevels, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.fills.contourLevels}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={1}
                max={24}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Cell size"
            labelAs="span"
            headerValue={{ value: store.fills.cellSize, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.fills.cellSize}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={8}
                max={80}
                step={2}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.fills.patternKind === 'flowHatch'}
          <Field
            label="Step size"
            description="Integration step for each flow hatch."
            labelAs="span"
            headerValue={{ value: store.fills.stepSize, decimals: 1 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.fills.stepSize}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={1}
                max={24}
                step={0.5}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Max length"
            labelAs="span"
            headerValue={{ value: store.fills.maxLength, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.fills.maxLength}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={20}
                max={520}
                step={10}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.fills.patternKind === 'flowHatch' || (store.fills.patternKind === 'materialMarks' && ['scratch', 'streak', 'particleTrail'].includes(store.fills.markKind))}
          <Field
            label="Min length"
            description="Minimum accepted contour/flow/mark segment length."
            labelAs="span"
            headerValue={{ value: store.fills.minLength, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.fills.minLength}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={160}
                step={2}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}
      </div>
    </FieldGroup>

    <FieldGroup
      label="Clipping & Jitter"
      description="Trim generated fill elements and add controlled random variation."
      variant="section"
    >
      <div class="field-stack">
        <Field
          label="Inset"
          description="Region inset applied before constructing the fill region."
          labelAs="span"
          headerValue={{ value: store.fills.inset, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.fills.inset}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={0}
              max={160}
              step={2}
              numericInput
            />
          {/snippet}
        </Field>

        {#if ['hatch', 'crossHatch', 'stripe', 'contour'].includes(store.fills.patternKind)}
          <Field
            label="Min segment"
            labelAs="span"
            headerValue={{ value: store.fills.minSegmentLength, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.fills.minSegmentLength}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={120}
                step={2}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Min fraction"
            description="Minimum segment length as a fraction of spacing."
            labelAs="span"
            headerValue={{ value: store.fills.minSegmentLengthFraction, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.fills.minSegmentLengthFraction}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={2}
                step={0.05}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Shorten by"
            labelAs="span"
            headerValue={{ value: store.fills.shortenBy, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.fills.shortenBy}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={40}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>

          <Field label="Include boundary" labelAs="span">
            {#snippet children(control)}
              <ToggleSwitch
                bind:checked={store.fills.includeBoundary}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                labelOn="On"
                labelOff="Off"
                size="sm"
              />
            {/snippet}
          </Field>
        {/if}

        {#if ['hatch', 'crossHatch', 'stripe'].includes(store.fills.patternKind) || (store.fills.patternKind === 'tile' && ['grid', 'hex'].includes(store.fills.tileLattice))}
          <Field
            label="Position jitter"
            labelAs="span"
            headerValue={{ value: store.fills.positionJitter, decimals: 1 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.fills.positionJitter}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={36}
                step={0.5}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if ['hatch', 'crossHatch', 'stripe'].includes(store.fills.patternKind) || (store.fills.patternKind === 'materialMarks' && store.fills.markKind === 'scratch')}
          <Field
            label="Angle jitter"
            labelAs="span"
            headerValue={{ value: store.fills.angleJitter, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.fills.angleJitter}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1.5}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if ['hatch', 'crossHatch', 'stripe'].includes(store.fills.patternKind)}
          <Field
            label="Length jitter"
            labelAs="span"
            headerValue={{ value: store.fills.lengthJitter, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.fills.lengthJitter}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={0.8}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Dropout"
            labelAs="span"
            headerValue={{ value: store.fills.dropout, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.fills.dropout}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={0.95}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if ['hatch', 'tile'].includes(store.fills.patternKind) || (store.fills.patternKind === 'stipple' && ['weightedRejection', 'poisson', 'variablePoisson'].includes(store.fills.stippleMethod))}
          <Field
            label="Max items"
            description="Caps generated hatch lines, tile placements, or stochastic stipple attempts."
            labelAs="span"
            headerValue={{ value: store.fills.maxItems, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.fills.maxItems}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={24}
                max={2400}
                step={24}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}
      </div>
    </FieldGroup>

    {#if store.fills.patternKind === 'materialMarks'}
      <FieldGroup
        label="Mark Opacity"
        description="Opacity range for marks generated inside fill regions."
        variant="section"
      >
        <div class="field-stack">
          <Field
            label="Opacity range"
            labelAs="span"
            headerValue={{ value: store.fills.opacityMin, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                range
                bind:valueLow={store.fills.opacityMin}
                bind:valueHigh={store.fills.opacityMax}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
              />
            {/snippet}
          </Field>
        </div>
      </FieldGroup>
    {/if}

    <FieldGroup
      label="Rendering"
      description="Toggle each generated fill artifact and diagnostic overlay."
      variant="section"
    >
      <ChipSelectorControlGroup chipSize={104}>
        <ChipSelectorControl bind:checked={store.fills.showRegion} label="Fill region" />
        <ChipSelectorControl bind:checked={store.fills.showDensity} label="Density map" />
        <ChipSelectorControl bind:checked={store.fills.showOrientation} label="Orientation field" />
        <ChipSelectorControl bind:checked={store.fills.showLines} label="Fill lines" />
        <ChipSelectorControl bind:checked={store.fills.showPoints} label="Fill points" />
        <ChipSelectorControl bind:checked={store.fills.showTiles} label="Tiles" />
        <ChipSelectorControl bind:checked={store.fills.showMarks} label="Marks" />
        <ChipSelectorControl bind:checked={store.fills.showRecipe} label="Recipe panel" />
      </ChipSelectorControlGroup>
    </FieldGroup>
  {:else if store.scene === 'rasterfx'}
    <FieldGroup
      label="Raster FX"
      description="CPU pixel-buffer effects over a deterministic source image."
      variant="section"
    >
      <div class="field-stack">
        <Field label="Mode" description="Raster transform to apply." labelAs="span">
          {#snippet children(control)}
            <Select
              bind:value={store.rasterfx.mode}
              options={rasterfxModeOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              onchange={setRasterfxMode}
            />
          {/snippet}
        </Field>

        <Field label="Source" description="Generated source buffer used by the effect." labelAs="span">
          {#snippet children(control)}
            <Select
              bind:value={store.rasterfx.source}
              options={rasterfxSourceOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              onchange={setRasterfxSource}
            />
          {/snippet}
        </Field>

        {#if store.rasterfx.mode === 'displacement'}
          <Field label="Displacement" description="Coordinate field helper for remapping." labelAs="span">
            {#snippet children(control)}
              <Select
                bind:value={store.rasterfx.displacementKind}
                options={rasterfxDisplacementOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setRasterfxDisplacementKind}
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.rasterfx.mode === 'feedback'}
          <Field label="Blend mode" description="Blend operation used by copy-offset feedback." labelAs="span">
            {#snippet children(control)}
              <Select
                bind:value={store.rasterfx.blendMode}
                options={rasterfxBlendOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setRasterfxBlendMode}
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.rasterfx.mode === 'pixelSort'}
          <Field label="Sort axis" description="Rows or columns to sort." labelAs="span">
            {#snippet children(control)}
              <Select
                bind:value={store.rasterfx.pixelSortAxis}
                options={rasterfxPixelSortAxisOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setRasterfxPixelSortAxis}
              />
            {/snippet}
          </Field>

          <Field label="Sort key" description="Pixel scalar used as the sort key." labelAs="span">
            {#snippet children(control)}
              <Select
                bind:value={store.rasterfx.pixelSortKey}
                options={rasterfxPixelSortKeyOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setRasterfxPixelSortKey}
              />
            {/snippet}
          </Field>
        {/if}

        {#if ['displacement', 'rgbSplit', 'blur', 'feedback'].includes(store.rasterfx.mode)}
          <Field label="Edge mode" description="How out-of-bounds samples are resolved." labelAs="span">
            {#snippet children(control)}
              <Select
                bind:value={store.rasterfx.edge}
                options={rasterfxEdgeOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setRasterfxEdge}
              />
            {/snippet}
          </Field>
        {/if}

        {#if ['displacement', 'rgbSplit'].includes(store.rasterfx.mode)}
          <Field label="Interpolation" description="Sampling kernel for sub-pixel effects." labelAs="span">
            {#snippet children(control)}
              <Select
                bind:value={store.rasterfx.interpolation}
                options={rasterfxInterpolationOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setRasterfxInterpolation}
              />
            {/snippet}
          </Field>
        {/if}
      </div>
    </FieldGroup>

    <FieldGroup
      label="Parameters"
      description="Effect magnitude and mode-specific scalar controls."
      variant="section"
    >
      <div class="field-stack">
        {#if ['displacement', 'rgbSplit', 'feedback'].includes(store.rasterfx.mode)}
          <Field
            label="Amount"
            description="Displacement, split, or feedback offset magnitude."
            labelAs="span"
            headerValue={{ value: store.rasterfx.amount, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.rasterfx.amount}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={80}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.rasterfx.mode === 'displacement' && ['curl', 'noise', 'scanline'].includes(store.rasterfx.displacementKind)}
          <Field
            label="Frequency"
            description="Noise, curl, or scanline field frequency."
            labelAs="span"
            headerValue={{ value: store.rasterfx.frequency, decimals: 3 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.rasterfx.frequency}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.001}
                max={0.08}
                step={0.001}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.rasterfx.mode === 'rgbSplit' || store.rasterfx.mode === 'feedback' || (store.rasterfx.mode === 'displacement' && ['noise', 'wave'].includes(store.rasterfx.displacementKind))}
          <Field
            label="Angle"
            description="Direction used by wave, noise, RGB split, and feedback offsets."
            labelAs="span"
            headerValue={{ value: store.rasterfx.angle, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.rasterfx.angle}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={-3.14}
                max={3.14}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.rasterfx.mode === 'blur' || (store.rasterfx.mode === 'displacement' && ['attractor', 'wave', 'lens'].includes(store.rasterfx.displacementKind))}
          <Field
            label="Radius"
            description="Blur radius or displacement helper radius/wavelength."
            labelAs="span"
            headerValue={{ value: store.rasterfx.radius, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.rasterfx.radius}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={1}
                max={96}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.rasterfx.mode === 'pixelate' || store.rasterfx.source === 'checker'}
          <Field
            label="Block size"
            description="Pixelate block size and checker source scale."
            labelAs="span"
            headerValue={{ value: store.rasterfx.blockSize, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.rasterfx.blockSize}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={2}
                max={48}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.rasterfx.mode === 'posterize'}
          <Field
            label="Levels"
            description="Posterize color level count."
            labelAs="span"
            headerValue={{ value: store.rasterfx.levels, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.rasterfx.levels}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={2}
                max={12}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.rasterfx.mode === 'feedback'}
          <Field
            label="Feedback passes"
            description="Number of copy-offset feedback passes."
            labelAs="span"
            headerValue={{ value: store.rasterfx.feedbackPasses, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.rasterfx.feedbackPasses}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={1}
                max={12}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.rasterfx.mode === 'pixelSort'}
          <Field
            label="Threshold min"
            description="Lower normalized key threshold for sorted runs."
            labelAs="span"
            headerValue={{ value: store.rasterfx.pixelSortThresholdMin, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.rasterfx.pixelSortThresholdMin}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Threshold max"
            description="Upper normalized key threshold for sorted runs."
            labelAs="span"
            headerValue={{ value: store.rasterfx.pixelSortThresholdMax, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.rasterfx.pixelSortThresholdMax}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}
      </div>
    </FieldGroup>

    <FieldGroup
      label="Rendering"
      description="Toggle source/output comparison and diagnostic stats."
      variant="section"
    >
      <ChipSelectorControlGroup chipSize={104}>
        <ChipSelectorControl bind:checked={store.rasterfx.showSource} label="Show source" />
        <ChipSelectorControl bind:checked={store.rasterfx.showStats} label="Stats" />
      </ChipSelectorControlGroup>
    </FieldGroup>
  {:else if store.scene === 'materials'}
    <FieldGroup
      label="Material"
      description="Selects the material primitive, recipe, or diagnostic surface to render."
      variant="section"
    >
      <div class="field-stack">
        <Field
          label="Mode"
          description="Chooses the material effect or diagnostic surface to preview."
          labelAs="span"
        >
          {#snippet children(control)}
            <Select
              bind:value={store.materials.mode}
              options={materialModeOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              searchable
              onchange={setMaterialMode}
            />
          {/snippet}
        </Field>

        {#if store.materials.mode === 'preset'}
          <Field
            label="Preset"
            description="Named recipe composed from multiple material effects."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.materials.preset}
                options={materialPresetOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setMaterialPreset}
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.materials.mode === 'masks' || store.materials.mode === 'emboss' || store.materials.mode === 'bokashiGradient'}
          <Field
            label="Mask"
            description="Mask constructor used by mask rendering and masked transforms."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.materials.maskType}
                options={materialMaskOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setMaterialMaskType}
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.materials.mode === 'marks'}
          <Field
            label="Mark generator"
            description="Texture mark family to generate."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.materials.markType}
                options={materialMarkOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setMaterialMarkType}
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.materials.mode === 'dither'}
          <Field
            label="Dither"
            description="Dither matrix or raster-scan error diffusion variant."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.materials.dither}
                options={materialDitherOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setMaterialDither}
              />
            {/snippet}
          </Field>
        {/if}

        {#if ['buffer', 'textureOverlay', 'glaze'].includes(store.materials.mode)}
          <Field
            label="Blend mode"
            description="How the selected layer is composited with the base image."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.materials.blendMode}
                options={materialBlendOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setMaterialBlendMode}
              />
            {/snippet}
          </Field>
        {/if}
      </div>
    </FieldGroup>

    <FieldGroup
      label="Parameters"
      description="Shared controls mapped to the selected material operation."
      variant="section"
    >
      <div class="field-stack">
        {#if !['masks', 'assignment'].includes(store.materials.mode)}
          <Field
            label="Amount"
            description="Primary magnitude, usually byte delta or particle amount."
            labelAs="span"
            headerValue={{ value: store.materials.amount, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.materials.amount}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={90}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        <Field
          label="Strength"
          description="Normalized effect strength used by presets, blur, wash, and print effects."
          labelAs="span"
          headerValue={{ value: store.materials.strength, decimals: 2 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.materials.strength}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={0}
              max={1.5}
              step={0.01}
              numericInput
            />
          {/snippet}
        </Field>

        {#if ['buffer', 'textureOverlay', 'glaze', 'marks'].includes(store.materials.mode)}
          <Field
            label="Opacity"
            description="Layer or mark opacity after color conversion."
            labelAs="span"
            headerValue={{ value: store.materials.opacity, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.materials.opacity}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if ['canvasWeave', 'scanlines', 'halftone', 'assignment', 'marks', 'neighborWash'].includes(store.materials.mode)}
          <Field
            label="Spacing"
            description="Pixel spacing, sample scale, or mark density scale depending on mode."
            labelAs="span"
            headerValue={{ value: store.materials.spacing, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.materials.spacing}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={2}
                max={80}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if ['bokashiGradient', 'marks', 'neighborWash'].includes(store.materials.mode)}
          <Field
            label="Radius"
            description="Blur kernel radius, mark size range, or wash neighborhood radius."
            labelAs="span"
            headerValue={{ value: store.materials.radius, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.materials.radius}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={1}
                max={120}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.materials.mode === 'marks'}
          <Field
            label="Count"
            description="Target mark count before each generator adapts it."
            labelAs="span"
            headerValue={{ value: store.materials.count, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.materials.count}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={20}
                max={1800}
                step={20}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if ['emboss', 'bokashiGradient', 'registrationOffset', 'halftone', 'marks', 'assignment'].includes(store.materials.mode)}
          <Field
            label="Angle"
            description="Light, print-screen, mark, or directional-label angle in radians."
            labelAs="span"
            headerValue={{ value: store.materials.angle, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.materials.angle}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={-3.14}
                max={3.14}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if ['filmGrain', 'canvasWeave', 'marks', 'assignment'].includes(store.materials.mode)}
          <Field
            label="Jitter"
            description="Random or procedural variation applied by the selected operation."
            labelAs="span"
            headerValue={{ value: store.materials.jitter, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.materials.jitter}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if ['preset', 'textureOverlay', 'vignette', 'neighborWash'].includes(store.materials.mode)}
          <Field
            label="Scale"
            description="Preset multiplier, texture scale, vignette power, or wash pass multiplier."
            labelAs="span"
            headerValue={{ value: store.materials.scale, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.materials.scale}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.15}
                max={3}
                step={0.05}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.materials.mode === 'marks'}
          <Field
            label="Drybrush"
            description="Modulates mark opacity by paper-height scalar field."
            labelAs="span"
          >
            {#snippet children(control)}
              <ToggleSwitch
                bind:checked={store.materials.drybrush}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                labelOn="On"
                labelOff="Off"
                size="sm"
              />
            {/snippet}
          </Field>
        {/if}
      </div>
    </FieldGroup>

    <FieldGroup
      label="Rendering"
      description="Toggle material diagnostics, masks, marks, and catalog entries."
      variant="section"
    >
      <ChipSelectorControlGroup chipSize={108}>
        <ChipSelectorControl bind:checked={store.materials.showBase} label="Base layer" />
        <ChipSelectorControl bind:checked={store.materials.showMask} label="Mask overlay" />
        <ChipSelectorControl bind:checked={store.materials.showMarks} label="Mark layer" />
        <ChipSelectorControl bind:checked={store.materials.showCatalog} label="Catalog view" />
      </ChipSelectorControlGroup>
    </FieldGroup>
  {:else if store.scene === 'sampling'}
    <FieldGroup
      label="Sampling"
      description="Sampler type and algorithm-specific controls."
      variant="section"
    >
      <div class="field-stack">
        <Field label="Type" description="Chooses the point-generation algorithm." labelAs="span">
          {#snippet children(control)}
            <Select
              bind:value={store.sampling.type}
              options={samplingOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              searchable
              onchange={setSamplingType}
            />
          {/snippet}
        </Field>

        {#if isVoronoiSamplingType(store.sampling.type)}
          <Field
            label="Seed fixture"
            description="Chooses the seed sites used to build Voronoi cells."
            labelAs="span"
          >
            {#snippet children(control)}
              <Select
                bind:value={store.sampling.voronoiFixture}
                options={voronoiFixtureOptions}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                onchange={setVoronoiFixture}
              />
            {/snippet}
          </Field>
        {/if}

        {#if !['grid', 'hexGrid', 'rectEdge', 'polyline', 'contour'].includes(store.sampling.type)}
          <Field
            label="Count"
            description="Target number of points for count-driven samplers."
            labelAs="span"
            headerValue={{ value: store.sampling.count, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.sampling.count}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={12}
                max={1200}
                step={12}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if samplingSpacingRelevant(store.sampling.type, store.sampling.voronoiFixture)}
          <Field
            label="Spacing"
            description="Distance between grid/path samples or fixed Poisson radius."
            labelAs="span"
            headerValue={{ value: store.sampling.spacing, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.sampling.spacing}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={8}
                max={110}
                step={2}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.sampling.type === 'variablePoisson'}
          <Field
            label="Spacing range"
            description="Smallest and largest allowed radius from high-density to low-density areas."
            labelAs="span"
            headerValue={{
              value: `${store.sampling.minSpacing.toFixed(0)}-${store.sampling.maxSpacing.toFixed(0)}`,
            }}
          >
            {#snippet children(control)}
              <Slider
                range
                bind:valueLow={store.sampling.minSpacing}
                bind:valueHigh={store.sampling.maxSpacing}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={8}
                max={140}
                step={2}
              />
            {/snippet}
          </Field>
        {/if}

        {#if samplingJitterRelevant(store.sampling.type, store.sampling.voronoiFixture)}
          <Field
            label="Jitter"
            description="Perturbs deterministic lattice or edge positions."
            labelAs="span"
            headerValue={{ value: store.sampling.jitter, decimals: 1 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.sampling.jitter}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={18}
                step={0.5}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if samplingCandidatesRelevant(store.sampling.type, store.sampling.voronoiFixture)}
          <Field
            label="Candidates"
            description="Candidate attempts per accepted point or active Poisson sample."
            labelAs="span"
            headerValue={{ value: store.sampling.candidatesPerPoint, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.sampling.candidatesPerPoint}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={4}
                max={80}
                step={2}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if samplingMaxAttemptsRelevant(store.sampling.type, store.sampling.voronoiFixture)}
          <Field
            label="Max attempts"
            description="Global attempt budget before rejection-based samplers stop."
            labelAs="span"
            headerValue={{ value: store.sampling.maxAttempts, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.sampling.maxAttempts}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={500}
                max={20000}
                step={500}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.sampling.type === 'lloyd'}
          <Field
            label="Iterations"
            description="Number of unweighted Lloyd relaxation passes."
            labelAs="span"
            headerValue={{ value: store.sampling.lloydIterations, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.sampling.lloydIterations}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={12}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if isVoronoiSamplingType(store.sampling.type)}
          <Field
            label="Epsilon"
            description="Numeric tolerance for duplicate sites and edge stitching."
            labelAs="span"
            headerValue={{ value: store.sampling.voronoiEpsilon, decimals: 9 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.sampling.voronoiEpsilon}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={0.000001}
                step={0.000000001}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}
      </div>
    </FieldGroup>

    <FieldGroup label="Domain" variant="section">
      <div class="field-stack">
        {#if ['circle', 'phyllotaxis', 'clustered'].includes(store.sampling.type)}
          <Field
            label="Radius"
            labelAs="span"
            headerValue={{ value: store.sampling.radius, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.sampling.radius}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={80}
                max={460}
                step={8}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.sampling.type === 'contour'}
          <Field
            label="Contour value"
            labelAs="span"
            headerValue={{ value: store.sampling.contourValue, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.sampling.contourValue}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.05}
                max={0.95}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Cell size"
            labelAs="span"
            headerValue={{ value: store.sampling.contourCellSize, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.sampling.contourCellSize}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={12}
                max={72}
                step={2}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.sampling.type === 'clustered'}
          <Field
            label="Cluster size"
            labelAs="span"
            headerValue={{ value: store.sampling.clusterSize, decimals: 0 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.sampling.clusterSize}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={2}
                max={16}
                step={1}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        <Field label="Show domain" labelAs="span">
          {#snippet children(control)}
            <ToggleSwitch
              bind:checked={store.sampling.showDomain}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              labelOn="On"
              labelOff="Off"
              size="sm"
            />
          {/snippet}
        </Field>
      </div>
    </FieldGroup>

    <FieldGroup label="Rendering" variant="section">
      <div class="field-stack">
        <Field
          label="Point radius"
          labelAs="span"
          headerValue={{ value: store.sampling.pointRadius, decimals: 1 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.sampling.pointRadius}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={1}
              max={9}
              step={0.5}
              numericInput
            />
          {/snippet}
        </Field>

        {#if isVoronoiSamplingType(store.sampling.type)}
          <ChipSelectorControlGroup chipSize={104}>
            <ChipSelectorControl bind:checked={store.sampling.showVoronoiSites} label="Sites" />
            <ChipSelectorControl
              bind:checked={store.sampling.showVoronoiCells}
              label="Voronoi cells"
            />
            <ChipSelectorControl
              bind:checked={store.sampling.showVoronoiEdges}
              label="Voronoi edges"
            />
            <ChipSelectorControl
              bind:checked={store.sampling.showVoronoiDelaunay}
              label="Delaunay edges"
            />
          </ChipSelectorControlGroup>
        {:else}
          <Field
            label="Show radius"
            description="Shows variable/Poisson radii when available."
            labelAs="span"
          >
            {#snippet children(control)}
              <ToggleSwitch
                bind:checked={store.sampling.showRadius}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                labelOn="On"
                labelOff="Off"
                size="sm"
              />
            {/snippet}
          </Field>
        {/if}
      </div>
    </FieldGroup>
  {:else}
    <FieldGroup
      label="Distribution"
      description="Distribution type and parameters. Parameters are shown only when they affect the selected type."
      variant="section"
    >
      <div class="field-stack">
        <Field
          label="Type"
          description="Controls how each named stream emits samples."
          labelAs="span"
        >
          {#snippet children(control)}
            <Select
              bind:value={store.random.distribution}
              options={distributionOptions}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              onchange={setDistribution}
            />
          {/snippet}
        </Field>

        {#if store.random.distribution === 'gaussian'}
          <Field
            label="Std dev"
            labelAs="span"
            headerValue={{ value: store.random.gaussianStdDev, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.random.gaussianStdDev}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.04}
                max={0.36}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.random.distribution === 'triangular'}
          <Field
            label="Mode"
            description="Most likely value in the [0, 1] interval."
            labelAs="span"
            headerValue={{ value: store.random.triangularMode, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.random.triangularMode}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0}
                max={1}
                step={0.01}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.random.distribution === 'power'}
          <Field
            label="Exponent"
            description="Values above 1 bias toward low samples; below 1 bias high."
            labelAs="span"
            headerValue={{ value: store.random.powerExponent, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.random.powerExponent}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.1}
                max={5}
                step={0.05}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.random.distribution === 'exponential'}
          <Field
            label="Lambda"
            description="Higher values decay faster toward zero."
            labelAs="span"
            headerValue={{ value: store.random.exponentialLambda, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.random.exponentialLambda}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.2}
                max={8}
                step={0.1}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}

        {#if store.random.distribution === 'logNormal'}
          <Field
            label="Mean"
            labelAs="span"
            headerValue={{ value: store.random.logNormalMean, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.random.logNormalMean}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={-2}
                max={1}
                step={0.05}
                numericInput
              />
            {/snippet}
          </Field>

          <Field
            label="Std dev"
            labelAs="span"
            headerValue={{ value: store.random.logNormalStdDev, decimals: 2 }}
          >
            {#snippet children(control)}
              <Slider
                bind:value={store.random.logNormalStdDev}
                id={control.id}
                aria-labelledby={control.labelId}
                aria-describedby={control.describedBy}
                invalid={control.invalid}
                min={0.05}
                max={1.5}
                step={0.05}
                numericInput
              />
            {/snippet}
          </Field>
        {/if}
      </div>
    </FieldGroup>

    <FieldGroup label="Streams" variant="section">
      <div class="field-stack">
        <Field
          label="Streams"
          description="Number of orthogonal named streams derived from the same root seed."
          labelAs="span"
          headerValue={{ value: store.random.streamCount, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.random.streamCount}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={1}
              max={8}
              step={1}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Samples"
          labelAs="span"
          headerValue={{ value: store.random.sampleCount, decimals: 0 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.random.sampleCount}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={25}
              max={1200}
              step={25}
              numericInput
            />
          {/snippet}
        </Field>

        <Field
          label="Point radius"
          labelAs="span"
          headerValue={{ value: store.random.pointRadius, decimals: 1 }}
        >
          {#snippet children(control)}
            <Slider
              bind:value={store.random.pointRadius}
              id={control.id}
              aria-labelledby={control.labelId}
              aria-describedby={control.describedBy}
              invalid={control.invalid}
              min={1}
              max={7}
              step={0.5}
              numericInput
            />
          {/snippet}
        </Field>
      </div>
    </FieldGroup>

    <FieldGroup label="Random Overlays" variant="section">
      <ChipSelectorControlGroup chipSize={116}>
        <ChipSelectorControl bind:checked={store.random.showHistograms} label="Histograms" />
        <ChipSelectorControl bind:checked={store.random.showSeeds} label="Seed values" />
      </ChipSelectorControlGroup>
    </FieldGroup>
  {/if}

  <Button variant="full" onclick={onRegenerate}>Render {currentSceneLabel}</Button>
</div>

<style>
  .expert-stack {
    display: flex;
    flex-direction: column;
    gap: 1.4rem;
  }

  .field-stack {
    display: flex;
    flex-direction: column;
    gap: 1.2rem;
  }

  .formula {
    width: 100%;
    min-height: 7rem;
    box-sizing: border-box;
    border: 1px solid var(--border-control);
    border-radius: var(--radius-sm);
    background: var(--bg);
    color: var(--text);
    padding: 0.75rem;
    font-family: var(--font-mono, ui-monospace, monospace);
    font-size: 0.9rem;
    resize: vertical;
  }
</style>
