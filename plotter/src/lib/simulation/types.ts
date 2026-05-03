import type { Segment, Vec2 } from '$lib/geometry';
import type { RandomStream } from '$lib/random';

export interface SimulationRuntime {
  readonly rng: RandomStream;
}

export interface SimulationBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export type BoundaryMode = 'none' | 'wrap' | 'reflect' | 'clamp' | 'kill' | 'respawn' | 'soft';

export interface BoundaryPolicy {
  readonly mode: BoundaryMode;
  readonly bounds: SimulationBounds;
  readonly restitution?: number;
  readonly padding?: number;
  readonly softStrength?: number;
}

export type ParticleIntegrationMethod = 'explicitEuler' | 'semiImplicitEuler' | 'verlet';

export interface ParticleBuffer {
  readonly capacity: number;
  count: number;
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly previousX: Float32Array;
  readonly previousY: Float32Array;
  readonly vx: Float32Array;
  readonly vy: Float32Array;
  readonly ax: Float32Array;
  readonly ay: Float32Array;
  readonly mass: Float32Array;
  readonly age: Float32Array;
  readonly life: Float32Array;
  readonly radius: Float32Array;
  readonly species: Uint16Array;
  readonly colorIndex: Uint8Array;
  readonly alpha: Float32Array;
  readonly angle: Float32Array;
  readonly active: Uint8Array;
  readonly flags: Uint32Array;
}

export interface ParticleInit {
  readonly x: number;
  readonly y: number;
  readonly vx?: number;
  readonly vy?: number;
  readonly ax?: number;
  readonly ay?: number;
  readonly mass?: number;
  readonly life?: number;
  readonly radius?: number;
  readonly species?: number;
  readonly colorIndex?: number;
  readonly alpha?: number;
  readonly angle?: number;
  readonly flags?: number;
}

export interface ParticleTrailBuffer {
  readonly particleCapacity: number;
  readonly historyLength: number;
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly width: Float32Array;
  readonly alpha: Float32Array;
  readonly age: Float32Array;
  readonly written: Uint16Array;
  head: number;
}

export interface ParticleTrailPolyline {
  readonly particleIndex: number;
  readonly points: readonly Vec2[];
  readonly widths: readonly number[];
  readonly alphas: readonly number[];
}

export interface ParticleSystem {
  readonly particles: ParticleBuffer;
  readonly bounds?: SimulationBounds;
  readonly trails?: ParticleTrailBuffer;
  time: number;
  stepCount: number;
}

export interface ParticleSystemOptions {
  readonly capacity: number;
  readonly bounds?: SimulationBounds;
  readonly trails?: { readonly historyLength: number };
}

export interface ParticleIntegrationOptions {
  readonly dt: number;
  readonly method?: ParticleIntegrationMethod;
  readonly maxSpeed?: number;
  readonly maxForce?: number;
  readonly damping?: number;
}

export interface ParticleStepOptions extends ParticleIntegrationOptions {
  readonly forces?: readonly ParticleForce[];
  readonly boundary?: BoundaryPolicy;
  readonly emitters?: readonly { readonly emitter: ParticleEmitter; readonly count: number }[];
  readonly clearAcceleration?: boolean;
  readonly compactInactive?: boolean;
}

export interface ParticleStepResult {
  readonly alive: number;
  readonly emitted: number;
  readonly killed: number;
  readonly reflected: number;
  readonly wrapped: number;
  readonly softened: number;
}

export interface BoundaryStepResult {
  clamped: number;
  wrapped: number;
  reflected: number;
  killed: number;
  respawned: number;
  softened: number;
}

export interface ParticleForce {
  readonly kind: string;
  apply(system: ParticleSystem, dt: number, runtime?: SimulationRuntime): void;
}

export interface FieldVectorSample {
  readonly x: number;
  readonly y: number;
}

export interface FieldVectorSampler {
  sample(x: number, y: number, time: number): FieldVectorSample;
}

export type ForceFalloff = 'none' | 'linear' | 'inverseDistance' | 'inverseSquare' | 'smoothstep';

export interface RadialAttractorForceOptions {
  readonly center: Vec2;
  readonly strength: number;
  readonly radius?: number;
  readonly falloff?: ForceFalloff;
}

export type VortexForceOptions = RadialAttractorForceOptions;

export interface SpiralForceOptions {
  readonly center: Vec2;
  readonly radialStrength: number;
  readonly tangentialStrength: number;
  readonly radius?: number;
  readonly falloff?: ForceFalloff;
}

export interface FieldForceOptions {
  readonly sampler: FieldVectorSampler;
  readonly strength?: number;
}

export interface NoiseAngleForceOptions {
  readonly angleAt: (x: number, y: number, time: number) => number;
  readonly strength: number;
  readonly octaves?: number;
  readonly lacunarity?: number;
  readonly gain?: number;
}

export interface CurlNoiseForceOptions {
  readonly noise: (x: number, y: number, time: number) => number;
  readonly strength: number;
  readonly epsilon?: number;
}

export interface SpringForceOptions {
  readonly targetX: Float32Array;
  readonly targetY: Float32Array;
  readonly stiffness: number;
  readonly damping?: number;
}

export interface MatrixForceOptions {
  readonly a11: number;
  readonly a12: number;
  readonly a21: number;
  readonly a22: number;
  readonly strength?: number;
  readonly origin?: Vec2;
}

export interface ParticleEmitter {
  readonly kind: string;
  emit(buffer: ParticleBuffer, count: number, runtime: SimulationRuntime): number;
}

export type VelocityInit =
  | { readonly mode: 'fixed'; readonly vx: number; readonly vy: number }
  | { readonly mode: 'randomAngle'; readonly speed: number | readonly [min: number, max: number] }
  | { readonly mode: 'radial'; readonly speed: number | readonly [min: number, max: number] }
  | { readonly mode: 'tangential'; readonly speed: number | readonly [min: number, max: number] };

export interface BaseEmitterOptions {
  readonly velocity?: VelocityInit;
  readonly life?: number | readonly [min: number, max: number];
  readonly radius?: number | readonly [min: number, max: number];
  readonly species?: number;
  readonly colorIndex?: number;
  readonly alpha?: number;
  readonly flags?: number;
  readonly burst?: boolean;
}

export interface PointEmitterOptions extends BaseEmitterOptions {
  readonly point: Vec2;
}

export interface LineEmitterOptions extends BaseEmitterOptions {
  readonly a: Vec2;
  readonly b: Vec2;
}

export interface RectEmitterOptions extends BaseEmitterOptions {
  readonly bounds: SimulationBounds;
}

export interface CircleEmitterOptions extends BaseEmitterOptions {
  readonly center: Vec2;
  readonly radius: number;
}

export interface RingEmitterOptions extends BaseEmitterOptions {
  readonly center: Vec2;
  readonly radius: number;
  readonly thickness?: number;
}

export interface PathEmitterOptions extends BaseEmitterOptions {
  readonly points: readonly Vec2[];
  readonly jitter?: number;
}

export interface SdfEmitterOptions extends BaseEmitterOptions {
  readonly bounds: SimulationBounds;
  readonly sdf: (x: number, y: number) => number;
  readonly maxAttempts?: number;
}

export interface GridEmitterOptions extends BaseEmitterOptions {
  readonly bounds: SimulationBounds;
  readonly columns: number;
  readonly rows: number;
  readonly jitter?: number;
}

export interface TrailRecordOptions {
  readonly width?: number | ((particle: number, buffer: ParticleBuffer) => number);
  readonly alpha?: number | ((particle: number, buffer: ParticleBuffer) => number);
  readonly age?: number | ((particle: number, buffer: ParticleBuffer) => number);
}

export interface TrailExtractionOptions {
  readonly minPoints?: number;
  readonly includeInactive?: boolean;
  readonly includeUnwritten?: boolean;
  readonly simplifyDistance?: number;
  readonly widthTaper?: 'none' | 'linear' | 'smoothstep';
  readonly alphaTaper?: 'none' | 'linear' | 'smoothstep';
}

export interface ArriveSteeringOptions {
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
  readonly target: Vec2;
  readonly maxSpeed: number;
  readonly maxForce: number;
  readonly arrivalRadius: number;
}

export interface WanderSteeringOptions {
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
  readonly wanderRadius: number;
  readonly wanderDistance: number;
  readonly wanderJitter: number;
  readonly maxForce: number;
}

export interface ParticleSpatialIndex {
  readonly cellSize: number;
  readonly bounds: SimulationBounds;
  readonly head: Int32Array;
  readonly next: Int32Array;
  readonly columns: number;
  readonly rows: number;
}

export interface BoidSystem {
  readonly particles: ParticleBuffer;
  readonly trails?: ParticleTrailBuffer;
  readonly spatialIndex: ParticleSpatialIndex;
  time: number;
  stepCount: number;
}

export interface BoidRules {
  readonly perceptionRadius: number;
  readonly separationRadius: number;
  readonly separationWeight: number;
  readonly alignmentWeight: number;
  readonly cohesionWeight: number;
  readonly targetWeight?: number;
  readonly avoidBoundsWeight?: number;
  readonly maxSpeed: number;
  readonly maxForce: number;
}

export interface BoidSystemOptions {
  readonly count: number;
  readonly bounds: SimulationBounds;
  readonly trailLength?: number;
  readonly speciesCount?: number;
  readonly initialSpeed?: number | readonly [min: number, max: number];
  readonly radius?: number;
}

export interface BoidStepOptions {
  readonly dt: number;
  readonly boundary?: BoundaryPolicy;
  readonly target?: Vec2;
  readonly matchSpecies?: boolean;
}

export interface BoidStepResult {
  readonly alive: number;
  readonly neighborChecks: number;
  readonly averageNeighborCount: number;
}

export interface ParticleLifeRules {
  readonly speciesCount: number;
  readonly force: Float32Array;
  readonly radius: Float32Array;
  readonly friction: number;
  readonly maxSpeed?: number;
}

export interface ParticleLifeSystem {
  readonly particles: ParticleBuffer;
  readonly spatialIndex: ParticleSpatialIndex;
  readonly trails?: ParticleTrailBuffer;
  time: number;
  stepCount: number;
}

export interface ParticleLifeSystemOptions {
  readonly count: number;
  readonly bounds: SimulationBounds;
  readonly speciesCount: number;
  readonly trailLength?: number;
  readonly initialSpeed?: number | readonly [min: number, max: number];
}

export interface RandomParticleLifeRulesOptions {
  readonly speciesCount: number;
  readonly forceRange: readonly [min: number, max: number];
  readonly radiusRange: readonly [min: number, max: number];
  readonly friction?: number;
}

export interface ParticleLifeStepOptions {
  readonly dt: number;
  readonly boundary?: BoundaryPolicy;
}

export interface ParticleLifeStepResult {
  readonly alive: number;
  readonly pairChecks: number;
}

export interface GridCell {
  readonly col: number;
  readonly row: number;
}

export interface GridCellSeed extends GridCell {
  readonly value?: number;
}

export type CellularNeighborhood = 'vonNeumann' | 'moore';
export type CellularBoundaryMode = 'dead' | 'wrap' | 'clamp';

export interface CellularGrid {
  readonly columns: number;
  readonly rows: number;
  current: Uint8Array;
  next: Uint8Array;
  generation: number;
}

export interface CellularGridOptions {
  readonly columns: number;
  readonly rows: number;
  readonly fill?: number;
}

export interface LifeLikeRule {
  readonly birth: readonly number[];
  readonly survive: readonly number[];
}

export interface TotalisticRule {
  readonly states: number;
  readonly neighborhood: CellularNeighborhood;
  nextState(current: number, neighborSum: number, neighborCounts: readonly number[]): number;
}

export interface CellularStepOptions {
  readonly neighborhood?: CellularNeighborhood;
  readonly boundary?: CellularBoundaryMode;
  readonly swap?: boolean;
  readonly radius?: number;
  readonly birthProbability?: number;
  readonly surviveProbability?: number;
}

export interface CyclicCellularOptions extends CellularStepOptions {
  readonly states: number;
  readonly threshold: number;
}

export interface ElementaryCaRow {
  readonly width: number;
  current: Uint8Array;
  next: Uint8Array;
  readonly rule: number;
  generation: number;
}

export interface ElementaryCaRowOptions {
  readonly width: number;
  readonly rule: number;
  readonly fill?: number;
}

export interface ElementaryCaStepOptions {
  readonly boundary?: 'dead' | 'wrap';
  readonly swap?: boolean;
}

export type DlaNeighborhood = '4' | '8';
export type DlaSpawnMode = 'circle' | 'edge' | 'rect';

export interface DlaGrid {
  readonly columns: number;
  readonly rows: number;
  readonly occupied: Uint8Array;
  readonly age: Int32Array;
  readonly originCol: number;
  readonly originRow: number;
  occupiedCount: number;
  generation: number;
}

export interface DlaWalkerBuffer {
  readonly capacity: number;
  count: number;
  readonly col: Int32Array;
  readonly row: Int32Array;
  readonly steps: Int32Array;
  readonly active: Uint8Array;
}

export interface DlaGridOptions {
  readonly columns: number;
  readonly rows: number;
  readonly originCol?: number;
  readonly originRow?: number;
}

export interface DlaSpawnOptions {
  readonly count: number;
  readonly mode?: DlaSpawnMode;
  readonly launchRadius?: number;
  readonly center?: GridCell;
}

export interface DlaStepOptions {
  readonly neighborhood?: DlaNeighborhood;
  readonly walkerStepsPerFrame?: number;
  readonly maxStickCount?: number;
  readonly killRadius?: number;
  readonly spawn?: DlaSpawnOptions;
  readonly bias?: Vec2;
  readonly stickProbability?: number;
}

export interface DlaStepResult {
  readonly moved: number;
  readonly stuck: number;
  readonly respawned: number;
  readonly active: number;
}

export interface GrayScottGrid {
  readonly columns: number;
  readonly rows: number;
  a: Float32Array;
  b: Float32Array;
  nextA: Float32Array;
  nextB: Float32Array;
  generation: number;
}

export interface GrayScottGridOptions {
  readonly columns: number;
  readonly rows: number;
  readonly fillA?: number;
  readonly fillB?: number;
}

export interface GrayScottAnisotropy {
  readonly angle: number | Float32Array;
  readonly strength: number;
}

export interface GrayScottParams {
  readonly diffusionA: number;
  readonly diffusionB: number;
  readonly feed: number;
  readonly kill: number;
  readonly dt: number;
  readonly feedMap?: Float32Array;
  readonly killMap?: Float32Array;
  readonly anisotropy?: GrayScottAnisotropy;
}

export interface GrayScottSeedPatch {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly a?: number;
  readonly b?: number;
}

export interface GrayScottNoiseSeedOptions {
  readonly probability: number;
  readonly bRange?: readonly [min: number, max: number];
}

export interface GrayScottStepOptions {
  readonly boundary?: 'clamp' | 'wrap';
  readonly iterations?: number;
  readonly swap?: boolean;
}

export type GrayScottScalarMode = 'a' | 'b' | 'difference' | 'bMinusA';

export type AttractorKind =
  | 'clifford'
  | 'dejong'
  | 'hopalong'
  | 'svensson'
  | 'bedhead'
  | 'fractalDream'
  | 'ikeda'
  | 'gumowskiMira'
  | 'tinkerbell';

export interface AttractorState {
  x: number;
  y: number;
}

export interface CliffordAttractorParams { readonly a: number; readonly b: number; readonly c: number; readonly d: number; }
export interface DeJongAttractorParams { readonly a: number; readonly b: number; readonly c: number; readonly d: number; }
export interface HopalongAttractorParams { readonly a: number; readonly b: number; readonly c: number; }
export interface SvenssonAttractorParams { readonly a: number; readonly b: number; readonly c: number; readonly d: number; }
export interface BedheadAttractorParams { readonly a: number; readonly b: number; }
export interface FractalDreamAttractorParams { readonly a: number; readonly b: number; readonly c: number; readonly d: number; }
export interface IkedaAttractorParams { readonly u: number; }
export interface GumowskiMiraAttractorParams { readonly a: number; readonly b: number; }
export interface TinkerbellAttractorParams { readonly a: number; readonly b: number; readonly c: number; readonly d: number; }

export interface AttractorParamsByKind {
  readonly clifford: CliffordAttractorParams;
  readonly dejong: DeJongAttractorParams;
  readonly hopalong: HopalongAttractorParams;
  readonly svensson: SvenssonAttractorParams;
  readonly bedhead: BedheadAttractorParams;
  readonly fractalDream: FractalDreamAttractorParams;
  readonly ikeda: IkedaAttractorParams;
  readonly gumowskiMira: GumowskiMiraAttractorParams;
  readonly tinkerbell: TinkerbellAttractorParams;
}

export type AttractorParams = AttractorParamsByKind[AttractorKind];

export interface AttractorSampleOptions {
  readonly count: number;
  readonly burnIn?: number;
  readonly scale?: number;
  readonly offset?: Vec2;
  readonly stopOnNonFinite?: boolean;
}

export interface PhysarumGrid {
  readonly columns: number;
  readonly rows: number;
  trail: Float32Array;
  nextTrail: Float32Array;
}

export interface PhysarumAgentBuffer {
  readonly capacity: number;
  count: number;
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly heading: Float32Array;
  readonly species: Uint8Array;
  readonly active: Uint8Array;
}

export interface PhysarumSystem {
  readonly agents: PhysarumAgentBuffer;
  readonly grid: PhysarumGrid;
  readonly bounds: SimulationBounds;
  time: number;
  stepCount: number;
}

export interface PhysarumRules {
  readonly sensorDistance: number;
  readonly sensorAngle: number;
  readonly turnSpeed: number;
  readonly moveSpeed: number;
  readonly depositAmount: number;
  readonly decayRate: number;
  readonly diffuseRadius: number;
  readonly diffuseWeight: number;
}

export interface PhysarumSystemOptions {
  readonly agentCount: number;
  readonly gridColumns: number;
  readonly gridRows: number;
  readonly bounds: SimulationBounds;
  readonly speciesCount?: number;
  readonly initialSpeed?: number;
}

export interface PhysarumStepOptions {
  readonly dt: number;
  readonly boundary?: BoundaryPolicy;
}

export interface PhysarumStepResult {
  readonly alive: number;
  readonly deposited: number;
}

export interface ConstraintBuffer {
  readonly capacity: number;
  count: number;
  readonly indexA: Uint32Array;
  readonly indexB: Uint32Array;
  readonly restLength: Float32Array;
  readonly stiffness: Float32Array;
}

export interface ConstraintSolveOptions {
  readonly iterations: number;
  readonly damping?: number;
}

export interface DifferentialGrowthTopology {
  readonly capacity: number;
  readonly next: Int32Array;
  readonly previous: Int32Array;
  head: number;
  tail: number;
}

export interface DifferentialGrowthSystem {
  readonly particles: ParticleBuffer;
  readonly constraints: ConstraintBuffer;
  readonly topology: DifferentialGrowthTopology;
  readonly spatialIndex: ParticleSpatialIndex;
  readonly closed: boolean;
  readonly repulsionRadius: number;
  readonly repulsionStrength: number;
  readonly maxEdgeLength: number;
  readonly minEdgeLength: number;
  readonly constraintIterations: number;
  time: number;
  stepCount: number;
}

export interface DifferentialGrowthOptions {
  readonly points: readonly Vec2[];
  readonly nodeCapacity: number;
  readonly closed?: boolean;
  readonly repulsionRadius: number;
  readonly repulsionStrength: number;
  readonly maxEdgeLength: number;
  readonly minEdgeLength?: number;
  readonly constraintIterations?: number;
  readonly bounds?: SimulationBounds;
}

export interface DifferentialGrowthStepOptions {
  readonly dt: number;
  readonly subdivide?: boolean;
  readonly boundary?: BoundaryPolicy;
}

export interface DifferentialGrowthStepResult {
  readonly nodeCount: number;
  readonly subdivided: number;
  readonly constraintIterations: number;
}

export interface SpaceColonizationTree {
  readonly nodeCapacity: number;
  nodeCount: number;
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly parent: Int32Array;
  readonly depth: Uint16Array;
  readonly active: Uint8Array;
}

export interface SpaceColonizationAttractors {
  readonly capacity: number;
  count: number;
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly consumed: Uint8Array;
}

export interface SpaceColonizationSystem {
  readonly tree: SpaceColonizationTree;
  readonly attractors: SpaceColonizationAttractors;
  readonly perceptionRadius: number;
  readonly killDistance: number;
  readonly stepLength: number;
  readonly branchAngleLimit: number;
  time: number;
  stepCount: number;
}

export interface SpaceColonizationOptions {
  readonly nodeCapacity: number;
  readonly attractorCount: number;
  readonly attractorBounds: SimulationBounds;
  readonly rootPositions: readonly Vec2[];
  readonly perceptionRadius: number;
  readonly killDistance: number;
  readonly stepLength: number;
  readonly branchAngleLimit?: number;
}

export interface SpaceColonizationStepOptions {
  readonly maxGrowth?: number;
}

export interface SpaceColonizationStepResult {
  readonly grown: number;
  readonly consumed: number;
  readonly activeAttractors: number;
  readonly activeTips: number;
}

export type SimulationMode =
  | 'particles'
  | 'forces'
  | 'field'
  | 'boids'
  | 'particleLife'
  | 'cellular'
  | 'elementaryCa'
  | 'dla'
  | 'reactionDiffusion'
  | 'attractors'
  | 'physarum'
  | 'constraints'
  | 'differentialGrowth'
  | 'spaceColonization';

export type { Segment, Vec2 };
