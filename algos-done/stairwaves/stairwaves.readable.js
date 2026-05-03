/*
 * Reverse-engineered from the localized `stairwaves.js` browserify bundle.
 *
 * This file extracts the artwork logic only.
 * It assumes the page already provides:
 * - `p5`
 * - `fxhash`
 * - `fxrand()`
 * - `fxpreview()`
 *
 * Important: several apparently-unused random calls from the original bundle are
 * preserved on purpose. They affect RNG state and therefore the rendered output.
 */

console.log(fxhash);
const loggedFxrand = fxrand();
console.log(loggedFxrand);

const seed = Math.trunc(123456789 * fxrand());
console.log("seed=", seed);

const COLOR_GOLD = "#fbbb46";
const COLOR_SANTORINI_DARK = "363c1e0"; // Preserved verbatim from the bundle.
const COLOR_OFF_WHITE = "#fcfdfd";
const COLOR_PURPLE_MIST = "#EFE6F9";
const COLOR_SKY = "#E5F2FB";
const COLOR_BLUE = "#2395F5";
const COLOR_CYAN_PALE = "#DFF7F9";
const COLOR_CYAN = "#02BCD1";
const COLOR_AMBER_PALE = "#FFF7E2";
const COLOR_AMBER = "#FEC009";
const COLOR_BROWN_PALE = "#F0EBE7";
const COLOR_WHITE = "#FAFAFA";
const COLOR_GREY_PALE = "#EAEFF3";
const COLOR_SPLENDOR_BORDER = "#FCE9C6";
const COLOR_WINGSPAN_BORDER = "#FFFCC9";
const COLOR_TICKET_BORDER = "#EDE7D9";
const COLOR_WIMBLEDON_BORDER = "#FBF5E9";
const COLOR_ROOT_BORDER = "#639AA0";
const COLOR_SCYTHE_BORDER = "#EAE2CD";
const COLOR_PATCHWORK_BORDER = "#E8DBBB";
const COLOR_SAND_AND_SEA_BORDER = "#EEEAE1";
const COLOR_PINK_AND_CREAM_BORDER = "#F2DBBD";

const repeatPaletteSwatches = (swatches) => Array(50).fill(swatches).flat();

const PALETTES = [
  {
    name: "Pink & Cream",
    colors: repeatPaletteSwatches(["#ED817D", COLOR_PINK_AND_CREAM_BORDER]),
    border: [COLOR_PINK_AND_CREAM_BORDER],
    outline: [COLOR_PINK_AND_CREAM_BORDER],
  },
  {
    name: "Sand & Sea",
    colors: repeatPaletteSwatches([
      "#193970",
      "#1E7690",
      "#008D9B",
      "#74AEA8",
      "#FCDDAE",
      "#FCAE6E",
      "#F4723E",
      "#CA341D",
    ]),
    border: [COLOR_SAND_AND_SEA_BORDER],
    outline: [COLOR_SAND_AND_SEA_BORDER],
  },
  {
    name: "Splendor",
    colors: repeatPaletteSwatches(["#54906C", "#FBC364", "#6062B2", "#E7434E"]),
    border: [COLOR_SPLENDOR_BORDER],
    outline: [COLOR_SPLENDOR_BORDER],
  },
  {
    name: "Santorini",
    colors: repeatPaletteSwatches([
      COLOR_SANTORINI_DARK,
      COLOR_GOLD,
      "#1a9ed3",
      "#f76f54",
    ]),
    border: [COLOR_OFF_WHITE, COLOR_GOLD, COLOR_SANTORINI_DARK],
    outline: [COLOR_OFF_WHITE],
  },
  {
    name: "The Blues",
    colors: repeatPaletteSwatches([
      COLOR_SKY,
      "#BBDEFA",
      "#90CAF8",
      "#64B5F6",
      "#42A6F4",
      COLOR_BLUE,
      "#1D89E4",
      "#1976D3",
      "#1564C0",
      "#0E47A1",
    ]),
    border: [COLOR_SKY],
    outline: [COLOR_SKY],
  },
  {
    name: "The Cyans",
    colors: repeatPaletteSwatches([
      COLOR_CYAN_PALE,
      "#B1ECF2",
      "#80DEEA",
      "#4DD0E2",
      "#25C6DA",
      COLOR_CYAN,
      "#01ABC2",
      "#0396A6",
      "#00838D",
      "#016064",
    ]),
    border: [COLOR_CYAN_PALE],
    outline: [COLOR_CYAN_PALE],
  },
  {
    name: "Rainbow",
    colors: repeatPaletteSwatches([
      "#F44238",
      "#EA1E65",
      "#952BB1",
      "#3F51B5",
      COLOR_BLUE,
      "#03A9F3",
      COLOR_CYAN,
      "#00968A",
      "#4EAF4E",
      "#8EC148",
      "#CDDC3B",
      "#F8EF38",
      COLOR_AMBER,
      "#FF9700",
      "#FD5820",
    ]),
    border: [COLOR_WHITE],
    outline: [COLOR_WHITE],
  },
  {
    name: "The Ambers",
    colors: repeatPaletteSwatches([
      COLOR_AMBER_PALE,
      "#FFECB2",
      "#FFE083",
      "#FFD54F",
      "#FFC928",
      COLOR_AMBER,
      "#FFB200",
      "#FF9F00",
    ]),
    border: [COLOR_AMBER_PALE],
    outline: [COLOR_AMBER_PALE],
  },
  {
    name: "The Browns",
    colors: repeatPaletteSwatches([
      COLOR_BROWN_PALE,
      "#D7CCC8",
      "#BCABA4",
      "#A0887E",
      "#8E6E63",
      "#7A5545",
      "#6D4D42",
      "#5D4038",
    ]),
    border: [COLOR_BROWN_PALE],
    outline: [COLOR_BROWN_PALE],
  },
  {
    name: "Wingspan",
    colors: repeatPaletteSwatches(["#41B797", "#7B5770", "#EDA126", "#ED555D"]),
    border: [COLOR_WINGSPAN_BORDER],
    outline: [COLOR_WINGSPAN_BORDER],
  },
  {
    name: "Ticket to Ride",
    colors: repeatPaletteSwatches([
      "#D99300",
      "#418D81",
      "#E69FA3",
      "#0060AA",
      "#CF4610",
    ]),
    border: [COLOR_TICKET_BORDER],
    outline: [COLOR_TICKET_BORDER],
  },
  {
    name: "Wimbledon",
    colors: repeatPaletteSwatches(["#6CC283", "#238DA5", "#9BD7CB"]),
    border: [COLOR_WIMBLEDON_BORDER],
    outline: [COLOR_WIMBLEDON_BORDER],
  },
  {
    name: "Root",
    colors: repeatPaletteSwatches([COLOR_ROOT_BORDER, "#EC6C26"]),
    border: [COLOR_ROOT_BORDER],
    outline: [COLOR_ROOT_BORDER],
  },
  {
    name: "The Greys",
    colors: repeatPaletteSwatches([
      COLOR_GREY_PALE,
      "#CFD8DD",
      "#B0BFC6",
      "#90A4AD",
      "#788F9D",
      "#5E7E8D",
      "#546F7A",
      "#465A65",
    ]),
    border: [COLOR_GREY_PALE],
    outline: [COLOR_GREY_PALE],
  },
  {
    name: "The Purples",
    colors: repeatPaletteSwatches([
      COLOR_PURPLE_MIST,
      "#D0C4E8",
      "#B39DDB",
      "#9675CE",
      "#7E57C2",
      "#683AB7",
      "#5D35B0",
      "#512DA7",
    ]),
    border: [COLOR_PURPLE_MIST],
    outline: [COLOR_PURPLE_MIST],
  },
  {
    name: "Scythe",
    colors: repeatPaletteSwatches(["#2D6969", "#A44028", "#D69D32"]),
    border: [COLOR_SCYTHE_BORDER],
    outline: [COLOR_SCYTHE_BORDER],
  },
  {
    name: "Patchwork",
    colors: repeatPaletteSwatches([
      "#8FA49F",
      "#6F8289",
      "#868F70",
      "#B98981",
      "#BA753B",
    ]),
    border: [COLOR_PATCHWORK_BORDER],
    outline: [COLOR_PATCHWORK_BORDER],
  },
];

let canvasSize;
let matchedPreviousPoint;
let outlineColor;
let turbulenceMode;
let bandPointCount;
let waveCount;
let scratchFillColor;
let scratchAlpha;
let outlineWeight;
let lastPointAdjustmentCount;
let turbulenceStrength;

let bandPolygonPoints = [];
let nextBandBoundary = [];
let unusedRepairLog = null;
let transientPolygon = [];
let topContour = [];
let bottomContour = [];
let repairedEdgePoints = [];

function clonePalette(palette) {
  return {
    name: palette.name,
    colors: [...palette.colors],
    border: [...palette.border],
    outline: [...palette.outline],
  };
}

function classifyWaveCount(sample) {
  if (sample < 0.25) return "Low";
  if (sample < 0.75) return "Medium";
  return "High";
}

function chooseOutline(sample, waveCountLabel) {
  if (waveCountLabel === "High") {
    return sample < 0.3 ? "TRUE" : "FALSE";
  }
  return sample < 0.5 ? "TRUE" : "FALSE";
}

function classifyTurbulence(sample) {
  if (sample < 0.35) return "Low";
  if (sample < 0.7) return "Medium";
  return "High";
}

function chooseUnevenSurface(sample, waveCountLabel, strokeWeightNormalized) {
  if (waveCountLabel === "Medium") {
    return strokeWeightNormalized < 10 && sample < 0.5 ? "TRUE" : "FALSE";
  }
  if (waveCountLabel === "High") {
    return sample < 0.5 ? "TRUE" : "FALSE";
  }
  return undefined;
}

function sortPolygonByLocation(points) {
  points.sort((left, right) =>
    left.location > right.location
      ? -1
      : right.location > left.location
        ? 1
        : 0,
  );
}

function drawShadowPolygon(p, points, colorValue, alphaValue) {
  sortPolygonByLocation(points);
  topContour = points.filter((point) => point.location === "top");
  bottomContour = points
    .filter((point) => point.location === "bottom")
    .reverse();

  const polygon = topContour.concat(bottomContour);
  colorValue.setAlpha(alphaValue);
  p.fill(p.color(colorValue));

  const highlightStroke = p.color("#ffffff");
  highlightStroke.setAlpha(70);
  p.stroke(highlightStroke);

  p.beginShape();
  polygon.forEach((point) => {
    p.curveVertex(point.x, point.y);
    p.noStroke();
  });
  p.endShape(p.CLOSE);
}

function drawContourHatching(
  p,
  points,
  scale,
  startColor,
  endColor,
  alphaValue,
) {
  sortPolygonByLocation(points);
  topContour = points.filter((point) => point.location === "top");
  bottomContour = points
    .filter((point) => point.location === "bottom")
    .reverse();

  const polygon = topContour.concat(bottomContour);
  const strokeColor = p.color(
    p.lerpColor(p.color(startColor), p.color(endColor), 0.8),
  );
  strokeColor.setAlpha(alphaValue);

  p.strokeWeight(0.12 * scale);
  p.stroke(strokeColor);
  p.beginShape();
  polygon.forEach((point) => {
    p.curveVertex(point.x, point.y);
    p.noFill();
  });
  p.endShape(p.CLOSE);
}

function drawBand(
  p,
  bandIndex,
  minY,
  maxY,
  lowerBoundaryPoints,
  pointsAcross,
  bandOutlineColor,
  bandFillColor,
  bandTurbulenceMode,
  scale,
  unevenSurface,
) {
  let currentY;
  const outline = p.color(bandOutlineColor);

  outline.setAlpha(255);
  if (bandOutlineColor === "#ffffff") {
    p.noStroke();
  } else {
    p.stroke(outline);
  }

  p.strokeWeight(outlineWeight);
  bandPolygonPoints = lowerBoundaryPoints;
  bandPolygonPoints.forEach((point) => {
    point.location = "bottom";
  });

  let lastGeneratedY = 0;
  p.noiseSeed(seed * bandIndex);

  if (bandTurbulenceMode === "Turbulent") {
    turbulenceStrength = 2.5;

    for (let x = 0; x <= 1.05 * p.width; x += p.width / pointsAcross) {
      lastPointAdjustmentCount = 0;
      matchedPreviousPoint = bandPolygonPoints.find((point) => point.x === x);

      if (matchedPreviousPoint) {
        const maxOffset = (2.5 * p.height) / waveCount;
        currentY =
          matchedPreviousPoint.y -
          p.map(p.noise(x / scale), 0, 1, 0, maxOffset);

        if (matchedPreviousPoint.adjust === 0) {
          let repairThresholdMultiplier;
          repairThresholdMultiplier = waveCount < 11 ? 2 : 1.5;

          if (currentY >= lastGeneratedY) {
            if (
              currentY > (p.height / 30) * 0.2 &&
              currentY < (p.height / 30) * 2.5 &&
              x === 0
            ) {
              if (waveCount < 8) {
                repairedEdgePoints.push({
                  x,
                  yold: currentY,
                  ynew: (p.height / 30) * -1,
                });
                currentY = (p.height / 30) * -1;
                lastPointAdjustmentCount += 1;
              } else {
                repairedEdgePoints.push({ x, yold: currentY, ynew: 0 });
                currentY = 0;
                lastPointAdjustmentCount += 1;
              }
            }

            if (
              currentY > (p.height / 30) * 0.2 &&
              currentY < (p.height / 30) * 2.5 &&
              x > p.width - (p.width / pointsAcross) * 1.05
            ) {
              if (waveCount < 8) {
                repairedEdgePoints.push({
                  x,
                  yold: currentY,
                  ynew: (p.height / 30) * -1,
                });
                currentY = (p.height / 30) * -1;
                lastPointAdjustmentCount += 1;
              } else {
                repairedEdgePoints.push({ x, yold: currentY, ynew: 0 });
                currentY = 0;
                lastPointAdjustmentCount += 1;
              }
            }

            if (
              currentY > (p.height / 30) * 0.2 &&
              currentY < repairThresholdMultiplier * (p.height / 30)
            ) {
              if (waveCount > 7) {
                repairedEdgePoints.push({
                  x,
                  yold: currentY,
                  ynew: (p.height / 30) * -0.1,
                });
                currentY = (p.height / 30) * -0.1;
                lastPointAdjustmentCount += 1;
              } else {
                repairedEdgePoints.push({
                  x,
                  yold: currentY,
                  ynew: (p.height / 30) * -1,
                });
                currentY = (p.height / 30) * -1;
                lastPointAdjustmentCount += 1;
              }
            }
          } else if (waveCount < 8) {
            if (currentY > 0 && currentY < (p.height / 30) * 1.5) {
              repairedEdgePoints.push({
                x,
                yold: currentY,
                ynew: (p.height / 30) * 2,
              });
              currentY = (p.height / 30) * 2;
              lastPointAdjustmentCount += 1;
            }
          } else if (
            waveCount < 17 &&
            currentY > 0 &&
            currentY < (p.height / 30) * 1.1
          ) {
            repairedEdgePoints.push({
              x,
              yold: currentY,
              ynew: (p.height / 30) * 1.2,
            });
            currentY = (p.height / 30) * 1.2;
            lastPointAdjustmentCount += 1;
          }

          if (bandIndex === waveCount && currentY > 0) {
            currentY = -0.2 * p.height;
            lastPointAdjustmentCount += 1;
          }
        }
      } else {
        currentY = p.map(p.noise(x / scale), 0, 1, minY, maxY);
      }

      lastGeneratedY = currentY;
      bandPolygonPoints.push({ x, y: currentY, adjust: 0, location: "top" });
      nextBandBoundary.push({
        x,
        y: currentY,
        adjust: lastPointAdjustmentCount,
      });

      if (x === 0) {
        bandPolygonPoints.push({ x, y: currentY, adjust: 0, location: "top" });
        nextBandBoundary.push({
          x,
          y: currentY,
          adjust: lastPointAdjustmentCount,
        });
      }

      if (x > 0.95 * p.width) {
        bandPolygonPoints.push({ x, y: currentY, adjust: 0, location: "top" });
        nextBandBoundary.push({
          x,
          y: currentY,
          adjust: lastPointAdjustmentCount,
        });
      }
    }
  }

  const fillColor = p.color(bandFillColor);
  p.fill(fillColor);

  if (bandOutlineColor === "#ffffff") {
    p.noStroke();
  } else {
    p.stroke(p.color(bandOutlineColor));
  }

  p.beginShape();
  bandPolygonPoints.forEach((point) => {
    p.curveVertex(point.x, point.y);
  });
  if (bandIndex === 1) {
    p.curveVertex(p.width, p.height);
    p.curveVertex(0, p.height);
  }
  p.endShape(p.CLOSE);

  if (bandIndex > 1) {
    scratchFillColor = p.color(bandFillColor);

    const hatchPassCount = p.random(300, 500);
    for (let pass = 0; pass < hatchPassCount / waveCount; pass += 1) {
      transientPolygon = [];

      for (let x = 0; x <= 1.05 * p.width; x += p.width / pointsAcross) {
        const matchingYs = [];
        const uniqueYs = [];
        matchedPreviousPoint = bandPolygonPoints.filter(
          (point) => point.x === x,
        );

        for (let index = 0; index < matchedPreviousPoint.length; index += 1) {
          matchingYs.push(matchedPreviousPoint[index].y);
        }

        uniqueYs.push(
          ...matchingYs.filter(
            (value, index) => matchingYs.indexOf(value) === index,
          ),
        );

        const span = p.dist(x, uniqueYs[0], x, uniqueYs[1]);
        let topY;
        let bottomY;

        if (uniqueYs[0] <= uniqueYs[1]) {
          topY = p.random(uniqueYs[0] + 0.1 * span, uniqueYs[1] - 0.1 * span);
          bottomY = p.random(
            uniqueYs[0] + 0.1 * span,
            uniqueYs[1] - 0.1 * span,
          );
        } else {
          topY = p.random(uniqueYs[1] + 0.1 * span, uniqueYs[0] - 0.1 * span);
          bottomY = p.random(
            uniqueYs[1] + 0.1 * span,
            uniqueYs[0] - 0.1 * span,
          );
        }

        if (topY < bottomY) {
          transientPolygon.push({ x, y: topY, location: "top" });
          transientPolygon.push({ x, y: bottomY, location: "bottom" });
          if (x === 0) {
            transientPolygon.push({ x, y: topY, location: "top" });
            transientPolygon.push({ x, y: bottomY, location: "bottom" });
          }
        } else {
          transientPolygon.push({ x, y: bottomY, location: "top" });
          transientPolygon.push({ x, y: topY, location: "bottom" });
          if (x === 0) {
            transientPolygon.push({ x, y: bottomY, location: "top" });
            transientPolygon.push({ x, y: topY, location: "bottom" });
          }
        }
      }

      drawContourHatching(
        p,
        transientPolygon,
        scale,
        bandOutlineColor,
        fillColor,
        150,
      );
    }
  }

  if (bandIndex > 1) {
    scratchFillColor = p.color(bandFillColor);

    for (let pass = 0; pass < 300 / waveCount; pass += 1) {
      // Preserved exactly to keep the original RNG cadence.
      scratchAlpha = p.random(10, 40);
      scratchAlpha = p.random(10, 45);
      scratchAlpha = p.random(10, 35);

      transientPolygon = [];

      for (let x = 0; x <= 1.05 * p.width; x += p.width / pointsAcross) {
        const matchingYs = [];
        const uniqueYs = [];
        matchedPreviousPoint = bandPolygonPoints.filter(
          (point) => point.x === x,
        );

        for (let index = 0; index < matchedPreviousPoint.length; index += 1) {
          matchingYs.push(matchedPreviousPoint[index].y);
        }

        uniqueYs.push(
          ...matchingYs.filter(
            (value, index) => matchingYs.indexOf(value) === index,
          ),
        );

        let topY = uniqueYs[0];
        const depthWindow = 250;
        const span = p.dist(x, uniqueYs[0], x, uniqueYs[1]);
        let bottomY =
          unevenSurface === "TRUE"
            ? p.random(uniqueYs[0], uniqueYs[0] + 0.15 * span)
            : p.random(topY, topY + (scale * depthWindow) / waveCount);

        if (topY < bottomY) {
          transientPolygon.push({ x, y: topY, location: "top" });
          transientPolygon.push({ x, y: bottomY, location: "bottom" });
          if (x === 0) {
            transientPolygon.push({ x, y: topY, location: "top" });
            transientPolygon.push({ x, y: bottomY, location: "bottom" });
          }
        } else {
          transientPolygon.push({ x, y: bottomY, location: "top" });
          transientPolygon.push({ x, y: topY, location: "bottom" });
          if (x === 0) {
            transientPolygon.push({ x, y: bottomY, location: "top" });
            transientPolygon.push({ x, y: topY, location: "bottom" });
          }
        }
      }

      scratchFillColor = p.color("#000000");
      scratchFillColor = p.color("#1A1E1E");
      drawShadowPolygon(p, transientPolygon, scratchFillColor, scratchAlpha);
    }

    if (bandOutlineColor === "#ffffff") {
      p.noStroke();
    } else {
      p.stroke(p.color(bandOutlineColor));
    }

    p.noFill();
    p.beginShape();
    bandPolygonPoints.forEach((point) => {
      p.curveVertex(point.x, point.y);
    });
    if (bandIndex === 1) {
      p.curveVertex(p.width, p.height);
      p.curveVertex(0, p.height);
    }
    p.endShape(p.CLOSE);
  }
}

new p5((p) => {
  p.setup = function setup() {
    p.noLoop();
    canvasSize = p.min(p.windowWidth, p.windowHeight);
    p.createCanvas(canvasSize, canvasSize);
  };

  p.draw = function draw() {
    p.pixelDensity(2);
    const scale = p.width / 1000;

    p.randomSeed(seed);
    p.noiseSeed(seed);

    const waveCountSample = p.random(0, 1);
    const outlineSample = p.random(0, 1);

    // Preserved throwaway random call from the original bundle.
    p.random(0, 1);
    const turbulenceSample = p.random(0, 1);

    const paletteSample = p.random(0, 1);
    const unevenSurfaceSample = p.random(0, 1);

    // Preserved throwaway random call from the original bundle.
    p.random(0, 1);

    const waveCountLabel = classifyWaveCount(waveCountSample);
    const shouldDrawOutline = chooseOutline(outlineSample, waveCountLabel);
    turbulenceMode = "Turbulent";
    const turbulenceLabel = classifyTurbulence(turbulenceSample);

    const selectedPalette = clonePalette(
      PALETTES[Math.floor(paletteSample * PALETTES.length)],
    );

    waveCount =
      waveCountLabel === "Low"
        ? Math.floor(p.random(6, 8))
        : waveCountLabel === "Medium"
          ? Math.floor(p.random(8, 14))
          : Math.floor(p.random(15, 22));

    if (selectedPalette.name === "Sand & Sea") {
      if (waveCountLabel === "Low") {
        waveCount = 6;
        for (let index = 0; index < selectedPalette.colors.length; index += 1) {
          selectedPalette.colors[index] = selectedPalette.colors[index + 1];
        }
      } else {
        waveCount = waveCountLabel === "Medium" ? 8 : 16;
      }
    }

    if (shouldDrawOutline === "TRUE") {
      outlineColor = p.color(p.random(selectedPalette.outline));
      outlineWeight =
        waveCountLabel === "Low"
          ? Math.floor(p.random(15, 20)) * scale
          : waveCountLabel === "Medium"
            ? Math.floor(p.random(8, 12)) * scale
            : Math.floor(p.random(4, 6)) * scale;
      p.strokeWeight(outlineWeight);
    } else {
      outlineColor = "#ffffff";
    }

    bandPointCount =
      turbulenceLabel === "Low"
        ? Math.floor(p.random(1, 4))
        : turbulenceLabel === "Medium"
          ? Math.floor(p.random(3, 5))
          : Math.floor(p.random(4, 7));

    const unevenSurface = chooseUnevenSurface(
      unevenSurfaceSample,
      waveCountLabel,
      outlineWeight / scale,
    );

    // Preserved unused random draw from the original bundle.
    p.color(p.random(selectedPalette.border));

    bandPolygonPoints = [];
    nextBandBoundary = [];
    unusedRepairLog = [];

    let previousBoundary = [];
    let bandNumber = 1;
    const bottomY = (29 * p.height) / 30;
    const topMargin = p.height / 15;

    drawBand(
      p,
      bandNumber,
      bottomY - (bottomY - topMargin) / waveCount,
      bottomY,
      previousBoundary,
      bandPointCount,
      outlineColor,
      selectedPalette.colors[bandNumber - 1],
      turbulenceMode,
      scale,
      unevenSurface,
    );
    bandNumber += 1;

    const remainingBands = waveCount - 1;
    for (
      let y = bottomY - (bottomY - topMargin) / remainingBands;
      y >= -0.05 * bottomY;
      y -= (bottomY - topMargin) / remainingBands
    ) {
      previousBoundary = nextBandBoundary.reverse();
      nextBandBoundary = [];

      drawBand(
        p,
        bandNumber,
        y - (bottomY - topMargin) / remainingBands,
        y,
        previousBoundary,
        bandPointCount,
        outlineColor,
        selectedPalette.colors[bandNumber - 1],
        turbulenceMode,
        scale,
        unevenSurface,
      );

      bandNumber += 1;
    }

    const frameColor = p.color(p.random(selectedPalette.border));
    for (let x = 0; x < p.width; x += p.random(1 * scale, 3 * scale)) {
      for (let y = 0; y < p.height; y += p.random(1 * scale, 5 * scale)) {
        // Preserved throwaway random calls from the original bundle.
        p.random(1 * scale, 3 * scale);
        p.random(1 * scale, 3 * scale);
        p.stroke(p.color(frameColor));
        p.strokeWeight(0.5 * scale);
      }
    }

    frameColor.setAlpha(255);
    (function drawFrame(strokeColor) {
      p.noFill();
      p.stroke(strokeColor);
      p.strokeWeight(p.width / 15);
      p.rectMode(p.CENTER);
      p.rect(p.width / 2, p.height / 2, p.width, p.height);
      p.strokeWeight(1);
    })(frameColor);

    p.randomSeed(seed);
    p.noiseSeed(seed);
    p.loadPixels();
    for (let pixelIndex = 0; pixelIndex < p.pixels.length; pixelIndex += 4) {
      const grainShift = 30 * p.random(1) - 25;
      p.pixels[pixelIndex] += grainShift;
      p.pixels[pixelIndex + 1] += grainShift;
      p.pixels[pixelIndex + 2] += grainShift;
    }
    p.updatePixels();

    fxpreview();
    window.$fxhashFeatures = {
      "Wave count": waveCountLabel,
      Turbulence: turbulenceLabel,
      Palette: selectedPalette.name,
      "Uneven Surface": unevenSurface,
    };
    console.table(window.$fxhashFeatures);
  };

  p.windowResized = function windowResized() {
    canvasSize = p.min(p.windowWidth, p.windowHeight);
    p.resizeCanvas(canvasSize, canvasSize);
  };

  p.keyTyped = function keyTyped() {
    if (p.key === "s" || p.key === "S") {
      p.saveCanvas(`StairWaves_${fxhash}`, "png");
    } else if (p.key === "2") {
      p.resizeCanvas(1000, 1000);
    } else if (p.key === "4") {
      p.resizeCanvas(2000, 2000);
    }
  };
}, window.document.body);
