let alphabet = "123456789abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
var fxhash =
  new URLSearchParams(window.location.search).get("fxhash") ||
  "oopxHXcpSSDJ9AnBfEPAm8woxeYo7gATZdS2f3nsrpwHt2rFhch";
let b58dec = (str) =>
  [...str].reduce((p, c) => (p * alphabet.length + alphabet.indexOf(c)) | 0, 0);
let fxhashTrunc = fxhash.slice(2);
let regex = new RegExp(".{" + ((fxhashTrunc.length / 4) | 0) + "}", "g");
let hashes = fxhashTrunc.match(regex).map((h) => b58dec(h));
let sfc32 = (a, b, c, d) => {
  return () => {
    a |= 0;
    b |= 0;
    c |= 0;
    d |= 0;
    var t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
};

window.addEventListener("message", (event) => {
  if (event.data === "fxhash_getFeatures") {
    parent.postMessage(
      {
        id: "fxhash_getFeatures",
        data: window.$fxhashFeatures,
      },
      "*",
    );
  }
});

var isFxpreview =
  new URLSearchParams(window.location.search).get("preview") === "1";
function fxpreview() {
  window.dispatchEvent(new Event("fxhash-preview"));
  setTimeout(() => fxpreview(), 500);
}

async function createArt(d) {
  let size = new URLSearchParams(window.location.search).get("size");

  let fxrand = sfc32(...hashes);
  let canvas = document.createElement("canvas");
  let aspectRatio = 1.47;
  let width = Math.min(window.innerWidth, window.innerHeight);

  canvas.width = size == null ? width : size;
  canvas.height = (size == null ? width : size) * aspectRatio;

  document.body.appendChild(canvas);
  let ctx = canvas.getContext("2d");

  ctx.rect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#000000";
  ctx.fill();

  function shadeColorVariance(color, percent) {
    color = color.substr(1);
    var num = parseInt(color, 16),
      amt = Math.round(2.55 * percent),
      R = (num >> 16) + amt,
      G = ((num >> 8) & 0x00ff) + amt,
      B = (num & 0x0000ff) + amt;
    return (
      "#" +
      (
        0x1000000 +
        (R < 255 ? (R < 1 ? 0 : R) : 255) * 0x10000 +
        (G < 255 ? (G < 1 ? 0 : G) : 255) * 0x100 +
        (B < 255 ? (B < 1 ? 0 : B) : 255)
      )
        .toString(16)
        .slice(1)
    );
  }

  async function drawTexture(
    x,
    y,
    endX,
    endY,
    startColor,
    intensity,
    opacity,
    widthMultiplier,
    textureVariation,
  ) {
    let width = endX - x;
    let height = endY - y;

    ctx.beginPath();
    ctx.moveTo(x, y);

    for (let i = 0; i < intensity; i++) {
      if (i % Math.floor(intensity / 300) == 0 && d) {
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
      ctx.lineWidth = fxrand() * (canvas.width / 4000) * widthMultiplier;
      let newY = y + height * fxrand();
      let newX = x + width * fxrand();
      ctx.lineTo(newX, newY);
      ctx.strokeStyle = shadeColorVariance(
        startColor,
        fxrand() * (-1 * textureVariation) + textureVariation,
      );
      ctx.globalAlpha = fxrand() * opacity;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(newX, newY);
    }
    ctx.globalAlpha = 1;
  }

  let borderSize = canvas.width * 0.02;

  let palettes = [
    [
      //NIGHTHAWKS
      "#dbd07d",
      "#dbd07d",
      "#232b29",
      "#6b6e52",
      "#739f79",
      "#487b63",
      "#739f79",
      "#487b63",
      "#4f3325",
      "#a85d24",
      "#39595d",
      "#648b96",
    ],
    [
      //STARRY NIGHT
      "#BDA22A",
      "#b6b994",
      "#b6b994",
      "#4b638a",
      "#1d201f",
      "#96afac",
      "#192455",
      "#7590c1",
      "#879691",
      "#3b4548",
      "#1a366d",
      "#4b638a",
      "#1d201f",
      "#96afac",
      "#192455",
      "#7590c1",
      "#879691",
      "#3b4548",
      "#1a366d",
    ],
    [
      //THE KISS
      "#EBC644",
      "#EBC644",
      "#EBC644",
      "#EBC644",
      "#EBC644",
      "#080806",
      "#F5F9F8",
      "#73A54E",
      "#B98C31",
      "#FFDF4E",
      "#c33f18",
      "#c33f18",
      "#3d4970",
      "#538c3b",
    ],
    [
      //COMPOSITION WITH RED BLUE AND YELLOW
      "#ffffff",
      "#ffffff",
      "#ffffff",
      "#ffffff",
      "#ffffff",
      "#f50e0e",
      "#f50e0e",
      "#0c7ebe",
      "#0c7ebe",
      "#fbe316",
      "#fbe316",
    ],
    [
      //GUERNICA
      "#241f1c",
      "#241f1c",
      "#393739",
      "#86786a",
      "#dad3c1",
      "#c7bdb5",
      "#5b5e60",
      "#9f9488",
      "#362d2b",
      "#241f1c",
      "#241f1c",
      "#393739",
      "#86786a",
      "#dad3c1",
      "#c7bdb5",
      "#5b5e60",
      "#9f9488",
      "#362d2b",
    ],
    [
      //UNTITLED, 1982
      "#ceccc9",
      "#0e8dc4",
      "#0e8dc4",
      "#1e1f21",
      "#1e1f21",
      "#5d8383",
      "#b02c21",
      "#c89d1e",
      "#753a30",
      "#81b8cc",
      "#265a7a",
    ],
    [
      //BLACK IN DEEP RED
      "#07090b",
      "#07090b",
      "#07090b",
      "#07090b",
      "#07090b",
      "#07090b",
      "#07090b",
      "#07090b",
      "#07090b",
      "#34171b",
      "#9f0a25",
      "#631420",
      "#9f5342",
      "#651521",
    ],
    [
      //GIRL WITH BALLOON
      "#000000",
      "#d3cfd3",
      "#b41920",
      "#000000",
      "#d3cfd3",
      "#d3cfd3",
      "#d3cfd3",
      "#d3cfd3",
      "#000000",
      "#d3cfd3",
      "#b41920",
      "#000000",
      "#d3cfd3",
      "#d3cfd3",
      "#d3cfd3",
      "#d3cfd3",
    ],
    [
      //CONVERGENCE
      "#f15630",
      "#345a7d",
      "#e1b83a",
      "#000000",
      "#000000",
      "#000000",
      "#000000",
      "#000000",
      "#000000",
      "#d8c4a6",
      "#c6b08e",
      "#d8c4a6",
      "#d8c4a6",
      "#c6b08e",
    ],
    [
      //COMPOSITION X
      "#ce9d72",
      "#ce9d72",
      "#BD9F82",
      "#171510",
      "#397144",
      "#c02b32",
      "#734917",
      "#734917",
      "#627c95",
      "#493629",
      "#000001",
      "#472b6e",
    ],
    [
      //The Great Wave
      "#3976a3",
      "#1f4062",
      "#fdf8e6",
      "#3976a3",
      "#1f4062",
      "#fdf8e6",
      "#eac89b",
      "#f5dfb9",
      "#3976a3",
      "#1f4062",
      "#fdf8e6",
      "#3976a3",
      "#1f4062",
      "#fdf8e6",
      "#eac89b",
      "#f5dfb9",
    ],
  ];
  let p = Math.floor(fxrand() * palettes.length);

  let colorInspiration;

  switch (p) {
    case 0:
      colorInspiration = "Nighthawks by Edward Hopper";
      break;
    case 1:
      colorInspiration = "The Starry Night by Vincent van Gogh";
      break;
    case 2:
      colorInspiration = "The Kiss by Gustav Klimt";
      break;
    case 3:
      colorInspiration =
        "Composition with Red, Yellow, and Blue by Piet Mondrian";
      break;
    case 4:
      colorInspiration = "Guernica by Pablo Picasso";
      break;
    case 5:
      colorInspiration = "Untitled by Jean-Michel Basquiat";
      break;
    case 6:
      colorInspiration = "Black in Deep Red by Mark Rothko";
      break;
    case 7:
      colorInspiration = "Balloon Girl by Banksy";
      break;
    case 8:
      colorInspiration = "Convergence by Jackson Pollock";
      break;
    case 9:
      colorInspiration = "Composition X by Wassily Kandinsky";
      break;
    case 10:
      colorInspiration = "The Great Wave off Kanagawa by Katsushika Hokusai";
      break;
  }

  let palette = palettes[p];

  let borderColor = "#000000";

  let multiplierAndDivider = Math.round(fxrand() * 15) + 1;
  let multiplierOnly = Math.round(fxrand() * 50) + 1;

  let circleCounter = 0;
  let squareCounter = 0;

  await drawTexture(
    0 - canvas.width * 0.2,
    0 - canvas.height * 0.2,
    canvas.width + canvas.width * 0.4,
    canvas.height + canvas.height * 0.4,
    "#000000",
    100000,
    2,
    1,
    15,
  );

  for (
    let i = 0;
    i < palette.length * multiplierAndDivider * multiplierOnly;
    i++
  ) {
    let side = (canvas.width * 0.5 * fxrand()) / multiplierAndDivider;
    ctx.save();
    ctx.beginPath();

    let centerX = canvas.width * fxrand();
    let centerY = canvas.height * fxrand();

    let x = centerX - side / 2;
    let y = centerY - side / 2;

    let isCircle = fxrand() >= 0.998;
    if (isCircle) {
      circleCounter++;
      ctx.arc(centerX, centerY, side / 2, 0, 2 * Math.PI);
    } else {
      squareCounter++;
      ctx.rect(x, y, side, side);
    }
    ctx.closePath();
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = (canvas.width * 0.0125) / multiplierAndDivider;
    ctx.stroke();
    ctx.clip();
    let color = palette[Math.floor(palette.length * fxrand())];
    await drawTexture(
      x - side * 0.2,
      y - side * 0.2,
      x + side + side * 0.2,
      y + side + side * 0.2,
      color,
      30000 * (side / canvas.width),
      2,
      1,
      20,
    );

    ctx.restore();
  }

  let metadata = {
    "Color inspiration": colorInspiration,
    Squares: squareCounter,
    Circles: circleCounter,
  };
  window.$fxhashFeatures = metadata;
  console.log(metadata);

  await drawTexture(
    0,
    0,
    canvas.width,
    borderSize,
    borderColor,
    4000,
    0.8,
    2,
    15,
  );

  await drawTexture(
    0,
    canvas.height - borderSize,
    canvas.width,
    canvas.height,
    borderColor,
    4000,
    0.8,
    2,
    15,
  );

  await drawTexture(
    0,
    0,
    borderSize,
    canvas.height,
    borderColor,
    4000 * aspectRatio,
    0.8,
    2,
    15,
  );
  await drawTexture(
    canvas.width - borderSize,
    0,
    canvas.width,
    canvas.height,
    borderColor,
    4000 * aspectRatio,
    0.8,
    2,
    15,
  );

  fxpreview();
}

document.addEventListener("keydown", function (event) {
  const key = event.key;
  if (key == "d") {
    createArt(true);
  }
});

createArt(false);
