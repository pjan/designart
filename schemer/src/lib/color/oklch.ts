// OKLCH ↔ sRGB conversion pipeline
// Based on Bjorn Ottosson's reference: https://bottosson.github.io/posts/oklab/

// --- sRGB Gamma Transfer ---

export function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function linearToSrgb(c: number): number {
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

// --- Hex ↔ sRGB [0,1] ---

export function hexToSrgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16) / 255,
    parseInt(h.slice(2, 4), 16) / 255,
    parseInt(h.slice(4, 6), 16) / 255,
  ];
}

export function srgbToHex(rgb: [number, number, number]): string {
  return (
    '#' +
    rgb
      .map((c) => {
        const byte = Math.round(Math.max(0, Math.min(1, c)) * 255);
        return byte.toString(16).padStart(2, '0');
      })
      .join('')
  );
}

// --- sRGB [0,1] ↔ Linear RGB ---

export function srgbToLinearRgb(rgb: [number, number, number]): [number, number, number] {
  return rgb.map(srgbToLinear) as [number, number, number];
}

export function linearRgbToSrgb(lrgb: [number, number, number]): [number, number, number] {
  return lrgb.map(linearToSrgb) as [number, number, number];
}

// --- Linear RGB ↔ OKLAB ---
// Direct path using Ottosson's optimized matrices (no XYZ intermediate)

export function linearRgbToOklab(lrgb: [number, number, number]): [number, number, number] {
  const [r, g, b] = lrgb;

  // Linear sRGB to LMS
  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;

  // Cube root
  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  // LMS' to Lab
  return [
    0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_,
    1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_,
    0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_,
  ];
}

export function oklabToLinearRgb(lab: [number, number, number]): [number, number, number] {
  const [L, a, b] = lab;

  // Lab to LMS'
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;

  // Cube
  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  // LMS to linear sRGB
  return [
    +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

// --- OKLAB ↔ OKLCH (polar conversion) ---

export function oklabToOklch(lab: [number, number, number]): [number, number, number] {
  const [L, a, b] = lab;
  const C = Math.sqrt(a * a + b * b);
  let H = Math.atan2(b, a) * (180 / Math.PI);
  if (H < 0) H += 360;
  return [L, C, H];
}

export function oklchToOklab(lch: [number, number, number]): [number, number, number] {
  const [L, C, H] = lch;
  const hRad = H * (Math.PI / 180);
  return [L, C * Math.cos(hRad), C * Math.sin(hRad)];
}

// --- Composed Convenience Functions ---

export function oklchToSrgb(lch: [number, number, number]): [number, number, number] {
  const lab = oklchToOklab(lch);
  const lrgb = oklabToLinearRgb(lab);
  return linearRgbToSrgb(lrgb);
}

export function srgbToOklch(rgb: [number, number, number]): [number, number, number] {
  const lrgb = srgbToLinearRgb(rgb);
  const lab = linearRgbToOklab(lrgb);
  return oklabToOklch(lab);
}

export function oklchToHex(lch: [number, number, number]): string {
  return srgbToHex(oklchToSrgb(lch));
}

export function hexToOklch(hex: string): [number, number, number] {
  return srgbToOklch(hexToSrgb(hex));
}
