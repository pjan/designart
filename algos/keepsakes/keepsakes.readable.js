/*
 * Keepsakes - readable reconstruction
 *
 * This is a formatted, behavior-preserving version of `keepsakes.js`.
 * The original is a compact p5.js voxel artwork. This version keeps the same
 * token-data fixture, seeded RNG, global p5 lifecycle functions, random-call
 * order, and a few original quirks that affect deterministic output.
 *
 * High-level map:
 * - Random                 Hash-seeded SFC32-style PRNG.
 * - voxel* helpers         3D voxel grid creation and vertical-run merging.
 * - plane/shape helpers    Half-space geometry for cube, cylinder, tetrahedron,
 *                          diamond, and noisy sphere masks.
 * - palette helpers        Palette conversion to p5 colors.
 * - getParameters          Feature and rendering parameter selection.
 * - apply* passes          Shape mask, brittle erosion, color strata, vapor marks.
 * - setup / draw           p5 setup and progressive render loop.
 */

let tokenData = {
  tokenId: "4000000",
  hash: "0xf511e1e707845ca810d4d7c830422139c23f356453f714633ebeba480fcb2453",
};

const CURATED_HASHES = [
  "0x5db25c32acac6ff165656761dda9f1684b8b4f91615ea576f3504ece24f822f2",
  "0x6f0329b1d9c4947404d068bce787f79a9bbbfcb65fd59cc160c1c830168562a7",
  "0x66ce637b67e754ab6674cdc56d9be8ebc211122974bcba3279548adaaf63ef1f",
  "0xd0bb928b64abf99cfc0b6a158feabb7506d5e0f91198474e07ac2338c8f68674",
  "0x866eb50f1babd54aa391a0615ffbd895979a798e41d963b12cfff47d7ae41031",
  "0x8d11a20c52d4d1e9b624c162b9ad055c2672c5a1058045c33ebb198252f20e95",
  "0x26e660c28a21c6748cc1b3c1b5ee93f76a30e0e1c9e43f5d562458a02c5867b6",
  "0xcc15eaff60850148b3b8f2a9dd52fe544fad4e0d45d3dd65176349207bb7bae5",
  "0xcd8a1d6c73f377290b53fd1507385f35db75b5deb92dab60b9bfc3b7113d8927",
  "0xe4eb6b3fd6f85d9f7e17ad7f2cbb1fb6e252668535817606136f9250accf007c",
  "0x0e68aad12aded52f0a252c978c233f80c89a901330995bb758273c4c813c50c7",
  "0x98c39c20ad41c0660dffa77d4a3923f86f4d6b4700403301628198134a58428f",
  "0xefc1775a941df6fdd6705c007255de06429e949ea7b4ff687bf28a7bad440799",
  "0xbe21d2b5c47a955257b1f1bffd624bd5977811fff29302d9b0bdf1503f307d7b",
  "0x966ae047856bb45a8ce6c2ba177ea83558020d2e29211fbcda8816e2cea2951a",
  "0x94c3162850455cc8c9227c7fb3d36a76897b1ec8dc6868b943b8b1e8f96f440f",
];

const curatedId = parseInt(tokenData.tokenId) % 1e6;
if (0 <= curatedId && curatedId < CURATED_HASHES.length) {
  tokenData.hash = CURATED_HASHES[curatedId];
  console.log("Curated ID:", curatedId);
  console.log("Curated Hash", tokenData.hash);
}

class Random {
  constructor() {
    this.useA = false;

    function createPrng(seedHex) {
      let a = parseInt(seedHex.substr(0, 8), 16);
      let b = parseInt(seedHex.substr(8, 8), 16);
      let c = parseInt(seedHex.substr(16, 8), 16);
      let d = parseInt(seedHex.substr(24, 8), 16);

      return function nextDecimal() {
        a |= 0;
        b |= 0;
        c |= 0;
        d |= 0;

        const result = (((a + b) | 0) + d) | 0;
        d = (d + 1) | 0;
        a = b ^ (b >>> 9);
        b = (c + (c << 3)) | 0;
        c = ((c << 21) | (c >>> 11)) + result;
        c |= 0;

        return (result >>> 0) / 4294967296;
      };
    }

    this.prngA = new createPrng(tokenData.hash.substr(2, 32));
    this.prngB = new createPrng(tokenData.hash.substr(34, 32));

    for (let i = 0; i < 1e6; i += 2) {
      this.prngA();
      this.prngB();
    }
  }

  decimal() {
    this.useA = !this.useA;
    return this.useA ? this.prngA() : this.prngB();
  }

  number(min, max) {
    return min + (max - min) * this.decimal();
  }

  integer(min, maxInclusive) {
    return Math.floor(this.number(min, maxInclusive + 1));
  }

  boolean(probability) {
    return this.decimal() < probability;
  }

  choice(items) {
    return items[this.integer(0, items.length - 1)];
  }

  exponentialInteger(min, maxInclusive, exponent) {
    return min + Math.floor(Math.pow(R.decimal(), exponent) * (maxInclusive + 1));
  }

  exponentialChoice(items, exponent) {
    return items[Math.floor(Math.pow(R.decimal(), exponent) * items.length)];
  }
}

const R = new Random();

const ASPECT_RATIO = 1.25;
const ARTWORK_WIDTH = 1000;
const ARTWORK_HEIGHT = ARTWORK_WIDTH * ASPECT_RATIO;
const INVERSE_ASPECT_RATIO = ARTWORK_WIDTH / ARTWORK_HEIGHT;

const WINDOW_WIDTH = window.innerWidth;
const WINDOW_HEIGHT = window.innerHeight;
const VIEWPORT_RATIO = WINDOW_HEIGHT / WINDOW_WIDTH;

let canvasHeight = WINDOW_HEIGHT;
let canvasWidth = canvasHeight * INVERSE_ASPECT_RATIO;
let scaleToCanvas = canvasWidth / ARTWORK_WIDTH;

if (VIEWPORT_RATIO > ASPECT_RATIO) {
  canvasWidth = WINDOW_WIDTH;
  canvasHeight = canvasWidth * ASPECT_RATIO;
  scaleToCanvas = canvasHeight / ARTWORK_HEIGHT;
}

function shuffleArray(items) {
  let currentIndex = items.length;
  let randomIndex;

  while (currentIndex !== 0) {
    randomIndex = Math.floor(R.decimal() * currentIndex);
    currentIndex--;
    [items[currentIndex], items[randomIndex]] = [items[randomIndex], items[currentIndex]];
  }

  return items;
}

function createVoxelGrid(countX, countY, countZ, sizeX, sizeY, sizeZ, fill, stroke) {
  const fullWidth = sizeX * countX;
  const fullHeight = sizeY * countY;
  const fullDepth = sizeZ * countZ;
  const layers = [];

  for (let zIndex = 0; zIndex < countZ; zIndex++) {
    const rows = [];

    for (let yIndex = 0; yIndex < countY; yIndex++) {
      const row = [];

      for (let xIndex = 0; xIndex < countX; xIndex++) {
        row.push({
          x: -0.5 * fullWidth + sizeX * xIndex + 0.5 * sizeX,
          y: -0.5 * fullHeight + sizeY * yIndex + 0.5 * sizeY,
          // Preserved from the source: z uses half sizeY, not half sizeZ.
          z: -0.5 * fullDepth + sizeZ * zIndex + 0.5 * sizeY,
          sizeX,
          sizeY,
          sizeZ,
          enabled: true,
          colored: false,
          stroke,
          fill,
        });
      }

      rows.push(row);
    }

    layers.push(rows);
  }

  return layers;
}

function mergeVoxelRuns(grid, drawFromZPlane) {
  const merged = [];

  if (drawFromZPlane) {
    for (let xIndex = 0; xIndex < grid[0][0].length; xIndex++) {
      for (let zIndex = 0; zIndex < grid.length; zIndex++) {
        let run = [];

        for (let yIndex = 0; yIndex < grid[0].length; yIndex++) {
          const voxel = grid[zIndex][yIndex][xIndex];

          if (voxel.enabled) {
            if (
              yIndex > 0 &&
              voxel.fill.toString() !== grid[zIndex][yIndex - 1][xIndex].fill.toString() &&
              run.length
            ) {
              merged.push(mergeVoxelRun(run));
              run = [];
            }

            run.push(voxel);
          } else if (run.length) {
            merged.push(mergeVoxelRun(run));
            run = [];
          }

          if (yIndex === grid[0].length - 1 && run.length) {
            merged.push(mergeVoxelRun(run));
          }
        }
      }
    }
  } else {
    for (let zIndex = 0; zIndex < grid.length; zIndex++) {
      for (let xIndex = 0; xIndex < grid[0][0].length; xIndex++) {
        let run = [];

        for (let yIndex = 0; yIndex < grid[0].length; yIndex++) {
          const voxel = grid[zIndex][yIndex][xIndex];

          if (voxel.enabled) {
            if (
              yIndex > 0 &&
              voxel.fill.toString() !== grid[zIndex][yIndex - 1][xIndex].fill.toString() &&
              run.length
            ) {
              merged.push(mergeVoxelRun(run));
              run = [];
            }

            run.push(voxel);
          } else if (run.length) {
            merged.push(mergeVoxelRun(run));
            run = [];
          }

          if (yIndex === grid[0].length - 1 && run.length) {
            merged.push(mergeVoxelRun(run));
          }
        }
      }
    }
  }

  return merged;
}

function mergeVoxelRun(run) {
  const merged = { enabled: false };

  if (run.length) {
    const first = run[0];
    const last = run[run.length - 1];
    const deltaX = last.x - first.x;
    const deltaY = last.y - first.y;
    const deltaZ = last.z - first.z;

    merged.x = first.x + 0.5 * deltaX;
    merged.y = first.y + 0.5 * deltaY;
    merged.z = first.z + 0.5 * deltaZ;
    merged.sizeX = first.sizeX + deltaX;
    merged.sizeY = first.sizeY + deltaY;
    merged.sizeZ = first.sizeZ + deltaZ;
    merged.stroke = R.choice(run).stroke;
    merged.fill = first.fill;
    merged.colored = first.colored;
    merged.enabled = true;
  }

  return merged;
}

function rotateVectorAroundAxis(vector, axis, angle) {
  axis.normalize();

  return p5.Vector.add(
    p5.Vector.mult(vector, cos(angle)),
    p5.Vector.add(
      p5.Vector.mult(p5.Vector.cross(axis, vector), sin(angle)),
      p5.Vector.mult(p5.Vector.mult(axis, p5.Vector.dot(axis, vector)), 1 - cos(angle)),
    ),
  );
}

function createPlane(point, normal) {
  return { point, normal };
}

function getTetrahedronPlanes(center, radius, normal) {
  normal.normalize();

  const rotationAxis = p5.Vector.cross(normal, createVector(0, 0, 1));
  const sideA = rotateVectorAroundAxis(normal.copy().setMag(-1), rotationAxis, (2 * PI) / 3);
  const sideB = rotateVectorAroundAxis(sideA, normal, (2 * PI) / 3);
  const sideC = rotateVectorAroundAxis(sideA, normal, (2 * PI * 2) / 3);

  return [
    createPlane(p5.Vector.add(center, normal.copy().setMag(-1.5 * radius)), normal.copy()),
    createPlane(p5.Vector.add(center, sideA.copy().setMag(radius)), sideA.copy().setMag(-1)),
    createPlane(p5.Vector.add(center, sideB.copy().setMag(radius)), sideB.copy().setMag(-1)),
    createPlane(p5.Vector.add(center, sideC.copy().setMag(radius)), sideC.copy().setMag(-1)),
  ];
}

function getCubePlanes(center, width, height, depth, normal) {
  normal.normalize();

  const right = p5.Vector.cross(normal, createVector(0, 0, 1));
  const forward = p5.Vector.cross(normal, right);

  return [
    createPlane(p5.Vector.add(center, right.copy().setMag(-0.5 * width)), right.copy()),
    createPlane(p5.Vector.add(center, right.copy().setMag(0.5 * width)), right.copy().setMag(-1)),
    createPlane(p5.Vector.add(center, normal.copy().setMag(-0.5 * height)), normal.copy()),
    createPlane(p5.Vector.add(center, normal.copy().setMag(0.5 * height)), normal.copy().setMag(-1)),
    createPlane(p5.Vector.add(center, forward.copy().setMag(-0.5 * depth)), forward.copy()),
    createPlane(p5.Vector.add(center, forward.copy().setMag(0.5 * depth)), forward.copy().setMag(-1)),
  ];
}

function getCylinderPlanes(center, radius, halfHeight, sideCount, normal) {
  normal.normalize();

  const firstSideNormal = p5.Vector.cross(normal, createVector(0, 0, 1));
  const planes = [
    createPlane(p5.Vector.add(center, normal.copy().setMag(halfHeight)), normal.copy().setMag(-1)),
    createPlane(p5.Vector.add(center, normal.copy().setMag(-halfHeight)), normal),
  ];

  for (let sideIndex = 0; sideIndex < sideCount; sideIndex++) {
    const sideNormal = rotateVectorAroundAxis(firstSideNormal, normal, (2 * PI * sideIndex) / sideCount);
    planes.push(
      createPlane(p5.Vector.add(center, sideNormal.copy().setMag(radius)), sideNormal.copy().setMag(-1)),
    );
  }

  return planes;
}

function getDiamondPlanes(center, radius, normal) {
  normal.normalize();

  const rotationAxis = p5.Vector.cross(normal, createVector(0, 0, 1));
  const upperA = rotateVectorAroundAxis(normal.copy().setMag(-1), rotationAxis, (2 * PI) / 3);
  const upperB = rotateVectorAroundAxis(upperA, normal, (2 * PI) / 3);
  const upperC = rotateVectorAroundAxis(upperA, normal, (2 * PI * 2) / 3);
  const lowerA = rotateVectorAroundAxis(normal.copy().setMag(-1), rotationAxis, (2 * PI) / 6);
  const lowerB = rotateVectorAroundAxis(lowerA, normal, (2 * PI) / 3);
  const lowerC = rotateVectorAroundAxis(lowerA, normal, (2 * PI * 2) / 3);

  return [
    createPlane(p5.Vector.add(center, upperA.copy().setMag(radius)), upperA.copy().setMag(-1)),
    createPlane(p5.Vector.add(center, upperB.copy().setMag(radius)), upperB.copy().setMag(-1)),
    createPlane(p5.Vector.add(center, upperC.copy().setMag(radius)), upperC.copy().setMag(-1)),
    createPlane(p5.Vector.add(center, lowerA.copy().setMag(radius)), lowerA.copy().setMag(-1)),
    createPlane(p5.Vector.add(center, lowerB.copy().setMag(radius)), lowerB.copy().setMag(-1)),
    createPlane(p5.Vector.add(center, lowerC.copy().setMag(radius)), lowerC.copy().setMag(-1)),
  ];
}

function pointPlanesTo(target, planes) {
  for (let i = 0; i < planes.length; i++) {
    const planePoint = planes[i].point;
    planes[i].normal = p5.Vector.sub(target, planePoint).normalize();
  }
}

function isInsideNoisyPlanes(point, planes, noiseScale, noiseAmount, noiseExponent, noiseOffset) {
  for (let i = 0; i < planes.length; i++) {
    const planeDistance = p5.Vector.dot(planes[i].normal, p5.Vector.sub(point, planes[i].point));
    const noisyThreshold =
      Math.pow(
        noise(
          (noiseOffset.x + point.x) * noiseScale.x,
          (noiseOffset.y + point.y) * noiseScale.y,
          (noiseOffset.z + point.z) * noiseScale.z,
        ),
        noiseExponent || 1,
      ) * noiseAmount;

    if (planeDistance < noisyThreshold) {
      return false;
    }
  }

  return true;
}

function isInsideNoisyPlaneBand(
  point,
  plane,
  innerOffset,
  bandSize,
  noiseScale,
  noiseAmount,
  noiseExponent,
  noiseOffset,
  fadeEdge,
  fadeFromStart,
  fadeExponent,
) {
  const planeDistance = p5.Vector.dot(plane.normal, p5.Vector.sub(point, plane.point));
  const noisyStart =
    Math.pow(
      2 * noise(noiseOffset.x + point.x * noiseScale.x, noiseOffset.x + point.y * noiseScale.y, noiseOffset.x + point.z * noiseScale.z) -
        1,
      noiseExponent || 1,
    ) *
      noiseAmount +
    innerOffset;
  const noisyEnd = noisyStart + (bandSize - innerOffset);

  if (planeDistance < noisyStart || noisyEnd < planeDistance) {
    return false;
  }

  if (fadeEdge) {
    if (fadeFromStart) {
      if (R.boolean(1 - Math.pow((planeDistance - noisyStart) / (noisyEnd - noisyStart), fadeExponent))) {
        return false;
      }
    } else if (
      R.boolean(1 - Math.pow(1 - (planeDistance - noisyStart) / (noisyEnd - noisyStart), fadeExponent))
    ) {
      return false;
    }
  }

  return true;
}

function isInsidePlanes(point, planes) {
  for (let i = 0; i < planes.length; i++) {
    if (p5.Vector.dot(planes[i].normal, p5.Vector.sub(point, planes[i].point)) < 0) {
      return false;
    }
  }

  return true;
}

const PALETTE_DEFINITIONS = [
  [
    ["#192120", "#96A9A9", "#212928"],
    [["#2C4240"], ["#576A6A"], ["#859798", 1], ["#96A9A9", 1], ["#B1CCCC", 1]],
  ],
  [
    ["#170406", "#E6867C", "#2B1416"],
    [
      ["#1294B5", 1],
      ["#781823"],
      ["#F2632C", 1],
      ["#F8952C", 1],
      ["#E6867C", 1],
      ["#DF3C29", 1],
      ["#C90E56", 1],
      ["#C90E56", 1],
    ],
  ],
  [
    ["#E8D1A7", "#0A0700", "#C2AF8C"],
    [
      ["#291B00", "#7A6E58"],
      ["#FFA600"],
      ["#F95426"],
      ["#F40558"],
      ["#895C97"],
      ["#308599"],
      ["#16B7AF"],
      ["#02C1BC"],
    ],
  ],
  [
    ["#141310", "#ABA498", "#1F1C16"],
    [["#46E0BC", 1], ["#A3E07D", 1], ["#FF9241", 1], ["#FF6C43", 1], ["#FF4545", 1]],
  ],
  [
    ["#1F1C18", "#ECE3D1", "#26221D"],
    [["#ECE3D1", 1]],
  ],
  [
    ["#ECE3D1", "#1F1C18", "#CCC4B6"],
    [["#1F1C18", "#969186"]],
  ],
  [
    ["#1F1C18", "#BFB8AA", "#292825"],
    [
      ["#0897a7", 1],
      ["#0f4b6f"],
      ["#553864"],
      ["#fe8e8d", 1],
      ["#ff4a73", 1],
      ["#fd3416", 1],
      ["#fe6400", 1],
      ["#feba01", 1],
    ],
  ],
  [
    ["#140908", "#DA3031", "#24110F"],
    [["#FF3030", 1], ["#B42424", 1], ["#8F1E1E", 1], ["#691717", 1]],
  ],
  [
    ["#07090D", "#2A89BD", "#0F1B26"],
    [["#45C4FF", 1], ["#3CAFE2", 1], ["#329AC5", 1], ["#1E6F8A", 1]],
  ],
  [
    ["#070D0B", "#25A892", "#10211D"],
    [["#45FFDD", 1], ["#32C5AC", 1], ["#28A894", 1], ["#1E8A7B", 1]],
  ],
  [
    ["#e0d7c5", "#0F0B0A", "#C7BEAF"],
    [["#53B8C4"], ["#3F92B3"], ["#244654"], ["#362D2D"], ["#683421"], ["#B95A2A"], ["#EE9643"], ["#F8D870"]],
  ],
  [
    ["#F2A57E", "#140C21", "#C98665"],
    [["#221735"], ["#5A2241"], ["#AD344C"], ["#DE2F52"], ["#D95745"]],
  ],
  [
    ["#EDE5BE", "#1e2422", "#BDB697"],
    [
      ["#553864", "#B98FCF"],
      ["#1e2422", "#717A76"],
      ["#08a61d"],
      ["#86d0ab"],
      ["#0897a7"],
      ["#0f4b6f"],
      ["#fd3416"],
      ["#fe6400"],
      ["#feba01"],
      ["#fe8e8d"],
      ["#ff4a73"],
    ],
  ],
  [
    ["#0C273D", "#D48A1C", "#0E2E47"],
    [["#FFB545", 1], ["#f1aa3c", 1], ["#D48A1C", 1]],
  ],
  [
    ["#1E0533", "#CE99FF", "#280F3D"],
    [["#7320C7"], ["#5a189a"], ["#FFD591", 1], ["#ff8500", 1], ["#ff6d00", 1], ["#8D27F2", 1], ["#4C1282"]],
  ],
  [
    ["#e0d7c5", "#121a33", "#BAB3A4"],
    [
      ["#121a33"],
      ["#315f8c"],
      ["#7ca9bf"],
      ["#9BC9B3"],
      ["#67AB86"],
      ["#fcd265"],
      ["#fcbc19"],
      ["#e67d32"],
      ["#f7b1a1"],
      ["#d12a2f"],
      ["#db4f54"],
    ],
  ],
];

function getColorPalette(index) {
  const definition = PALETTE_DEFINITIONS[index];
  const palette = {};

  if (definition[0].length > 3) {
    palette.main = createColorPair(definition[0][3], definition[0][0]);
  } else {
    palette.main = createColorPair(definition[0][0], definition[0][1]);
  }

  palette.background = color(definition[0][0]);
  palette.frame = color(definition[0][2]);
  palette.accents = [];

  for (let i = 0; i < definition[1].length; i++) {
    const accentDefinition = definition[1][i];
    let stroke = palette.main.stroke;

    if (accentDefinition.length > 1) {
      if (accentDefinition[1] === 1) {
        stroke = palette.main.fill;
      } else if (typeof accentDefinition[1] === "string") {
        stroke = accentDefinition[1];
      }
    }

    palette.accents.push(createColorPair(accentDefinition[0], stroke));
  }

  return palette;
}

function createColorPair(fill, stroke) {
  return {
    fill: color(fill),
    stroke: color(stroke),
  };
}

function getColorStep(colors, normalizedIndex) {
  return colors[Math.floor(colors.length * normalizedIndex)];
}

function getParameters() {
  const depositCandidate = R.exponentialInteger(0, 7, 1.7);
  const parameters = { voxels: {} };

  parameters.voxels.count = { x: 95, y: 95, z: 95 };
  parameters.voxels.size = { x: 6.5, y: 6.5, z: 6.5 };

  parameters.paletteIndex = R.exponentialInteger(0, PALETTE_DEFINITIONS.length - 1, 1.7);
  if (parameters.paletteIndex < 4) {
    parameters.paletteIndex = R.integer(0, 3);
  }
  parameters.palette = getColorPalette(parameters.paletteIndex);

  parameters.trait = {};
  parameters.trait.shape = R.boolean(0.3) ? 0 : R.exponentialInteger(1, 5, 1.6);
  parameters.trait.condition = R.boolean(0.1) ? 2 : R.boolean(0.6) ? 1 : 0;
  parameters.trait.deposit = !(parameters.palette.accents.length > 1) && depositCandidate === 3 ? 0 : depositCandidate;
  parameters.trait.radiation = R.exponentialChoice([1, 2, 3, 0], 1.7);
  parameters.trait.density = R.exponentialChoice([1, 2, 0], 1.5);
  parameters.trait.intensity = R.exponentialChoice([2, 1, 0], 1.7);
  parameters.trait.distribution = 0;

  if (parameters.palette.accents.length > 1) {
    parameters.trait.distribution = R.boolean(0.15) ? 1 : 0;
  }

  parameters.rotation = {
    x: radians(30 + R.number(-5, 5)),
    y: radians(-45 + R.number(-10, 10)),
    z: R.boolean(0.2) ? 0 : radians(R.number(-10, 10)),
  };
  parameters.drawFromZPlane = R.boolean(0.5);

  let vaporGap = 1;
  if (parameters.trait.density === 1) {
    vaporGap = 2;
  } else if (parameters.trait.density === 2) {
    vaporGap = 3;
  }

  let vaporLengthBase = 200;
  if (parameters.trait.intensity === 1) {
    vaporLengthBase = R.number(350, 450);
  } else if (parameters.trait.intensity === 2) {
    vaporLengthBase = R.number(650, 800);
  }

  let scatterFactor = 0;
  if (parameters.trait.radiation === 0) {
    scatterFactor = R.boolean(0) ? 0 : 0.005;
  } else if (parameters.trait.radiation === 1) {
    scatterFactor = R.number(0.025, 0.05);
  } else if (parameters.trait.radiation === 2) {
    scatterFactor = R.number(0.125, 0.15);
  } else if (parameters.trait.radiation === 3) {
    scatterFactor = 0.5;
  }

  parameters.vapor = {};
  parameters.vapor.spread = true;
  parameters.vapor.size = 1;
  parameters.vapor.start = 2;
  parameters.vapor.gap = vaporGap;
  parameters.vapor.length = +vaporLengthBase / parameters.vapor.gap;
  parameters.vapor.scatter = parameters.vapor.length * scatterFactor * parameters.vapor.gap;
  parameters.vapor.scatterBottom = parameters.vapor.scatter;

  parameters.dimensions = createVector(
    parameters.voxels.count.x * parameters.voxels.size.x,
    parameters.voxels.count.y * parameters.voxels.size.y,
    parameters.voxels.count.z * parameters.voxels.size.z,
  );
  parameters.noiseOffset = createVector(
    0.5 * parameters.dimensions.x,
    0.5 * parameters.dimensions.y,
    0.5 * parameters.dimensions.z,
  );
  parameters.margin = 20;

  return parameters;
}

let numCellsDrawn = 0;
let numCellsDrawnPerFrame = 200;
let voxels;
let cells;
let params;

function setup() {
  params = getParameters();

  noiseSeed(1e9 * R.decimal());
  setAttributes("antialias", true);
  createCanvas(canvasWidth, canvasHeight, WEBGL);
  pixelDensity(2);
  colorMode(RGB, 255, 255, 255, 255);
  ortho(-0.5 * width, 0.5 * width, 0.5 * height, -0.5 * height, -1e6, 1e6);
  clear();
  background(params.palette.background);

  voxels = createVoxelGrid(
    params.voxels.count.x,
    params.voxels.count.y,
    params.voxels.count.z,
    params.voxels.size.x,
    params.voxels.size.y,
    params.voxels.size.z,
    params.palette.main.fill,
    params.palette.main.stroke,
  );

  applyShape(voxels, params);
  applyCondition(voxels, params);
  applyColor(voxels, params);
  cells = prepareCells(voxels, params);
}

function applyShape(grid, parameters) {
  if (parameters.trait.shape === 0) {
    const center = createVector(0, 0, 0);
    const radiusScale = R.number(0.45, 0.5);
    const noiseScale = 0.005 - 0.002 * Math.pow(R.decimal(), 4);
    const noiseAmount = R.number(0.3, 0.6);
    applyNoisySphere(grid, center, parameters.dimensions.x * radiusScale, noiseScale, noiseAmount, parameters.noiseOffset);

    const excavationCount = R.integer(0, 2);
    for (let i = 0; i < excavationCount; i++) {
      applyExcavation(grid, parameters);
    }
  } else if (parameters.trait.shape === 1) {
    const boxScales = shuffleArray([R.number(0.7, 0.8), R.number(0.8, 1), R.number(0.2, 0.4)]);
    const dimensions = createVector(boxScales[0], boxScales[1], boxScales[2]);
    const normal = createVector(R.number(-1, 1), R.boolean(0.5) ? R.number(0.5, 1) : R.number(-0.5, -1), R.number(-1, 1));
    const noiseScale = createVector(R.number(0.01, 0.008), R.number(0.01, 0.008), R.number(0.01, 0.008));
    const noiseAmount = R.number(40, 60);

    applyNoisyPlanesMask(
      grid,
      getCubePlanes(
        createVector(0, 0, 0),
        parameters.dimensions.x * dimensions.x,
        parameters.dimensions.y * dimensions.y,
        parameters.dimensions.z * dimensions.z,
        normal,
      ),
      noiseScale,
      noiseAmount,
      1,
      parameters.noiseOffset,
    );
  } else if (parameters.trait.shape === 2) {
    const radiusScale = R.number(0.15, 0.25);
    const halfHeightScale = R.number(0.5, 0.6);
    const noiseScale = createVector(R.number(0.01, 0.005), R.number(0.01, 0.005), R.number(0.01, 0.005));
    const noiseAmount = R.number(60, 80);
    const sideCount = R.integer(5, 7);
    const normal = createVector(R.number(-1, 1), R.number(-1, 1), R.number(-1, 1));

    applyNoisyPlanesMask(
      grid,
      getCylinderPlanes(
        createVector(0, 0, 0),
        parameters.dimensions.y * radiusScale,
        parameters.dimensions.y * halfHeightScale,
        sideCount,
        normal,
      ),
      noiseScale,
      noiseAmount,
      1,
      parameters.noiseOffset,
    );
  } else if (parameters.trait.shape === 3) {
    let radiusScale = R.number(0.16, 0.2);
    const pointDistance = R.number(20, 35);
    const normal = getFixedNormal();
    const center = normal.copy().setMag(map(pointDistance, 0, 35, 0, -2 * radiusScale));
    const noiseScale = createVector(R.number(0.01, 0.005), R.number(0.01, 0.005), R.number(0.01, 0.005));
    const noiseAmount = R.number(20, 30);

    const planes = getTetrahedronPlanes(center, parameters.dimensions.x * radiusScale, normal);
    pointPlanesTo(p5.Vector.add(center, normal.copy().setMag(pointDistance)), planes);
    applyNoisyPlanesMask(grid, planes, noiseScale, noiseAmount, 1, parameters.noiseOffset);
  } else if (parameters.trait.shape === 4) {
    const center = createVector(0, 0, 0);
    const radiusScale = R.number(0.35, 0.4);
    const noiseScale = 0.005 - 0.004 * Math.pow(R.decimal(), 4);
    const noiseAmount = R.number(0, 0.1);
    applyNoisySphere(grid, center, parameters.dimensions.x * radiusScale, noiseScale, noiseAmount, parameters.noiseOffset);
  } else if (parameters.trait.shape === 5) {
    const dimensions = createVector(R.number(0.2, 0.4), R.number(0.8, 0.9), R.number(0.3, 0.5));
    const normal = createVector(R.number(-1, 1), R.boolean(0.5) ? R.number(0.5, 1) : R.number(-0.5, -1), R.number(-1, 1));

    applyPlanesMask(
      grid,
      getCubePlanes(
        createVector(0, 0, 0),
        parameters.dimensions.x * dimensions.x,
        parameters.dimensions.y * dimensions.y,
        parameters.dimensions.z * dimensions.z,
        normal,
      ),
    );
  } else if (parameters.trait.shape === 6) {
    const objects = [];
    const center = createVector(
      parameters.dimensions.x * R.number(-0.05, 0.05),
      parameters.dimensions.y * R.number(-0.05, 0.05),
      parameters.dimensions.z * R.number(-0.05, 0.05),
    );
    const radiusScale = R.number(0.16, 0.2);
    const diamondNormal = createVector(R.number(-1, 1), R.number(-1, 1), R.number(-1, 1));

    objects.push(getDiamondPlanes(center, parameters.dimensions.x * radiusScale, diamondNormal));

    const cylinderCount = R.integer(2, 4);
    for (let i = 0; i < cylinderCount; i++) {
      const cylinderRadiusScale = R.number(0.05, 0.1);
      const cylinderHalfHeightScale = R.number(0.5, 0.6);
      const sideCount = R.integer(3, 5);
      const normal = createVector(R.number(-1, 1), R.number(-1, 1), R.number(-1, 1));

      objects.push(
        getCylinderPlanes(
          createVector(0, 0, 0),
          parameters.dimensions.y * cylinderRadiusScale,
          parameters.dimensions.y * cylinderHalfHeightScale,
          sideCount,
          normal,
        ),
      );
    }

    applyObjectMasks(grid, objects);
  }
}

function applyCondition(grid, parameters) {
  let brittleNoise;
  const range = { min: Number.MAX_VALUE, max: Number.MIN_VALUE };
  let noiseScaleX;
  let noiseScaleY;
  let noiseScaleZ;
  let threshold;

  if (parameters.trait.condition === 0) {
    noiseScaleX = noiseScaleY = noiseScaleZ = R.number(0.04, 0.1);
    threshold = 0.5;
  } else if (parameters.trait.condition === 1) {
    const scales = shuffleArray([R.number(0.09, 0.2), R.number(0.02, 0.03), R.number(0.02, 0.03)]);
    noiseScaleX = scales[0];
    noiseScaleY = scales[1];
    noiseScaleZ = scales[2];
    threshold = 0.5;
  }

  forEachVoxel(grid, (voxel, xIndex, yIndex, zIndex) => {
    if (voxel.enabled) {
      brittleNoise = noise(xIndex * noiseScaleX, yIndex * noiseScaleY, zIndex * noiseScaleZ);
      voxel.brittleNoise = brittleNoise;
      if (brittleNoise < range.min) range.min = brittleNoise;
      if (range.max < brittleNoise) range.max = brittleNoise;
    }
  });

  forEachVoxel(grid, (voxel) => {
    if (voxel.enabled && Math.pow(map(voxel.brittleNoise, range.min, range.max, 0, 1), 2) > threshold) {
      voxel.enabled = false;
    }
  });
}

function applyColor(grid, parameters) {
  const origin = createVector(0, 0, 0);
  const firstNormal = createVector(R.number(-1, 1), R.number(-1, 1), R.number(-1, 1)).normalize();
  const accents = parameters.palette.accents;
  let normalJitter = 0;
  const singleAccent = accents.length === 1;
  const baseLayerSize = (0.1 * parameters.dimensions.x) / accents.length + accents.length;
  const randomLayerSize = (0.1 * parameters.dimensions.x) / accents.length + accents.length;
  let layerSizeMultiplier = R.number(0.5, 1);
  const reverseColors = R.boolean(0.5);
  const mirroredDistribution = parameters.trait.distribution === 1;
  let edgeFadeExponent = 20;
  let noiseScale;
  let noiseAmount;

  if (parameters.trait.deposit === 0) {
    noiseScale = createVector(0.001, 0.001, 0.001);
    noiseAmount = 400;
  } else if (parameters.trait.deposit === 1) {
    noiseScale = createVector(0.01, 0.01, 0.01);
    noiseAmount = 80;
  } else if (parameters.trait.deposit === 2) {
    noiseScale = createVector(0.01, 0.01, 0.01);
    noiseAmount = 200;
  } else if (parameters.trait.deposit === 3) {
    normalJitter = 0.1;
    noiseScale = createVector(0.1, 0.1, 0.1);
    noiseAmount = 50;
  } else if (parameters.trait.deposit === 4) {
    const scales = shuffleArray([0.01, 0.01, 0.1]);
    noiseScale = createVector(scales[0], scales[1], scales[2]);
    noiseAmount = 120;
  } else if (parameters.trait.deposit === 5) {
    const scales = shuffleArray([0.01, 0.01, 0.1]);
    noiseScale = createVector(scales[0], scales[1], scales[2]);
    noiseAmount = 400;
  } else if (parameters.trait.deposit === 6) {
    const scales = shuffleArray([0.01, 0.1, 0.1]);
    noiseScale = createVector(scales[0], scales[1], scales[2]);
    noiseAmount = 120;
  } else if (parameters.trait.deposit === 7) {
    const scales = shuffleArray([0.01, 0.1, 0.1]);
    noiseScale = createVector(scales[0], scales[1], scales[2]);
    noiseAmount = 400;
  } else if (parameters.trait.deposit === 8) {
    noiseScale = createVector(0.01, 0.01, 0.01);
    noiseAmount = 400;
    layerSizeMultiplier *= 1.2;
  }

  if (singleAccent) {
    edgeFadeExponent = 5;
  }

  if (reverseColors) {
    accents.reverse();
  }

  if (mirroredDistribution) {
    for (let i = accents.length - 1; i >= 0; i--) {
      accents.push(accents[i]);
    }
    layerSizeMultiplier *= 0.5;
  }

  applyColorLayers(
    grid,
    accents,
    origin,
    firstNormal,
    0,
    normalJitter,
    baseLayerSize,
    randomLayerSize,
    2,
    layerSizeMultiplier,
    noiseScale,
    noiseAmount,
    1,
    parameters.noiseOffset,
    edgeFadeExponent,
    5,
  );
}

function applyColorLayers(
  grid,
  colors,
  startPoint,
  startNormal,
  startOffset,
  normalJitter,
  baseLayerSize,
  randomLayerSize,
  randomLayerExponent,
  layerSizeMultiplier,
  noiseScale,
  noiseAmount,
  noiseExponent,
  noiseOffset,
  edgeFadeExponent,
  edgeScaleMultiplier,
) {
  const layers = [];
  let totalSize = 0;

  colors.unshift(colors[0]);
  colors.push(colors[colors.length - 1]);

  for (let i = 0; i < colors.length; i++) {
    const layer = {};
    layer.size = (baseLayerSize + randomLayerSize * Math.pow(R.decimal(), randomLayerExponent)) * layerSizeMultiplier;

    if (i === 0 || i === colors.length - 1) {
      layer.size *= edgeScaleMultiplier;
    }

    totalSize += layer.size;
    layers.push(layer);
  }

  let cursor = p5.Vector.add(startPoint, startNormal.copy().setMag(-0.5 * totalSize + startOffset));
  let normal = startNormal.copy();

  for (let i = 0; i < colors.length; i++) {
    layers[i].plane = createPlane(cursor, normal);
    cursor = p5.Vector.add(cursor, normal.copy().setMag(0.999 * layers[i].size));
    normal = p5.Vector.add(
      normal,
      createVector(R.number(-normalJitter, normalJitter), R.number(-normalJitter, normalJitter), R.number(-normalJitter, normalJitter)),
    ).normalize();
  }

  forEachVoxel(grid, (voxel) => {
    const point = createVector(voxel.x, voxel.y, voxel.z);

    for (let i = 0; i < layers.length; i++) {
      const layer = layers[i];
      const isEdgeLayer = i === 0 || i === colors.length - 1;

      if (
        isInsideNoisyPlaneBand(
          point,
          layer.plane,
          0,
          layer.size,
          noiseScale,
          noiseAmount,
          noiseExponent,
          noiseOffset,
          isEdgeLayer,
          i === 0,
          edgeFadeExponent,
        )
      ) {
        const colorPair = getColorStep(colors, i / layers.length);
        voxel.stroke = colorPair.stroke;
        voxel.fill = colorPair.fill;
        voxel.colored = true;
      }
    }
  });
}

function applyExcavation(grid, parameters) {
  const radiusScale = R.number(0.4, 0.7);
  const radius = parameters.dimensions.x * radiusScale;
  let direction = rotateVectorAroundAxis(createVector(0, 1, 0), createVector(1, 0, 0), PI * R.number(0, 0.5));
  direction = rotateVectorAroundAxis(direction, createVector(0, 1, 0), 0.25 * PI + R.number(-0.35 * PI, 0.35 * PI));

  const center = createVector(0.5 * parameters.dimensions.x * direction.x, 0.5 * parameters.dimensions.y * direction.y, 0.5 * parameters.dimensions.z * direction.z);
  const noiseScale = 0.005 - 0.004 * Math.pow(R.decimal(), 4);
  const noiseAmount = R.number(0.3, 0.6);
  const noiseOffset = parameters.noiseOffset;

  forEachVoxel(grid, (voxel) => {
    if (!voxel.enabled) return;

    const point = createVector(voxel.x, voxel.y, voxel.z);
    let radiusNoise = noise((point.x + noiseOffset.x) * noiseScale, (point.y + noiseOffset.y) * noiseScale, (point.z + noiseOffset.z) * noiseScale);
    radiusNoise = map(radiusNoise, 0, 1, -radius * noiseAmount, radius * noiseAmount * 0.5);

    if (point.dist(center) < radius + radiusNoise) {
      voxel.enabled = false;
    }
  });
}

function applyNoisyPlanesMask(grid, planes, noiseScale, noiseAmount, noiseExponent, noiseOffset) {
  forEachVoxel(grid, (voxel) => {
    const point = createVector(voxel.x, voxel.y, voxel.z);
    voxel.enabled = isInsideNoisyPlanes(point, planes, noiseScale, noiseAmount, noiseExponent, noiseOffset);
  });
}

function applyPlanesMask(grid, planes) {
  forEachVoxel(grid, (voxel) => {
    const point = createVector(voxel.x, voxel.y, voxel.z);
    voxel.enabled = isInsidePlanes(point, planes);
  });
}

function applyNoisySphere(grid, center, radius, noiseScale, noiseAmount, noiseOffset) {
  const noiseRange = { min: Number.MAX_VALUE, max: Number.MIN_VALUE };

  forEachVoxel(grid, (voxel) => {
    const point = createVector(voxel.x, voxel.y, voxel.z);
    const sphereNoise = noise((point.x + noiseOffset.x) * noiseScale, (point.y + noiseOffset.y) * noiseScale, (point.z + noiseOffset.z) * noiseScale);

    voxel.circleNoise = sphereNoise;
    if (sphereNoise < noiseRange.min) noiseRange.min = sphereNoise;
    if (noiseRange.max < sphereNoise) noiseRange.max = sphereNoise;
  });

  forEachVoxel(grid, (voxel) => {
    const point = createVector(voxel.x, voxel.y, voxel.z);
    const radiusOffset = map(voxel.circleNoise, noiseRange.min, noiseRange.max, -radius * noiseAmount, radius * noiseAmount * 0.3);

    if (point.dist(center) > radius + radiusOffset) {
      voxel.enabled = false;
    }
  });
}

function applyObjectMasks(grid, objectPlaneSets) {
  forEachVoxel(grid, (voxel) => {
    const point = createVector(voxel.x, voxel.y, voxel.z);

    for (let i = 0; i < objectPlaneSets.length; i++) {
      if (i === 0 || voxel.enabled === false) {
        voxel.enabled = isInsidePlanes(point, objectPlaneSets[i]);
      }
    }
  });
}

function prepareCells(grid, parameters) {
  const mergedCells = mergeVoxelRuns(grid, parameters.drawFromZPlane);

  for (let i = 0; i < mergedCells.length; i++) {
    const cell = mergedCells[i];
    const cellNoise = noise(0.01 * cell.x, 0.01 * cell.y, 0.01 * cell.z);

    cell.stroke = lerpColor(cell.stroke, cell.fill, map(cellNoise, 0, 1, 0, 0.6));
    cell.strokeWeight = map(Math.pow(cellNoise, 2), 0, 1, 0.2, 2.5);

    if (cell.colored) {
      if (i === mergedCells.length - 1 || cell.y > mergedCells[i + 1].y) {
        cell.vaporLength = parameters.vapor.length;
        cell.vaporStart = parameters.vapor.start;
        cell.vaporColor = cell.fill;
      } else if (i === 0 || cell.y < mergedCells[i - 1].y) {
        cell.vaporLength = parameters.vapor.length;
        cell.vaporStart = parameters.vapor.start;
        cell.vaporColor = cell.fill;
        cell.vaporReverse = true;
      }
    }
  }

  return mergedCells;
}

function getFixedNormal() {
  const normal = createVector(0, 0, 0);

  if (R.boolean(0.5)) {
    normal.x = R.boolean(0.5) ? R.number(-1, -0.5) : R.number(0.5, 1);
    normal.y = 1;
    normal.z = R.number(0, -1);
  } else {
    const sign = R.boolean(0.5) ? 1 : -1;
    normal.x = R.number(0.2, 0.8) * sign;
    normal.y = -1;
    normal.z = R.number(-1, -0.2) * sign;
  }

  return normal.normalize();
}

function draw() {
  drawCells();
  drawFrame(this, params.palette.frame, params.margin);

  if (numCellsDrawn >= cells.length) {
    noLoop();
  }
}

function drawCells() {
  push();
  rotateZ(params.rotation.z);
  rotateX(params.rotation.x);
  rotateY(params.rotation.y);

  let batchSize = cells.length - numCellsDrawn;
  if (batchSize > numCellsDrawnPerFrame) {
    batchSize = numCellsDrawnPerFrame;
  }

  for (let i = 0; i < batchSize; i++) {
    const cell = cells[numCellsDrawn];

    if (cell.enabled) {
      stroke(cell.stroke);
      fill(cell.fill);
      strokeWeight(cell.strokeWeight * scaleToCanvas);

      push();
      translate(cell.x * scaleToCanvas, cell.y * scaleToCanvas, cell.z * scaleToCanvas);
      box(cell.sizeX * scaleToCanvas, cell.sizeY * scaleToCanvas, cell.sizeZ * scaleToCanvas);
      pop();

      drawVapor(cell, params.vapor);
    }

    numCellsDrawn++;
  }

  pop();
}

function drawVapor(cell, vapor) {
  if (!cell.vaporLength) {
    return;
  }

  for (let i = 0; i < cell.vaporLength; i++) {
    const keepProbability = Math.pow(1 - i / cell.vaporLength, 10);

    if (R.decimal() < keepProbability) {
      const point = createVector(cell.x, cell.y, cell.z);
      const size = vapor.size;
      let yOffset = 0.5 * cell.sizeY + cell.vaporStart + i * vapor.gap;
      point.y += cell.vaporReverse ? -1 * yOffset : yOffset;

      yOffset = (1 - Math.pow((cell.vaporLength - i) / cell.vaporLength, 2)) * (cell.vaporReverse ? vapor.scatterBottom : vapor.scatter);
      point.x += R.number(-yOffset, yOffset);
      point.z += R.number(-yOffset, yOffset);

      push();
      translate(point.x * scaleToCanvas, point.y * scaleToCanvas, point.z * scaleToCanvas);
      fill(cell.vaporColor);
      noStroke();
      box(size * scaleToCanvas, size * scaleToCanvas, size * scaleToCanvas);
      pop();
    }
  }
}

function drawFrame(renderer, frameColor, margin) {
  const canvasWidth = renderer.width;
  const canvasHeight = renderer.height;
  const left = -0.5 * canvasWidth;
  const top = -0.5 * canvasHeight;
  const scaledMargin = margin * scaleToCanvas;

  renderer.fill(frameColor);
  renderer.noStroke();
  renderer.push();
  renderer.translate(0, 0, 0 * scaleToCanvas);
  renderer.rect(left, top, canvasWidth, scaledMargin);
  renderer.rect(left, top, scaledMargin, canvasHeight);
  renderer.rect(left + canvasWidth - scaledMargin, top, scaledMargin, canvasHeight);
  renderer.rect(left, top + canvasHeight - scaledMargin, canvasWidth, scaledMargin);
  renderer.pop();
}

function forEachVoxel(grid, callback) {
  for (let zIndex = 0; zIndex < grid.length; zIndex++) {
    for (let yIndex = 0; yIndex < grid[zIndex].length; yIndex++) {
      for (let xIndex = 0; xIndex < grid[zIndex][yIndex].length; xIndex++) {
        callback(grid[zIndex][yIndex][xIndex], xIndex, yIndex, zIndex);
      }
    }
  }
}
