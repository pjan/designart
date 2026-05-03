/*
 * Deliverance — readable reconstruction
 *
 * This file is a formatted, behavior-preserving version of deliverance.js.
 * All minified identifiers have been renamed to descriptive names.
 *
 * High-level map:
 * ─ TokenConfig          Token configuration, seeded randomness, palette/features.
 * ─ setup / draw         p5 lifecycle and staged render orchestration.
 * ─ generatePath         Random orthogonal path and occupied-grid tracking.
 * ─ groupIntoLandRegions Connected empty-region grouping.
 * ─ paintLandRegions     Tile fill rendering with detail motifs.
 * ─ distort*             Post-processing pixel displacement passes.
 * ─ applyBezierColorZones  OKLab hue/chroma shifts along bezier curves.
 *
 * See deliverance.algorithm.md for a full description of the algorithm.
 */

// ─── Configuration Tables ───────────────────────────────────────────────────

const SIZE_LABELS = { SMALL: "Small", MEDIUM: "Medium", LARGE: "Large", NONE: "None" },
  COLOR_ZONE_TYPES = [
    { type: 0, weight: 70 },
    { type: 2, weight: 20 },
    { type: 3, weight: 10 },
  ],
  DRIFT_VALUES = [
    { value: 1.2, weight: 5 },
    { value: 1.4, weight: 10 },
    { value: 1.6, weight: 20 },
    { value: 1.8, weight: 20 },
    { value: 2, weight: 40 },
    { value: 2.4, weight: 30 },
    { value: 2.6, weight: 20 },
    { value: 3, weight: 10 },
    { value: 6, weight: 5 },
  ],
  PATTERN_SIZES = [
    { name: SIZE_LABELS.SMALL, weight: 50 },
    { name: SIZE_LABELS.MEDIUM, weight: 50 },
  ],
  GRID_CONFIGS = [
    {
      name: "Standard",
      pathWidth: 20,
      gridSize: 30,
      padding: 1,
      segmentLength: 100,
      minSegments: 10,
      maxSegments: 150,
      weight: 18,
    },
    {
      name: "Standard-Break",
      pathWidth: 20,
      gridSize: 50,
      padding: 80,
      segmentLength: 100,
      minSegments: 50,
      maxSegments: 100,
      weight: 18,
    },
    {
      name: "Large",
      pathWidth: 20,
      gridSize: 30,
      padding: 60,
      segmentLength: 100,
      minSegments: 50,
      maxSegments: 150,
      weight: 22,
    },
    {
      name: "Large-Low-Pad",
      pathWidth: 20,
      gridSize: 30,
      padding: 40,
      segmentLength: 100,
      minSegments: 10,
      maxSegments: 150,
      weight: 10,
    },
  ],
  PALETTES = [
    {
      name: "Truth",
      weight: 100,
      baseColors: [
        {
          background: "#e2d9c2",
          path: "#000100",
          shade: "#ece4dc",
          border: ["#000100", "#cfc5ab"],
        },
      ],
      colors: ["#b80000", "#3a78a8", "#e5a907"],
    },
    {
      name: "Velvet Oppression",
      weight: 100,
      baseColors: [
        {
          background: "#620000",
          path: "#D4C6A6",
          shade: "#620000",
          border: ["#D4C6A6"],
        },
      ],
      colors: ["#fdf0d5", "#1a455b", "#669bbc"],
    },
    {
      name: "Headland",
      weight: 130,
      baseColors: [
        {
          background: "#b2ac88",
          path: "#fdf0d5",
          shade: "#afa983",
          border: ["#fdf0d5"],
        },
      ],
      colors: [
        "#fdf0d5",
        "#CAD2D8",
        "#607D8B",
        "#90C3D4",
        "#005F73",
        "#587458",
        "#FCA311",
        "#C84630",
        "#2C3539",
      ],
    },
    {
      name: "Forgotten Sky",
      weight: 100,
      baseColors: [
        {
          background: "#b4d5ed",
          path: "#fbf1d9",
          shade: "#a6d2f3",
          border: ["#fbf1d9", "#d6eaf9"],
        },
      ],
      colors: ["#faedcd", "#bd5a4b", "#e49c8b", "#60bcea"],
    },
    {
      name: "Relic",
      weight: 100,
      baseColors: [
        {
          background: "#025b61",
          path: "#FFE7C1",
          shade: "#02585e",
          border: ["#02494e", "#639393"],
        },
      ],
      colors: [
        "#FFE7C1",
        "#D4A056",
        "#8e2f1d",
        "#639393",
        "#025b61",
        "#212121",
      ],
    },
    {
      name: "Vessel",
      weight: 100,
      baseColors: [
        {
          background: "#435B66",
          path: "#131413",
          shade: "#415863",
          border: ["#2f4047", "#131413"],
        },
      ],
      colors: ["#2D4356", "#A76F6F", "#EAB2A0"],
    },
    {
      name: "Poetry",
      weight: 130,
      baseColors: [
        {
          background: "#fbfcfc",
          path: "#d0dad9",
          shade: "#f2f5f4",
          border: ["#d0dad9"],
        },
      ],
      colors: ["#fdcabf", "#9ED5E3", "#f38286", "#2b9dc4", "#32b1ba"],
    },
    {
      name: "Memory",
      weight: 100,
      baseColors: [
        {
          background: "#7ba8a3",
          path: "#e2d9c2",
          shade: "#74a39e",
          border: ["#e2d9c2", "#5c8c87"],
        },
      ],
      colors: ["#3e909d", "#d15b56", "#e2d9c2", "#346e79", "#b04b48"],
    },
    {
      name: "Fault",
      weight: 100,
      baseColors: [
        {
          background: "#f5ebe0",
          path: "#000100",
          shade: "#ece4dc",
          border: ["#000100", "#e0d2c4"],
        },
        {
          background: "#0d0d0d",
          path: "#f5ebe0",
          shade: "#0a0a0a",
          border: ["#f5ebe0", "#010101"],
        },
      ],
      colors: ["#253C5E", "#B5E7E9", "#DC2F3C", "#EA9958"],
    },
    {
      name: "Slow Chroma",
      weight: 100,
      baseColors: [
        {
          background: "#2A363B",
          path: "#F9DEC9",
          shade: "#F9DEC9",
          border: ["#3b4c53", "#F9DEC9"],
        },
      ],
      colors: ["#355C7D", "#6C5B7B", "#C06C84", "#F67280", "#F8B195"],
    },
    {
      name: "Wellspring",
      weight: 100,
      baseColors: [
        {
          background: "#F0E6D6",
          path: "#e4d2b5",
          shade: "#F9DEC9",
          border: ["#e4d2b5", "#000100"],
        },
      ],
      colors: [
        "#D4A373",
        "#F4A261",
        "#E9C46A",
        "#E76F51",
        "#2A9D8F",
        "#264653",
      ],
    },
    {
      name: "Convalescence",
      weight: 100,
      baseColors: [
        {
          background: "#d8c7b5",
          path: "#cab39b",
          shade: "#ece4dc",
          border: ["#cab39b"],
        },
      ],
      colors: [
        "#e2556c",
        "#e26869",
        "#e27c66",
        "#e29063",
        "#e2a460",
        "#e2b75d",
      ],
    },
    {
      name: "Time",
      weight: 100,
      baseColors: [
        {
          background: "#cfe2f3",
          path: "#f5ebe0",
          shade: "#dfd5bc",
          border: ["#e7f0f9"],
        },
      ],
      colors: ["#274e13", "#6fa8dc", "#f6b26b", "#bd0f0f"],
    },
    {
      name: "Athanasia",
      weight: 130,
      baseColors: [
        {
          background: "#e2d9c2",
          path: "#04130f",
          shade: "#dfd5bc",
          border: ["#cfc5ab", "#000100"],
        },
      ],
      colors: [
        "#f4a261",
        "#e76f51",
        "#2a9d8f",
        "#264653",
        "#8d99ae",
        "#8d99ae",
        "#8d99ae",
        "#f77f00",
        "#a8dadc",
        "#457b9d",
        "#e63946",
        "#b6906b",
      ],
    },
    {
      name: "Patina & Rust",
      weight: 100,
      baseColors: [
        {
          background: "#0b3735",
          path: "#D4C6A6",
          shade: "#0f1f1e",
          border: ["#D4C6A6", "#407779"],
        },
      ],
      colors: [
        "#F9DEC9",
        "#D4C6A6",
        "#787C77",
        "#E7A26F",
        "#DE7761",
        "#63B0B2",
        "#407779",
      ],
    },
    {
      name: "Requiem",
      weight: 100,
      baseColors: [
        {
          background: "#001722",
          path: "#e2d9c3",
          shade: "#00212E",
          border: ["#e2d9c3", "#002130"],
        },
      ],
      colors: ["#EDAE49", "#D1495B", "#00798C", "#30638E", "#003D5B"],
    },
    {
      name: "Remnants",
      weight: 100,
      baseColors: [
        {
          background: "#CEA782",
          path: "#37515B",
          shade: "#1A2F36",
          border: ["#37515B", "#d5b495"],
        },
        {
          background: "#0d0d0d",
          path: "#37515B",
          shade: "#1A2F36",
          border: ["#37515B", "#d5b495"],
        },
      ],
      colors: [
        "#D6A288",
        "#F3C7A3",
        "#EFB6A2",
        "#6E4B58",
        "#B77C87",
        "#A03E46",
        "#B2635E",
        "#CA9A7C",
      ],
    },
    {
      name: "Reflection",
      weight: 100,
      baseColors: [
        {
          background: "#d5b495",
          path: "#d5b495",
          shade: "#1A2F36",
          border: ["#d5b495"],
        },
      ],
      colors: ["#d55741", "#d88a76", "#37515B", "#19375d"],
    },
    {
      name: "Soulforged",
      weight: 100,
      baseColors: [
        {
          background: "#02566E",
          path: "#bfb7a3",
          shade: "#1A2F36",
          border: ["#bfb7a3"],
        },
      ],
      colors: ["#B7322C", "#D4A017", "#2B2B2B", "#F0E4C2"],
    },
    {
      name: "Everything",
      weight: 130,
      baseColors: [
        {
          background: "#1d3557",
          path: "#f1faee",
          shade: "#a8dadc",
          border: ["#457b9d", "#9b2029"],
        },
        {
          background: "#f1faee",
          path: "#1d3557",
          shade: "#a8dadc",
          border: ["#457b9d"],
        },
      ],
      colors: [
        "#457b9d",
        "#e63946",
        "#2a9d8f",
        "#264653",
        "#ffafcc",
        "#cdb4db",
        "#ffc300",
        "#fb8500",
        "#06aed5",
        "#023047",
        "#d62828",
        "#f77f00",
      ],
    },
    {
      name: "Her",
      weight: 130,
      baseColors: [
        {
          background: "#e2d9c2",
          path: "#e2d9c2",
          shade: "#0f1f1e",
          border: ["#cfc5ab"],
        },
      ],
      colors: ["#e04455", "#1fa08a", "#ff9db5", "#89c4e0", "#f29a10"],
    },
    {
      name: "Muse",
      weight: 100,
      baseColors: [
        {
          background: "#f5ebe0",
          path: "#003049",
          shade: "#d6ccc2",
          border: ["#669bbc", "#d6ccc2"],
        },
      ],
      colors: [
        "#780000",
        "#c1121f",
        "#669bbc",
        "#003049",
        "#ffb4a2",
        "#e5989b",
        "#6d6875",
        "#b5838d",
        "#ffcdb2",
        "#ccd5ae",
        "#f4a261",
        "#bc6c25",
      ],
    },
    {
      name: "Drift",
      weight: 100,
      baseColors: [
        {
          background: "#faf3e0",
          path: "#2f4858",
          shade: "#e5d4b8",
          border: ["#8cafb5", "#afbe8f"],
        },
      ],
      colors: [
        "#d16014",
        "#8cafb5",
        "#2f4858",
        "#ffd7a3",
        "#afbe8f",
        "#f4a259",
      ],
    },
    {
      name: "Anchor",
      weight: 100,
      baseColors: [
        {
          background: "#faf3e0",
          path: "#d9cbb8",
          shade: "#162230",
          border: ["#d9cbb8", "#2a3d52"],
        },
      ],
      colors: ["#c17c4e", "#e8b87d", "#7a9bb5", "#943d2b", "#d4c4a8"],
    },
    {
      name: "Descent",
      weight: 100,
      baseColors: [
        {
          background: "#4a6670",
          path: "#f2e6d4",
          shade: "#435d66",
          border: ["#f2e6d4", "#2d4a54"],
        },
      ],
      colors: ["#e07858", "#f2c4a0", "#2d4a54", "#c94f4f", "#8fb8a8"],
    },
    {
      name: "Meridian",
      weight: 100,
      baseColors: [
        {
          background: "#c4a898",
          path: "#0e0e0e",
          shade: "#b89c8c",
          border: ["#0e0e0e", "#a68a78"],
        },
      ],
      colors: ["#d48c32", "#3a5a7c", "#e2c4a0", "#833b3bff"],
    },
    {
      name: "Provenance",
      weight: 100,
      baseColors: [
        {
          background: "#f7ede2",
          path: "#005f73",
          shade: "#efe5da",
          border: ["#607d8b"],
        },
      ],
      colors: ["#005f73", "#90c3d4", "#e04455", "#607d8b", "#fca311"],
    },
    {
      name: "Trace",
      weight: 100,
      baseColors: [
        {
          background: "#e4dace",
          path: "#d0c4b0",
          shade: "#dbd0c0",
          border: ["#c8baa4"],
        },
      ],
      colors: ["#b8a88e", "#c8baa4", "#a09480", "#8c7e68", "#d4c8b4"],
    },
    {
      name: "Negative",
      weight: 100,
      baseColors: [
        {
          background: "#060606",
          path: "#f2f2f2",
          shade: "#050505",
          border: ["#141414"],
        },
      ],
      colors: ["#f2f2f2", "#c8c8c8", "#909090", "#e0e0e0", "#585858"],
    },
  ],
  CORRUPT_PALETTE_WEIGHTS = [
    { name: "Truth", weight: 20 },
    { name: "Headland", weight: 20 },
    { name: "Muse", weight: 15 },
    { name: "Patina & Rust", weight: 12 },
    { name: "Wellspring", weight: 12 },
    { name: "Drift", weight: 8 },
    { name: "Athanasia", weight: 5 },
    { name: "Solace", weight: 3 },
  ];
function selectCorruptPalette(allPalettes) {
  const candidates = CORRUPT_PALETTE_WEIGHTS
    .map((entry) => {
      const found = allPalettes.find((p) => p.name === entry.name);
      return found && Array.isArray(found.colors) && found.colors.length
        ? { name: found.name, weight: entry.weight, colors: found.colors }
        : null;
    })
    .filter(Boolean);
  if (!candidates.length) {
    const fallback = allPalettes[0];
    return {
      name: fallback?.name ?? "Truth",
      colors: fallback?.colors ?? ["#b80000", "#1a1a1a", "#3a78a8", "#e5a907"],
    };
  }
  const picked = weightedRandom(candidates);
  return { name: picked.name, colors: picked.colors };
}
// ─── Dimension & Render Constants ────────────────────────────────────────────

const PIXEL_SCALE = 2,
  CANVAS_SCALE = 2,
  BASE_WIDTH = 600,
  BASE_HEIGHT = 800,
  RENDER_WIDTH = 1200,
  RENDER_HEIGHT = 1600,
  GRID_SCALE_X = 2,
  GRID_SCALE_Y = 2,
  FORMAT_OPTIONS = [
    { width: 600, height: 800, format: "Portrait", weight: 45 },
    { width: 800, height: 600, format: "Landscape", weight: 22 },
    { width: 800, height: 500, format: "Wide", weight: 22 },
    { width: 800, height: 800, format: "Square", weight: 11 },
  ];
let displayWidth = 800,
  displayHeight = 600,
  canvasWidth = 2 * displayWidth,
  canvasHeight = 2 * displayHeight;
const DENSITY_MULTIPLIER = 1;
let isLandscape = displayWidth > displayHeight,
  formatName = "";
const FRAME_RATE = 170,
  PIXEL_DENSITY = 2,
  VORONOI_WIDTH = 1200,
  VORONOI_HEIGHT = 1600;
let voronoiBuffer, voronoiOutput;
const VORONOI_OUT_WIDTH = 1200,
  VORONOI_OUT_HEIGHT = 1600;
let voronoiCellCount = 65,
  currentCellCount = voronoiCellCount;
const VORONOI_JITTER = 0.9,
  GRADIENT_INTENSITY = 0.3,
  SHADE_ENABLED = !0,
  MIN_COLOR_ZONES = 2,
  MAX_COLOR_ZONES = 6,
  BEZIER_ZONE_BASE_WIDTH = 0.15,
  CURVATURE_RADIUS_ALT = 0.4,
  SCALE_FACTOR = 1,
  GLOW_OFFSET = 0.05,
  NOISE_MULTIPLIER = 2,
  BEZIER_SAMPLE_STEP = 0.02,
  BEZIER_ZONE_PROBABILITY = 0.3,
  DISTORT_PRESETS = [
    { amount: 650, noiseScale: 0.004 },
    { amount: 450, noiseScale: 0.007 },
    { amount: 450, noiseScale: 0.006 },
    { amount: 360, noiseScale: 0.006 },
    { amount: 650, noiseScale: 0.006 },
  ],
  DISTORT_FUNCTIONS = [
    { name: "distortSecondWithAttractors", weight: 30 },
    { name: "distortSecondScanPass", weight: 27 },
    { name: "distortSecond", weight: 23 },
    { name: "distortSecondCurlFlow", weight: 20 },
  ],
  CURVATURE_PROBABILITY = 0.3,
  CURVATURE_STRENGTHS = [-0.15, -0.3, -0.5, -0.8],
  CURVATURE_MODE_DEFAULT = 0,
  CURVATURE_RADIUS = 0.4;
// ─── Token Configuration ─────────────────────────────────────────────────────

class TokenConfig {
  constructor() {
    ((this.seed = null),
      (this.configName = ""),
      (this.gridSize = 0),
      (this.padding = 0),
      (this.pathWidth = 0),
      (this.segmentLength = 0),
      (this.minSegments = 0),
      (this.maxSegments = 0),
      (this.pattern = ""),
      (this.palette = {
        name: null,
        background: null,
        path: null,
        shade: null,
        border: null,
        colors: null,
        corrupt: null,
        singleColor: null,
      }),
      (this.features = {
        corrupt: !1,
        overlay: !1,
        dust: !1,
        bezierColorZones: !1,
        curvatureEnabled: !1,
        curvatureStrength: 0,
        drift: { value: !1, x: 2, y: 2 },
        details: { fixedSizeStripes: null },
        corruptPaletteName: null,
        curlNoiseScale: null,
      }));
  }
  initSeed() {
    if ("undefined" == typeof $fx || "string" != typeof $fx.hash)
      this.seed = Date.now();
    else {
      const hashTail = $fx.hash.slice(-11);
      /^[\da-f]{11}$/i.test(hashTail)
        ? (this.seed = parseInt(hashTail, 16))
        : (this.seed = Date.now());
    }
    (randomSeed(this.seed), noiseSeed(this.seed));
  }
  initConfig(gridConfigs, paletteList) {
    this.seed || this.initSeed();
    const chosenConfig = weightedRandom(gridConfigs),
      chosenPalette = weightedRandom(paletteList);
    (this._applyConfig(chosenConfig),
      this._applyPalette(chosenPalette, paletteList),
      this._calculateFeatures(chosenPalette),
      this._log(),
      "undefined" != typeof $fx &&
        $fx.features &&
        $fx.features({ Palette: this.palette.name, Format: formatName }));
  }
  _applyConfig(cfg) {
    ((this.configName = cfg.name),
      (this.gridSize = 2 * cfg.gridSize),
      (this.padding = 2 * cfg.padding),
      (this.pathWidth = 2 * cfg.pathWidth),
      (this.segmentLength = 2 * cfg.segmentLength),
      (this.minSegments = cfg.minSegments),
      (this.maxSegments = cfg.maxSegments),
      (this.pattern = weightedRandom(cfg.pattern || PATTERN_SIZES).name));
  }
  _applyPalette(pal, allPalettes) {
    this.palette.name = pal.name;
    const baseColor = random(pal.baseColors);
    ((this.palette.background = baseColor.background),
      (this.palette.path = baseColor.path),
      (this.palette.shade = baseColor.shade),
      (this.palette.border = random(baseColor.border)),
      (this.palette.colors = pal.colors),
      (this.palette.singleColor = 1 === this.palette.colors.length));
    const corrupt = selectCorruptPalette(allPalettes);
    ((this.palette.corrupt = corrupt.colors),
      (this.features.corruptPaletteName = corrupt.name));
  }
  _calculateFeatures(pal) {
    ((this.features.drift.value = random() < 0.35),
      (this.features.corrupt = random() < 0.15),
      (this.features.overlay = !(
        this.features.corrupt ||
        pal.singleColor ||
        random() > 0.5
      )),
      this.features.drift.value &&
        ((this.features.drift.x = weightedRandom(DRIFT_VALUES).value),
        (this.features.drift.y = random() < 0.3 ? 1.8 : 2)));
    let roll = random();
    (roll < 0.15
      ? (this.features.details.fixedSizeStripes = random([3, 5, 8, 10, 13]))
      : roll < 0.35 && (this.features.details.fixedSizeStripes = 5),
      (this.features.distortPreset = random(DISTORT_PRESETS)),
      (this.features.attractorPreset = {
        noiseScale: random([0.005, 0.006]),
        count: random([3, 6]),
        strength: random([0.2, 0.4]),
      }),
      (this.features.curlNoiseScale = random([0.007, 0.006])),
      (this.features.distortFunction = weightedRandom(DISTORT_FUNCTIONS).name),
      (this.features.bezierColorZones = !this.features.corrupt && random() < BEZIER_ZONE_PROBABILITY),
      (this.features.curvatureEnabled = random() < CURVATURE_PROBABILITY),
      (this.features.curvatureStrength = this.features.curvatureEnabled
        ? random(CURVATURE_STRENGTHS)
        : 0));
  }
  _log() {
    console.log(
      `Seed: ${this.seed}\nPalette: ${this.palette.name}\nFormat: ${formatName}`,
    );
  }
}
// ─── Global State ────────────────────────────────────────────────────────────

let tokenConfig,
  palette,
  features,
  detailMotifs,
  pathBuffer,
  lineBuffer,
  textureBuffer,
  compositeBuffer,
  startX,
  startY,
  totalChunks,
  distortBuffer,
  pathSegments = [],
  occupiedGrid = [],
  emptyCells = [],
  landGroups = [],
  filteredLands = [],
  dustParticles = [],
  driftedPolygons = [],
  currentChunk = 0,
  chunkComplete = !1,
  renderComplete = !1,
  secondPassActive = !1,
  unusedCounter = 0,
  secondPassDone = !1,
  renderPass = 1,
  colorSwatchCount = 0;
const FIRST_PASS_CHUNKS = 5,
  SECOND_PASS_SWATCHES = 10;
let compositeReady = !1,
  batchMode = !1;
const BATCH_SIZE = 50;
let batchCount = 0,
  verticalOffsetEnabled = !1;
const VERTICAL_OFFSET = 100;
let MIRROR_ENABLED = !0;
const MIRROR_PROBABILITY = 0.5;
// ─── p5.js Lifecycle ─────────────────────────────────────────────────────────

function setup() {
  ((tokenConfig = new TokenConfig()), tokenConfig.initSeed(), random(), (voronoiCellCount = 65), (currentCellCount = voronoiCellCount));
  const fmt = weightedRandom(FORMAT_OPTIONS);
  ((displayWidth = fmt.width),
    (displayHeight = fmt.height),
    (canvasWidth = 2 * displayWidth),
    (canvasHeight = 2 * displayHeight),
    (isLandscape = displayWidth > displayHeight),
    (formatName = fmt.format || ""),
    createCanvas(canvasWidth, canvasHeight),
    pixelDensity(2),
    frameRate(FRAME_RATE),
    tokenConfig.initConfig(GRID_CONFIGS, PALETTES),
    (palette = tokenConfig.palette),
    (features = tokenConfig.features),
    initMotifs(),
    initializeBuffers(),
    initializeScene());
}

// ─── Buffer Management ───────────────────────────────────────────────────────

function createRenderBuffer() {
  let gfx = createGraphics(RENDER_WIDTH, RENDER_HEIGHT);
  return (
    gfx.pixelDensity(2),
    gfx.strokeWeight(tokenConfig.pathWidth),
    gfx.strokeCap(ROUND),
    gfx
  );
}
function createCanvasBuffer() {
  let gfx = createGraphics(canvasWidth, canvasHeight);
  return (
    gfx.pixelDensity(2),
    gfx.strokeWeight(tokenConfig.pathWidth),
    gfx.strokeCap(ROUND),
    gfx
  );
}
function drawRotatedImage(src) {
  if (isLandscape) {
    (push(), translate(canvasWidth, 0), rotate(HALF_PI));
    let srcH = canvasHeight / 1,
      srcW = canvasWidth / 1,
      ox = (RENDER_WIDTH - srcH) / 2,
      oy = (RENDER_HEIGHT - srcW) / 2;
    ((ox = max(0, ox)),
      (oy = max(0, oy)),
      (srcH = min(srcH, RENDER_WIDTH - ox)),
      (srcW = min(srcW, RENDER_HEIGHT - oy)),
      image(src, 0, 0, canvasHeight, canvasWidth, ox, oy, srcH, srcW),
      pop());
  } else {
    let srcW = canvasWidth / 1,
      srcH = canvasHeight / 1,
      ox = (RENDER_WIDTH - srcW) / 2,
      oy = (RENDER_HEIGHT - srcH) / 2;
    ((ox = max(0, ox)), (oy = max(0, oy)), image(src, 0, 0, canvasWidth, canvasHeight, ox, oy, srcW, srcH));
  }
}
function compositeImageToBuffer(src, dest, bgColor, yOffset = 0) {
  dest.background(bgColor);
  let effW,
    effH,
    rotated = src;
  const srcW = src.width,
    srcH = src.height,
    scaleX = srcW / BASE_WIDTH,
    scaleY = srcH / BASE_HEIGHT,
    scaleFactor = Math.round(Math.max(scaleX, scaleY)),
    density = scaleFactor > 4 ? 1 : 2;
  if (isLandscape) {
    let tmp = createGraphics(srcH, srcW);
    (tmp.pixelDensity(density),
      tmp.push(),
      tmp.translate(srcH, 0),
      tmp.rotate(HALF_PI),
      tmp.image(src, 0, 0),
      tmp.pop(),
      (rotated = tmp),
      (effW = srcH),
      (effH = srcW));
  } else ((effW = srcW), (effH = srcH));
  const halfScale = scaleFactor / 2;
  let cropW = (canvasWidth * halfScale) / 1,
    cropH = (canvasHeight * halfScale) / 1,
    cropX = (effW - cropW) / 2,
    cropY = (effH - cropH) / 2 - yOffset * halfScale;
  ((cropX = max(0, cropX)),
    (cropY = max(0, cropY)),
    (cropW = min(cropW, effW - cropX)),
    (cropH = min(cropH, effH - cropY)),
    dest.image(rotated, 0, 0, canvasWidth, canvasHeight, cropX, cropY, cropW, cropH),
    isLandscape && rotated.remove());
}
function initializeBuffers() {
  ((pathBuffer = createRenderBuffer()),
    (textureBuffer = createRenderBuffer()),
    (lineBuffer = createRenderBuffer()),
    (compositeBuffer = createCanvasBuffer()),
    (voronoiBuffer = createGraphics(VORONOI_WIDTH, VORONOI_HEIGHT)),
    voronoiBuffer.pixelDensity(2),
    (voronoiOutput = createGraphics(VORONOI_OUT_WIDTH, VORONOI_OUT_HEIGHT)),
    voronoiOutput.pixelDensity(2),
    (distortBuffer = createGraphics(canvasWidth, canvasHeight)),
    distortBuffer.pixelDensity(2));
}
function initializeScene() {
  (background(palette.background),
    pathBuffer.background(palette.background),
    textureBuffer.background(palette.background),
    (startX =
      round(
        random(
          tokenConfig.padding + tokenConfig.segmentLength + tokenConfig.pathWidth,
          RENDER_WIDTH - tokenConfig.padding - tokenConfig.segmentLength - tokenConfig.pathWidth,
        ) / tokenConfig.gridSize,
      ) * tokenConfig.gridSize),
    (startY =
      round(
        random(
          tokenConfig.padding + tokenConfig.segmentLength + tokenConfig.pathWidth,
          RENDER_HEIGHT - tokenConfig.padding - tokenConfig.segmentLength - tokenConfig.pathWidth,
        ) / tokenConfig.gridSize,
      ) * tokenConfig.gridSize),
    (occupiedGrid = Array.from({ length: Math.floor(RENDER_HEIGHT / tokenConfig.gridSize) }, () =>
      Array(Math.floor(RENDER_WIDTH / tokenConfig.gridSize)).fill(!1),
    )),
    strokeWeight(tokenConfig.pathWidth),
    strokeCap(ROUND),
    generatePath(),
    generateDustParticles());
}
let setupComplete = !1,
  frameCounter = 0;

// ─── Staged Render Loop ─────────────────────────────────────────────────────

function draw() {
  if (setupComplete) {
    if (setupComplete)
      if (renderComplete) {
        if ((image(compositeBuffer, 0, 0, canvasWidth, canvasHeight), "undefined" != typeof $fx && $fx.preview)) {
          if (!0 === $fx.isPreview || "capture" === $fx.context) {
            const halfW = 0.5 * canvasWidth,
              halfH = 0.5 * canvasHeight,
              preview = createGraphics(halfW, halfH);
            (preview.pixelDensity(2),
              preview.image(compositeBuffer, 0, 0, halfW, halfH),
              (width === halfW && height === halfH) || resizeCanvas(halfW, halfH, !0),
              image(preview, 0, 0, halfW, halfH),
              preview.remove());
          }
          $fx.preview();
        }
        batchMode ? (noLoop(), batchExportNext()) : noLoop();
      } else
        (drawRotatedImage(pathBuffer),
          compositeReady ? (colorSwatchCount = SECOND_PASS_SWATCHES) : secondPassActive ? secondPassDone || (colorSwatchCount = 5 + currentChunk + 1) : (colorSwatchCount = currentChunk + 1),
          drawColorSwatches(),
          compositeReady ? (renderComplete = !0) : compositeAndDistort(lineBuffer));
  } else (drawBackgroundTexture(), processLandsAndDetails(), (setupComplete = !0));
}
function drawColorSwatches() {
  const scale = canvasWidth / BASE_WIDTH,
    swatchSize = 10 * scale,
    gap = 3 * scale,
    leftMargin = 15 * scale,
    yPos = canvasHeight - swatchSize - leftMargin;
  (push(), noStroke());
  for (let idx = 0; idx < colorSwatchCount; idx++) {
    const xPos = leftMargin + idx * (swatchSize + gap);
    (fill(palette.colors[idx % palette.colors.length]), rect(xPos, yPos, swatchSize, swatchSize));
  }
  pop();
}
function drawBackgroundTexture() {
  drawWavyBackground(textureBuffer);
}
function processLandsAndDetails() {
  (drawPathLines(lineBuffer),
    collectEmptyCells(),
    applyPattern(lineBuffer),
    (areasCalculated = !0),
    groupIntoLandRegions(),
    filterLandsInBounds(),
    buildLandPolygons(),
    computeDriftedPolygons(),
    paintLandRegions(lineBuffer));
}
function drawPathLines(target) {
  for (target.noFill(), target.stroke(palette.path), i = 0; i < pathSegments.length; i++) {
    let seg = pathSegments[i];
    target.line(seg.startX, seg.startY, seg.endX, seg.endY);
  }
}
function drawWavyBackground(gfx) {
  (gfx.push(), gfx.stroke(contrastColor(palette.background)), gfx.strokeWeight(2), gfx.noFill());
  let useWobble = random() < 0.5,
    amplitude = random([-100, 100]),
    period = BASE_HEIGHT * random([1, 2, 4]),
    freq = TWO_PI / period,
    spacing = useWobble ? random([8, 10, 12]) : random([5, 8, 10]);
  for (let row = -100; row <= 700; row += spacing) {
    gfx.beginShape();
    for (let col = 0; col <= BASE_HEIGHT; col++) {
      let jitterX = useWobble ? random(-1.5, 1.5) : 0,
        jitterY = useWobble ? random(-1.5, 1.5) : 0,
        px = 2 * (row + amplitude * sin(freq * col) + jitterX),
        py = 2 * (col + jitterY);
      gfx.vertex(px, py);
    }
    gfx.endShape();
  }
  gfx.stroke(palette.background);
  for (let idx = 0; idx < 2e3; idx++) {
    gfx.strokeWeight(2 * random(3));
    let lx = 2 * random(BASE_WIDTH),
      ly = 2 * random(BASE_HEIGHT),
      angle = random(TWO_PI),
      len = 2 * random(10, 50),
      lx2 = lx + len * cos(angle),
      ly2 = ly + len * sin(angle);
    gfx.line(lx, ly, lx2, ly2);
  }
  gfx.pop();
}
function drawNoisyBorder(gfx) {
  const noiseScale = 0.01,
    bw = gfx.width,
    bh = gfx.height;
  (gfx.push(),
    gfx.noStroke(),
    gfx.fill(palette.border),
    gfx.beginShape(),
    gfx.vertex(0, 0),
    gfx.vertex(bw, 0));
  for (let col = bw; col >= 0; col -= 10) {
    const edge = 30 + 20 * gfx.noise(col * noiseScale + 0);
    gfx.vertex(col, edge);
  }
  (gfx.endShape(CLOSE), gfx.beginShape(), gfx.vertex(bw, bh), gfx.vertex(0, bh));
  for (let col = 0; col <= bw; col += 10) {
    const edge = bh - 30 - 20 * gfx.noise(col * noiseScale + 0 + 1e3);
    gfx.vertex(col, edge);
  }
  (gfx.endShape(CLOSE), gfx.beginShape(), gfx.vertex(0, bh), gfx.vertex(0, 0));
  for (let row = 0; row <= bh; row += 10) {
    const edge = 30 + 20 * gfx.noise(row * noiseScale + 0 + 2e3);
    gfx.vertex(edge, row);
  }
  (gfx.endShape(CLOSE), gfx.beginShape(), gfx.vertex(bw, 0), gfx.vertex(bw, bh));
  for (let row = bh; row >= 0; row -= 10) {
    const edge = bw - 30 - 20 * gfx.noise(row * noiseScale + 0 + 3e3);
    gfx.vertex(edge, row);
  }
  (gfx.endShape(CLOSE), gfx.pop());
}
function applyPattern(target) {
  tokenConfig.pattern !== SIZE_LABELS.NONE && drawNoisePattern(target);
}
let voronoiCopied = !1;
const USE_DIRECT_BUFFER = !0;
// Main compositing pipeline and second-pass distortion dispatcher.
function compositeAndDistort(srcBuffer) {
  if (((totalChunks = 5), secondPassActive)) {
    if (!secondPassDone) {
      if (((renderPass = 2), (colorSwatchCount = 5 + currentChunk + 1), "distortSecond" === features.distortFunction))
        distortSecond(distortBuffer, features.distortPreset.amount, features.distortPreset.noiseScale, 0, !0);
      else if ("distortSecondScanPass" === features.distortFunction)
        distortSecondScanPass(distortBuffer, 450, 0.006, 0);
      else if ("distortSecondWithAttractors" === features.distortFunction) {
        const preset = features.attractorPreset;
        distortSecondWithAttractors(distortBuffer, 450, preset.noiseScale, 0, preset.count, preset.strength);
      } else if ("distortSecondCurlFlow" === features.distortFunction) {
        const curlScale = features.curlNoiseScale ?? 0.007;
        distortSecondCurlFlow(distortBuffer, 450, curlScale, 0);
      }
      if (chunkComplete) {
        if (((secondPassDone = !0), features.curvatureEnabled && 0 !== features.curvatureStrength)) {
          let curved = applyShader(distortBuffer, {
            frag: CURVATURE_FRAG_SHADER,
            uniforms: {
              u_strength: features.curvatureStrength,
              u_mode: 0,
              u_radius: CURVATURE_RADIUS,
            },
          });
          distortBuffer.clear();
          const cw = curved.__fxContentWidth || curved.width,
            ch = curved.__fxContentHeight || curved.height;
          distortBuffer.image(curved, 0, 0, distortBuffer.width, distortBuffer.height, 0, 0, cw, ch);
        }
        if ((compositeBuffer.image(distortBuffer, 0, 0), drawDustGlow(compositeBuffer), MIRROR_ENABLED && random() < MIRROR_PROBABILITY)) {
          let mirror = createGraphics(canvasWidth, canvasHeight);
          (mirror.pixelDensity(2),
            mirror.push(),
            mirror.translate(canvasWidth, 0),
            mirror.scale(-1, 1),
            mirror.image(compositeBuffer, 0, 0),
            mirror.pop(),
            compositeBuffer.clear(),
            compositeBuffer.image(mirror, 0, 0),
            mirror.remove());
        }
        (features.bezierColorZones && applyBezierColorZones(compositeBuffer, tokenConfig.seed),
          drawNoisyBorder(compositeBuffer),
          applyCanvasGrain(compositeBuffer),
          addFilmGrain(compositeBuffer, 10),
          (compositeReady = !0));
      }
    }
  } else {
    let workBuffer;
    if (
      ((renderPass = 1),
      (colorSwatchCount = currentChunk + 1),
      USE_DIRECT_BUFFER ? (workBuffer = srcBuffer) : (voronoiCopied || (voronoiBuffer.image(srcBuffer, 0, 0, VORONOI_WIDTH, VORONOI_HEIGHT), (voronoiCopied = !0)), (workBuffer = voronoiBuffer)),
      distortFirstPass(workBuffer, 150, 0.01, 5),
      chunkComplete)
    ) {
      colorSwatchCount = 5;
      let merged = createGraphics(RENDER_WIDTH, RENDER_HEIGHT);
      (merged.pixelDensity(2),
        merged.image(textureBuffer, 0, 0),
        merged.image(workBuffer, 0, 0, RENDER_WIDTH, RENDER_HEIGHT),
        applyCanvasGrain(merged),
        addFilmGrain(merged, 30));
      let voronoiResult = applyShader(merged, {
        frag: VORONOI_FRAG_SHADER,
        uniforms: {
          u_cellCount: currentCellCount,
          u_seed: tokenConfig.seed % 1e3,
          u_jitter: VORONOI_JITTER,
          u_gradientIntensity: GRADIENT_INTENSITY,
        },
        outWidth: VORONOI_OUT_WIDTH,
        outHeight: VORONOI_OUT_HEIGHT,
      });
      const vw = voronoiResult.__fxContentWidth || voronoiResult.width,
        vh = voronoiResult.__fxContentHeight || voronoiResult.height;
      (voronoiOutput.image(voronoiResult, 0, 0, voronoiOutput.width, voronoiOutput.height, 0, 0, vw, vh), merged.remove());
      let tmp = createGraphics(voronoiOutput.width, voronoiOutput.height);
      (tmp.pixelDensity(2),
        tmp.image(voronoiOutput, 0, 0),
        compositeImageToBuffer(tmp, distortBuffer, palette.background, verticalOffsetEnabled ? VERTICAL_OFFSET : 0),
        tmp.remove(),
        (secondPassActive = !0),
        (chunkComplete = !1),
        (currentChunk = 0));
    }
  }
}
const VORONOI_FRAG_SHADER =
  "\n#ifdef GL_ES\nprecision highp float;\n#endif\nuniform sampler2D u_tex;\nuniform vec2  u_res;\nuniform float u_flipY;\nuniform float u_cellCount;\nuniform float u_seed;\nuniform float u_jitter;\nuniform float u_gradientIntensity;\nvarying vec2  vUv;\n\nhighp float hashStable(highp vec2 p, highp float seed) {\n  highp vec3 p3 = vec3(p.xy, seed);\n  p3 = fract(p3 * vec3(443.8975, 397.2973, 491.1871));\n  p3 += dot(p3, p3.yxz + 19.19);\n  return fract((p3.x + p3.y) * p3.z);\n}\n\nvec2 hash2(vec2 p) {\n\n  return vec2(\n    hashStable(p, u_seed),\n    hashStable(p + vec2(47.17, 93.43), u_seed + 71.0)\n  );\n}\n\nvoid main() {\n  vec2 uv = vUv;\n  if(u_flipY > 0.5) uv.y = 1.0 - uv.y;\n\n  vec2 scaledUV = uv * u_cellCount;\n  vec2 cellID = floor(scaledUV);\n\n  float minDist = 1e10;\n  vec2 nearestSeedUV = uv;\n\n  for(float dy = -1.0; dy <= 1.0; dy += 1.0) {\n    for(float dx = -1.0; dx <= 1.0; dx += 1.0) {\n      vec2 neighborCell = cellID + vec2(dx, dy);\n\n      vec2 seedOffset = hash2(neighborCell) * u_jitter;\n      vec2 seedPos = (neighborCell + 0.5 + (seedOffset - 0.5)) / u_cellCount;\n\n      vec2 diff = uv - seedPos;\n\n      diff.x *= u_res.x / u_res.y;\n      float dist = dot(diff, diff);\n\n      if(dist < minDist) {\n        minDist = dist;\n        nearestSeedUV = seedPos;\n      }\n    }\n  }\n\n  vec4 seedColor = texture2D(u_tex, nearestSeedUV);\n\n  float cellSize = 1.0 / u_cellCount;\n  float normalizedDist = sqrt(minDist) / cellSize;\n\n  float gradientFactor = 1.0 - (normalizedDist * u_gradientIntensity);\n  gradientFactor = clamp(gradientFactor, 0.0, 1.0);\n\n  gl_FragColor = vec4(seedColor.rgb * gradientFactor, seedColor.a);\n}\n";
let shaderGraphics = null,
  activeShader = null,
  shaderWidth = 0,
  shaderHeight = 0,
  shaderFragSource = "";
const PASSTHROUGH_VERT_SHADER =
    "\nprecision mediump float;\nattribute vec3 aPosition;\nattribute vec2 aTexCoord;\nvarying vec2 vUv;\nvoid main(){\n  vUv = aTexCoord;\n\n  gl_Position = vec4(aPosition.xy, 0.0, 1.0);\n}\n",
  PASSTHROUGH_FRAG_SHADER =
    "\n#ifdef GL_ES\nprecision mediump float;\n#endif\nuniform sampler2D u_tex;\nuniform vec2  u_res;\nuniform float u_flipY;\nvarying vec2  vUv;\nvoid main(){\n  vec2 uv = vUv;\n  if(u_flipY > 0.5) uv.y = 1.0 - uv.y;\n  gl_FragColor = texture2D(u_tex, uv);\n}\n";
function ensureShaderContext(w, h, fragSrc) {
  ((shaderGraphics && w === shaderWidth && h === shaderHeight) ||
    ((shaderWidth = w),
    (shaderHeight = h),
    (shaderGraphics = createGraphics(w, h, WEBGL)),
    shaderGraphics.noStroke(),
    shaderGraphics.pixelDensity(1),
    shaderGraphics.ortho(-w / 2, w / 2, -h / 2, h / 2, 0, 100),
    (shaderFragSource = "")),
    (activeShader && fragSrc === shaderFragSource) ||
      ((shaderFragSource = fragSrc || PASSTHROUGH_FRAG_SHADER), (activeShader = new p5.Shader(shaderGraphics._renderer, PASSTHROUGH_VERT_SHADER, shaderFragSource))));
}
// Apply a GLSL fragment shader to a graphics buffer.
function applyShader(
  srcBuffer,
  {
    frag: fragSrc = null,
    uniforms: uniformMap = {},
    flipY: doFlipY = !0,
    outWidth: outW = null,
    outHeight: outH = null,
  } = {},
) {
  const w = outW || srcBuffer.width,
    h = outH || srcBuffer.height;
  (ensureShaderContext(w, h, fragSrc),
    shaderGraphics.shader(activeShader),
    activeShader.setUniform("u_tex", srcBuffer),
    activeShader.setUniform("u_res", [w, h]),
    activeShader.setUniform("u_flipY", doFlipY ? 1 : 0));
  for (const [key, val] of Object.entries(uniformMap)) activeShader.setUniform(key, val);
  const gl = shaderGraphics.drawingContext,
    bufW = Math.min(w, gl.drawingBufferWidth || w),
    bufH = Math.min(h, gl.drawingBufferHeight || h);
  return (
    gl.viewport(0, 0, bufW, bufH),
    (shaderGraphics.__fxContentWidth = bufW),
    (shaderGraphics.__fxContentHeight = bufH),
    shaderGraphics.push(),
    shaderGraphics.noStroke(),
    shaderGraphics.beginShape(),
    shaderGraphics.vertex(-1, -1, 0, 0, 0),
    shaderGraphics.vertex(1, -1, 0, 1, 0),
    shaderGraphics.vertex(1, 1, 0, 1, 1),
    shaderGraphics.vertex(-1, 1, 0, 0, 1),
    shaderGraphics.endShape(CLOSE),
    shaderGraphics.pop(),
    shaderGraphics
  );
}
const CURVATURE_FRAG_SHADER =
  "\nprecision highp float;\nvarying vec2 vUv;\nuniform sampler2D u_tex;\nuniform vec2 u_res;\nuniform float u_flipY;\nuniform float u_strength;\nuniform float u_mode;\nuniform float u_radius;\n\nvoid main() {\n  vec2 uv = vUv;\n  if (u_flipY > 0.5) uv.y = 1.0 - uv.y;\n\n  vec2 warped = uv;\n  int mode = int(u_mode);\n\n  if (mode == 0) {\n\n    vec2 centered = uv - 0.5;\n    float dist = length(centered);\n    float distortion = 1.0 + u_strength * dist * dist;\n    warped = centered * distortion + 0.5;\n\n  } else if (mode == 1) {\n\n    vec2 warpCenter = vec2(0.5, 0.0);\n    vec2 toCenter = uv - warpCenter;\n    float dist = length(toCenter);\n    float mask = smoothstep(u_radius, 0.0, uv.y);\n    float distortion = u_strength * dist * dist * mask;\n    warped = uv + normalize(toCenter + 0.0001) * distortion;\n\n  } else if (mode == 2) {\n\n    vec2 warpCenter = vec2(0.5, 1.0);\n    vec2 toCenter = uv - warpCenter;\n    float dist = length(toCenter);\n    float mask = smoothstep(1.0 - u_radius, 1.0, uv.y);\n    float distortion = u_strength * dist * dist * mask;\n    warped = uv + normalize(toCenter + 0.0001) * distortion;\n\n  } else if (mode == 3) {\n\n    vec2 corners[4];\n    corners[0] = vec2(0.0, 0.0);\n    corners[1] = vec2(1.0, 0.0);\n    corners[2] = vec2(0.0, 1.0);\n    corners[3] = vec2(1.0, 1.0);\n\n    vec2 totalOffset = vec2(0.0);\n    for (int i = 0; i < 4; i++) {\n      vec2 fromCorner = uv - corners[i];\n      float d = length(fromCorner);\n      float influence = smoothstep(u_radius, 0.0, d);\n\n      float localDistortion = -u_strength * d * influence;\n      totalOffset += normalize(fromCorner + 0.0001) * localDistortion;\n    }\n    warped = uv + totalOffset;\n  }\n\n  if (warped.x < 0.0 || warped.x > 1.0 || warped.y < 0.0 || warped.y > 1.0) {\n    gl_FragColor = vec4(0.0);\n  } else {\n    gl_FragColor = texture2D(u_tex, warped);\n  }\n}\n";
function applyCanvasGrain(
  gfx,
  lineSpacing = 3,
  lineThreshold = 0.2,
  darkenAmount = 0.1,
  grainRange = 80,
  noiseRange = 30,
  noiseScale = 80,
  noiseJitter = 5,
  blendStrength = 0.4,
) {
  gfx.loadPixels();
  const pw = gfx.width,
    ph = gfx.height,
    pd = gfx.pixelDensity();
  for (let row = 0; row < ph; row++)
    for (let col = 0; col < pw; col++) {
      const baseIdx = 4 * (row * pd * pw * pd + col * pd);
      for (let dy = 0; dy < pd; dy++)
        for (let dx = 0; dx < pd; dx++) {
          const idx = baseIdx + 4 * (dy * pw * pd + dx);
          let r = gfx.pixels[idx + 0],
            g = gfx.pixels[idx + 1],
            b = gfx.pixels[idx + 2],
            a = gfx.pixels[idx + 3];
          const n1 = noise((col + dx / pd) / noiseScale, (row + dy / pd) / noiseScale),
            n2 = noise((col + dx / pd + 100) / noiseScale, (row + dy / pd + 100) / noiseScale),
            crossX = (col + dx / pd + map(n1, 0, 1, -noiseJitter, noiseJitter)) % lineSpacing,
            crossY = (row + dy / pd + map(n2, 0, 1, -noiseJitter, noiseJitter)) % lineSpacing;
          if (min(crossX, lineSpacing - crossX, crossY, lineSpacing - crossY) < lineThreshold) {
            let dr = lerp(r, 0, darkenAmount),
              dg = lerp(g, 0, darkenAmount),
              db = lerp(b, 0, darkenAmount);
            const grain = random(0, grainRange);
            ((dr = 0.5 * (dr + grain)), (dg = 0.5 * (dg + grain)), (db = 0.5 * (db + grain)));
            const mg = (g * dg) / 255,
              mb = (b * db) / 255;
            ((r = lerp(r, (r * dr) / 255, blendStrength)),
              (g = lerp(g, mg, blendStrength)),
              (b = lerp(b, mb, blendStrength)));
          }
          const filmNoise = random(-noiseRange, noiseRange);
          ((r = constrain(r + filmNoise, 0, 255)),
            (g = constrain(g + filmNoise, 0, 255)),
            (b = constrain(b + filmNoise, 0, 255)),
            (gfx.pixels[idx + 0] = r),
            (gfx.pixels[idx + 1] = g),
            (gfx.pixels[idx + 2] = b),
            (gfx.pixels[idx + 3] = a));
        }
    }
  gfx.updatePixels();
}
function drawDustGlow(gfx) {
  gfx.push();
  for (let particle of dustParticles) {
    let px = 2 * particle.x,
      py = 2 * particle.y,
      [dx, dy] = applyDrift(px, py),
      nearLand = !1;
    for (let poly of driftedPolygons)
      if (pointNearPolygon(dx, dy, poly, 120)) {
        nearLand = !0;
        break;
      }
    if (!nearLand) continue;
    let sx = 2 * particle.x,
      sy = 2 * particle.y,
      [driftX, driftY] = applyDrift(2 * particle.x, 2 * particle.y);
    ((sx += 1 * (driftX - 2 * particle.x)), (sy += 1 * (driftY - 2 * particle.y)));
    let c = color(random(palette.colors));
    c.setAlpha(random([80, 90, 100, 120, 150, 250]));
    let dotSize = 2 * random(1, 2);
    ((gfx.drawingContext.shadowBlur = 10),
      (gfx.drawingContext.shadowColor = c),
      gfx.noStroke(),
      gfx.fill(c),
      gfx.ellipse(sx, sy, dotSize, dotSize));
  }
  gfx.pop();
}
// ─── Distortion Passes ───────────────────────────────────────────────────────

function distortFirstPass(gfx, amount, noiseScale, offset, unused = !1) {
  gfx.loadPixels();
  const pd = gfx.pixelDensity(),
    pw = gfx.width * pd,
    ph = gfx.height * pd,
    driftX = features.drift.x,
    driftY = features.drift.y;
  let halfScale = noiseScale / 2,
    fineScale = noiseScale / 12,
    noiseOff = offset,
    displaceAmt = 2 * amount;
  const totalPixels = pw * ph,
    chunkSize = Math.ceil(totalPixels / totalChunks),
    chunkStart = currentChunk * chunkSize,
    chunkEnd = Math.min(chunkStart + chunkSize, totalPixels);
  let pixelIdx = 0;
  for (let row = 0; row < ph; row++)
    for (let col = 0; col < pw; col++) {
      if (pixelIdx >= chunkStart && pixelIdx < chunkEnd) {
        let idx = 4 * (col + row * pw),
          srcX = col + (noise(col * halfScale, row * halfScale) * displaceAmt - displaceAmt / driftX),
          srcY = row + (noise(col * halfScale + noiseOff, row * halfScale + noiseOff) * displaceAmt - displaceAmt / driftY),
          [sr, sg, sb, sa] = bilinearSample(gfx.pixels, pw, ph, srcX, srcY);
        if (sa > 0) {
          const avg = (sr + sg + sb) / 3,
            nr = 2 * noise(col * fineScale) - 10,
            ng = 2 * noise(row * fineScale) - 10,
            nb = 2 * noise((col + row) * fineScale) - 10;
          if (avg < 30) {
            const f = map(avg, 0, 50, 0.2, 0.5);
            ((sr = max(sr + nr * f, 0)),
              (sg = max(sg + ng * f, 0)),
              (sb = max(sb + nb * f, 0)));
          } else
            ((sr = max(sr + nr, 0)), (sg = max(sg + ng, 0)), (sb = max(sb + nb, 0)));
        }
        ((gfx.pixels[idx] = sr),
          (gfx.pixels[idx + 1] = sg),
          (gfx.pixels[idx + 2] = sb),
          (gfx.pixels[idx + 3] = sa),
          gfx.pixels[idx + 3] > 0 && (gfx.pixels[idx + 3] = 255));
      }
      pixelIdx++;
    }
  (gfx.updatePixels(), currentChunk < totalChunks - 1 ? currentChunk++ : (chunkComplete = !0));
}
function distortSecond(gfx, amount, noiseScale, offset, unused = !1) {
  gfx.loadPixels();
  const pd = gfx.pixelDensity(),
    pw = gfx.width * pd,
    ph = gfx.height * pd,
    driftX = features.drift.x,
    driftY = features.drift.y;
  let halfScale = noiseScale / 2,
    fineScale = noiseScale / 12,
    noiseOff = offset,
    displaceAmt = 2 * amount;
  const totalPixels = pw * ph,
    chunkSize = Math.ceil(totalPixels / totalChunks),
    chunkStart = currentChunk * chunkSize,
    chunkEnd = Math.min(chunkStart + chunkSize, totalPixels);
  let pixelIdx = 0;
  for (let row = 0; row < ph; row++)
    for (let col = 0; col < pw; col++) {
      if (pixelIdx >= chunkStart && pixelIdx < chunkEnd) {
        let idx = 4 * (col + row * pw),
          srcX = col + (noise(col * halfScale, row * halfScale) * displaceAmt - displaceAmt / driftX),
          srcY = row + (noise(col * halfScale + noiseOff, row * halfScale + noiseOff) * displaceAmt - displaceAmt / driftY),
          [sr, sg, sb, sa] = bilinearSample(gfx.pixels, pw, ph, srcX, srcY);
        if (sa > 0) {
          const avg = (sr + sg + sb) / 3,
            nr = 2 * noise(col * fineScale) - 10,
            ng = 2 * noise(row * fineScale) - 10,
            nb = 2 * noise((col + row) * fineScale) - 10;
          if (avg < 30) {
            const f = map(avg, 0, 50, 0.2, 0.5);
            ((sr = max(sr + nr * f, 0)),
              (sg = max(sg + ng * f, 0)),
              (sb = max(sb + nb * f, 0)));
          } else
            ((sr = max(sr + nr, 0)), (sg = max(sg + ng, 0)), (sb = max(sb + nb, 0)));
        }
        ((gfx.pixels[idx] = sr),
          (gfx.pixels[idx + 1] = sg),
          (gfx.pixels[idx + 2] = sb),
          (gfx.pixels[idx + 3] = sa),
          gfx.pixels[idx + 3] > 0 && (gfx.pixels[idx + 3] = 255));
      }
      pixelIdx++;
    }
  (gfx.updatePixels(), currentChunk < totalChunks - 1 ? currentChunk++ : (chunkComplete = !0));
}
function applyNoiseShading(r, g, b, alpha, col, row, fineScale) {
  if (alpha <= 0) return [r, g, b];
  const avg = (r + g + b) / 3,
    nr = 2 * noise(col * fineScale) - 10,
    ng = 2 * noise(row * fineScale) - 10,
    nb = 2 * noise((col + row) * fineScale) - 10;
  if (avg < 30) {
    const f = map(avg, 0, 50, 0.2, 0.5);
    ((r = max(r + nr * f, 0)), (g = max(g + ng * f, 0)), (b = max(b + nb * f, 0)));
  } else ((r = max(r + nr, 0)), (g = max(g + ng, 0)), (b = max(b + nb, 0)));
  return [r, g, b];
}
function calculateDisplacement(col, row, ctx) {
  return {
    offsetX:
      noise(col * ctx.adjustedNoiseScale, row * ctx.adjustedNoiseScale) *
        ctx.adjustedAmount -
      ctx.adjustedAmount / ctx.distortX,
    offsetY:
      noise(
        col * ctx.adjustedNoiseScale + ctx.adjustedNoiseOffset,
        row * ctx.adjustedNoiseScale + ctx.adjustedNoiseOffset,
      ) *
        ctx.adjustedAmount -
      ctx.adjustedAmount / ctx.distortY,
  };
}
// Generic chunked distortion scanner used by multiple displacement styles.
function chunkedDistortion(gfx, amount, noiseScale, offset, displaceFn, opts = {}) {
  gfx.loadPixels();
  const pd = gfx.pixelDensity(),
    pw = gfx.width * pd,
    ph = gfx.height * pd,
    driftXVal = features.drift.x,
    driftYVal = features.drift.y,
    halfScale = noiseScale / 2,
    fineScale = noiseScale / 12,
    noiseOff = offset,
    displaceAmt = 2 * amount,
    totalPixels = pw * ph,
    chunkSize = Math.ceil(totalPixels / totalChunks),
    chunkStart = currentChunk * chunkSize,
    chunkEnd = Math.min(chunkStart + chunkSize, totalPixels),
    ctx = {
      w: pw,
      h: ph,
      d: pd,
      pixels: gfx.pixels,
      distortX: driftXVal,
      distortY: driftYVal,
      adjustedNoiseScale: halfScale,
      placeboNoiseScale: fineScale,
      adjustedNoiseOffset: noiseOff,
      adjustedAmount: displaceAmt,
      activeScaleFactor: 2,
    };
  0 === currentChunk && "function" == typeof opts.onStart && opts.onStart(ctx);
  const xDir = -1 === opts.scanXDir ? -1 : 1,
    yDir = -1 === opts.scanYDir ? -1 : 1,
    yEnd = 1 === yDir ? ph : -1,
    xStart = 1 === xDir ? 0 : pw - 1,
    xEnd = 1 === xDir ? pw : -1;
  let pixelIdx = 0;
  for (let row = 1 === yDir ? 0 : ph - 1; row !== yEnd; row += yDir)
    for (let col = xStart; col !== xEnd; col += xDir) {
      if (pixelIdx >= chunkStart && pixelIdx < chunkEnd) {
        const idx = 4 * (col + row * pw),
          result = displaceFn(col, row, ctx) || {},
          ox = result.offsetX || 0,
          oy = result.offsetY || 0,
          [sr, sg, sb, sa] = bilinearSample(gfx.pixels, pw, ph, col + ox, row + oy),
          [fr, fg, fb] = applyNoiseShading(sr, sg, sb, sa, col, row, fineScale);
        ((gfx.pixels[idx] = fr),
          (gfx.pixels[idx + 1] = fg),
          (gfx.pixels[idx + 2] = fb),
          (gfx.pixels[idx + 3] = sa),
          gfx.pixels[idx + 3] > 0 && (gfx.pixels[idx + 3] = 255));
      }
      pixelIdx++;
    }
  (gfx.updatePixels(),
    currentChunk < totalChunks - 1
      ? currentChunk++
      : ((chunkComplete = !0), "function" == typeof opts.onComplete && opts.onComplete(ctx)));
}
function distortSecondCurlFlow(gfx, amount, noiseScale, offset) {
  chunkedDistortion(gfx, amount, noiseScale, offset, (col, row, ctx) => {
    const base = calculateDisplacement(col, row, ctx),
      curlAngle =
        (2 *
          noise(
            col * ctx.adjustedNoiseScale * 0.35 + 421.7,
            row * ctx.adjustedNoiseScale * 0.35 + 173.9,
          ) -
          1) *
        Math.PI *
        0.35,
      cosA = Math.cos(curlAngle),
      sinA = Math.sin(curlAngle),
      rotX = base.offsetX * cosA - base.offsetY * sinA,
      rotY = base.offsetX * sinA + base.offsetY * cosA;
    return {
      offsetX: base.offsetX + 0.55 * (rotX - base.offsetX),
      offsetY: base.offsetY + 0.55 * (rotY - base.offsetY),
    };
  });
}
function distortSecondScanPass(gfx, amount, noiseScale, offset) {
  gfx.loadPixels();
  const pd = gfx.pixelDensity(),
    pw = gfx.width * pd,
    ph = gfx.height * pd,
    driftXVal = features.drift.x,
    driftYVal = features.drift.y;
  let halfScale = noiseScale / 2,
    fineScale = noiseScale / 12,
    noiseOff = offset,
    displaceAmt = 2 * amount;
  if (0 === currentChunk) {
    const seedNoise = noise(
        1e-4 * (tokenConfig?.seed ?? 0) + 10 * renderPass + 0.01 * amount,
        1e3 * noiseScale + 10 * offset,
      ),
      dirBits = floor(4 * constrain(seedNoise, 0, 0.999999));
    ((distortScanXDir = 1 & dirBits ? -1 : 1), (distortScanYDir = 2 & dirBits ? -1 : 1));
  }
  const totalPixels = pw * ph,
    chunkSize = Math.ceil(totalPixels / totalChunks),
    chunkStart = currentChunk * chunkSize,
    chunkEnd = Math.min(chunkStart + chunkSize, totalPixels);
  let pixelIdx = 0;
  const yStart = 1 === distortScanYDir ? 0 : ph - 1,
    yEnd = 1 === distortScanYDir ? ph : -1,
    yStep = distortScanYDir;
  for (let row = yStart; row !== yEnd; row += yStep) {
    const xStart = 1 === distortScanXDir ? 0 : pw - 1,
      xEnd = 1 === distortScanXDir ? pw : -1;
    for (let col = xStart; col !== xEnd; col += distortScanXDir) {
      if (pixelIdx >= chunkStart && pixelIdx < chunkEnd) {
        let idx = 4 * (col + row * pw),
          srcX = col + (noise(col * halfScale, row * halfScale) * displaceAmt - displaceAmt / driftXVal),
          srcY = row + (noise(col * halfScale + noiseOff, row * halfScale + noiseOff) * displaceAmt - displaceAmt / driftYVal),
          [sr, sg, sb, sa] = bilinearSample(gfx.pixels, pw, ph, srcX, srcY);
        if (sa > 0) {
          const avg = (sr + sg + sb) / 3,
            nr = 2 * noise(col * fineScale) - 10,
            ng = 2 * noise(row * fineScale) - 10,
            nb = 2 * noise((col + row) * fineScale) - 10;
          if (avg < 30) {
            const f = map(avg, 0, 50, 0.2, 0.5);
            ((sr = max(sr + nr * f, 0)),
              (sg = max(sg + ng * f, 0)),
              (sb = max(sb + nb * f, 0)));
          } else
            ((sr = max(sr + nr, 0)), (sg = max(sg + ng, 0)), (sb = max(sb + nb, 0)));
        }
        ((gfx.pixels[idx] = sr),
          (gfx.pixels[idx + 1] = sg),
          (gfx.pixels[idx + 2] = sb),
          (gfx.pixels[idx + 3] = sa),
          gfx.pixels[idx + 3] > 0 && (gfx.pixels[idx + 3] = 255));
      }
      pixelIdx++;
    }
  }
  (gfx.updatePixels(), currentChunk < totalChunks - 1 ? currentChunk++ : (chunkComplete = !0));
}
let attractors = null;
function distortSecondWithAttractors(gfx, amount, noiseScale, offset, attractorCount, attractorStrength) {
  const strengthMult = attractorStrength;
  gfx.loadPixels();
  const pd = gfx.pixelDensity(),
    pw = gfx.width * pd,
    ph = gfx.height * pd,
    driftXVal = features.drift.x,
    driftYVal = features.drift.y;
  let halfScale = noiseScale / 2,
    fineScale = noiseScale / 12,
    noiseOff = offset,
    displaceAmt = 2 * amount;
  if (0 === currentChunk || null === attractors) {
    ((attractors = []), randomSeed(tokenConfig.seed + 999));
    for (let idx = 0; idx < attractorCount; idx++) {
      let rawForce = random(-1, 1),
        force = rawForce > 0 ? 0.05 * rawForce : rawForce;
      attractors.push({
        x: random(0.1 * pw, 0.9 * pw),
        y: random(0.1 * ph, 0.9 * ph),
        force: force,
        radius: random(0.15 * pw, 0.4 * pw),
        falloff: random(1.5, 3),
      });
    }
    (randomSeed(tokenConfig.seed), noiseSeed(tokenConfig.seed));
  }
  const totalPixels = pw * ph,
    chunkSize = Math.ceil(totalPixels / totalChunks),
    chunkStart = currentChunk * chunkSize,
    chunkEnd = Math.min(chunkStart + chunkSize, totalPixels);
  let pixelIdx = 0;
  for (let row = 0; row < ph; row++)
    for (let col = 0; col < pw; col++) {
      if (pixelIdx >= chunkStart && pixelIdx < chunkEnd) {
        let idx = 4 * (col + row * pw),
          noiseOffX = noise(col * halfScale, row * halfScale) * displaceAmt - displaceAmt / driftXVal,
          noiseOffY = noise(col * halfScale + noiseOff, row * halfScale + noiseOff) * displaceAmt - displaceAmt / driftYVal,
          attractOffX = 0,
          attractOffY = 0;
        for (let att of attractors) {
          let dx = att.x - col,
            dy = att.y - row,
            dist = sqrt(dx * dx + dy * dy);
          if (dist < att.radius) {
            let deadZone = 0.3 * att.radius;
            if (att.force > 0 && dist < deadZone) continue;
            let normalized = dist / att.radius,
              influence = pow(1 - normalized, att.falloff),
              force = att.force * influence * strengthMult * displaceAmt;
            dist > 0.001 && ((attractOffX += (dx / dist) * force), (attractOffY += (dy / dist) * force));
          }
        }
        let halfDisplace = 0.5 * displaceAmt;
        ((attractOffX = constrain(attractOffX, -halfDisplace, halfDisplace)), (attractOffY = constrain(attractOffY, -halfDisplace, halfDisplace)));
        let srcX = col + noiseOffX + attractOffX,
          srcY = row + noiseOffY + attractOffY,
          [sr, sg, sb, sa] = bilinearSample(gfx.pixels, pw, ph, srcX, srcY);
        if (sa > 0) {
          const avg = (sr + sg + sb) / 3,
            nr = 2 * noise(col * fineScale) - 10,
            ng = 2 * noise(row * fineScale) - 10,
            nb = 2 * noise((col + row) * fineScale) - 10;
          if (avg < 30) {
            const f = map(avg, 0, 50, 0.2, 0.5);
            ((sr = max(sr + nr * f, 0)),
              (sg = max(sg + ng * f, 0)),
              (sb = max(sb + nb * f, 0)));
          } else
            ((sr = max(sr + nr, 0)), (sg = max(sg + ng, 0)), (sb = max(sb + nb, 0)));
        }
        ((gfx.pixels[idx] = sr),
          (gfx.pixels[idx + 1] = sg),
          (gfx.pixels[idx + 2] = sb),
          (gfx.pixels[idx + 3] = sa),
          gfx.pixels[idx + 3] > 0 && (gfx.pixels[idx + 3] = 255));
      }
      pixelIdx++;
    }
  (gfx.updatePixels(), currentChunk < totalChunks - 1 ? currentChunk++ : ((chunkComplete = !0), (attractors = null)));
}
// ─── Pixel Sampling ──────────────────────────────────────────────────────────

function bilinearSample(pixels, pw, ph, fx, fy) {
  ((fx = constrain(fx, 0, pw - 1)), (fy = constrain(fy, 0, ph - 1)));
  let x0 = floor(fx),
    y0 = floor(fy),
    x1 = min(x0 + 1, pw - 1),
    y1 = min(y0 + 1, ph - 1),
    dx = fx - x0,
    dy = fy - y0,
    trIdx = 4 * (x1 + y0 * pw),
    blIdx = 4 * (x0 + y1 * pw),
    brIdx = 4 * (x1 + y1 * pw);
  const neighborDirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
    [-1, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
  ];
  function sampleWithEdgeFill(pixelOffset, gridCol, gridRow) {
    let alpha = pixels[pixelOffset + 3];
    if (alpha < 100) {
      let neighbor = (function (col, row) {
        const radius = Math.floor(1);
        let opaqueCount = 0,
          found = null,
          weightSum = 0;
        for (let [ndx, ndy] of neighborDirs) {
          let maxWeight = 0;
          for (let step = 1; step <= radius; step++) {
            let nIdx =
                4 *
                (constrain(col + ndx * step, 0, pw - 1) +
                  constrain(row + ndy * step, 0, ph - 1) * pw),
              distFrac = step / radius,
              weight = (pixels[nIdx + 3] / 255) * (1 - distFrac);
            if ((weight > maxWeight && (maxWeight = weight), pixels[nIdx + 3] > 180)) {
              (found || (found = { r: pixels[nIdx], g: pixels[nIdx + 1], b: pixels[nIdx + 2], a: pixels[nIdx + 3] }),
                opaqueCount++);
              break;
            }
          }
          if (((weightSum += maxWeight), opaqueCount >= 3)) break;
        }
        return opaqueCount >= 3 || weightSum >= 0.6 ? found : null;
      })(gridCol, gridRow);
      if (neighbor)
        return (
          (alpha = 0.4 * neighbor.a),
          {
            Rp: (neighbor.r * alpha) / 255,
            Gp: (neighbor.g * alpha) / 255,
            Bp: (neighbor.b * alpha) / 255,
            A: alpha,
          }
        );
    }
    return {
      Rp: (pixels[pixelOffset] * alpha) / 255,
      Gp: (pixels[pixelOffset + 1] * alpha) / 255,
      Bp: (pixels[pixelOffset + 2] * alpha) / 255,
      A: alpha,
    };
  }
  let tl = sampleWithEdgeFill(4 * (x0 + y0 * pw), x0, y0),
    tr = sampleWithEdgeFill(trIdx, x1, y0),
    bl = sampleWithEdgeFill(blIdx, x0, y1),
    br = sampleWithEdgeFill(brIdx, x1, y1);
  function lerpSample(a, b, t) {
    return {
      Rp: lerp(a.Rp, b.Rp, t),
      Gp: lerp(a.Gp, b.Gp, t),
      Bp: lerp(a.Bp, b.Bp, t),
      A: lerp(a.A, b.A, t),
    };
  }
  let top = lerpSample(tl, tr, dx),
    bot = lerpSample(bl, br, dx),
    result = lerpSample(top, bot, dy),
    finalAlpha = result.A;
  return [
    finalAlpha > 0 ? (255 * result.Rp) / finalAlpha : 0,
    finalAlpha > 0 ? (255 * result.Gp) / finalAlpha : 0,
    finalAlpha > 0 ? (255 * result.Bp) / finalAlpha : 0,
    finalAlpha,
  ];
}
// ─── Bezier Color Zones (OKLab) ──────────────────────────────────────────────

function applyBezierColorZones(gfx, seed) {
  if (!gfx || "function" != typeof gfx.loadPixels)
    throw new Error("applyBezierColorZones: expected a p5.Graphics buffer");
  function lerp1(a, b, t) {
    return a + (b - a) * t;
  }
  function cubicBezier1D(p0, p1, p2, p3, t) {
    const u = 1 - t;
    return (
      p0 * u * u * u + 3 * p1 * u * u * t + 3 * p2 * u * t * t + p3 * t * t * t
    );
  }
  function srgbToLinear(v) {
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  }
  function linearToSrgb(v) {
    const clamped = Math.max(0, Math.min(1, v));
    return clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  }
  function rgbToOklab(red, grn, blu) {
    const o = srgbToLinear(red / 255),
      i = srgbToLinear(grn / 255),
      a = srgbToLinear(blu / 255),
      s = 0.4122214708 * o + 0.5363325363 * i + 0.0514459929 * a,
      l = 0.2119034982 * o + 0.6806995451 * i + 0.1073969566 * a,
      d = 0.0883024619 * o + 0.2817188376 * i + 0.6299787005 * a,
      c = Math.cbrt(s),
      h = Math.cbrt(l),
      f = Math.cbrt(d),
      u = 0.2104542553 * c + 0.793617785 * h - 0.0040720468 * f,
      p = 1.9779984951 * c - 2.428592205 * h + 0.4505937099 * f,
      g = 0.0259040371 * c + 0.7827717662 * h - 0.808675766 * f,
      m = Math.sqrt(p * p + g * g);
    let hue = (180 * Math.atan2(g, p)) / Math.PI;
    return (hue < 0 && (hue += 360), [u, m, m < 1e-7 ? 0 : hue]);
  }
  function oklabToRgb(L, C, H) {
    const o = (H * Math.PI) / 180,
      r = C * Math.cos(o),
      a = C * Math.sin(o),
      s = e + 0.3963377774 * r + 0.2158037573 * a,
      l = e - 0.1055613458 * r - 0.0638541728 * a,
      d = e - 0.0894841775 * r - 1.291485548 * a,
      c = s * s * s,
      h = l * l * l,
      f = d * d * d,
      u = 4.0767416621 * c - 3.3077115913 * h + 0.2309699292 * f,
      p = -1.2684380046 * c + 2.6097574011 * h - 0.3413193965 * f,
      g = -0.0041960863 * c - 0.7034186147 * h + 1.707614701 * f,
      m = Math.round(255 * linearToSrgb(u)),
      b = Math.round(255 * linearToSrgb(p)),
      x = Math.round(255 * linearToSrgb(g));
    return [
      Math.max(0, Math.min(255, m)),
      Math.max(0, Math.min(255, b)),
      Math.max(0, Math.min(255, x)),
    ];
  }
  function wrapHue(h) {
    return ((h % 360) + 360) % 360;
  }
  function signedHueDiff(from, to) {
    return ((to - from + 540) % 360) - 180;
  }
  function hexToRgb(hex) {
    if ("string" != typeof hex) return null;
    let t = hex.trim().replace("#", "");
    return (
      3 === t.length &&
        (t = t
          .split("")
          .map((e) => e + e)
          .join("")),
      8 === t.length && (t = t.slice(0, 6)),
      6 === t.length && /^[0-9a-fA-F]{6}$/.test(t)
        ? [
            parseInt(t.slice(0, 2), 16),
            parseInt(t.slice(2, 4), 16),
            parseInt(t.slice(4, 6), 16),
          ]
        : null
    );
  }
  function applyHarmony(hue, analysis) {
    if (!analysis.hues.length) return hue;
    const nearestDiff = (function (h, hues) {
        let best = 0,
          bestDist = 1 / 0;
        for (let i = 0; i < hues.length; i++) {
          const diff = signedHueDiff(h, hues[i]),
            absDiff = Math.abs(diff);
          absDiff < bestDist && ((bestDist = absDiff), (best = diff));
        }
        return best;
      })(hue, analysis.hues),
      absDiff = Math.abs(nearestDiff);
    if (absDiff <= analysis.harmonyWindow) return hue;
    const maxRange = 180 - analysis.harmonyWindow,
      excess = absDiff - analysis.harmonyWindow,
      blend = maxRange > 0 ? excess / maxRange : 1;
    return wrapHue(hue + nearestDiff * Math.max(0, Math.min(1, analysis.harmonyStrength * blend)));
  }
  function bezierInfluence(px, py, zone) {
    let minDist = 1 / 0;
    const widthSq = zone.width * zone.width;
    for (let i = 0; i < zone.samples.length; i++) {
      const sample = zone.samples[i],
        dx = px - sample.x,
        dy = py - sample.y,
        distSq = dx * dx + dy * dy;
      distSq < minDist && (minDist = distSq);
    }
    if (minDist > widthSq) return 0;
    const normalized = 1 - Math.sqrt(minDist) / zone.width;
    return normalized * normalized * (3 - 2 * normalized);
  }
  const paletteAnalysis = (function (pal) {
      const colors = Array.isArray(pal?.colors) ? pal.colors : [],
        uniqueHues = [];
      let chromaSum = 0,
        colorCount = 0,
        maxChroma = 0;
      for (let i = 0; i < colors.length; i++) {
        const rgb = hexToRgb(colors[i]);
        if (!rgb) continue;
        const [, chroma, hue] = rgbToOklab(rgb[0], rgb[1], rgb[2]);
        if (chroma > 0.01) {
          let isNew = !0;
          for (let j = 0; j < uniqueHues.length; j++)
            if (Math.abs(signedHueDiff(hue, uniqueHues[j])) < 10) {
              isNew = !1;
              break;
            }
          isNew && uniqueHues.push(hue);
        }
        ((chromaSum += chroma), (colorCount += 1), chroma > maxChroma && (maxChroma = chroma));
      }
      uniqueHues.length || uniqueHues.push(55, 210);
      const hueSpread = (function (hues) {
          if (!hues.length) return 1;
          let cosSum = 0,
            sinSum = 0;
          for (let i = 0; i < hues.length; i++) {
            const rad = (hues[i] * Math.PI) / 180;
            ((cosSum += Math.cos(rad)), (sinSum += Math.sin(rad)));
          }
          const meanLength = Math.sqrt(cosSum * cosSum + sinSum * sinSum) / hues.length;
          return 1 - Math.max(0, Math.min(1, meanLength));
        })(uniqueHues),
        avgChroma = colorCount ? chromaSum / colorCount : 0.12;
      return {
        hues: uniqueHues,
        hueScale: 0.38 + 0.62 * hueSpread,
        chromaScale: Math.max(0.35, Math.min(1, avgChroma / 0.16)),
        harmonyWindow: 14 + 22 * hueSpread,
        harmonyStrength: 0.55 - 0.25 * hueSpread,
        chromaCap: Math.max(0.1, maxChroma * (1.05 + 0.15 * hueSpread)),
      };
    })(palette),
    zoneTransforms = [
      { hueShift: -20, chromaMult: 1.1 },
      { hueShift: 25, chromaMult: 1.1 },
      { hueShift: -10, chromaMult: 0.75 },
      { hueShift: 15, chromaMult: 0.8 },
      { hueShift: -30, chromaMult: 1.15 },
      { hueShift: 35, chromaMult: 1.05 },
    ].map((entry) => ({
      hueShift: 1 * entry.hueShift * paletteAnalysis.hueScale,
      chromaMult: 1 + 1 * (entry.chromaMult - 1) * paletteAnalysis.chromaScale,
    })),
    seedInt = Number.isInteger(seed) ? seed : Math.floor(1e6 * Math.random()),
    prng =
      ((prngState = seedInt),
      function () {
        let s = (prngState += 1831565813);
        return (
          (s = Math.imul(s ^ (s >>> 15), 1 | s)),
          (s ^= s + Math.imul(s ^ (s >>> 7), 61 | s)),
          ((s ^ (s >>> 14)) >>> 0) / 4294967296
        );
      });
  var prngState;
  const zoneCount = 2 + Math.floor(5 * prng()),
    zones = [],
    randomEdgePoint = (edge) => {
      switch (edge) {
        case 0:
          return { x: 0, y: prng() };
        case 1:
          return { x: 1, y: prng() };
        case 2:
          return { x: prng(), y: 0 };
        case 3:
          return { x: prng(), y: 1 };
        default:
          return { x: prng(), y: prng() };
      }
    };
  for (let zi = 0; zi < zoneCount; zi++) {
    const startEdge = Math.floor(4 * prng()),
      endEdge = (startEdge + 1 + Math.floor(3 * prng())) % 4,
      startPt = randomEdgePoint(startEdge),
      endPt = randomEdgePoint(endEdge),
      controlPts = [
        startPt,
        {
          x: Math.max(
            0,
            Math.min(1, startPt.x + 0.6 * (prng() - 0.5) + 0.33 * (endPt.x - startPt.x)),
          ),
          y: Math.max(
            0,
            Math.min(1, startPt.y + 0.6 * (prng() - 0.5) + 0.33 * (endPt.y - startPt.y)),
          ),
        },
        {
          x: Math.max(
            0,
            Math.min(1, startPt.x + 0.6 * (prng() - 0.5) + 0.66 * (endPt.x - startPt.x)),
          ),
          y: Math.max(
            0,
            Math.min(1, startPt.y + 0.6 * (prng() - 0.5) + 0.66 * (endPt.y - startPt.y)),
          ),
        },
        endPt,
      ],
      curveSamples = [];
    for (let t = 0; t <= 1.000001; t += BEZIER_SAMPLE_STEP)
      curveSamples.push({
        x: cubicBezier1D(controlPts[0].x, controlPts[1].x, controlPts[2].x, controlPts[3].x, t),
        y: cubicBezier1D(controlPts[0].y, controlPts[1].y, controlPts[2].y, controlPts[3].y, t),
      });
    zones.push({
      transform: zi % zoneTransforms.length,
      points: controlPts,
      samples: curveSamples,
      width: BEZIER_ZONE_BASE_WIDTH + 0.25 * prng(),
    });
  }
  gfx.loadPixels();
  const pd = gfx.pixelDensity(),
    gfxW = gfx.width,
    gfxH = gfx.height,
    stride = gfxW * pd,
    px = gfx.pixels;
  for (let row = 0; row < gfxH; row++) {
    const normalY = gfxH > 1 ? row / (gfxH - 1) : 0;
    for (let col = 0; col < gfxW; col++) {
      const normalX = gfxW > 1 ? col / (gfxW - 1) : 0,
        pixIdx = 4 * (row * pd * stride + col * pd);
      let hueShiftAcc = 0,
        chromaMultAcc = 1,
        influenceAcc = 0;
      for (let zi = 0; zi < zones.length; zi++) {
        const zone = zones[zi],
          influence = bezierInfluence(normalX, normalY, zone);
        if (influence > 0) {
          const transform = zoneTransforms[zone.transform],
            effectiveInf = influence * (1 - 0.3 * influenceAcc);
          ((hueShiftAcc += transform.hueShift * effectiveInf), (chromaMultAcc = lerp1(chromaMultAcc, transform.chromaMult, effectiveInf)), (influenceAcc += influence));
        }
      }
      if (influenceAcc > 0.01) {
        const [labL, labC, labH] = rgbToOklab(px[pixIdx], px[pixIdx + 1], px[pixIdx + 2]),
          shiftedHue = applyHarmony(wrapHue(labH + hueShiftAcc), paletteAnalysis),
          rawChroma = Math.max(0, labC * chromaMultAcc),
          clampedChroma = rawChroma > paletteAnalysis.chromaCap ? lerp1(paletteAnalysis.chromaCap, rawChroma, 0.25) : rawChroma,
          [outR, outG, outB] = oklabToRgb(labL, clampedChroma, shiftedHue);
        for (let dy = 0; dy < pd; dy++) {
          const rowOff = (row * pd + dy) * stride;
          for (let dx = 0; dx < pd; dx++) {
            const pxOff = 4 * (rowOff + col * pd + dx);
            ((px[pxOff] = outR), (px[pxOff + 1] = outG), (px[pxOff + 2] = outB));
          }
        }
      }
    }
  }
  (gfx.updatePixels(),
    gfx.push(),
    gfx.noFill(),
    gfx.stroke(255, 255, 255, 12.75),
    gfx.strokeWeight(4));
  for (let zi = 0; zi < zones.length; zi++) {
    const pts = zones[zi].points;
    gfx.bezier(
      pts[0].x * gfxW,
      pts[0].y * gfxH,
      pts[1].x * gfxW,
      pts[1].y * gfxH,
      pts[2].x * gfxW,
      pts[2].y * gfxH,
      pts[3].x * gfxW,
      pts[3].y * gfxH,
    );
  }
  return (gfx.pop(), gfx);
}
function addFilmGrain(gfx, amount) {
  gfx.loadPixels();
  const pd = gfx.pixelDensity(),
    pw = gfx.width * pd,
    ph = gfx.height * pd;
  for (let idx = 0; idx < pw * ph * 4; idx += 4) {
    const grain = random(-amount, amount);
    ((gfx.pixels[idx] += grain), (gfx.pixels[idx + 1] += grain), (gfx.pixels[idx + 2] += grain));
  }
  gfx.updatePixels();
}
function drawLandCell(cell, target, motif, fillColor) {
  (target.push(), target.noStroke());
  const cx = cell.x,
    cy = cell.y;
  target.fill(fillColor);
  let left = cx - tokenConfig.gridSize / 2,
    top = cy - tokenConfig.gridSize / 2;
  (target.rect(left, top, tokenConfig.gridSize, tokenConfig.gridSize),
    motif?.func(target, left, top, tokenConfig.gridSize),
    applyOverlayToCell(target, left, top, tokenConfig.gridSize),
    target.pop());
}
function applyOverlayToCell(gfx, x, y, size) {
  features.overlay && drawOverlayArc(gfx, x, y, size);
}
function drawDotGrid(gfx, x, y, size) {
  let w = size,
    h = size;
  gfx.push();
  for (let col = x; col < x + w; col += 20)
    for (let row = y; row < y + h; row += 20) (gfx.fill(corruptColor()), gfx.ellipse(col, row, 10, 10));
  gfx.pop();
}
function drawCheckerboard(gfx, x, y, size) {
  let w = size,
    h = size,
    cellSize = 2 * random([5, 8, 10, 15, 20, 25, 30]);
  gfx.push();
  let rowIdx = 0;
  for (let col = 0; col < w; col += cellSize, rowIdx++) {
    let colIdx = 0;
    for (let row = 0; row < h; row += cellSize, colIdx++) {
      let isDark = (rowIdx + colIdx) % 2 != 0;
      (gfx.fill(isDark ? 0 : random(palette.colors)), gfx.rect(x + col, y + row, cellSize, cellSize));
    }
  }
  (gfx.pop(), features.corrupt && drawCorruptCircles(gfx, x, y, size));
}
function drawCorruptCircles(gfx, x, y, size) {
  let w = size,
    h = size,
    maxDiam = 2 * (features.corrupt && 100 === size ? 85 : 65);
  (gfx.push(), gfx.strokeWeight(2), gfx.noFill());
  for (let d = maxDiam; d > 0; d -= 16)
    (gfx.stroke(corruptColor()), gfx.ellipse(x + w / 2, y + h / 2, d, d));
  gfx.pop();
}
function drawOverlayArc(gfx, x, y, size) {
  let w = size,
    h = size,
    maxDiam = 2 * (100 === size ? 100 : 85);
  (gfx.push(), gfx.strokeWeight(2), gfx.noFill());
  let arcStart = random(TWO_PI),
    arcEnd = arcStart + PI;
  for (let d = maxDiam; d > 0; d -= 84)
    (gfx.stroke(random(palette.colors)), gfx.arc(x + w / 2, y + h / 2, d, d, arcStart, arcEnd));
  gfx.pop();
}
function drawNoisePattern(target) {
  target.push();
  let pat = tokenConfig.pattern,
    maxWeight = pat === SIZE_LABELS.MEDIUM ? 10 : pat === SIZE_LABELS.LARGE ? 15 : pat === SIZE_LABELS.SMALL ? 5 : 10,
    threshold = pat === SIZE_LABELS.SMALL ? 0.05 : 0.5;
  for (let col = 0; col < 60; col++)
    for (let row = 0; row < 80; row++) {
      let px = 20 * col,
        py = 20 * row;
      noise(0.025 * px, 0.025 * py) > threshold &&
        (target.stroke(random(palette.colors)),
        target.strokeWeight(2 * random(maxWeight)),
        target.point(px, py));
    }
  target.pop();
}
function keyPressed() {
  "s" == key.toLowerCase() && saveImage();
}
function batchExportNext() {
  (batchCount++,
    console.log(`Batch export: ${batchCount} / 50`),
    saveCanvas(generateFilename(), "png"),
    batchCount >= BATCH_SIZE
      ? console.log("Batch complete!")
      : console.log("Batch auto-loop disabled in release mode."),
    noLoop());
}
function colorDistance(c1, c2) {
  let r1 = red(c1),
    g1 = green(c1),
    b1 = blue(c1),
    r2 = red(c2),
    g2 = green(c2),
    b2 = blue(c2);
  return dist(r1, g1, b1, r2, g2, b2);
}
const contrastColor = (c, alpha = 10) =>
    0.299 * red(c) + 0.587 * green(c) + 0.114 * blue(c) > 128
      ? color(0, 0, 0, alpha)
      : color(255, 255, 255, alpha),
  corruptColor = () => {
    if (!features.corrupt) return 0;
    const colors = palette?.corrupt?.length ? palette.corrupt : PALETTES[0].colors;
    return random(colors);
  };
// ─── Path Generation ─────────────────────────────────────────────────────────

function generatePath() {
  let cx = startX,
    cy = startY,
    segments = [],
    numSegments = floor(random(tokenConfig.minSegments, tokenConfig.maxSegments)),
    history = [];
  for (let step = 0; step < numSegments; step++) {
    let dir = floor(random(4));
    if (history.length >= 2 && isReverseDirection(dir, history[history.length - 2])) continue;
    let prevX = cx,
      prevY = cy;
    switch (dir) {
      case 0:
        cy -= tokenConfig.segmentLength;
        break;
      case 1:
        cy += tokenConfig.segmentLength;
        break;
      case 2:
        cx -= tokenConfig.segmentLength;
        break;
      case 3:
        cx += tokenConfig.segmentLength;
    }
    ((cx = constrain(
      cx,
      tokenConfig.padding + tokenConfig.pathWidth,
      RENDER_WIDTH - tokenConfig.padding - tokenConfig.pathWidth,
    )),
      (cy = constrain(
        cy,
        tokenConfig.padding + tokenConfig.pathWidth,
        RENDER_HEIGHT - tokenConfig.padding - tokenConfig.pathWidth,
      )),
      (cx = round(cx / tokenConfig.gridSize) * tokenConfig.gridSize),
      (cy = round(cy / tokenConfig.gridSize) * tokenConfig.gridSize),
      isInBounds(cx, cy) &&
        (segments.push({ startX: prevX, startY: prevY, endX: cx, endY: cy, direction: dir }),
        markPathOccupied(prevX, prevY, cx, cy),
        history.push(dir)));
  }
  pathSegments = segments;
}
function generateDustParticles() {
  dustParticles = [];
  for (let idx = 0; idx < 2e3; idx++) {
    let px = random(0, BASE_WIDTH),
      py = random(0, BASE_HEIGHT);
    dustParticles.push({ x: px, y: py });
  }
}
function isInBounds(x, y) {
  return (
    x > tokenConfig.padding && x < RENDER_WIDTH - tokenConfig.padding && y > tokenConfig.padding && y < RENDER_HEIGHT - tokenConfig.padding
  );
}
function isReverseDirection(dir, prevDir) {
  return (
    (0 === dir && 1 === prevDir) ||
    (1 === dir && 0 === prevDir) ||
    (2 === dir && 3 === prevDir) ||
    (3 === dir && 2 === prevDir)
  );
}
function markPathOccupied(x1, y1, x2, y2) {
  const dx = x2 - x1,
    dy = y2 - y1,
    length = Math.sqrt(dx * dx + dy * dy),
    steps = Math.ceil(length / tokenConfig.gridSize);
  for (let step = 0; step <= steps; step++) {
    const t = step / steps,
      px = Math.round(x1 + t * dx),
      py = Math.round(y1 + t * dy),
      gridCol = Math.floor(px / tokenConfig.gridSize),
      gridRow = Math.floor(py / tokenConfig.gridSize);
    occupiedGrid[gridRow] && void 0 !== occupiedGrid[gridRow][gridCol] && (occupiedGrid[gridRow][gridCol] = !0);
  }
}
function isGridOccupied(x, y) {
  const col = Math.floor(x / tokenConfig.gridSize),
    row = Math.floor(y / tokenConfig.gridSize);
  return occupiedGrid[row] && !0 === occupiedGrid[row][col];
}
function applyDrift(x, y) {
  let noiseScale = 0.005,
    amount = 300;
  return [
    x + (noise(x * noiseScale, y * noiseScale) * amount - amount / features.drift.x),
    y + (noise(x * noiseScale + 5, y * noiseScale + 5) * amount - amount / features.drift.y),
  ];
}
function computeDriftedPolygons() {
  driftedPolygons = [];
  for (let poly of landPolygons) {
    let drifted = [];
    for (let pt of poly) {
      let [dx, dy] = applyDrift(pt[0], pt[1]);
      drifted.push([dx, dy]);
    }
    driftedPolygons.push(drifted);
  }
}
function pointInPolygon(px, py, poly) {
  let inside = !1;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    let xi = poly[i][0],
      yi = poly[i][1],
      xj = poly[j][0],
      yj = poly[j][1];
    yi > py != yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi && (inside = !inside);
  }
  return inside;
}
function pointNearPolygon(px, py, poly, threshold) {
  if (pointInPolygon(px, py, poly)) return !0;
  for (let i = 0; i < poly.length; i++) {
    let j = (i + 1) % poly.length;
    if (pointToSegmentDist(px, py, poly[i][0], poly[i][1], poly[j][0], poly[j][1]) <= threshold) return !0;
  }
  return !1;
}
function pointToSegmentDist(px, py, x1, y1, x2, y2) {
  let closestX,
    closestY,
    dx = x2 - x1,
    dy = y2 - y1,
    lenSq = dx * dx + dy * dy,
    t = -1;
  (0 !== lenSq && (t = ((px - x1) * dx + (py - y1) * dy) / lenSq),
    t < 0
      ? ((closestX = x1), (closestY = y1))
      : t > 1
        ? ((closestX = x2), (closestY = y2))
        : ((closestX = x1 + t * dx), (closestY = y1 + t * dy)));
  let ex = px - closestX,
    ey = py - closestY;
  return Math.sqrt(ex * ex + ey * ey);
}
function collectEmptyCells() {
  for (let x = tokenConfig.gridSize; x < RENDER_WIDTH; x += tokenConfig.gridSize)
    for (let y = tokenConfig.gridSize; y < RENDER_HEIGHT; y += tokenConfig.gridSize) isGridOccupied(x, y) || addEmptyCell(x, y);
}
let landPolygons = [];
function buildLandPolygons() {
  landPolygons = [];
  for (let land of filteredLands) landPolygons.push(cellToPolygon(land));
}
function cellToPolygon(cell) {
  const cx = cell.x,
    cy = cell.y,
    gs = tokenConfig.gridSize;
  return [
    [cx, cy],
    [cx + gs, cy],
    [cx + gs, cy + gs],
    [cx, cy + gs],
  ];
}
function addEmptyCell(x, y) {
  emptyCells.push(new GridCell(x, y));
}
// ─── Land Region Grouping ────────────────────────────────────────────────────

function groupIntoLandRegions() {
  for (let i = 0; i < emptyCells.length; i++) {
    let added = !1;
    for (let j = 0; j < landGroups.length; j++)
      if (landGroups[j].addLand(emptyCells[i])) {
        added = !0;
        break;
      }
    if (!added) {
      let group = new LandGroup();
      (group.addLand(emptyCells[i]), landGroups.push(group));
    }
  }
}
function filterLandsInBounds() {
  const padCells = Math.floor(tokenConfig.padding / tokenConfig.gridSize),
    maxCol = Math.floor(RENDER_WIDTH / tokenConfig.gridSize),
    maxRow = Math.floor(RENDER_HEIGHT / tokenConfig.gridSize);
  filteredLands = landGroups.flatMap((group) =>
    group.lands.filter(
      (land) => land.gridX > padCells && land.gridX < maxCol - padCells && land.gridY > padCells && land.gridY < maxRow - padCells,
    ),
  );
}
function filterUsableColors(colors, count) {
  let usable = colors.filter(
    (c) => colorDistance(c, palette.background) > 50 && (0 === count || "#000100" !== c),
  );
  if (0 === usable.length) return [];
  for (; usable.length < count; ) usable.push(...usable.slice(0, count - usable.length));
  return usable;
}
function assignColorsToLands(colors, lands, zoneCount) {
  let usable = filterUsableColors(colors, zoneCount);
  return random() < 0.25 ? assignColorsSequential(usable, lands, zoneCount) : assignColorsWave(usable, lands, zoneCount);
}
function assignColorsSequential(colors, lands, zoneCount) {
  let picked = shuffle(colors).slice(0, zoneCount),
    perZone = Math.floor(lands.length / zoneCount),
    remainder = lands.length % zoneCount,
    zones = [],
    offset = 0;
  for (let i = 0; i < zoneCount; i++) {
    let end = offset + perZone + (i < remainder ? 1 : 0);
    (zones.push({ color: picked[i], lands: lands.slice(offset, end) }), (offset = end));
  }
  return zones;
}
function assignColorsWave(colors, lands, zoneCount) {
  let picked = shuffle(colors).slice(0, zoneCount),
    zones = Array.from({ length: zoneCount }, (_, idx) => ({ color: picked[idx], lands: [] })),
    period = Math.ceil(Math.sqrt(lands.length));
  for (let i = 0; i < lands.length; i++) {
    let phase = i % period,
      wave = Math.sin(0.5 * phase),
      zoneIdx = Math.floor(((wave + 1) / 2) * zoneCount);
    ((zoneIdx = Math.min(zoneIdx, zoneCount - 1)), zones[zoneIdx].lands.push(lands[i]));
  }
  return zones;
}

// ─── Land Painting ───────────────────────────────────────────────────────────

function paintLandRegions(target) {
  let zoneType = weightedRandom(COLOR_ZONE_TYPES),
    colorZones = 0 === zoneType.type ? [{ color: null, lands: filteredLands }] : assignColorsToLands(palette.colors, filteredLands, zoneType.type),
    motifs = selectMotifsForLands(filteredLands.length);
  colorZones.forEach((zone) => {
    zone.lands.forEach((land, idx) => {
      let motif = motifs[idx];
      drawLandCell(land, target, motif, zone.color ? zone.color : random(palette.colors));
    });
  });
}
// ─── Utilities ───────────────────────────────────────────────────────────────

class GridCell {
  constructor(x, y) {
    ((this.gridX = Math.floor(x / tokenConfig.gridSize)),
      (this.gridY = Math.floor(y / tokenConfig.gridSize)),
      (this.x = this.gridX * tokenConfig.gridSize),
      (this.y = this.gridY * tokenConfig.gridSize));
  }
}
class LandGroup {
  constructor() {
    this.lands = [];
  }
  addLand(cell) {
    if (0 === this.lands.length) return (this.lands.push(cell), !0);
    for (let i = 0; i < this.lands.length; i++)
      if (this.isAdjacent(this.lands[i], cell)) return (this.lands.push(cell), !0);
    return !1;
  }
  isAdjacent(a, b) {
    return (
      (1 === Math.abs(a.gridX - b.gridX) && a.gridY === b.gridY) ||
      (1 === Math.abs(a.gridY - b.gridY) && a.gridX === b.gridX)
    );
  }
}
function createMotif(func, weight) {
  return { func: func, weight: weight, single: !0 };
}
function initMotifs() {
  detailMotifs = [createMotif(drawDotGrid, 70), createMotif(drawCheckerboard, 30)];
}
function adjustMotifsForCorrupt(motifs) {
  if (!features.corrupt) return motifs;
  const corruptFuncs = [drawDotGrid, drawCorruptCircles, drawCheckerboard],
    matching = motifs.filter((m) =>
      m.single ? corruptFuncs.includes(m.func) : m.func().some((f) => corruptFuncs.includes(f.func)),
    );
  if (!matching.length) return motifs;
  const singleCount = matching.filter((m) => m.single).length,
    multiCount = matching.length - singleCount;
  return (
    matching.forEach((m) => {
      m.weight = 50 / (m.single ? singleCount : multiCount);
    }),
    matching
  );
}
function selectMotifsForLands(count) {
  let chosen = weightedRandom(adjustMotifsForCorrupt(detailMotifs)),
    result = [];
  if (!chosen) return [];
  if (chosen.single) for (let i = 0; i < count; i++) result.push(chosen);
  else {
    let weights = random(chosen.detailWeights),
      weighted = chosen.func().map((f, idx) => ({ func: f.func, weight: weights[idx] }));
    for (let i = 0; i < count; i++) {
      let pick = weightedRandom(weighted);
      result.push(pick);
    }
  }
  return result;
}
function weightedRandom(items) {
  let total = items.reduce((sum, item) => sum + item.weight, 0),
    roll = random(total),
    acc = 0;
  for (let i = 0; i < items.length; i++)
    if (((acc += items[i].weight), roll <= acc)) return items[i];
}
function generateFilename() {
  return `D_${tokenConfig?.seed ?? Date.now()}_${(tokenConfig?.palette?.name || "Unknown").replace(/\s+/g, "-")}`;
}
function saveImage() {
  saveCanvas(generateFilename(), "png");
}
