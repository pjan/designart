"use strict";

class Util {
  static HALF_PI = Math.PI * 0.5;
  static TWO_PI = Math.PI * 2;
  static DEGS_90 = Util.radians(90);
  static DEGS_180 = Util.radians(180);

  static rare(arr, rnd) {
    let r = rnd.irange(0, 99);
    let sum = 0;
    for (let i = 0; i < arr.length; i++) {
      sum += arr[i];
      if (r <= sum) return i;
    }
    return 0;
  }

  static distance(s, f) {
    return Math.sqrt(Math.pow(f.y - s.y, 2) + Math.pow(f.x - s.x, 2));
  }

  static ease(b, g, x) {
    if (x < b) return (b * x) / (g * (b - x) + x + 0.00001);

    return ((1 - b) * (x - 1)) / (1 - x - g * (b - x) + 0.00001) + 1;
  }

  static map(n, b1, e1, s2, e2) {
    let v = ((n - b1) / (e1 - b1)) * (e2 - s2) + s2;

    if (s2 < e2) return Util.constrain(v, s2, e2);
    return Util.constrain(v, e2, s2);
  }

  static constrain(n, l, h) {
    return Math.max(Math.min(n, h), l);
  }

  //https://stackoverflow.com/questions/60921718/save-generated-svg-with-svg-js-as-svg-file
  static downloadSVG(el, fileName) {
    let elem = document.querySelector(el);
    let elemStr = new XMLSerializer().serializeToString(elem);
    let blob = new Blob([elemStr], { type: "image/svg+xml;charset=utf-8" });
    let domurl = self.URL || self.webkitURL || self;
    let a = document.createElement("a");

    a.download = fileName;
    a.href = domurl.createObjectURL(blob);
    a.dataset.downloadurl = [
      "image/svg+xml;charset=utf-8",
      a.download,
      a.href,
    ].join(":");
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
    }, 1500);
  }

  //https://stackoverflow.com/questions/37235594/download-svg-as-a-png-image
  static downloadPNG(el, fileName) {
    let elem = document.querySelector(el);
    let elemStr = new XMLSerializer().serializeToString(elem);
    let canvas = document.createElement("canvas");

    canvas.setAttribute("width", elem.getAttribute("width"));
    canvas.setAttribute("height", elem.getAttribute("height"));

    let ctx = canvas.getContext("2d");
    let img = new Image();
    let blob = new Blob([elemStr], { type: "image/svg+xml;charset=utf-8" });
    let domurl = self.URL || self.webkitURL || self;
    let url = domurl.createObjectURL(blob);

    img.onload = function () {
      ctx.drawImage(img, 0, 0);
      let imgURL = canvas.toDataURL("image/png");
      domurl.revokeObjectURL(imgURL);
      let a = document.createElement("a");
      a.download = fileName;
      a.href = imgURL;
      a.dataset.downloadurl = ["image/png", a.download, a.href].join(":");
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    };

    img.src = url;
  }

  static radians(degrees) {
    return (degrees * Math.PI) / 180;
  }

  static degrees(radians) {
    return (radians * 180) / Math.PI;
  }

  static getPoint(origin, length, heading) {
    return {
      x: origin.x + length * Math.cos(heading),
      y: origin.y + length * Math.sin(heading),
    };
  }

  static angle(a, b) {
    return Math.atan2(b.y - a.y, b.x - a.x);
  }

  static spiral(origin, leftcurling, turns, xFactor, yFactor, z) {
    let l = [];
    let f1 = null;
    let f2 = null;

    if (leftcurling) {
      f1 = Math.cos;
      f2 = Math.sin;
    } else {
      f1 = Math.sin;
      f2 = Math.cos;
    }

    for (let i = 0; i <= turns * 360; i += Util.map(z, 0, 255, 2, 8)) {
      l.push({
        x: origin.x - xFactor * i * f1(Util.radians(i)),
        y: origin.y - yFactor * i * f2(Util.radians(i)),
      });
    }

    return l;
  }
}

class Body {
  constructor(origin, size, cx) {
    this.origin = origin;
    this.size = size;
    this.headTilt = rnd.range(-10, 10);
    this.neckTiltX = 0;
    this.build = Util.radians(rnd.range(12, 38)); //lower number is stockier

    if (this.headTilt < 0) this.neckTiltX = 0.06;
    else if (this.headTilt > 0) this.neckTiltX = -0.06;

    this.sway = rnd.range(-4, 4);
    this.swayRnd = rnd.range(2, 4);
    let shoulder1 = rnd.range(18, 35);
    let shoulder2 = rnd.range(10, Math.max(15, 50 - shoulder1));

    if (rnd.rbit()) {
      let tmp = shoulder1;
      shoulder1 = shoulder2;
      shoulder2 = tmp;
    }

    let abL = rnd.range(17, 23);
    let abR = -rnd.range(17, 23);
    let adj = rnd.range(0.3, 0.6);
    abL += (this.headTilt + this.sway) * adj;
    abR += (this.headTilt + this.sway) * adj;

    this.cx = cx;

    this.layout = [
      //head - distances are relative to head size
      {
        id: "head",
        parent: null,
        start: { x: 0, y: 0 },
        finish: { x: 0, y: 1 },
        poly: null,
        distance: null,
        bearing: 90 - this.headTilt,
        x: null,
        y: null,
        ratio: 0.4,
      },
      {
        id: "neck",
        parent: "head",
        distance: 0.6,
        bearing: this.headTilt * 0.2,
        x: this.neckTiltX,
        y: -0.3,
        ratio: 0.24,
      },

      //upperbody
      {
        id: "neckBase",
        parent: "head",
        distance: 1.1,
        bearing: this.headTilt + this.sway,
        x: 0,
        y: 0.08,
        ratio: 0.46,
      },
      {
        id: "pecL",
        parent: "neckBase",
        distance: 0.72,
        bearing: 147 + rnd.range(-3, 3),
        ratio: 0.25,
        offset: 0.12,
      },
      {
        id: "pecR",
        parent: "neckBase",
        distance: 0.72,
        bearing: -147 + rnd.range(-3, 3),
        ratio: 0.25,
        offset: 0.12,
      },
      {
        id: "trapL",
        parent: "neckBase",
        fromStart: true,
        distance: 0.43,
        bearing: rnd.range(74, 88),
        ratio: 0.35,
        offset: 0.11,
        y: -0.025,
      },
      {
        id: "trapR",
        parent: "neckBase",
        fromStart: true,
        distance: 0.43,
        bearing: -rnd.range(74, 88),
        ratio: 0.35,
        offset: 0.11,
        y: -0.025,
      },

      //torso
      {
        id: "sideAb1L",
        parent: "pecL",
        distance: 0.7,
        fromStart: true,
        bearing: -96 - 53 + rnd.range(-2, 2),
        ratio: 0.17,
        offset: 0.62,
      },
      {
        id: "sideAb1R",
        parent: "pecR",
        distance: 0.7,
        fromStart: true,
        bearing: 96 + 53 + rnd.range(-2, 2),
        ratio: 0.17,
        offset: 0.62,
      },
      {
        id: "sideAb2L",
        parent: "neckBase",
        distance: 1.3,
        bearing: abL,
        ratio: 0.3,
        offset: 0.0,
      },
      {
        id: "sideAb2R",
        parent: "neckBase",
        distance: 1.3,
        bearing: abR,
        ratio: 0.3,
        offset: 0.0,
      },
      {
        id: "inner",
        parent: "neckBase",
        distance: 1.8,
        bearing: 0,
        ratio: 0.22,
        offset: 0.45,
      },
      {
        id: "waist",
        parent: "inner",
        distance: 1.6,
        bearing: (abL + abR) * 0.5,
        ratio: 0.33,
        offset: 0.55,
      },
      {
        id: "fix",
        parent: "waist",
        distance: 1,
        bearing: (abL + abR) * 0.5,
        ratio: 0.6,
        offset: 0.2,
      },

      //arms
      {
        id: "shoulderL",
        parent: "trapL",
        distance: 0.73,
        bearing: -90 + shoulder1,
        ratio: 0.18,
        offset: 0.05,
        y: -0.15,
        x: 0.05,
      },
      {
        id: "shoulderR",
        parent: "trapR",
        distance: 0.73,
        bearing: 90 - shoulder2,
        ratio: 0.18,
        offset: 0.05,
        y: -0.15,
        x: -0.05,
      },
      {
        id: "bicepL",
        parent: "shoulderL",
        distance: 0.7,
        bearing: rnd.range(12, -12),
        ratio: 0.15,
        offset: 0.4,
      },
      {
        id: "bicepR",
        parent: "shoulderR",
        distance: 0.7,
        bearing: rnd.range(12, -12),
        ratio: 0.15,
        offset: 0.2,
      },
      {
        id: "foreArmL",
        parent: "bicepL",
        distance: 0.73,
        bearing: rnd.range(16, -16),
        ratio: 0.13,
        offset: 0.2,
      },
      {
        id: "foreArmR",
        parent: "bicepR",
        distance: 0.73,
        bearing: -rnd.range(16, -16),
        ratio: 0.13,
        offset: 0.4,
      },
      {
        id: "handL",
        parent: "foreArmL",
        distance: 0.5,
        bearing: -rnd.range(2, 13),
        ratio: 0.13,
        offset: 0.35,
      },
      {
        id: "handR",
        parent: "foreArmR",
        distance: 0.5,
        bearing: rnd.range(2, 13),
        ratio: 0.13,
        offset: 0.35,
      },
      {
        id: "fingersL",
        parent: "handL",
        distance: 0.3,
        bearing: -rnd.range(2, 13),
        ratio: 0.12,
        offset: 0.35,
      },
      {
        id: "fingersR",
        parent: "handR",
        distance: 0.3,
        bearing: rnd.range(2, 13),
        ratio: 0.12,
        offset: 0.35,
      },
      {
        id: "spacerL",
        parent: "shoulderL",
        distance: 0.5,
        bearing: -90,
        x: 0,
        y: 0.17,
        ratio: 0.4,
        offset: 0.9,
      },
      {
        id: "spacer2",
        parent: "shoulderR",
        distance: 0.5,
        bearing: 90,
        x: 0,
        y: 0.17,
        ratio: 0.4,
        offset: 0.9,
      },

      //legs
      {
        id: "thighL",
        parent: "sideAb2L",
        distance: 1.4,
        bearing: -rnd.range(29, 36),
        ratio: 0.28,
        offset: 0.2,
        x: -0.05,
        y: -0.1,
      },
      {
        id: "thighR",
        parent: "sideAb2R",
        distance: 1.4,
        bearing: rnd.range(29, 36),
        ratio: 0.28,
        offset: 0.2,
        x: 0.05,
        y: -0.1,
      },
    ];
  }

  createBody() {
    this.cx.filter = `blur(4px)`;
    for (let i = 0; i < this.layout.length; i++)
      this.createBodyPart(this.layout[i]);

    this.cx.filter = `blur()`;
  }

  createBodyPart(o) {
    let p = this.getObject(o.parent);

    if (p == null) {
      //head tilt - using the bearing, calculate finish point
      let angle = Util.radians(o.bearing);
      o.finish = {
        x: o.start.x + Math.cos(angle),
        y: o.start.y + Math.sin(angle) * rnd.range(0.66, 0.73),
      };
    } else {
      //angle needs to take into account parent bearing
      let angle_orig = Util.angle(p.start, p.finish);
      let angle = Util.radians(o.bearing) + angle_orig;
      let xAdj = 0;
      let yAdj = 0;
      let l = Util.distance(p.start, p.finish);

      if (o.x != undefined) xAdj = l * o.x;

      if (o.y != undefined) yAdj = l * o.y;

      //work out start point - is this ellipse starting from the beginning or end of its parent
      if (o.fromStart) {
        if (o.offset == undefined)
          o.start = { x: p.start.x + o.x, y: p.start.y + o.y };
        else {
          o.start = Util.getPoint(p.start, o.offset * l, angle_orig);
          o.start.x += xAdj;
          o.start.y += yAdj;
        }
      } else {
        if (o.offset == undefined)
          o.start = { x: p.finish.x + o.x, y: p.finish.y + o.y };
        else {
          o.start = Util.getPoint(
            p.finish,
            o.offset * l,
            angle_orig - Util.DEGS_180,
          );
          o.start.x += xAdj;
          o.start.y += yAdj;
        }
      }

      //work out finish point
      o.finish = {
        x: Math.cos(angle) * o.distance + o.start.x,
        y: Math.sin(angle) * o.distance + o.start.y,
      };
    }

    this.createSausage(o.start, o.finish, o.ratio, this.build);
  }

  getObject(id) {
    for (let i = 0; i < this.layout.length; i++) {
      if (this.layout[i].id == id) return this.layout[i];
    }

    return null;
  }

  createSausage(start, finish, ratio, offset) {
    if (start == null || finish == null) return null;

    if (ratio == undefined) ratio = 0.4;

    let s = {
      x: start.x * this.size + this.origin.x,
      y: start.y * this.size + this.origin.y,
    };
    let f = {
      x: finish.x * this.size + this.origin.x,
      y: finish.y * this.size + this.origin.y,
    };
    let thick =
      ratio * Math.sqrt(Math.pow(f.y - s.y, 2) + Math.pow(f.x - s.x, 2));
    let ang = Util.angle(s, f);

    this.cx.beginPath();
    this.cx.lineWidth = 5;
    this.cx.fillStyle = this.cx.strokeStyle = `rgb(20, 20, 20)`;
    this.cx.moveTo(s.x, s.y);
    this.cx.bezierCurveTo(
      Math.cos(ang - Util.DEGS_90 - offset) * thick + s.x,
      Math.sin(ang - Util.DEGS_90 - offset) * thick + s.y,
      Math.cos(ang - Util.DEGS_90 + offset) * thick + f.x,
      Math.sin(ang - Util.DEGS_90 + offset) * thick + f.y,
      f.x,
      f.y,
    );
    this.cx.bezierCurveTo(
      Math.cos(ang + Util.DEGS_90 - offset) * thick + f.x,
      Math.sin(ang + Util.DEGS_90 - offset) * thick + f.y,
      Math.cos(ang + Util.DEGS_90 + offset) * thick + s.x,
      Math.sin(ang + Util.DEGS_90 + offset) * thick + s.y,
      s.x,
      s.y,
    );
    this.cx.stroke();
    this.cx.fill();
  }
}

const FUNC_NAME = 0;
const FUNC_RARITY = 1;
const FUNC_DESC = 2;
const LINE_HEAD = 0;
const LINE_TAIL = 1;
const LINE_ID = 2;
const LINE_USED = 3;
const RESULT_ID = 0;
const RESULT_FOUND_HEAD = 1;
const RESULT_DIST = 2;
const WIDTH = 2100;
const HEIGHT = 2970;
const WC = WIDTH * 0.5;
const HC = HEIGHT * 0.5;
const map = Util.map;
const rnd = Fdrandom.pot($fx.rand());

let _n3d = createNoise3D(rnd.next);
let _qry = getQueryParams();

const _cv = document.getElementById("cv");
_cv.width = WC;
_cv.height = HC;

const _ctx = _cv.getContext("2d");
_ctx.fillStyle = "white";
_ctx.fillRect(0, 0, WC, HC);

let _cvData = null;
let _func = [
  [
    function (r) {
      return Math.tan(r - Math.sin(r));
    },
    function (r) {
      return (
        ((Math.exp(Math.cos(r)) + 1) / (Math.exp(Math.tan(r * 28)) + 1)) * 10
      );
    },
    function (r) {
      return Math.tan(r - Math.exp(r, 2)) * 0.4;
    },
    function (r) {
      return Math.tan(r * (1 - Math.exp(Math.cos(1 / r)))) * 0.6;
    },
    function (r) {
      return Math.abs(Math.tan(r - Math.sinh(-r / Math.sinh(r))) * 2);
    },
    function (r) {
      if (r < 2)
        return Math.sinh(Math.atanh(r - Math.sinh(-r + Math.sinh(r))) * 0.3);
      return Math.tan(r - Math.sin(r)) * 0.3;
    },
    function (r) {
      return (
        Math.abs(
          Math.tan(r * r * 0.5 * Math.cosh(r / Math.sinh(r)) * Math.cos(r)),
        ) * 5
      );
    },
  ],
  [15, 15, 15, 15, 15, 15, 10],
  ["0 strand", "1 cell", "2 ripple", "3 stripe", "4 ridge", "5 dust", "6 dune"],
];

let _gridFuncs = [
  [
    getGridSquare,
    getGridRings,
    getGridPhyllotaxis,
    getGridSpiral,
    getGridHexagons,
  ],
  [35, 15, 10, 15, 25],
  ["grid", "rings", "phyllotaxis", "spirals", "polygons"],
];
let _gridFuncs2 = [
  [
    getGridSquare,
    getGridRings,
    getGridPhyllotaxis,
    getGridPolar,
    getGridSpiral,
    getGridHexagons,
  ],
  [20, 15, 10, 15, 15, 25],
  ["grid", "rings", "phyllotaxis", "polar", "spirals", "polygons"],
];
let _chosenGridFunc = Util.rare(_gridFuncs[1], rnd);
let _chosenGridFunc2 = Util.rare(_gridFuncs2[1], rnd);
let _nFactor = rnd.range(0.0001, 0.0005);
let _nOffset = [
  rnd.irange(-10_000, 10_000),
  rnd.irange(-10_000, 10_000),
  rnd.irange(-10_000, 10_000),
];
let _style = getStyle();
let _xGap = 100;
let _yGap = 100;
getXYGaps(50, 80);
let _doShift = rnd.rbit();
let _shiftmod = rnd.irange(3, 7);
let _shift = rnd.gteat(-20, 20);
let _pathDist = Math.min(_xGap, _yGap) * rnd.range(0.6, 3);
let _pointInverse = rnd.rbit();
let _pointEase = rnd.rbit();
let _shiftFrom = rnd.range(40, 250);
let _shiftTo = rnd.range(40, 250);
let _centre = {
  x: rnd.range(WIDTH * 0.33, WIDTH * 0.66),
  y: rnd.range(HEIGHT * 0.33, HEIGHT * 0.66),
};
let _centre2 = {
  x: rnd.range(WIDTH * 0.1, WIDTH * 0.9),
  y: rnd.range(HEIGHT * 0.1, HEIGHT * 0.9),
};
let _s1 = rnd.range(-3, 3);
let _s2 = rnd.range(-3, 3);
let _s3 = rnd.range(-3, 3);
let _s4 = rnd.range(-3, 3);
let _jitterLevel = rnd.range(0.2, 0.8);
let _jitterAbove = rnd.rbit();
let _jitterX = rnd.gteat(0, 8);
let _jitterY = rnd.gteat(0, 8);
let _noiseGridX = rnd.range(40, 800);
let _noiseGridY = rnd.range(40, 800);
let _noiseApply = rnd.next() < 0.4;
let _noiseGridXScale = rnd.range(0.5, 1.5);
let _noiseGridYScale = rnd.range(0.5, 1.5);
let _ringGridMode1 = rnd.rbit();
let _multiGrid = rnd.next() < 0.66;
let _multiGridMix = rnd.range(0.3, 0.7);
let _blurLevel = rnd.irange(2, 4);
let _spiral = rnd.range(0.18, 0.12);
let _spiral2 = _spiral * rnd.range(0.9, 1.3);
let _spiralLeft = rnd.rbit();
let _ringRadius = rnd.range(25, 60);
let _gridPolarB = rnd.range(-4.3, -4.5);
let _fgMode = rnd.irange(0, 2);
let _sides = rnd.irange(4, 7);

let _themes = [
  {
    name: "heavens",
    layerStart: 0,
    layerEnd: 255,
    layerInterval: 8,
    blur: true,
    background: "#000000",
    funcR: function (s) {
      return ~~map(s, 0, 255, 120, 255);
    },
    funcG: function (s) {
      return ~~map(s, 0, 255, 120, 255);
    },
    funcB: function (s) {
      return ~~map(s, 0, 255, 120, 255);
    },
    opacity: function (s) {
      return ~~(100 * map(s, 0, 255, 0.4, 0.6)) / 100;
    },
    width: function (s) {
      return ~~(100 * map(s, 0, 255, 0.3, 0.7)) / 100;
    },
  },
  {
    name: "regular",
    layerStart: 0,
    layerEnd: 255,
    layerInterval: 6,
    blur: true,
    background: "#FFFFFF",
    funcR: function (s) {
      return 0;
    },
    funcG: function (s) {
      return 0;
    },
    funcB: function (s) {
      return 0;
    },
    opacity: function (s) {
      return 0.7;
    },
    width: function (s) {
      return ~~(100 * map(s, 0, 255, 0.3, 0.5)) / 100;
    },
  },
  {
    name: "heavy",
    layerStart: 0,
    layerEnd: 255,
    layerInterval: 8,
    blur: true,
    background: "#FFFFFF",
    funcR: function (s) {
      return ~~map(s, 0, 255, 80, 0);
    },
    funcG: function (s) {
      return ~~map(s, 0, 255, 80, 0);
    },
    funcB: function (s) {
      return ~~map(s, 0, 255, 80, 0);
    },
    opacity: function (s) {
      return 0.8;
    },
    width: function (s) {
      return 0.8;
    },
  },
  {
    name: "light",
    layerStart: 0,
    layerEnd: 255,
    layerInterval: 3,
    blur: true,
    background: "#FFFFFF",
    funcR: function (s) {
      return ~~map(s, 0, 255, 40, 0);
    },
    funcG: function (s) {
      return ~~map(s, 0, 255, 40, 0);
    },
    funcB: function (s) {
      return ~~map(s, 0, 255, 40, 0);
    },
    opacity: function (s) {
      return 0.8;
    },
    width: function (s) {
      return 0.16;
    },
  },
  {
    name: "plot",
    layerStart: 0,
    layerEnd: 255,
    layerInterval: 8,
    blur: false,
    background: "#FFFFFF",
    funcR: function (s) {
      return 0;
    },
    funcG: function (s) {
      return 0;
    },
    funcB: function (s) {
      return 0;
    },
    opacity: function (s) {
      return 1;
    },
    width: function (s) {
      return 0.6;
    },
  },
];

let _theme = _themes[rnd.irange(0, _themes.length - 2)]; //plot is the last one, we never use that one for minting

if (_qry.theme >= 0) _theme = _themes[_qry.theme];

if (_qry.removeblur) _theme.blur = false;

if (_qry.interval > 0) _theme.layerInterval = _qry.interval;

if (_chosenGridFunc == 0) {
  _noiseApply = true;
  _noiseGridX = rnd.range(200, 1000);
} else if (_chosenGridFunc == 2) {
} else {
  _xGap = 100;
  _yGap = 100;
  getXYGaps(80, 100);
}

if (rnd.rbit()) _shiftFrom *= -1;
if (rnd.rbit()) _shiftTo *= -1;

function getQueryParams() {
  let p = new URLSearchParams(window.location.search);
  return {
    fullsize: p.get("fullsize") == "true",
    savePNG: p.get("png") == "true",
    saveSVG: p.get("svg") == "true",
    minLen: toInt(p.get("minlen"), 0),
    maxLen: toInt(p.get("maxlen"), 1e8),
    theme: toInt(p.get("theme"), -1),
    interval: toInt(p.get("interval"), 0),
    removeblur: p.get("removeblur") == "true",
  };
}

function toInt(s, defaultVal) {
  let r = null;
  if (!/^\+?\d+$/.test(s)) r = defaultVal;
  else r = parseInt(s);

  return r;
}

function getStyle() {
  let style = {
    xFunc: 0,
    yFunc: 0,
    xAltFunc: 0,
    yAltFunc: 0,
    x1: 0,
    y1: 0,
    x2: 0,
    y2: 0,
  };

  while (style.xFunc == style.xAltFunc || style.yFunc == style.yAltFunc) {
    style = {
      xFunc: Util.rare(_func[FUNC_RARITY], rnd),
      yFunc: Util.rare(_func[FUNC_RARITY], rnd),
      xAltFunc: Util.rare(_func[FUNC_RARITY], rnd),
      yAltFunc: Util.rare(_func[FUNC_RARITY], rnd),
      x1: rnd.range(0.5, 0.1),
      y1: rnd.range(0.5, 0.1),
      x2: rnd.range(0.5, 0.1),
      y2: rnd.range(0.5, 0.1),
    };
  }

  return style;
}

function getXYGaps(max, lim) {
  while (_xGap > max && _yGap > max) {
    _xGap = rnd.irange(30, lim);
    _yGap = rnd.irange(30, lim);
  }
}

function getPoint(x, y, z) {
  x = ~~(x / 2);
  y = ~~(y / 2);

  if (x < 0 || x > WC) return 0;

  if (y < 0 || y > HC) return 0;

  let v = _cvData.data[4 * (_cvData.width * y + x)] / 256;

  if (_pointInverse) return _pointEase ? 1 - Util.ease(0.3, 0.1, v) : 1 - v;

  return _pointEase ? Util.ease(0.3, 0.1, v) : v;
}

function run() {
  $fx.features({
    theme: _theme.name,
    "grid style 1": _gridFuncs[2][_chosenGridFunc],
    "grid style 2": _multiGrid ? _gridFuncs2[2][_chosenGridFunc2] : "none",
    arrangement:
      _fgMode == 0
        ? "background+foreground"
        : _fgMode == 1
          ? "mostly foreground"
          : "foreground only",
  });
  console.log($fx.getFeatures());

  let body = new Body(
    {
      x: rnd.range(0.4, 0.6) * WC,
      y: rnd.range(0.12, 0.2) * HC,
    },
    rnd.range(300, 500),
    _ctx,
  );
  body.createBody();
  _cvData = _ctx.getImageData(0, 0, WC, HC);

  let layers = [];
  let pathMin = _pathDist * 1.3;
  let pathMax = _pathDist * 0.9;
  let func2 = _gridFuncs2[0][_chosenGridFunc2];

  for (
    let z = _theme.layerStart;
    z <= _theme.layerEnd;
    z += _theme.layerInterval
  ) {
    let result = runLayer(
      z,
      _gridFuncs[0][_chosenGridFunc],
      func2,
      _centre,
      _centre2,
    );

    if (result.lines.length) {
      let points = [];
      for (let i = 0; i < result.lines.length; i++)
        points.push(result.lines[i][0], result.lines[i][1]);

      let kdPoints = new KDBush(points.length);
      for (const [x, y] of points) kdPoints.add(x, y);
      kdPoints.finish();

      let layer = [];
      let direction = LINE_TAIL; //default direction
      result.lines[0][LINE_USED] = true; //start off from the first line in our array
      let slen = 0;

      //algo inspired by vpype linemerge routine : https://github.com/abey79/vpype/blob/master/vpype/model.py
      while (result.tempLines.length > 0) {
        let finish = false;
        let segment = [];
        let line = result.tempLines.shift();

        //beginning of line segment
        if (direction == LINE_TAIL) {
          segment.push(line[LINE_HEAD]);
          segment.push(line[LINE_TAIL]);
        } else {
          segment.push(line[LINE_TAIL]);
          segment.push(line[LINE_HEAD]);
        }
        while (!finish) {
          //find the nearest line to our our line (search from head or tail point of our line, depending)
          let search = getNearestLine(
            kdPoints,
            result.lines,
            line[direction],
            map(z, 0, 255, pathMin, pathMax),
          );

          if (search == null)
            //give up - end this line and go for the next one
            finish = true;
          else {
            //mark the search result as used
            result.lines[search[RESULT_ID]][LINE_USED] = true;

            //our search linked to a head, keep direction moving toward its tail next time
            if (search[RESULT_FOUND_HEAD]) {
              //append head point, tail point to segment
              segment.push(result.lines[search[RESULT_ID]][LINE_HEAD]);
              segment.push(result.lines[search[RESULT_ID]][LINE_TAIL]);
              direction = LINE_TAIL;
              //opposite
            } else {
              //append tail point head point to segment
              segment.push(result.lines[search[RESULT_ID]][LINE_TAIL]);
              segment.push(result.lines[search[RESULT_ID]][LINE_HEAD]);
              direction = LINE_HEAD;
            }

            //make the current line the one we found
            for (let j = 0; j < result.tempLines.length; j++) {
              if (result.tempLines[j][LINE_ID] == search[RESULT_ID]) {
                line = result.tempLines.splice(j, 1)[0];
                break;
              }
            }
          }
        }

        slen = segmentDist(segment);
        if (slen > _qry.minLen && slen < _qry.maxLen) layer.push(segment);
      }

      if (layer.length) {
        layers.push([layer, z]);
        layer = [];
      }
    }
  }

  createSVG(layers);
  layers = [];

  if (_qry.saveSVG) Util.downloadSVG("svg", $fx.hash + ".svg");
  else if (_qry.savePNG) Util.downloadPNG("svg", $fx.hash + ".png");

  console.log(`next: ${rnd.next()}`);
}

function segmentDist(segment) {
  if (segment.length) {
    let dist = 0;
    let s = { x: segment[0][0], y: segment[0][1] };
    for (let i = 1; i < segment.length; i++) {
      let f = { x: segment[i][0], y: segment[i][1] };
      dist += Util.distance(s, f);
      s.x = f.x;
      s.y = f.y;
    }
    return dist;
  }

  return 0;
}

function runLayer(z, gridFunc, gridFunc2, c1, c2) {
  let point, shift, p, r, o, l1, l2;
  let id = 0;
  let lines = [];
  let tempLines = [];
  let grid = gridFunc(z, c1);

  if (_multiGrid && rnd.next() < _multiGridMix)
    grid = grid.concat(gridFunc2(z, c2));

  for (let g = 0; g < grid.length; g++) {
    point = getPoint(grid[g].x, grid[g].y, z);

    switch (_fgMode) {
      case 0:
        break;
      case 1:
        if (
          rnd.next() < map(z, 0, 255, 0.4, 1) &&
          ((point < 0.25 && _pointInverse) || (point > 0.25 && !_pointInverse))
        )
          continue;
        break;
      case 2:
        if ((point < 0.25 && _pointInverse) || (point > 0.25 && !_pointInverse))
          continue;
        break;
    }

    shift = point * map(z, 0, 255, _shiftFrom, _shiftTo);
    let f_x = _style.xFunc;
    let f_y = _style.yFunc;

    if ((point > 0.6 && !_pointInverse) || (point < 0.6 && _pointInverse)) {
      f_x = _style.xAltFunc;
      f_y = _style.yAltFunc;
      p = {
        x: grid[g].x + Math.cos(map(z, 0, 255, _s3, _s2)) * shift,
        y: grid[g].y + Math.sin(map(z, 0, 255, _s4, _s1)) * shift,
      };
      r = map(
        _n3d(
          (p.x + _nOffset[0]) * _nFactor,
          (p.y + _nOffset[1]) * _nFactor,
          _nOffset[2] - z / 2000,
        ),
        -1,
        1,
        0,
        Util.TWO_PI,
      );
    } else {
      p = {
        x: grid[g].x + Math.cos(map(z, 0, 255, _s1, _s2)) * shift,
        y: grid[g].y + Math.sin(map(z, 0, 255, _s3, _s4)) * shift,
      };
      r = map(
        _n3d(
          (p.x + _nOffset[0]) * _nFactor,
          (p.y + _nOffset[1]) * _nFactor,
          _nOffset[2] + z / 2000,
        ),
        -1,
        1,
        0,
        Util.TWO_PI,
      );
    }

    o = {
      x: _func[FUNC_NAME][f_x](r),
      y: _func[FUNC_NAME][f_y](r),
    };

    l1 = {
      x: o.x * _style.x1 + p.x,
      y: o.y * _style.y1 + p.y,
    };

    if (_jitterAbove) {
      if (point > _jitterLevel) {
        p.x += Math.cos(map(point, 0, 1, _s2, _s4)) * _jitterX;
        p.y += Math.sin(map(point, 0, 1, _s1, _s3)) * _jitterY;
      }
    } else {
      if (point < _jitterLevel) {
        p.x += Math.cos(map(point, 0, 1, _s2, _s4)) * _jitterX;
        p.y += Math.sin(map(point, 0, 1, _s1, _s3)) * _jitterY;
      }
    }

    l2 = {
      x: o.x * _style.x2 + p.x,
      y: o.y * _style.y2 + p.y,
    };

    if (Util.distance(l1, l2) < map(z, 0, 255, 100, 50)) {
      let b = rnd.gteat(20, 120);

      if ((point > 0.9 && !_pointInverse) || (point < 0.1 && _pointInverse))
        b += 60;

      if (
        l1.x > b &&
        l1.y > b &&
        l1.y < HEIGHT - b &&
        l1.x < WIDTH - b &&
        l2.x > b &&
        l2.y > b &&
        l2.y < HEIGHT - b &&
        l2.x < WIDTH - b
      ) {
        lines.push([[l1.x, l1.y], [l2.x, l2.y], id, false]);
        tempLines.push([[l1.x, l1.y], [l2.x, l2.y], id]);
        id++;
      }
    }
  }

  return {
    lines,
    tempLines,
    found: id,
  };
}

function getGridSquare(z, centre) {
  let points = [];
  let counter = 0;

  for (let y = 0; y < HEIGHT; y += _yGap) {
    counter++;
    let start = _doShift ? (counter % _shiftmod == 0 ? _shift : 0) : 0;

    for (let x = 0 - start; x < WIDTH; x += _xGap)
      points.push(applyNoise({ x, y }, z));
  }

  return points;
}

function getGridPolar(z, centre) {
  let points = [];
  let a = -0.1 + map(z, 0, 255, -0.4, 1.4);
  let b = _gridPolarB;
  let c = -0.5;
  let m = Math.max(WIDTH, HEIGHT) * 1.5;

  for (let theta = -4 * Math.PI; theta <= 4 * Math.PI; theta += 0.008) {
    let r = a * Math.tan(b * theta) + c;
    let x = map(Math.cos(theta) * r, -4, 4, -m, m) + centre.x;
    let y = map(Math.sin(theta) * r, -4, 4, -m, m) + centre.y;

    if (Util.distance(centre, { x, y }) > rnd.gteat(10, 400))
      points.push(applyNoise({ x, y }, z));
  }

  return points;
}

function getGridRings(z, centre) {
  let points = [];
  let s = rnd.next() * Util.TWO_PI;
  let e = s + Util.TWO_PI;

  for (let r = 80; r <= WIDTH; r += _ringRadius) {
    if (_ringGridMode1) {
      for (let c = s; c <= e; c += 0.07) {
        let x = Math.cos(c) * r + centre.x;
        let y = Math.sin(c) * r + centre.y;
        points.push(applyNoise({ x, y }, z));
      }
    } else {
      let lim = map(r, 160, WIDTH, 0.02, map(z, 0, 255, 0.03, 0.4));
      for (let c = s; c < e; c += lim) {
        let x = Math.cos(c) * r + centre.x;
        let y = Math.sin(c) * r + centre.y;
        points.push(applyNoise({ x, y }, z));
      }
    }
  }

  return points;
}

//https://eperezcosano.github.io/hex-grid/
function getGridHexagons(z, centre) {
  let points = [];
  let a = (2 * Math.PI) / _sides;
  let r = map(_pathDist, 20, 100, 25, 40);

  for (let y = r; y + r * Math.sin(a) < HEIGHT; y += r * Math.sin(a)) {
    for (
      let x = r, j = 0;
      x + r * (1 + Math.cos(a)) < WIDTH;
      x += r * (1 + Math.cos(a)), y += (-1) ** j++ * r * Math.sin(a)
    ) {
      points.push(applyNoise({ x, y }, z));
    }
  }

  return points;
}

//https://github.com/micycle1/PGS/blob/f65e231df4403bbfa819224e2a9c98fc19a20c0c/src/main/java/micycle/pgs/PGS_PointSet.java#L559
function getGridPhyllotaxis(z, centre) {
  let n = 8000;
  let radius = WIDTH;
  let GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
  let theta = 2 * Math.PI - GOLDEN_ANGLE;
  let points = [];
  let fillArea = radius * radius * Math.PI;
  let circleSpace = fillArea / n;
  let cumArea = 0;
  let level = map(z, 0, 255, 0, 1);
  let adj = Util.ease(0.45, 0.07, level);
  let readj = map(adj, 0, 1, 0.2, 2);

  for (let i = 1; i <= n; i++) {
    let angle = i * theta;
    cumArea += circleSpace;
    let spiralR = Math.sqrt(cumArea / Math.PI) * readj;
    let x = Math.cos(angle) * spiralR + centre.x;
    let y = Math.sin(angle) * spiralR + centre.y;

    if (i > rnd.irange(6, 14)) points.push(applyNoise({ x, y }, z));
  }

  return points;
}

function getGridSpiral(z) {
  let points = Util.spiral(_centre, _spiralLeft, 60, _spiral, _spiral2, z);

  for (let i = 0; i < points.length; i++) points[i] = applyNoise(points[i], z);

  return points;
}

function applyNoise(p, z) {
  if (!_noiseApply) return p;

  let nx = _n3d(
    (p.x - _nOffset[0]) * _nFactor * _noiseGridXScale,
    (p.y - _nOffset[1]) * _nFactor,
    0,
  );

  let ny = _n3d(
    (p.x - _nOffset[0]) * _nFactor,
    (p.y - _nOffset[1]) * _nFactor * _noiseGridYScale,
    2000,
  );

  let amtx = map(z, 0, 255, 0, _noiseGridX);
  let amty = map(z, 0, 255, 0, _noiseGridY);

  p.x += map(nx, -1, 1, -amtx, amtx);
  p.y += map(ny, -1, 1, -amty, amty);

  return p;
}

function getNearestLine(kdPoints, lines, searchPoint, threshold) {
  //radius search from point
  let resultPointIDs = kdPoints.within(
    searchPoint[0],
    searchPoint[1],
    threshold,
  );
  let lineIds = [];

  for (let i = 0; i < resultPointIDs.length; i++) {
    let id = resultPointIDs[i];

    //from result point, get corresponding line
    let lineID = ~~(id[0] * 0.5);

    //exclude lines we've already used
    if (!lines[lineID][LINE_USED])
      lineIds.push([
        lineID,
        id[0] % 2 == 0, //found head or tail
        id[1], //distance from searchpoint
      ]);
  }

  //sort by distance from searchpoint
  if (lineIds.length) {
    lineIds.sort(function (a, b) {
      return a[RESULT_DIST] - b[RESULT_DIST];
    });

    //closest one
    return lineIds[0];
  }

  return null;
}

function createSVG(layers) {
  let w = 0;
  let h = 0;
  let aspect = WIDTH / HEIGHT;

  if (_qry.fullsize || _qry.saveSVG || _qry.savePNG) {
    w = WIDTH;
    h = HEIGHT;
  } else if ($fx.isPreview) {
    let fit = Math.max(WIDTH, HEIGHT) / 2048;
    w = ~~(WIDTH / fit);
    h = ~~(HEIGHT / fit);
  } else {
    if (window.innerWidth / window.innerHeight < aspect) {
      w = window.innerWidth;
      h = window.innerWidth / aspect;
    } else {
      w = window.innerHeight * aspect;
      h = window.innerHeight;
    }
  }

  let output = `<svg xmlns="http://www.w3.org/2000/svg" version="1.1" width="${w}" height="${h}" viewBox="0 0 ${WIDTH} ${HEIGHT}" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape">\r\n`;
  for (let i = 0; i <= 20; i++)
    output += `<filter id="blur${i}"><feGaussianBlur stdDeviation="${map(i, 0, 20, 0, _blurLevel)}" /></filter>\r\n`;

  output += `<desc property="dc:creator">tenebris.via tz1hmjuGySQkbh5txGfc7RZJdgoKW7QRLDir</desc>\r\n`;
  output += `<style>.s{fill:${_theme.background};}</style>\r\n`;
  document.body.style.backgroundColor = _theme.background;

  for (let layer of layers) {
    let s = layer[1];
    let blurLevel = ~~map(s, 0, 255, 20, 0);
    let blur = _theme.blur ? `filter:url(#blur${blurLevel});` : "";
    output += `<style>.s${s}{stroke:rgb(${_theme.funcR(s)}, ${_theme.funcG(s)}, ${_theme.funcB(s)});stroke-opacity:${_theme.opacity(s)};fill:none;stroke-width:${_theme.width(s)}mm;${blur} }</style>\r\n`;
  }

  output += `<rect width="${WIDTH}" height="${HEIGHT}" class="s"></rect>\r\n`;

  for (let layer of layers) {
    let style = layer[1];
    output += `<g inkscape:groupmode="layer" id="layer${style}" inkscape:label="${style}-layer" class="s${style}">\r\n`;
    for (let segment of layer[0])
      output += `<polyline points="${segment.map((i) => Math.round(i[0] * 100) / 100 + "," + Math.round(i[1] * 100) / 100).join(" ")}" />\r\n`;

    output += `</g>\r\n`;
  }

  output += "</svg>";
  let s = document.createElement("div");
  s.innerHTML = output;
  document.body.append(s);
}

run();
$fx.preview();
document.title = "Finished";
