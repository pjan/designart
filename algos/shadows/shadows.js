/****
 *
 * Shadows by VGA - Veikko Ritanen
 *
 * August 2022 - fx(hash).xyz
 *
 * License: CC BY-NC 4.0 / https://creativecommons.org/licenses/by-nc/4.0/
 * Twitter: @VG41414
 * Global Rendering: p5js / https://p5js.org/
 * 
 * Using Clifford Attractors by Paul Bourke on the flow field / http://paulbourke.net/fractals/clifford/
 *
 ****/
const seed = Math.floor(fxrand() * 41414141414)
let a,
  b,
  c,
  d,
  mainHue,
  secondaryHue,
  sat1,
  bri1,
  noiseValueX,
  noiseValueY,
  noised,
  margin,
  cellSize,
  dotSize,
  lineAmount,
  cellOffsetX,
  cellOffsetY,
  lines,
  gridGraphics,
  strokeGraphics,
  noiseGraphics,
  pxDensity = 1;
function setup() {
  randomSeed(seed)
  noiseSeed(seed)
  createCanvas(1200, 1600);
  pixelDensity(pxDensity);
  colorMode(HSB);
  a = random(-2, 2);
  b = random(-2, 2);
  c = random(-2, 2);
  d = random(-2, 2);
  mainHue = floor(random(361));
  secondaryHue = floor(random(361));
  sat1 = floor(random(10, 101));
  bri1 = floor(random(10, 101));
  noiseValueX = floor(random(10, 100)) * 10;
  noiseValueY = floor(random(10, 100)) * 10;
  margin = random(width / 50, width / 20);
  cellSize = floor((random(width / 100, width / 40) * 10) / 10);
  dotSize = random(cellSize / 20, cellSize / 5);
  lineAmount = floor(random(100, 500));
  cellOffsetX = floor(random(cellSize));
  cellOffsetY = floor(random(cellSize));
  lines = [];
  gridGraphics = createGraphics(width, height);
  gridGraphics.colorMode(HSB);
  gridGraphics.noStroke();
  strokeGraphics = createGraphics(width, height);
  strokeGraphics.colorMode(HSB);
  strokeGraphics.strokeWeight(0.5);
  strokeGraphics.noFill();
  noiseGraphics = createGraphics(width, height);
  noiseGraphics.colorMode(HSB);
  noiseGraphics.noStroke();
}

function draw() {
  createNoise();
  drawShadows();
  if (
    frameCount % cellSize === 0 &&
    frameCount >= margin - cellSize &&
    frameCount < height - margin + cellSize
  )
    paintGrid();
  if (frameCount >= margin && frameCount <= height - margin) {
    paintBlock();
  } 
  background(mainHue, 5, 95);
  image(strokeGraphics, 0, 0);
  image(gridGraphics, 0, 0);
  image(noiseGraphics, 0, 0);
  if (frameCount > height && lines.length == 0) {
    noLoop();
    fxpreview();
    strokeGraphics.remove()
    gridGraphics.remove()
    noiseGraphics.remove()
  }
}

function paintGrid() {
  for (
    let x = margin - cellSize;
    x < width - margin + cellSize;
    x += cellSize
  ) {
    let n = noise(x / noiseValueX, frameCount / noiseValueY) * random(1);
    if (n > 0.3 && random() > map(n, 0, 1, 0.5, 1.1))
      gridGraphics.stroke(mainHue, sat1, 5, random(0.2, 0.4));
    else gridGraphics.stroke(mainHue, sat1, 5, random(0.2, 0.4));
    let n1 = noise(frameCount / noiseValueY, 0);
    let n2 = noise(x / noiseValueX, 0);
    if (n < 0.1) {
      if (random() > 0.5) {
        if (x >= margin)
          gridGraphics.line(
            x + map(n1, 0, 1, n * -25, n * 25) - cellOffsetX,
            frameCount + map(n2, 0, 1, n * -25, n * 25) - cellOffsetY,
            x + map(n1, 0, 1, n * -25, n * 25) - cellOffsetX,
            frameCount + map(n2, 0, 1, n * -25, n * 25) + cellSize - cellOffsetY
          );
        if (frameCount >= margin)
          gridGraphics.line(
            x + map(n1, 0, 1, n * -25, n * 25) - cellOffsetX,
            frameCount + map(n2, 0, 1, n * -25, n * 25) - cellOffsetY,
            x + map(n1, 0, 1, n * -25, n * 25) + cellSize - cellOffsetX,
            frameCount + map(n2, 0, 1, n * -25, n * 25) - cellOffsetY
          );
      }
    } else {
      if (
        random() > 0.5 &&
        (x < margin ||
          frameCount < margin ||
          x > width - margin ||
          frameCount > height - margin)
      )
        continue;
      if (x >= margin)
        gridGraphics.line(
          x + map(n1, 0, 1, n * -25, n * 25) - cellOffsetX,
          frameCount + map(n2, 0, 1, n * -25, n * 25) - cellOffsetY,
          x + map(n1, 0, 1, n * -25, n * 25) - cellOffsetX,
          frameCount + map(n2, 0, 1, n * -25, n * 25) + cellSize - cellOffsetY
        );
      if (frameCount >= margin)
        gridGraphics.line(
          x + map(n1, 0, 1, n * -25, n * 25) - cellOffsetX,
          frameCount + map(n2, 0, 1, n * -25, n * 25) - cellOffsetY,
          x + map(n1, 0, 1, n * -25, n * 25) + cellSize - cellOffsetX,
          frameCount + map(n2, 0, 1, n * -25, n * 25) - cellOffsetY
        );
    }
  }
}

function paintBlock() {
  for (let x = margin; x <= width - margin; x += random(dotSize / 2)) {
    let n = noise(x / noiseValueX, frameCount / noiseValueY) * random(1);
    let n1 = noise(frameCount / noiseValueY, 0);
    let n2 = noise(x / noiseValueX, 0);
    if (n > random(0.15, 1) && random() < 0.85) {
      gridGraphics.fill(color(mainHue, sat1, bri1, random(0.2, 0.4)));
      gridGraphics.noStroke();
      random() > 0.5
        ? gridGraphics.rect(
            x + map(n1, 0, 1, n * -25, n * 25) + random(-1, 1),
            frameCount + map(n2, 0, 1, n * -25, n * 25) + random(-1, 1),
            random(2, max(dotSize, n * (dotSize * 3))),
            random(2, max(dotSize, n * (dotSize * 3)))
          )
        : gridGraphics.ellipse(
            x + map(n1, 0, 1, n * -25, n * 25) + random(-1, 1),
            frameCount + map(n2, 0, 1, n * -25, n * 25) + random(-1, 1),
            random(3, max(dotSize, n * (dotSize * 4))),
            random(3, max(dotSize, n * (dotSize * 4)))
          );
    } else if (random() > 0.9895) {
      gridGraphics.fill(color(mainHue, sat1, bri1, random(0.2, 0.4)));
      gridGraphics.noStroke();
      random() > 0.5
        ? gridGraphics.rect(
            x + map(n1, 0, 1, n * -25, n * 25) + random(-1, 1),
            frameCount + map(n2, 0, 1, n * -25, n * 25) + random(-1, 1),
            random(1),
            random(1)
          )
        : gridGraphics.ellipse(
            x + map(n1, 0, 1, n * -25, n * 25) + random(-1, 1),
            frameCount + map(n2, 0, 1, n * -25, n * 25) + random(-1, 1),
            random(2),
            random(2)
          );
    }
    if (n > random(0.5, 1) && random() < 0.65) {
      gridGraphics.fill(color(secondaryHue, sat1, bri1, random(0.2, 0.4)));
      gridGraphics.noStroke();
      gridGraphics.rect(
        x + map(n1, 0, 1, n * -25, n * 25) + random(-1, 1),
        frameCount + map(n2, 0, 1, n * -25, n * 25) + random(-1, 1),
        random(2, max(5, n * 15)),
        random(2, max(5, n * 15))
      );
    }
    if (
      (lines.length < lineAmount && random() > 0.9995) ||
      (n1 > 0.65 && random() > 0.996)
    ) {
      lines.push({
        x: random() > 0.5 ? 0 : width,
        y: frameCount,
        velocityX: 0,
        velocityY: 0,
        color: color(
          random() > 0.5 ? secondaryHue : mainHue,
          random() > 0.5 ? floor(random(101)) : sat1,
          random() > 0.5 ? floor(random(101)) : bri1,
          random(0.1, 0.2)
        ),
        counter: 200,
      });
    }
    if (
      (lines.length < lineAmount && random() > 0.9995) ||
      (n2 > 0.75 && random() > 0.996)
    ) {
      lines.push({
        x: map(frameCount, 0, height, 0, width),
        y: random() > 0.5 ? 0 : height,
        velocityX: 0,
        velocityY: 0,
        color: color(
          random() > 0.5 ? secondaryHue : mainHue,
          random() > 0.5 ? floor(random(101)) : sat1,
          random() > 0.5 ? floor(random(101)) : bri1,
          random(0.1, 0.2)
        ),
        counter: 250,
      });
    }
  }
}
function drawShadows() {
  for (let i = 0; i < lines.length; i++) {
    let x = lines[i].x;
    let y = lines[i].y;
    let x1 =
      sin(a * ((y - height / 2) * 0.005)) +
      c * cos(a * ((x - width / 2) * 0.005));
    let y1 =
      sin(b * ((x - width / 2) * 0.005)) +
      d * cos(b * ((y - height / 2) * 0.005));
    let angle = atan2(
      y1 - (y - height / 2) * 0.005,
      x1 - (x - width / 2) * 0.005
    );
    lines[i].velocityX += cos(angle) * 0.5;
    lines[i].velocityY += sin(angle) * 0.5;
    lines[i].x += lines[i].velocityX;
    lines[i].y += lines[i].velocityY;
    strokeGraphics.stroke(lines[i].color);
    strokeGraphics.line(x, y, lines[i].x, lines[i].y);
    lines[i].velocityX *= 0.99;
    lines[i].velocityY *= 0.99;
    lines[i].counter--;
    if (lines[i].counter < 0) lines.splice(i, 1);
  }
}

function createNoise() {
  for (let x = 0; x < width; x++) {
    if (sin(x + frameCount * HALF_PI) > 0) {
      noiseGraphics.fill(
        mainHue,
        10,
        1,
        noise(x, frameCount) * random(0.1, 0.4)
      );
      noiseGraphics.ellipse(x, frameCount + random(-1, 1), 1, 1);
    }
  }
}

function keyPressed() {
  if (key === "s") {
    save(fxhash + ".jpg");
  } else if (key === "1") {
    pxDensity = 1
    frameCount = 0
    setup()
    loop()
  } else if (key === "2") {
    pxDensity = 2
    frameCount = 0
    setup()
    loop()
  } else if (key === "4") {
    pxDensity = 4
    frameCount = 0
    setup()
    loop()
  }
}
