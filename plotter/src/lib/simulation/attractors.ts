import type {
  AttractorKind,
  AttractorParamsByKind,
  AttractorSampleOptions,
  AttractorState,
  BedheadAttractorParams,
  CliffordAttractorParams,
  DeJongAttractorParams,
  FractalDreamAttractorParams,
  GumowskiMiraAttractorParams,
  HopalongAttractorParams,
  IkedaAttractorParams,
  SvenssonAttractorParams,
  TinkerbellAttractorParams,
  Vec2,
} from './types.ts';

export function stepCliffordAttractor(state: AttractorState, params: CliffordAttractorParams): AttractorState {
  return {
    x: Math.sin(params.a * state.y) + params.c * Math.cos(params.a * state.x),
    y: Math.sin(params.b * state.x) + params.d * Math.cos(params.b * state.y),
  };
}

export function stepDeJongAttractor(state: AttractorState, params: DeJongAttractorParams): AttractorState {
  return {
    x: Math.sin(params.a * state.y) - Math.cos(params.b * state.x),
    y: Math.sin(params.c * state.x) - Math.cos(params.d * state.y),
  };
}

export function stepHopalongAttractor(state: AttractorState, params: HopalongAttractorParams): AttractorState {
  return {
    x: state.y - Math.sign(state.x) * Math.sqrt(Math.abs(params.b * state.x - params.c)),
    y: params.a - state.x,
  };
}

export function stepSvenssonAttractor(state: AttractorState, params: SvenssonAttractorParams): AttractorState {
  return {
    x: params.d * Math.sin(params.a * state.x) - Math.sin(params.b * state.y),
    y: params.c * Math.cos(params.a * state.x) + Math.cos(params.b * state.y),
  };
}

export function stepBedheadAttractor(state: AttractorState, params: BedheadAttractorParams): AttractorState {
  return {
    x: Math.sin(state.x * state.y / params.b) * state.y + Math.cos(params.a * state.x - state.y),
    y: state.x + Math.sin(state.y) / params.b,
  };
}

export function stepFractalDreamAttractor(state: AttractorState, params: FractalDreamAttractorParams): AttractorState {
  return {
    x: Math.sin(state.y * params.b) + params.c * Math.sin(state.x * params.b),
    y: Math.sin(state.x * params.a) + params.d * Math.sin(state.y * params.a),
  };
}

export function stepIkedaAttractor(state: AttractorState, params: IkedaAttractorParams): AttractorState {
  const t = 0.4 - 6 / (1 + state.x * state.x + state.y * state.y);
  return {
    x: 1 + params.u * (state.x * Math.cos(t) - state.y * Math.sin(t)),
    y: params.u * (state.x * Math.sin(t) + state.y * Math.cos(t)),
  };
}

export function stepGumowskiMiraAttractor(state: AttractorState, params: GumowskiMiraAttractorParams): AttractorState {
  const w = params.a * state.x + (1 - params.a) * 2 * state.x * state.x / (1 + state.x * state.x);
  return { x: params.b * state.y + w, y: w - state.x };
}

export function stepTinkerbellAttractor(state: AttractorState, params: TinkerbellAttractorParams): AttractorState {
  return {
    x: state.x * state.x - state.y * state.y + params.a * state.x + params.b * state.y,
    y: 2 * state.x * state.y + params.c * state.x + params.d * state.y,
  };
}

function stepAttractor<K extends AttractorKind>(kind: K, state: AttractorState, params: AttractorParamsByKind[K]): AttractorState {
  switch (kind) {
    case 'clifford': return stepCliffordAttractor(state, params as CliffordAttractorParams);
    case 'dejong': return stepDeJongAttractor(state, params as DeJongAttractorParams);
    case 'hopalong': return stepHopalongAttractor(state, params as HopalongAttractorParams);
    case 'svensson': return stepSvenssonAttractor(state, params as SvenssonAttractorParams);
    case 'bedhead': return stepBedheadAttractor(state, params as BedheadAttractorParams);
    case 'fractalDream': return stepFractalDreamAttractor(state, params as FractalDreamAttractorParams);
    case 'ikeda': return stepIkedaAttractor(state, params as IkedaAttractorParams);
    case 'gumowskiMira': return stepGumowskiMiraAttractor(state, params as GumowskiMiraAttractorParams);
    case 'tinkerbell': return stepTinkerbellAttractor(state, params as TinkerbellAttractorParams);
  }
}

export function sampleAttractorTrajectory<K extends AttractorKind>(
  kind: K,
  state: AttractorState,
  params: AttractorParamsByKind[K],
  options: AttractorSampleOptions,
): readonly Vec2[] {
  let current = { ...state };
  for (let i = 0; i < (options.burnIn ?? 0); i++) current = stepAttractor(kind, current, params);
  const points: Vec2[] = [];
  const scale = options.scale ?? 1;
  const offset = options.offset ?? { x: 0, y: 0 };
  for (let i = 0; i < options.count; i++) {
    current = stepAttractor(kind, current, params);
    if (!Number.isFinite(current.x) || !Number.isFinite(current.y)) {
      if (options.stopOnNonFinite !== false) break;
      continue;
    }
    points.push({ x: current.x * scale + offset.x, y: current.y * scale + offset.y });
  }
  return points;
}
