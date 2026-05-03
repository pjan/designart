let palette1 = ["#FD4D1C", "#000000", "#B2BEB5", "#555555"];
let palette2 = ["#F7B05B", "#1F1300", "#DFD6A7", "#AF9B46"];
let palette3 = ["#F2DDA4", "#413C58", "#A3C4BC", "#BFD7B5"];
let palette4 = ["#E54F6D", "#22162B", "#724E91", "#B8A87B"];
let palette5 = ["#8DCDF7", "#302229", "#886176", "#808080"];
let palette6 = ["#FADB9E", "#331832", "#C6D8D3", "#F09F9C"];
let palette7 = ["#E87D25", "#30362F", "#A09054", "#A09054"];
let palette8 = ["#F46036", "#171123", "#8298AB", "#D99C8B"];

let palettes = [
  palette1,
  palette2,
  palette3,
  palette4,
  palette5,
  palette6,
  palette7,
  palette8,
];
let col;

let c1; // ellipses
let c2;
let c3;
let c4;

let w;
function setup() {
randomSeed($fx.rand()*99999999999)
noiseSeed($fx.rand()*99999999999)
  col = random(palettes);

  c1 = col[0];
  c2 = col[1];
  c3 = col[2];
  c4 = col[3];

  w = windowWidth;
  createCanvas(w, w * 1.2);
  background("#F5E9DD");
  noLoop();
}

function draw() {
  let s = width / 75;

  beginShape(); // left border line
  vertex(width / 40, 0);
  vertex(width / 40, height);
  endShape();

  beginShape(); // right border line
  vertex(width - width / 40, 0);
  vertex(width - width / 40, height);
  endShape();

  for (let x = 0; x < width; x += s) {
    for (let y = 0; y < height; y += s) {
      push(); // the skeleton of the rectangles
      noStroke();
      noFill();
      rect(x, y, s);
      pop();

      for (let xx = x; xx < x + s; xx += s / 5) {
        // short horizontal dash lines
        for (let yy = y; yy < y + s; yy += s / 10) {
          stroke(c2);
          line(xx, yy, xx + s / 8, yy);
        }
      }

      let a = random(2, 8);
      for (let i = 0; i < a; i++) {
        strokeWeight(random(1));
        stroke(c2);
        line(x + random(s), y + random(s), x + random(s), y + random(s));
      }

      let chance = random(4);
      if (chance < 1) {
        // small dots

        push();
        noStroke();
        fill(c1);
        ellipse(
          x + random(s - s / 10),
          y + random(s - s / 10),
          s / random(1.5, 4)
        );
        pop();
      } else if (chance > 1 && chance < 2) {
        // random lines
        let a = random(3, 8);
        for (let i = 0; i < a; i++) {
          stroke(c4);
          strokeWeight(random(1));
          line(
            x + random(s - s / 10),
            y + random(s - s / 10),
            x + random(s - s / 10),
            y + random(s - s / 10)
          );
        }
      } else if (chance > 2 && chance < 3) {
        // vertical dash lines
        for (let xx = x; xx < x + s; xx += s / 5) {
          for (let yy = y; yy < y + s; yy += s / 10) {
            stroke(c2);
            line(xx, yy, xx + s / 8, y);
          }
        }
      } else if (chance > 3 && chance < 4) {
        // horizontal dash lines
        for (let xx = x; xx < x + s; xx += s / 10) {
          for (let yy = y; yy < y + s; yy += s / 5) {
            stroke(c3);
            strokeWeight(random(0.7));
            line(xx, yy, x, yy + s / 8);
          }
        }
      }
    }
  }

  // frame
  push();
  fill("#F5E9DD");
  noStroke();
  rect(0, 0, width, height / 30); // top
  rect(0, 0, width / 30, height); // left
  rect(width - width / 30, 0, width / 30, height); // right
  rect(0, height - height / 30, width, height / 30); // bottom
  pop();

  grain(50);
}

function grain(amount) {
  loadPixels();
  const d = pixelDensity();
  const pixelsCount = 4 * (width * d) * (height * d);
  for (let i = 0; i < pixelsCount; i += 4) {
    const grainAmount = random(-amount, amount);
    pixels[i] = pixels[i] + grainAmount;
    pixels[i + 1] = pixels[i + 1] + grainAmount;
    pixels[i + 2] = pixels[i + 2] + grainAmount;
    pixels[i + 3] = pixels[i + 3] + grainAmount;
  }
  updatePixels();
}
