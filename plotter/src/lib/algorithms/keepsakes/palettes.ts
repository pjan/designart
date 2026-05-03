export interface KeepsakesColorPair {
  fill: string;
  stroke: string;
}

export interface KeepsakesPalette {
  name: string;
  background: string;
  frame: string;
  main: KeepsakesColorPair;
  accents: KeepsakesColorPair[];
  expertOnly?: boolean;
}

type SourceAccent = readonly [fill: string, stroke?: string | 1];
type SourcePalette = readonly [
  base: readonly string[],
  accents: readonly SourceAccent[],
];

const SOURCE_PALETTES: readonly SourcePalette[] = [
  [
    ['#192120', '#96A9A9', '#212928'],
    [['#2C4240'], ['#576A6A'], ['#859798', 1], ['#96A9A9', 1], ['#B1CCCC', 1]],
  ],
  [
    ['#170406', '#E6867C', '#2B1416'],
    [
      ['#1294B5', 1],
      ['#781823'],
      ['#F2632C', 1],
      ['#F8952C', 1],
      ['#E6867C', 1],
      ['#DF3C29', 1],
      ['#C90E56', 1],
      ['#C90E56', 1],
    ],
  ],
  [
    ['#E8D1A7', '#0A0700', '#C2AF8C'],
    [
      ['#291B00', '#7A6E58'],
      ['#FFA600'],
      ['#F95426'],
      ['#F40558'],
      ['#895C97'],
      ['#308599'],
      ['#16B7AF'],
      ['#02C1BC'],
    ],
  ],
  [
    ['#141310', '#ABA498', '#1F1C16'],
    [['#46E0BC', 1], ['#A3E07D', 1], ['#FF9241', 1], ['#FF6C43', 1], ['#FF4545', 1]],
  ],
  [
    ['#1F1C18', '#ECE3D1', '#26221D'],
    [['#ECE3D1', 1]],
  ],
  [
    ['#ECE3D1', '#1F1C18', '#CCC4B6'],
    [['#1F1C18', '#969186']],
  ],
  [
    ['#1F1C18', '#BFB8AA', '#292825'],
    [
      ['#0897a7', 1],
      ['#0f4b6f'],
      ['#553864'],
      ['#fe8e8d', 1],
      ['#ff4a73', 1],
      ['#fd3416', 1],
      ['#fe6400', 1],
      ['#feba01', 1],
    ],
  ],
  [
    ['#140908', '#DA3031', '#24110F'],
    [['#FF3030', 1], ['#B42424', 1], ['#8F1E1E', 1], ['#691717', 1]],
  ],
  [
    ['#07090D', '#2A89BD', '#0F1B26'],
    [['#45C4FF', 1], ['#3CAFE2', 1], ['#329AC5', 1], ['#1E6F8A', 1]],
  ],
  [
    ['#070D0B', '#25A892', '#10211D'],
    [['#45FFDD', 1], ['#32C5AC', 1], ['#28A894', 1], ['#1E8A7B', 1]],
  ],
  [
    ['#e0d7c5', '#0F0B0A', '#C7BEAF'],
    [['#53B8C4'], ['#3F92B3'], ['#244654'], ['#362D2D'], ['#683421'], ['#B95A2A'], ['#EE9643'], ['#F8D870']],
  ],
  [
    ['#F2A57E', '#140C21', '#C98665'],
    [['#221735'], ['#5A2241'], ['#AD344C'], ['#DE2F52'], ['#D95745']],
  ],
  [
    ['#EDE5BE', '#1e2422', '#BDB697'],
    [
      ['#553864', '#B98FCF'],
      ['#1e2422', '#717A76'],
      ['#08a61d'],
      ['#86d0ab'],
      ['#0897a7'],
      ['#0f4b6f'],
      ['#fd3416'],
      ['#fe6400'],
      ['#feba01'],
      ['#fe8e8d'],
      ['#ff4a73'],
    ],
  ],
  [
    ['#0C273D', '#D48A1C', '#0E2E47'],
    [['#FFB545', 1], ['#f1aa3c', 1], ['#D48A1C', 1]],
  ],
  [
    ['#1E0533', '#CE99FF', '#280F3D'],
    [['#7320C7'], ['#5a189a'], ['#FFD591', 1], ['#ff8500', 1], ['#ff6d00', 1], ['#8D27F2', 1], ['#4C1282']],
  ],
  [
    ['#e0d7c5', '#121a33', '#BAB3A4'],
    [
      ['#121a33'],
      ['#315f8c'],
      ['#7ca9bf'],
      ['#9BC9B3'],
      ['#67AB86'],
      ['#fcd265'],
      ['#fcbc19'],
      ['#e67d32'],
      ['#f7b1a1'],
      ['#d12a2f'],
      ['#db4f54'],
    ],
  ],
];

const CURATED_PALETTE_TO_SOURCE_INDEX: Record<string, number> = {
  Serenity: 15,
  Nostromo: 4,
  Sulaco: 5,
  Caldari: 10,
  Ghostblood: 9,
  Solaris: 6,
  Genestealer: 11,
  'Cinder King': 7,
  Sylphrena: 8,
  Auberon: 12,
  'Event Horizon': 14,
  Amarr: 13,
  Barbapiccola: 2,
  'Grey Area': 0,
  Arrakis: 1,
  Heon: 3,
};

function createColorPair(fill: string, stroke: string): KeepsakesColorPair {
  return { fill, stroke };
}

function createPalette(name: string, sourceIndex: number): KeepsakesPalette {
  const source = SOURCE_PALETTES[sourceIndex];
  if (!source) {
    throw new Error(`Unknown Keepsakes source palette index: ${sourceIndex}`);
  }

  const [base, accents] = source;
  const main = base.length > 3
    ? createColorPair(base[3] ?? base[0] ?? '#000000', base[0] ?? '#000000')
    : createColorPair(base[0] ?? '#000000', base[1] ?? '#ffffff');

  return {
    name,
    background: base[0] ?? '#000000',
    frame: base[2] ?? base[0] ?? '#000000',
    main,
    accents: accents.map(([fill, stroke]) => {
      let resolvedStroke = main.stroke;
      if (stroke === 1) resolvedStroke = main.fill;
      else if (typeof stroke === 'string') resolvedStroke = stroke;
      return createColorPair(fill, resolvedStroke);
    }),
    expertOnly: accents.length <= 1,
  };
}

export const KEEPSAKES_PALETTES: readonly KeepsakesPalette[] = Object.entries(
  CURATED_PALETTE_TO_SOURCE_INDEX,
).map(([name, sourceIndex]) => createPalette(name, sourceIndex));

export const KEEPSAKES_PALETTE_NAMES = KEEPSAKES_PALETTES.map((palette) => palette.name);

export const KEEPSAKES_EXPLORE_PALETTE_NAMES = KEEPSAKES_PALETTES
  .filter((palette) => !palette.expertOnly)
  .map((palette) => palette.name);

export function getKeepsakesPalette(name: string): KeepsakesPalette {
  const fallback = KEEPSAKES_PALETTES[0];
  if (!fallback) {
    throw new Error('Keepsakes palettes are not configured');
  }
  return KEEPSAKES_PALETTES.find((palette) => palette.name === name) ?? fallback;
}
