import { MAX_RENDER_POLYGONS, MAX_RENDER_VERTICES } from './render-limits.ts';

export const VERTEX_SHADER_SOURCE = `#version 300 es
precision highp float;

uniform vec2 u_resolution;

in vec2 a_position;
out vec2 v_positionPx;

void main() {
  v_positionPx = a_position;
  vec2 clipSpacePosition = vec2(
    a_position.x / (u_resolution.x * 0.5) - 1.0,
    1.0 - a_position.y / (u_resolution.y * 0.5)
  );
  gl_Position = vec4(clipSpacePosition, 0.0, 1.0);
}
`;

// ── Fragment shader: preamble ─────────────────────────────

const FRAG_PREAMBLE = `#version 300 es
precision highp float;
precision highp int;

const int MAX_POLYGONS = ${MAX_RENDER_POLYGONS};
const int MAX_VERTICES = ${MAX_RENDER_VERTICES};
const float PI = 3.14159265359;
const float PIXEL_AA = 1.5;

uniform vec2 u_resolution;
uniform vec3 u_backgroundColor;
uniform vec3 u_highlightColor;
uniform vec3 u_lineColor;
uniform int u_numPolygons;
uniform vec2 u_polyVertices[MAX_VERTICES];
uniform ivec2 u_polyIndexData[MAX_POLYGONS];
uniform vec3 u_polyColors[MAX_POLYGONS];
uniform vec3 u_polyAltColors[MAX_POLYGONS];
uniform int u_polyDetailData[MAX_POLYGONS];
uniform int u_isBackground;
uniform int u_drawOutlines;
uniform int u_strokeBorder;
uniform int u_drawGrid;
uniform float u_seed;
uniform float u_shadingStrength;
uniform float u_lineContrast;
uniform float u_lineThickness;
uniform float u_gridWidth;
uniform float u_gridMarginX;
uniform float u_gridMarginY;
uniform float u_gridLineWeight;
uniform float u_gridDivisions;
uniform float u_gridBleedThrough;
uniform int u_enableWarpLayer;
uniform float u_uvWarpScale;
uniform float u_uvWarpStrength;
uniform int u_enableUvSpiralize;
uniform float u_uvSpiralizeScale;
uniform float u_uvSpiralizeStrength;
uniform int u_enablePaletteSwapWarp;
uniform float u_paletteSwapWarpScale;
uniform float u_paletteSwapNoiseOffset;
uniform float u_paletteSwapArmWidth;
uniform int u_waveNoiseMapEnabled;
uniform int u_waveWarpX;
uniform int u_waveWarpY;
uniform int u_waveOffAxisY;
uniform int u_waveOffAxisX;
uniform float u_waveWarpXMult;
uniform float u_waveWarpYMult;
uniform float u_waveWarpDivisor;
uniform int u_desaturate;
uniform float u_randomValues[256];
uniform float u_uvSpiralMap[256];
uniform float u_margin;

in vec2 v_positionPx;
out vec4 outColor;
`;

// ── Fragment shader: math utilities ───────────────────────

const GLSL_MATH = `
float remap(float value, float a1, float b1, float a2, float b2) {
  return a2 + (b2 - a2) * ((value - a1) / max(0.0001, b1 - a1));
}

float aastep(float threshold, float value) {
  float afwidth = length(vec2(dFdx(value), dFdy(value))) * 0.70710678;
  return smoothstep(threshold - afwidth, threshold + afwidth, value);
}

vec3 mod289(vec3 x) {
  return x - floor(x * (1.0 / 289.0)) * 289.0;
}

vec2 mod289(vec2 x) {
  return x - floor(x * (1.0 / 289.0)) * 289.0;
}

vec3 permute(vec3 x) {
  return mod289(((x * 34.0) + 10.0) * x);
}
`;

// ── Fragment shader: color space ──────────────────────────

const GLSL_COLOR = `
float hue2rgb(float p, float q, float t) {
  if (t < 0.0) t += 1.0;
  if (t > 1.0) t -= 1.0;
  if (t < 1.0 / 6.0) return p + (q - p) * 6.0 * t;
  if (t < 1.0 / 2.0) return q;
  if (t < 2.0 / 3.0) return p + (q - p) * (2.0 / 3.0 - t) * 6.0;
  return p;
}

vec3 rgb2hsl(vec3 color) {
  float fmin = min(min(color.r, color.g), color.b);
  float fmax = max(max(color.r, color.g), color.b);
  float delta = fmax - fmin;
  vec3 hsl = vec3(0.0);
  hsl.z = (fmax + fmin) * 0.5;

  if (delta > 0.0) {
    hsl.y = hsl.z > 0.5 ? delta / (2.0 - fmax - fmin) : delta / max(0.0001, fmax + fmin);
    float deltaR = (((fmax - color.r) / 6.0) + (delta * 0.5)) / delta;
    float deltaG = (((fmax - color.g) / 6.0) + (delta * 0.5)) / delta;
    float deltaB = (((fmax - color.b) / 6.0) + (delta * 0.5)) / delta;

    if (color.r == fmax) {
      hsl.x = deltaB - deltaG;
    } else if (color.g == fmax) {
      hsl.x = (1.0 / 3.0) + deltaR - deltaB;
    } else {
      hsl.x = (2.0 / 3.0) + deltaG - deltaR;
    }

    if (hsl.x < 0.0) hsl.x += 1.0;
    if (hsl.x > 1.0) hsl.x -= 1.0;
  }

  return hsl;
}

vec3 hsl2rgb(vec3 hsl) {
  if (hsl.y == 0.0) return vec3(hsl.z);

  float q = hsl.z < 0.5 ? hsl.z * (1.0 + hsl.y) : hsl.z + hsl.y - hsl.z * hsl.y;
  float p = 2.0 * hsl.z - q;
  return vec3(
    hue2rgb(p, q, hsl.x + 1.0 / 3.0),
    hue2rgb(p, q, hsl.x),
    hue2rgb(p, q, hsl.x - 1.0 / 3.0)
  );
}

vec3 constrainShadowHsl(vec3 hsl) {
  hsl = vec3(fract(hsl.x), clamp(hsl.y, 0.0, 1.0), clamp(hsl.z, 0.0, 1.0));
  hsl.y *= smoothstep(0.02, 0.22, hsl.z);
  return hsl;
}

vec3 adjustContrast(vec3 color, float factor) {
  return (color - 0.5) * factor + 0.5;
}

vec3 desaturateColor(vec3 color, float factor) {
  float gray = dot(color, vec3(0.299, 0.587, 0.114));
  return mix(color, vec3(gray), factor);
}
`;

// ── Fragment shader: noise ────────────────────────────────

const GLSL_NOISE = `
float snoise2D(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x  = a0.x  * x0.x  + h.x  * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

float fbm(vec2 v, int octaves, float frequency, float amplitude) {
  float total = 0.0;
  float maxAmplitude = 0.0;
  for (int i = 0; i < octaves; i++) {
    total += snoise2D(v * frequency) * amplitude;
    maxAmplitude += amplitude;
    frequency *= 2.0;
    amplitude *= 0.5;
  }
  return total / maxAmplitude;
}
`;

// ── Fragment shader: geometry ─────────────────────────────

const GLSL_GEOMETRY = `
bool isIntersecting(vec2 point, vec2 p1, vec2 p2) {
  if (p1.y == p2.y) return false;
  if (p1.y > point.y && p2.y > point.y) return false;
  if (p1.y < point.y && p2.y < point.y) return false;
  float intersectionX = p1.x + (point.y - p1.y) * (p2.x - p1.x) / (p2.y - p1.y);
  return intersectionX > point.x;
}

float pointLineSegSdf(vec2 point, vec2 a, vec2 b) {
  vec2 pa = point - a;
  vec2 ba = b - a;
  float t = clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
  return length(pa - ba * t);
}
`;

// ── Fragment shader: UV warp pipeline ─────────────────────

const GLSL_UV_WARP = `
vec2 warpUvSimple(vec2 uvPx) {
  float warpStrength = 80.0 * u_uvWarpStrength;
  vec2 warpSpread = vec2(max(0.01, u_uvWarpScale));
  vec2 warpOffset = vec2(
    remap(u_randomValues[1], 0.0, 1.0, -2000.0, 2000.0),
    remap(u_randomValues[2], 0.0, 1.0, -2000.0, 2000.0)
  );
  float noiseMask = snoise2D((uvPx / warpSpread + warpOffset) / 260.0) + 0.2;
  float noiseMask2 = snoise2D((uvPx / warpSpread + warpOffset) / 650.0);
  float noiseWarped = snoise2D(vec2(uvPx.x / 30.0 * noiseMask2, uvPx.y / 1200.0 * noiseMask));
  float noiseWarped2 = snoise2D(vec2(uvPx.x / 300.0 * noiseMask2, uvPx.y / 1200.0 * noiseMask));
  float result = (noiseWarped * noiseWarped2) * clamp(noiseMask, 0.0, 10.0);
  return uvPx + vec2(result * warpStrength);
}

vec2 rotateUvs(vec2 uv, vec2 lensCenter, float lensRadius, float rotation) {
  vec2 translated = uv - lensCenter;
  float dist = length(translated);
  float normalizedDist = dist / lensRadius;
  if (normalizedDist > 1.0) return uv;
  float angle = rotation * pow(1.0 - normalizedDist, 3.0);
  mat2 rot = mat2(cos(angle), -sin(angle), sin(angle), cos(angle));
  return (rot * translated) + lensCenter;
}

vec2 spiralizeUv(vec2 uvPx) {
  int count = 0;
  for (float x = u_gridWidth / 2.0; x < u_resolution.x; x += u_gridWidth * 4.0) {
    for (float y = u_gridWidth / 2.0; y < u_resolution.y; y += u_gridWidth * 4.0) {
      vec2 pos = vec2(x + u_gridMarginX + u_gridWidth / 2.0, y + u_gridMarginY + u_gridWidth / 2.0);
      float lookup = u_uvSpiralMap[count];
      if (lookup > 0.625) {
        float radius = remap(u_randomValues[count + 2], 0.0, 1.0, u_gridWidth * 2.0, u_gridWidth * 6.0) * u_uvSpiralizeScale;
        float strength = remap(u_randomValues[count + 6], 0.0, 1.0, -6.0, 6.0) * u_uvSpiralizeStrength;
        uvPx = rotateUvs(uvPx, pos, radius, strength);
      }
      count++;
      if (count >= 256) break;
    }
    if (count >= 256) break;
  }
  return uvPx;
}

vec2 pinchUv(vec2 uvPx) {
  vec2 center = vec2(u_resolution.x * 0.5, u_resolution.y * 0.5);
  vec2 toCenter = center - uvPx;
  float distanceToCenter = length(toCenter);
  float influence = remap(pow(distanceToCenter, 1.35), 0.0, u_resolution.y * 0.5, 0.001, 0.0);
  return uvPx - toCenter * influence;
}

vec2 lightBend(vec2 uvPx) {
  vec2 warpOffset = vec2(
    remap(u_randomValues[18], 0.0, 1.0, -1000.0, 1000.0),
    remap(u_randomValues[19], 0.0, 1.0, -1000.0, 1000.0)
  );
  vec2 warpOffset2 = vec2(
    remap(u_randomValues[20], 0.0, 1.0, -10.0, 10.0),
    remap(u_randomValues[21], 0.0, 1.0, -10.0, 10.0)
  );
  vec2 position = (uvPx + warpOffset) / 10000.0;
  float direction = snoise2D(position * 4.0 + warpOffset2) * (2.0 * PI);
  vec2 vector = vec2(cos(direction), sin(direction));
  float bendAmount = u_randomValues[22] * 2.0;
  return uvPx + (position + vector * bendAmount);
}

vec2 waveUv(vec2 uvPx) {
  float lookupRemap = remap(u_randomValues[10], 0.0, 1.0, -1000.0, 1000.0);
  float influence = clamp(snoise2D((uvPx + lookupRemap) / 1000.0), 0.0, 1.0);
  if (u_waveNoiseMapEnabled == 0) {
    influence = 0.9 + influence * 0.1;
  }
  float strength = (u_gridWidth / (max(0.0001, u_waveWarpDivisor) * PI) - 2.0) * influence;
  float sinX = sin(u_waveWarpXMult * PI * ((uvPx.x - u_gridMarginX) / max(1.0, u_gridWidth))) * strength;
  float sinY = sin(u_waveWarpYMult * PI * ((uvPx.y - u_gridMarginY) / max(1.0, u_gridWidth))) * strength;
  vec2 result = uvPx;
  if (u_waveWarpX == 1) result.x = uvPx.x + sinX;
  if (u_waveWarpY == 1) result.y = uvPx.y + sinY;
  if (u_waveOffAxisY == 1) result.y = uvPx.y + sinX;
  if (u_waveOffAxisX == 1) result.x = uvPx.x + sinY;
  return result;
}
`;

// ── Fragment shader: surface detail ───────────────────────

const GLSL_SURFACE = `
float getPaletteSwapMask(vec2 uvPx) {
  float warpOffset = remap(u_randomValues[10], 0.0, 1.0, -10000.0, 10000.0);
  float noiseOffset = u_paletteSwapNoiseOffset * 100.0;
  float warpScale = max(0.0001, u_paletteSwapWarpScale);
  float noiseMult = snoise2D((uvPx + warpOffset) / 60.0 * warpScale);
  float noiseMult2 = snoise2D((uvPx + warpOffset) / (60.0 + noiseOffset) * warpScale);
  float warpOffsetNoise = noiseMult * noiseMult2;
  warpOffsetNoise = smoothstep(0.0, u_paletteSwapArmWidth, warpOffsetNoise);
  float result = aastep(0.01, warpOffsetNoise);
  return 1.0 - result;
}

vec3 addMarksAndScratches(vec2 uvPx, vec3 color, int offset) {
  float warpOffset = remap(u_randomValues[offset + 26], 0.0, 1.0, 0.1, 0.15);
  float warpSpread = remap(u_randomValues[offset + 1], 0.0, 1.0, 20.0, 30.0);
  vec2 warpOffsetOffsets = vec2(
    remap(u_randomValues[offset + 24], 0.0, 1.0, -100.0, 100.0),
    remap(u_randomValues[offset + 28], 0.0, 1.0, -100.0, 100.0)
  );
  float warpSlide = -2.7;
  float spreadInfluence = remap(u_randomValues[offset + 27], 0.0, 1.0, 40.0, 50.0);
  float warpOffsetNoiseInfluence = snoise2D((uvPx + warpOffsetOffsets) / warpSpread / spreadInfluence) - warpSlide;
  vec2 uvOffset = uvPx * warpOffsetNoiseInfluence;
  float warpOffsetNoise = snoise2D(
    (uvOffset + remap(u_randomValues[offset + 25], 0.0, 1.0, -100.0, 100.0)) / warpSpread
  ) - warpOffset - (warpSlide * 0.5);
  vec3 colorLerp = mix(hsl2rgb(u_highlightColor), color, 0.1);
  return mix(colorLerp, color, aastep(0.025, warpOffsetNoise));
}

vec3 noisePass(vec2 uvPx, vec3 color, float influence, int indexOffset, bool isBackground) {
  vec2 offsetUv = uvPx + remap(u_randomValues[10 + indexOffset], 0.0, 1.0, 1.0, 1000000.0);
  float noiseMask = smoothstep(0.0, 0.3, fbm(offsetUv, 3, 0.01, 1.0));
  float noiseMaskLarge = smoothstep(0.0, 0.1, fbm(offsetUv, 7, 0.04, 1.0));
  float bigMask = noiseMask * noiseMaskLarge;
  float genericNoiseDivisor = 4.0;
  float lumDarkDivisor = isBackground ? 40.0 : 35.0;
  float lumLightDivisor = isBackground ? 30.0 : 20.0;
  float subtleDark = fbm(offsetUv, 10, 0.004, 0.01) / lumDarkDivisor;
  float subtleLight = fbm(offsetUv, 12, 0.003, 0.01) / lumLightDivisor;
  float detailDark = (fbm(offsetUv, 5, 0.01, 0.00001) * bigMask) / 20.0;
  float detailLight = (fbm(offsetUv, 8, 0.02, 0.00001) * bigMask) / 25.0;
  float noisyLight = aastep(0.4, fbm(offsetUv, 4, 0.28, 1.0)) / 11.0;
  float genericLight = aastep(0.6, fbm(offsetUv, 6, 0.35, 1.0)) / genericNoiseDivisor;
  float luminanceShift = 0.0;
  luminanceShift -= subtleDark;
  luminanceShift -= subtleLight;
  luminanceShift -= detailDark;
  luminanceShift += detailLight;
  luminanceShift += noisyLight;
  luminanceShift += genericLight;
  float saturationShift = subtleDark * 0.5;
  vec3 colorHsl = rgb2hsl(color);
  colorHsl.y += saturationShift;
  colorHsl.z += luminanceShift;
  vec3 bgHsl = u_backgroundColor;
  vec3 noisyBackground = vec3(bgHsl.x, bgHsl.y + saturationShift, bgHsl.z + luminanceShift);
  float nastyMarksMoiseMask = smoothstep(0.4, 0.41, fbm(offsetUv, 20, 0.005 * noiseMask, 0.0001));
  float nastyMarks = aastep(-0.54, fbm(offsetUv * nastyMarksMoiseMask, 12, 0.04, 0.001) * nastyMarksMoiseMask);
  return mix(
    hsl2rgb(constrainShadowHsl(noisyBackground)),
    hsl2rgb(constrainShadowHsl(colorHsl)),
    clamp(nastyMarks, 0.8, 1.0)
  );
}

vec3 drawGridLines(
  vec2 uvPx,
  vec3 color,
  float gridDivisions,
  float brightness,
  bool bleedThrough,
  bool isBackground
) {
  brightness = 1.05 - brightness;
  float intensity = (bleedThrough || isBackground) ? 0.28 : 0.42;
  vec2 pos = uvPx - vec2(u_gridMarginX, u_gridMarginY) + u_gridLineWeight;
  float lineWeightNoise = snoise2D((pos + u_randomValues[10]) / 50.0) * 0.07;
  float motionNoise = snoise2D((pos + u_randomValues[12]) / 90.0) * 0.3;
  pos += motionNoise;
  float opacityNoise = clamp(snoise2D(pos + u_randomValues[13]) * 0.25, -1.0, 0.1);
  float offsetNoise = snoise2D((pos + u_randomValues[11]) / 20.0) * 0.1;
  pos += offsetNoise;
  float borderDist = min(min(uvPx.x, u_resolution.x - uvPx.x), min(uvPx.y, u_resolution.y - uvPx.y));
  float lineDist = min(mod(pos.x, u_gridWidth / gridDivisions), mod(pos.y, u_gridWidth / gridDivisions));
  float lineWeight = u_gridLineWeight - lineWeightNoise;
  float borderWarp = (snoise2D((pos + u_randomValues[15]) / 50.0) - 1.0) * 40.0;
  float edgeFactor = smoothstep(30.0 - borderWarp, 10.0, borderDist);
  float colorLerp = remap(
    edgeFactor,
    0.0,
    1.0,
    clamp(0.6 + lineWeightNoise - opacityNoise + intensity + brightness, 0.0, 1.0),
    1.0
  );
  vec3 lineMix = rgb2hsl(mix(hsl2rgb(u_lineColor), hsl2rgb(color), colorLerp));
  float lineFactor = aastep(lineWeight * 2.0, lineDist);
  return rgb2hsl(mix(hsl2rgb(lineMix), hsl2rgb(color), lineFactor));
}
`;

// ── Fragment shader: main render pipeline ─────────────────

const GLSL_MAIN = `
vec3 postProcess(vec3 color) {
  if (u_desaturate == 1) {
    vec3 newColor = desaturateColor(color, 0.98);
    newColor = adjustContrast(newColor, 1.2);
    vec3 lumClamp = rgb2hsl(newColor);
    lumClamp = clamp(lumClamp, 0.0, 1.0);
    lumClamp.z = remap(lumClamp.z, 0.0, 1.0, 0.1, 0.95);
    return hsl2rgb(lumClamp);
  }

  return adjustContrast(color, 1.025);
}

vec4 mainRender(vec2 screenUv) {
  bool isBackground = u_isBackground == 1;
  vec2 px = vec2(1.0) * PIXEL_AA;

  vec2 uv = screenUv;
  if (!isBackground) uv += fbm(uv, 2, 0.004, 1.0) * 2.0;
  if (u_enableWarpLayer == 1) uv = warpUvSimple(uv);
  if (u_enableUvSpiralize == 1) uv = spiralizeUv(uv);
  uv = pinchUv(uv);
  if (!isBackground) uv = lightBend(uv);
  bool hasWave = u_waveWarpX == 1 || u_waveWarpY == 1
              || u_waveOffAxisX == 1 || u_waveOffAxisY == 1;
  if (!isBackground && hasWave) uv = waveUv(uv);

  float nearestEdgeDist = 1e20;
  float prevPolygonDist = 1e20;
  float nearestNeighborDist = 1e20;
  float minSelfDist = 1e20;
  float currDist = 1e20;
  float alphaBlend = 0.0;
  int nearestEdgeIndex = -1;
  int nearestNeighborIndex = -1;
  int insidePolyIndex = -1;
  const float distanceThreshold = 1.0 / 9.0;

  for (int polygonIndex = 0; polygonIndex < MAX_POLYGONS; polygonIndex += 1) {
    if (polygonIndex >= u_numPolygons) break;

    ivec2 polygonMeta = u_polyIndexData[polygonIndex];
    int offset = polygonMeta.x;
    int vertexCount = polygonMeta.y;
    int intersections = 0;
    currDist = 1e20;

    for (int vertexIndex = 0; vertexIndex < MAX_VERTICES; vertexIndex += 1) {
      if (vertexIndex >= vertexCount) break;
      int currentIndex = offset + vertexIndex;
      int nextIndex = offset + ((vertexIndex + 1) % vertexCount);
      vec2 lineStart = u_polyVertices[currentIndex];
      vec2 lineEnd = u_polyVertices[nextIndex];
      currDist = min(currDist, pointLineSegSdf(uv, lineStart, lineEnd));
      if (isIntersecting(uv, lineStart, lineEnd)) {
        intersections += 1;
      }
    }

    if ((intersections % 2) == 1) {
      insidePolyIndex = polygonIndex;
      minSelfDist = currDist;
    }

    if (currDist < nearestEdgeDist + distanceThreshold) {
      prevPolygonDist = nearestEdgeDist;
      nearestNeighborIndex = nearestEdgeIndex;
      nearestEdgeDist = currDist;
      nearestEdgeIndex = polygonIndex;
    } else if (currDist < nearestNeighborDist) {
      nearestNeighborDist = currDist;
      nearestNeighborIndex = polygonIndex;
    }
  }

  vec3 bgHsl = u_backgroundColor;
  vec3 currentColor = insidePolyIndex >= 0 ? u_polyColors[insidePolyIndex] : bgHsl;
  vec3 edgeColor = nearestEdgeIndex >= 0 ? u_polyColors[nearestEdgeIndex] : bgHsl;
  vec3 neighborColor = nearestNeighborIndex >= 0 ? u_polyColors[nearestNeighborIndex] : bgHsl;
  vec3 currentColorAlt = insidePolyIndex >= 0 ? u_polyAltColors[insidePolyIndex] : bgHsl;
  vec3 edgeColorAlt = nearestEdgeIndex >= 0 ? u_polyAltColors[nearestEdgeIndex] : bgHsl;
  vec3 neighborColorAlt = nearestNeighborIndex >= 0 ? u_polyAltColors[nearestNeighborIndex] : bgHsl;
  float offsetWarp = u_enablePaletteSwapWarp == 1 ? getPaletteSwapMask(screenUv) : 0.0;
  float currentSwap = offsetWarp;
  float neighborSwap = clamp(offsetWarp * 0.85 + snoise2D((screenUv + u_seed * 11.0) / 180.0) * 0.08, 0.0, 0.5);
  currentColor = rgb2hsl(mix(hsl2rgb(currentColor), hsl2rgb(currentColorAlt), currentSwap));
  edgeColor = rgb2hsl(mix(hsl2rgb(edgeColor), hsl2rgb(edgeColorAlt), neighborSwap));
  neighborColor = rgb2hsl(mix(hsl2rgb(neighborColor), hsl2rgb(neighborColorAlt), neighborSwap));

  bool skipPolyDraw = insidePolyIndex >= 0 && u_polyDetailData[insidePolyIndex] == 3;
  if (skipPolyDraw) {
    currentColor = bgHsl;
  }

  vec3 color = currentColor;
  bool isInsidePoly = insidePolyIndex > -1;
  const float sdfBlendDist = 0.1;
  float lineWeight = u_lineThickness + ((snoise2D(uv / 60.0) + 0.5) * 0.2);
  float lineFactor = aastep(lineWeight, nearestEdgeDist);

  if (isBackground || u_numPolygons == 0) {
    color = bgHsl;
    alphaBlend = 1.0;
  } else if (isInsidePoly) {
    alphaBlend = 1.0;
    float dist = prevPolygonDist > (nearestEdgeDist + sdfBlendDist) ? sdfBlendDist : minSelfDist;
    float colorBlend = clamp(aastep(sdfBlendDist, dist), 0.0, 1.0);
    color = rgb2hsl(mix(hsl2rgb(edgeColor), hsl2rgb(currentColor), colorBlend));
  } else {
    color = edgeColor;
    alphaBlend = aastep(-(u_drawOutlines == 1 ? 1.0 - lineFactor : px.y * PIXEL_AA), -nearestEdgeDist);
  }

  if (u_drawOutlines == 1 && u_numPolygons > 0) {
    float lineLerp = clamp(u_lineContrast + snoise2D(uv / 0.2) * 0.15, 0.0, 1.0);
    vec3 lineMix = rgb2hsl(mix(hsl2rgb(color), hsl2rgb(u_lineColor), lineLerp));
    color = rgb2hsl(mix(hsl2rgb(color), hsl2rgb(lineMix), 1.0 - lineFactor));
  }

  if (alphaBlend <= 0.0) {
    return vec4(0.0);
  }

  if (u_margin > 0.0) {
    float marginLinePos = u_margin + (u_lineThickness * 2.0);
    if (u_strokeBorder == 1) {
      if (screenUv.x < marginLinePos || screenUv.x > u_resolution.x - marginLinePos ||
          screenUv.y < marginLinePos || screenUv.y > u_resolution.y - marginLinePos) {
        color = rgb2hsl(mix(hsl2rgb(u_backgroundColor), hsl2rgb(u_lineColor), u_lineContrast + 0.2));
      }
    }
    if (screenUv.x < u_margin || screenUv.x > u_resolution.x - u_margin ||
        screenUv.y < u_margin || screenUv.y > u_resolution.y - u_margin) {
      color = bgHsl;
    }
  } else if (u_strokeBorder == 1) {
    float borderDist = min(min(screenUv.x, u_resolution.x - screenUv.x), min(screenUv.y, u_resolution.y - screenUv.y));
    float borderLinePos = 1.0 + (u_lineThickness * 2.0);
    if (borderDist < borderLinePos) {
      color = mix(bgHsl, u_lineColor, u_lineContrast + 0.2);
    }
  }

  float shadeWarp = snoise2D(screenUv / 150.0) * 8.0;
  float shadeFactor = minSelfDist == 1e20 ? 0.0 : minSelfDist;
  float innerShadeFactor = isBackground ? 0.0 : smoothstep(30.0, 0.0, shadeFactor + shadeWarp);
  float innerShadeFactorEdges = isBackground ? 0.0 : smoothstep(10.0, 0.0, shadeFactor + (shadeWarp / 1.2));
  float innerShadeComposite = max(innerShadeFactor * 0.1, innerShadeFactorEdges * 0.13) * u_shadingStrength;
  color = constrainShadowHsl(vec3(
    color.x,
    color.y - 0.025 + (innerShadeComposite * 0.02),
    color.z - innerShadeComposite + (u_shadingStrength * 0.05)
  ));

  for (int scratchPass = 0; scratchPass < 3; scratchPass++) {
    if (!isBackground && !skipPolyDraw) {
      color = rgb2hsl(addMarksAndScratches(screenUv, hsl2rgb(color), scratchPass + 3));
    }
  }

  bool gridBleedThroughEnabled = u_gridBleedThrough >= 0.5 || skipPolyDraw;
  if (u_drawGrid == 1) {
    if (u_gridDivisions >= 1.0) {
      color = drawGridLines(screenUv, color, 1.0, 1.0, gridBleedThroughEnabled, isBackground);
    }
    if (u_gridDivisions >= 2.0) {
      color = drawGridLines(screenUv, color, 2.0, 0.89, gridBleedThroughEnabled, isBackground);
    }
    if (u_gridDivisions >= 3.0) {
      color = drawGridLines(screenUv, color, 4.0, 0.84, gridBleedThroughEnabled, isBackground);
    }
  }

  color = rgb2hsl(noisePass(screenUv, hsl2rgb(color), min(1.0, max(0.1, minSelfDist)), max(0, insidePolyIndex), isBackground));
  return mix(vec4(hsl2rgb(color), 0.0), vec4(hsl2rgb(color), 1.0), alphaBlend);
}

float randomNonDet(vec2 st) {
  return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
}

void main() {
  const vec2 H2 = vec2(0.56984029, 0.75487767);
  vec2 screenUv = v_positionPx;
  const float samples = 4.0;
  vec4 sumColor = vec4(0.0);
  vec2 d0 = vec2(randomNonDet(screenUv), randomNonDet(screenUv + 1.0));

  for (float sampleIndex = 0.0; sampleIndex < samples; sampleIndex += 1.0) {
    vec2 d = fract(sampleIndex * H2 + d0) - 0.5;
    vec4 sampleColor = mainRender(screenUv + d * PIXEL_AA);
    sampleColor.rgb *= aastep(0.5, sampleColor.a);
    sumColor += sampleColor;
  }

  vec4 averageColor = sumColor / samples;
  if (averageColor.a <= 0.01) {
    discard;
  }

  averageColor.rgb /= averageColor.a;
  float gammaRemap = u_desaturate == 1 ? 0.95 : 1.05;
  vec4 result = vec4(pow(clamp(averageColor, 0.0, 1.0), vec4(1.0 / gammaRemap)));
  outColor = vec4(clamp(postProcess(result.rgb), 0.0, 1.0), clamp(result.a, 0.0, 1.0));
}
`;

// ── Compose fragment shader ───────────────────────────────

export const FRAGMENT_SHADER_SOURCE = [
  FRAG_PREAMBLE,
  GLSL_MATH,
  GLSL_COLOR,
  GLSL_NOISE,
  GLSL_GEOMETRY,
  GLSL_UV_WARP,
  GLSL_SURFACE,
  GLSL_MAIN,
].join('\n');
