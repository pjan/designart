// ─── Types ────────────────────────────────────────────────────────────────────

export interface FormulaPreset {
  name: string;
  formula: string;
  description: string;
}

export interface FormulaCategory {
  category: string;
  presets: FormulaPreset[];
}

// ─── Presets ──────────────────────────────────────────────────────────────────
// Formulas are JS expressions (or IIFEs) evaluated as: return <formula>
// Available: x, y, sin, cos, tan, atan2, sqrt, abs, pow, log, exp,
//            floor, ceil, round, min, max, PI, TWO_PI, HALF_PI, noise, dist

export const FORMULA_CATEGORIES: FormulaCategory[] = [
  {
    category: 'Classic',
    presets: [
      {
        name: 'Perlin Flow',
        formula: 'noise(x * 0.005, y * 0.005) * PI * 4',
        description: 'Classic Perlin noise flow field. Smooth, organic curves with natural-looking turbulence.',
      },
      {
        name: 'Wave Interference',
        formula: 'sin(x * 0.01) + cos(y * 0.008)',
        description: 'Two perpendicular sine waves create a rippling interference pattern with diagonal flow channels.',
      },
      {
        name: 'Vortex',
        formula: 'atan2(y - 750, x - 750) + HALF_PI',
        description: 'Pure rotation around the canvas centre. Curves flow in concentric circles.',
      },
      {
        name: 'Spiral',
        formula: 'atan2(y - 750, x - 750) + HALF_PI + dist(x, y, 750, 750) * 0.005',
        description: 'Vortex with radial pull — curves spiral inward or outward.',
      },
      {
        name: 'Concentric Ripples',
        formula: 'sin(dist(x, y, 750, 750) * 0.02) * PI',
        description: 'Radial distance creates concentric rings of alternating flow direction, like ripples in a pond.',
      },
      {
        name: 'Diagonal Waves + Noise',
        formula: 'sin((x + y) * 0.008) * PI + noise(x * 0.002, y * 0.002) * 2',
        description: 'Diagonal banded structure with organic perturbation. Combines geometric order with natural variation.',
      },
      {
        name: 'Concentrated Noise',
        formula: 'pow(noise(x * 0.003, y * 0.003), 2) * PI * 6 - PI',
        description: 'Squared Perlin noise concentrates energy — large calm regions punctuated by intense turbulent knots.',
      },
      {
        name: 'Phase Field',
        formula: 'atan2(cos(x * 0.008 + y * 0.005), sin(x * 0.005 - y * 0.008))',
        description: 'Phase of two coupled oscillators. Creates smooth, sweeping directional transitions.',
      },
    ],
  },
  {
    category: 'Fractal & Chaos',
    presets: [
      {
        name: 'Mandelbrot Escape',
        formula: '(function(){var zx=(x-750)/300,zy=(y-750)/300;for(var i=0;i<3;i++){var t=zx*zx-zy*zy+(x-750)/500;zy=2*zx*zy+(y-750)/500;zx=t;}return atan2(zy,zx);}())',
        description: 'Fractal filaments and cardioid boundaries — curves fork at the Mandelbrot set\'s edge.',
      },
      {
        name: 'Julia Drift',
        formula: '(function(){var zx=(x-750)/300,zy=(y-750)/300;for(var i=0;i<4;i++){var t=zx*zx-zy*zy-0.7;zy=2*zx*zy+0.27;zx=t;}return atan2(zy,zx);}())',
        description: 'Julia set with c = −0.7 + 0.27i. Symmetric dendrite branching with fractal filigree.',
      },
      {
        name: 'Lorenz Butterfly',
        formula: '(function(){var sx=(x-750)/150,sy=(y-750)/150;return atan2(10*(sy-sx),sx*(28-sy)-sy);}())',
        description: 'Two butterfly-wing lobes with chaotic switching at centre. Nearby curves may diverge to opposite wings.',
      },
      {
        name: 'Complex z²',
        formula: 'atan2(2*(x-750)*(y-750),(x-750)*(x-750)-(y-750)*(y-750))',
        description: 'The argument of z² on the complex plane. Two-fold symmetric with a singularity at centre.',
      },
    ],
  },
  {
    category: 'Physics',
    presets: [
      {
        name: 'Gravitational Lens',
        formula: '(function(){var dx=x-750,dy=y-750,r=sqrt(dx*dx+dy*dy)+10;return atan2(dy,dx)+HALF_PI*pow(120/r,1.5);}())',
        description: 'Horizontal flow warping around a central mass. Curves bend like light around a black hole.',
      },
      {
        name: 'Kelvin-Helmholtz',
        formula: '(function(){var ny=y-750,shear=ny>0?1:-1;return shear*HALF_PI+sin(x*0.008+abs(ny)*0.002)*cos(ny*0.015)*PI;}())',
        description: 'Two opposing flows with a rolling vortex chain along the boundary. The classic fluid instability seen in clouds.',
      },
      {
        name: 'Curl Noise',
        formula: '(function(){var e=5,n1=noise((x+e)*0.003,y*0.003),n2=noise((x-e)*0.003,y*0.003),n3=noise(x*0.003,(y+e)*0.003),n4=noise(x*0.003,(y-e)*0.003);return atan2(-(n1-n2),n3-n4);}())',
        description: 'Divergence-free field from Perlin noise finite differences. Perfectly uniform curve density.',
      },
    ],
  },
  {
    category: 'Biological',
    presets: [
      {
        name: 'Phyllotaxis',
        formula: 'atan2(y - 750, x - 750) + dist(x, y, 750, 750) * 0.00618',
        description: 'Golden-angle spiral like sunflower seeds. Fibonacci spiral families emerge at different radii.',
      },
      {
        name: 'Reaction-Diffusion',
        formula: '(function(){var a=sin(x*0.008+noise(x*0.005,y*0.005)*3),b=cos(y*0.008+noise(x*0.005+100,y*0.005)*3);return atan2(b,a)*1.5;}())',
        description: 'Labyrinthine stripes like animal markings — zebra, angelfish. A connected network of winding channels.',
      },
    ],
  },
  {
    category: 'Geometric',
    presets: [
      {
        name: 'Hexagonal Lattice',
        formula: '(function(){var f=0.006,a=sin(y*f),b=sin(x*f*0.866+y*f*0.5),c=sin(-x*f*0.866+y*f*0.5);return atan2(a-c,b-a);}())',
        description: 'Three wave sets at 60° angles create honeycomb cells. Flow circulates within each cell.',
      },
      {
        name: 'Penrose Quasicrystal',
        formula: '(function(){var f=0.005,a=0,b=0;for(var k=0;k<5;k++){var c=cos(k*PI*0.4),s=sin(k*PI*0.4);a+=cos((x*c+y*s)*f);b+=sin((x*c+y*s)*f);}return atan2(b,a);}())',
        description: 'Five-fold symmetric aperiodic tiling that never repeats. Mesmerising near-symmetry that always breaks.',
      },
      {
        name: 'Grid Cells',
        formula: 'sin(x * 0.003) * cos(y * 0.003) * PI * 2',
        description: 'Multiplied trig functions create a grid of alternating rotational cells — each swirls the opposite direction.',
      },
      {
        name: 'Woven',
        formula: 'atan2(sin(y * 0.005) * cos(x * 0.003), cos(y * 0.003) * sin(x * 0.005)) * 1.5',
        description: 'Interlocking trig functions produce a fabric-like weave pattern with crossing flow directions.',
      },
      {
        name: 'Trig Lattice',
        formula: 'atan2(sin(x * 0.01), cos(y * 0.01))',
        description: 'The atan2 of two oscillating functions produces a repeating lattice of angular transitions.',
      },
    ],
  },
  {
    category: 'Optical',
    presets: [
      {
        name: 'Moiré Zone Plate',
        formula: '(function(){var r1=dist(x,y,600,600)*0.015,r2=dist(x,y,900,900)*0.015;return atan2(sin(r1)-sin(r2),cos(r1)-cos(r2));}())',
        description: 'Two offset radial gratings create hyperbolic moiré fringes. Dense fringe regions alternate with open areas.',
      },
    ],
  },
  {
    category: 'Music & Frequency',
    presets: [
      {
        name: 'Harmonic Series',
        formula: '(function(){var f=0.004,a=0;for(var n=1;n<=7;n++){a+=sin(x*f*n)*cos(y*f*n)/n;}return a*PI;}())',
        description: 'Stacked overtones of a fundamental frequency. Broad stripes with progressively finer harmonics.',
      },
      {
        name: 'Shepard Tone Spiral',
        formula: '(function(){var r=log(dist(x,y,750,750)+1),a=atan2(y-750,x-750),s=0;for(var k=0;k<4;k++){s+=sin(a+r*pow(2,k));}return s;}())',
        description: 'Multiple octave layers create a paradoxical endless spiral — you can\'t tell if curves go in or out.',
      },
    ],
  },
];

// ─── Compilation & evaluation ─────────────────────────────────────────────────

// Formulas are user-supplied JS expressions. They run in the user's own browser
// only — no server execution. URL-shared formulas execute in the recipient's
// browser context; treat shared URLs as you would any untrusted link.

type CompiledFn = (...args: unknown[]) => number;

const formulaCache = new Map<string, CompiledFn | null>();

export function compileFormula(formula: string): CompiledFn | null {
  if (formulaCache.has(formula)) return formulaCache.get(formula) ?? null;
  try {
    // eslint-disable-next-line no-new-func
    const fn = new Function(
      'x', 'y',
      'sin', 'cos', 'tan', 'atan2', 'sqrt', 'abs',
      'PI', 'TWO_PI', 'HALF_PI',
      'noise', 'dist',
      'min', 'max', 'pow', 'log', 'exp',
      'floor', 'ceil', 'round',
      'return ' + formula + ';',
    ) as CompiledFn;
    formulaCache.set(formula, fn);
    return fn;
  } catch {
    formulaCache.set(formula, null);
    return null;
  }
}

export function evalFormula(
  formula: string,
  x: number,
  y: number,
  noise: (x: number, y?: number, z?: number) => number,
  dist: (x1: number, y1: number, x2: number, y2: number) => number,
): number {
  const fn = compileFormula(formula);
  if (!fn) return 0;
  try {
    const result = fn(
      x, y,
      Math.sin, Math.cos, Math.tan, Math.atan2, Math.sqrt, Math.abs,
      Math.PI, Math.PI * 2, Math.PI / 2,
      noise, dist,
      Math.min, Math.max, Math.pow, Math.log, Math.exp,
      Math.floor, Math.ceil, Math.round,
    ) as number;
    return isFinite(result) ? result : 0;
  } catch {
    return 0;
  }
}
