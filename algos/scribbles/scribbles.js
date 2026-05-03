function scribbles() {
  const colorRand = fxrand();

  if (colorRand <= 0.1) {
    background(24, 23, 21);
  } else {
    background(255);
  }
  noFill();

  const layers = 6;
  const sqSize = 40;
  const spacing = 100;
  const rows = Math.floor(height / spacing) - 1;
  const cols = Math.floor(width / spacing) - 1;
  const x = width - cols * spacing - sqSize / 2;
  const y = height - rows * spacing - sqSize / 2;

  translate(x, y);

  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      for (let z = 0; z < layers; z++) {
        if (colorRand <= 0.1) {
          stroke(255, fxrand() * 100);
        } else {
          stroke(0, 0, fxrand() * 255, fxrand() * 100);
        }

        push();
        beginShape();
        vertex(fxrand() * -sqSize, fxrand() * -sqSize);
        vertex(fxrand() * sqSize, fxrand() * -sqSize);
        vertex(fxrand() * sqSize, fxrand() * sqSize);
        vertex(fxrand() * -sqSize, fxrand() * sqSize);

        translate(spacing * j, spacing * i);
        endShape(CLOSE);
        pop();
      }
    }
  }
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  scribbles();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  clear(0, 0, 0, 0);
  scribbles();
}
