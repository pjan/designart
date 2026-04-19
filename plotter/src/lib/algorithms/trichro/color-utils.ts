export type RgbColor = readonly [number, number, number];
export type RgbaColor = readonly [number, number, number, number];
export type HslColor = [number, number, number];

export function hexToRgb(hex: string): RgbColor {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!match) return [0, 0, 0];
  const [, redHex = '00', greenHex = '00', blueHex = '00'] = match;
  return [parseInt(redHex, 16), parseInt(greenHex, 16), parseInt(blueHex, 16)];
}

export function rgbToHex([red, green, blue]: RgbColor): string {
  return `#${[red, green, blue]
    .map((value) => Math.max(0, Math.min(255, value)).toString(16).padStart(2, '0'))
    .join('')}`;
}

export function hexToRgba(hex: string, alpha = 1): RgbaColor {
  const [red, green, blue] = hexToRgb(hex);
  return [red / 255, green / 255, blue / 255, alpha];
}

export function hexToHsl(hex: string): HslColor {
  const [r, g, b] = hexToRgb(hex);
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  if (max === min) return [0, 0, lightness];

  const delta = max - min;
  const saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
  let hue =
    max === red
      ? (green - blue) / delta + (green < blue ? 6 : 0)
      : max === green
        ? (blue - red) / delta + 2
        : (red - green) / delta + 4;
  hue /= 6;
  return [hue, saturation, lightness];
}

export function hslToHex([h, s, l]: HslColor): string {
  const hue2rgb = (p: number, q: number, t: number): number => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };

  if (s === 0) {
    const value = Math.round(l * 255);
    return rgbToHex([value, value, value]);
  }

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return rgbToHex([
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  ]);
}

export function grayscaleHex(hex: string): string {
  const [red, green, blue] = hexToRgb(hex);
  const gray = Math.round(red * 0.299 + green * 0.587 + blue * 0.114);
  const component = gray.toString(16).padStart(2, '0');
  return `#${component}${component}${component}`;
}
