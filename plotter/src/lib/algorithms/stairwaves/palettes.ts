export interface StairwavesPalette {
  name: StairwavesPaletteName;
  colors: string[];
  border: string[];
  outline: string[];
}

export const STAIRWAVES_PALETTE_NAMES = [
  'Pink & Cream',
  'Sand & Sea',
  'Splendor',
  'Santorini',
  'The Blues',
  'The Cyans',
  'Rainbow',
  'The Ambers',
  'The Browns',
  'Wingspan',
  'Ticket to Ride',
  'Wimbledon',
  'Root',
  'The Greys',
  'The Purples',
  'Scythe',
  'Patchwork',
] as const;

export type StairwavesPaletteName = (typeof STAIRWAVES_PALETTE_NAMES)[number];

const COLOR_GOLD = '#fbbb46';
const COLOR_SANTORINI_DARK = '#363c1e';
const COLOR_OFF_WHITE = '#fcfdfd';
const COLOR_PURPLE_MIST = '#EFE6F9';
const COLOR_SKY = '#E5F2FB';
const COLOR_BLUE = '#2395F5';
const COLOR_CYAN_PALE = '#DFF7F9';
const COLOR_CYAN = '#02BCD1';
const COLOR_AMBER_PALE = '#FFF7E2';
const COLOR_AMBER = '#FEC009';
const COLOR_BROWN_PALE = '#F0EBE7';
const COLOR_WHITE = '#FAFAFA';
const COLOR_GREY_PALE = '#EAEFF3';
const COLOR_SPLENDOR_BORDER = '#FCE9C6';
const COLOR_WINGSPAN_BORDER = '#FFFCC9';
const COLOR_TICKET_BORDER = '#EDE7D9';
const COLOR_WIMBLEDON_BORDER = '#FBF5E9';
const COLOR_ROOT_BORDER = '#639AA0';
const COLOR_SCYTHE_BORDER = '#EAE2CD';
const COLOR_PATCHWORK_BORDER = '#E8DBBB';
const COLOR_SAND_AND_SEA_BORDER = '#EEEAE1';
const COLOR_PINK_AND_CREAM_BORDER = '#F2DBBD';

function repeatPaletteSwatches(swatches: string[]): string[] {
  return Array.from({ length: 50 }, () => swatches).flat();
}

export const STAIRWAVES_PALETTES: readonly StairwavesPalette[] = [
  {
    name: 'Pink & Cream',
    colors: repeatPaletteSwatches(['#ED817D', COLOR_PINK_AND_CREAM_BORDER]),
    border: [COLOR_PINK_AND_CREAM_BORDER],
    outline: [COLOR_PINK_AND_CREAM_BORDER],
  },
  {
    name: 'Sand & Sea',
    colors: repeatPaletteSwatches([
      '#193970',
      '#1E7690',
      '#008D9B',
      '#74AEA8',
      '#FCDDAE',
      '#FCAE6E',
      '#F4723E',
      '#CA341D',
    ]),
    border: [COLOR_SAND_AND_SEA_BORDER],
    outline: [COLOR_SAND_AND_SEA_BORDER],
  },
  {
    name: 'Splendor',
    colors: repeatPaletteSwatches(['#54906C', '#FBC364', '#6062B2', '#E7434E']),
    border: [COLOR_SPLENDOR_BORDER],
    outline: [COLOR_SPLENDOR_BORDER],
  },
  {
    name: 'Santorini',
    colors: repeatPaletteSwatches([COLOR_SANTORINI_DARK, COLOR_GOLD, '#1a9ed3', '#f76f54']),
    border: [COLOR_OFF_WHITE, COLOR_GOLD, COLOR_SANTORINI_DARK],
    outline: [COLOR_OFF_WHITE],
  },
  {
    name: 'The Blues',
    colors: repeatPaletteSwatches([
      COLOR_SKY,
      '#BBDEFA',
      '#90CAF8',
      '#64B5F6',
      '#42A6F4',
      COLOR_BLUE,
      '#1D89E4',
      '#1976D3',
      '#1564C0',
      '#0E47A1',
    ]),
    border: [COLOR_SKY],
    outline: [COLOR_SKY],
  },
  {
    name: 'The Cyans',
    colors: repeatPaletteSwatches([
      COLOR_CYAN_PALE,
      '#B1ECF2',
      '#80DEEA',
      '#4DD0E2',
      '#25C6DA',
      COLOR_CYAN,
      '#01ABC2',
      '#0396A6',
      '#00838D',
      '#016064',
    ]),
    border: [COLOR_CYAN_PALE],
    outline: [COLOR_CYAN_PALE],
  },
  {
    name: 'Rainbow',
    colors: repeatPaletteSwatches([
      '#F44238',
      '#EA1E65',
      '#952BB1',
      '#3F51B5',
      COLOR_BLUE,
      '#03A9F3',
      COLOR_CYAN,
      '#00968A',
      '#4EAF4E',
      '#8EC148',
      '#CDDC3B',
      '#F8EF38',
      COLOR_AMBER,
      '#FF9700',
      '#FD5820',
    ]),
    border: [COLOR_WHITE],
    outline: [COLOR_WHITE],
  },
  {
    name: 'The Ambers',
    colors: repeatPaletteSwatches([
      COLOR_AMBER_PALE,
      '#FFECB2',
      '#FFE083',
      '#FFD54F',
      '#FFC928',
      COLOR_AMBER,
      '#FFB200',
      '#FF9F00',
    ]),
    border: [COLOR_AMBER_PALE],
    outline: [COLOR_AMBER_PALE],
  },
  {
    name: 'The Browns',
    colors: repeatPaletteSwatches([
      COLOR_BROWN_PALE,
      '#D7CCC8',
      '#BCABA4',
      '#A0887E',
      '#8E6E63',
      '#7A5545',
      '#6D4D42',
      '#5D4038',
    ]),
    border: [COLOR_BROWN_PALE],
    outline: [COLOR_BROWN_PALE],
  },
  {
    name: 'Wingspan',
    colors: repeatPaletteSwatches(['#41B797', '#7B5770', '#EDA126', '#ED555D']),
    border: [COLOR_WINGSPAN_BORDER],
    outline: [COLOR_WINGSPAN_BORDER],
  },
  {
    name: 'Ticket to Ride',
    colors: repeatPaletteSwatches(['#D99300', '#418D81', '#E69FA3', '#0060AA', '#CF4610']),
    border: [COLOR_TICKET_BORDER],
    outline: [COLOR_TICKET_BORDER],
  },
  {
    name: 'Wimbledon',
    colors: repeatPaletteSwatches(['#6CC283', '#238DA5', '#9BD7CB']),
    border: [COLOR_WIMBLEDON_BORDER],
    outline: [COLOR_WIMBLEDON_BORDER],
  },
  {
    name: 'Root',
    colors: repeatPaletteSwatches([COLOR_ROOT_BORDER, '#EC6C26']),
    border: [COLOR_ROOT_BORDER],
    outline: [COLOR_ROOT_BORDER],
  },
  {
    name: 'The Greys',
    colors: repeatPaletteSwatches([
      COLOR_GREY_PALE,
      '#CFD8DD',
      '#B0BFC6',
      '#90A4AD',
      '#788F9D',
      '#5E7E8D',
      '#546F7A',
      '#465A65',
    ]),
    border: [COLOR_GREY_PALE],
    outline: [COLOR_GREY_PALE],
  },
  {
    name: 'The Purples',
    colors: repeatPaletteSwatches([
      COLOR_PURPLE_MIST,
      '#D0C4E8',
      '#B39DDB',
      '#9675CE',
      '#7E57C2',
      '#683AB7',
      '#5D35B0',
      '#512DA7',
    ]),
    border: [COLOR_PURPLE_MIST],
    outline: [COLOR_PURPLE_MIST],
  },
  {
    name: 'Scythe',
    colors: repeatPaletteSwatches(['#2D6969', '#A44028', '#D69D32']),
    border: [COLOR_SCYTHE_BORDER],
    outline: [COLOR_SCYTHE_BORDER],
  },
  {
    name: 'Patchwork',
    colors: repeatPaletteSwatches(['#8FA49F', '#6F8289', '#868F70', '#B98981', '#BA753B']),
    border: [COLOR_PATCHWORK_BORDER],
    outline: [COLOR_PATCHWORK_BORDER],
  },
];

export function getStairwavesPalette(name: string): StairwavesPalette {
  const palette = STAIRWAVES_PALETTES.find((item) => item.name === name);
  if (palette) return palette;
  const fallback = STAIRWAVES_PALETTES[0];
  if (!fallback) throw new Error('Stairwaves palette catalog is empty');
  return fallback;
}

export function cloneStairwavesPalette(name: string): StairwavesPalette {
  const palette = getStairwavesPalette(name);
  return {
    name: palette.name,
    colors: [...palette.colors],
    border: [...palette.border],
    outline: [...palette.outline],
  };
}
