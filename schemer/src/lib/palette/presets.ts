// Default hue presets spanning the OKLCH hue wheel.
// Hue angles chosen for good perceptual separation and vibrant results.

// Gray is not listed here — it is always generated automatically
// by interpolating between the light and dark background colors.

export const DEFAULT_HUES: Array<{ name: string; H: number }> = [
  { name: 'Red', H: 25 },
  { name: 'Orange', H: 55 },
  { name: 'Yellow', H: 95 },
  { name: 'Green', H: 145 },
  { name: 'Teal', H: 185 },
  { name: 'Blue', H: 250 },
  { name: 'Indigo', H: 280 },
  { name: 'Purple', H: 305 },
  { name: 'Pink', H: 350 },
];
