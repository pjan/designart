// Readable Trichro pass derived from trichro-original.js.
// This keeps the original behavior path but renames stable globals, helpers, and setup hooks for analysis.
// Math aliases and short-lived locals still mirror the extracted source where broader renaming would add risk.

// Inc a modified version of 2D Simplex Noise by Ian McEwan - MIT License: https://github.com/ashima/webgl-noise/blob/master/LICENSE
const { floor: e, ceil: t, sin: o, cos: r, pow: n, abs: i, min: l, max: a, round: s, sqrt: f, acos: c, log: u, random: d, PI: h } = Math;
var PaletteSuitability;
!function (e) {
    e[e.generative = 0] = "generative";
}(PaletteSuitability || (PaletteSuitability = {}));
let themeCalm = "Calm", themeAssertive = "Assertive", themeRich = "Rich", themeToasty = "Toasty", themeChilled = "Chilled", AUTHORED_PALETTES = [{
        name: "Chalks",
        theme: themeCalm,
        bg: ["#e9e1cc"],
        highlight: ["#e9e1cc"],
        lowlight: ["#070707"],
        line: ["#070707"],
        stroke: ["#e9e1cc"],
        base: ["#e9e1cc"],
        accent: ["#2e5c53", "#d69c88", "#f8b97c", "#e26b48", "#9fbfcb"]
    }, {
        name: "Morning Sun In A Dusty Room",
        theme: themeToasty,
        bg: ["#272125"],
        line: ["#0B090A"],
        stroke: ["#ece1cf"],
        highlight: ["#ece1cf"],
        lowlight: ["#0B090A"],
        base: ["#d1ada9"],
        accent: ["#272125", "#7f5076", "#de5c4b", "#e6922b", "#ece1cf", "#4f707f", "#ece1cf", "#ece1cf"]
    }, {
        name: "Jazz",
        suitability: PaletteSuitability.generative,
        theme: themeRich,
        stroke: ["#2F2A1E"],
        bg: ["#E9DCCE"],
        lowlight: ["#2F2A1E"],
        highlight: ["#E9DCCE"],
        base: ["#e9e1cc"],
        line: ["#070707"],
        accent: ["#dc5b3d", "#08739b", "#e69335", "#e08572"]
    }, {
        name: "Beach",
        bg: ["#DDC7B1"],
        theme: themeCalm,
        stroke: ["#F4E8DC"],
        line: ["#131F2A"],
        highlight: ["#ffffff"],
        lowlight: ["#05080B"],
        base: ["#ece1cf"],
        accent: ["#0f2f24", "#3c534b", "#45525c", "#b2780f", "#d6966a", "#a2b6ad"]
    }, {
        name: "Beige Box",
        theme: themeAssertive,
        bg: ["#1d1e20"],
        line: ["#1d1e20"],
        highlight: ["#ffffff"],
        lowlight: ["#05080B"],
        base: ["#e08f38"],
        stroke: ["#C96997"],
        accent: ["#7f716c", "#679e6b", "#6889ba", "#db6438", "#C96997", "#E7CB52"]
    }, {
        name: "Master",
        theme: themeRich,
        bg: ["#d7d2c9"],
        line: ["#25211d"],
        highlight: ["#ffffff"],
        lowlight: ["#05080B"],
        base: ["#98aea0"],
        stroke: ["#e8dddc"],
        accent: ["#b9792a", "#9fc6e1", "#7287a4", "#25574a", "#98aea0", "#e35a2e"]
    }, {
        name: "New York Autumn",
        theme: themeCalm,
        bg: ["#e4d7cb"],
        stroke: ["#EECD91"],
        line: ["#141517"],
        highlight: ["#ffffff"],
        lowlight: ["#000000"],
        base: ["#e6d4c7", "#ebe1d1"],
        accent: ["#3e5e57", "#bcb174", "#4b79a0", "#5f4c30", "#e0c0b0", "#e4af50", "#eecc61", "#b7555a", "#af474a"]
    }, {
        name: "The Coast",
        theme: themeCalm,
        bg: ["#CDC8C1"],
        stroke: ["#e4c98b"],
        line: ["#1D1C1C"],
        highlight: ["#ffffff"],
        lowlight: ["#000000"],
        base: ["#DFD8CD", "#B4B3B1"],
        accent: ["#244a41", "#739154", "#e4c98b", "#e2b8bb", "#d3eaf1", "#5c93c7", "#72a09f", "#af474a"]
    }, {
        name: "Aged",
        theme: themeToasty,
        bg: ["#eadcbb"],
        stroke: ["#F0EBE0"],
        line: ["#282625"],
        highlight: ["#F0EBE0"],
        lowlight: ["#000000"],
        base: ["#EBE5D6", "#eadcbb", "#DBCCA9", "#C0B291"],
        accent: ["#d97142", "#447d5b", "#AA3631", "#e3a841", "#d3b29f", "#32626f"]
    }, {
        name: "Ink & Colour",
        theme: themeAssertive,
        bg: ["#d0d3d7"],
        stroke: ["#F1F0EE"],
        line: ["#1b201d"],
        highlight: ["#F1F0EE"],
        lowlight: ["#000000"],
        base: ["#DFE0E2"],
        accent: ["#4e4374", "#e8abb5", "#33584b", "#d94c41", "#1e2b3b", "#b5843c", "#C4C9CF"]
    }, {
        name: "Oranges",
        theme: themeRich,
        bg: ["#f8ecd2"],
        stroke: ["#fefcf7"],
        base: ["#F3B0AF"],
        highlight: ["#F3B0AF"],
        lowlight: ["#050f0a"],
        line: ["#08170F"],
        accent: ["#1D4249", "#7b7432", "#E87737", "#E39226", "#F5EFE0"]
    }, {
        name: "Henri",
        theme: themeChilled,
        bg: ["#E7DECF"],
        stroke: ["#d78c7a"],
        line: ["#221f20"],
        highlight: ["#f4f3e7"],
        lowlight: ["#221f20"],
        base: ["#f1dfc6"],
        accent: ["#2a646f", "#1e4c4a", "#e9af5f", "#8cacb7", "#295d7c"]
    }, {
        name: "Rand-ey",
        theme: themeAssertive,
        bg: ["#d8d2c4"],
        line: ["#151418"],
        highlight: ["#ffffff"],
        lowlight: ["#14171e"],
        stroke: ["#e6e0d2"],
        base: ["#e9d9d2"],
        accent: ["#CB4343", "#2B5F8D", "#745892", "#F0990F", "#138161", "#686e6e"]
    }, {
        name: "Olivetti",
        theme: themeRich,
        bg: ["#1d1e20"],
        line: ["#1d1e20"],
        highlight: ["#f4f3e7"],
        lowlight: ["#231e1a"],
        stroke: ["#e08f38"],
        base: ["#726e6d", "#E2DDCD"],
        accent: ["#e08f38", "#679e6b", "#6889ba", "#db6438", "#C96997", "#e9c835"]
    }, {
        name: "Toddler",
        theme: themeRich,
        bg: ["#d5c4be"],
        line: ["#08170F"],
        highlight: ["#ede9e1"],
        lowlight: ["#08170F"],
        stroke: ["#08170F"],
        base: ["#9e9995", "#ede9e1"],
        accent: ["#1C3673", "#5F4E5A", "#CE393A", "#767650", "#F17941", "#E9AB25"]
    }];
const GENERATED_PALETTE_POOLS = [["#066278", "#e28a91", "#eac4c5", "#d94939", "#e9aa26", "#0b2732", "#065773", "#e7d4da"], ["#F4C1C4", "#2963A2", "#ECAA13", "#DB4D2C", "#088969"], ["#d14434", "#dd924c", "#d6a146", "#1a4249"], ["#F0EDE6", "#d8d2c4", "#22252A", "#2F3237", "#62646A"], ["#35695f"], ["#d9c8af"], ["#e4d4ca"], ["#894f65", "#677885", "#e7a33e"]];
// Original dual-stream PRNG seeded from the token hash.
class DualHashRandom {
    useA;
    prngA;
    prngB;
    hash;
    constructor(e) {
        this.useA = !1, this.hash = e;
        const t = globalThis.parseInt;
        let o = function (e) {
            let o = t(e.substr(0, 8), 16), r = t(e.substr(8, 8), 16), n = t(e.substr(16, 8), 16), i = t(e.substr(24, 8), 16);
            return function () {
                o |= 0, r |= 0, n |= 0, i |= 0;
                let e = (o + r | 0) + i | 0;
                return i = i + 1 | 0, o = r ^ r >>> 9, r = n + (n << 3) | 0, n = n << 21 | n >>> 11,
                    n = n + e | 0, (e >>> 0) / 4294967296;
            };
        };
        this.prngA = o(this.hash.substr(2, 32)), this.prngB = o(this.hash.substr(34, 32));
        for (let e = 0; e < 1e6; e += 2)
            this.prngA(), this.prngB();
    }
    dec() {
        return this.useA = !this.useA, this.useA ? this.prngA() : this.prngB();
    }
    num(e, t) {
        return e + (t - e) * this.dec();
    }
    int(t, o) {
        return e(this.num(t, o + 1));
    }
    bool(e = 50) {
        return this.dec() < e / 100;
    }
    choice(e) {
        return e[this.int(0, e.length - 1)];
    }
    easedDec(e) {
        return e(this.dec());
    }
    easedInt(t, o, r) {
        return e(this.easedNum(t, o, r));
    }
    easedNum(e, t, o) {
        return t + (o - t) * this.easedDec(e);
    }
    weightedChoice(...e) {
        let t = 0, o = [];
        for (t = 0; t < e.length; t++)
            o[t] = e[t][0] + (o[t - 1] || 0);
        const r = this.dec() * o[o.length - 1];
        for (t = 0; t < o.length && !(o[t] > r); t++)
            ;
        return e[t][1];
    }
}
let tokenHash, randomSource;
tokenHash = "undefined" != typeof tokenData ? "string" == typeof tokenData ? tokenData : tokenData.hash : function () {
    let t = new URLSearchParams(globalThis.location.search).get("hash");
    if (t)
        return t;
    let o = "0x";
    for (var r = 0; r < 64; r++)
        o += e(16 * d()).toString(16);
    return window.tokenData = {
        hash: o
    }, o;
}();
function ensureNestedPath(e, t, o) {
    return 1 === t.length ? (e[t[0]] || (e[t[0]] = o()), e) : (e[t[0]] || (e[t[0]] = []),
        ensureNestedPath(e[t[0]], t.slice(1), o));
}
function shuffleCopy(t) {
    const o = t.slice();
    for (let t = o.length - 1; t > 0; t--) {
        const r = e(randomSource.dec() * (t + 1));
        [o[t], o[r]] = [o[r], o[t]];
    }
    return o;
}
function rotateArray(e, t = "right") {
    const o = e.slice();
    if ("right" === t) {
        const e = o.pop();
        void 0 !== e && o.unshift(e);
    }
    else if ("left" === t) {
        const e = o.shift();
        void 0 !== e && o.push(e);
    }
    return o;
}
function rotateArrayMany(e, t, o = "right") {
    let r = e.slice();
    for (let e = 0; e < t; e++)
        r = rotateArray(r, o);
    return r;
}
const remapRange = (e, t, o, r, n) => ((e, t, o) => (t - e) * o + e)(r, n, ((e, t, o) => (o - e) / (t - e))(t, o, e)), snapToStep = (e, t) => s(e / t) * t;
function clamp(e, t, o) {
    return l(a(e, t), o);
}
const remapClamped = (e, t, o, r, n) => clamp(remapRange(e, t, o, r, n), r, n), identity = e => e, easeInOutSine = e => -(r(h * e) - 1) / 2, VALUE_NOISE_X_SHIFT_BITS = 4, VALUE_NOISE_X_STRIDE = 1 << VALUE_NOISE_X_SHIFT_BITS, VALUE_NOISE_Z_SHIFT_BITS = 8, VALUE_NOISE_Z_STRIDE = 1 << VALUE_NOISE_Z_SHIFT_BITS, VALUE_NOISE_TABLE_MASK = 8190;
let valueNoiseOctaves = 3, valueNoiseFalloff = .8;
const cosineSmooth = e => .5 * (1 - r(e * h));
let valueNoiseTable;
// Trichro's CPU-side value-noise sampler, used for packing, palette distribution, and warp maps.
function sampleValueNoise(sampleX, sampleY = 0, sampleZ = 0) {
    if (null == valueNoiseTable) {
        valueNoiseTable = new Array(VALUE_NOISE_TABLE_MASK + 1);
        for (let tableIndex = 0; tableIndex < VALUE_NOISE_TABLE_MASK + 1; tableIndex++)
            valueNoiseTable[tableIndex] = randomSource.dec();
    }
    sampleX < 0 && (sampleX = -sampleX), sampleY < 0 && (sampleY = -sampleY), sampleZ < 0 && (sampleZ = -sampleZ);
    let lowerFront, lowerBack, upperFront, upperBack, floorX = e(sampleX), floorY = e(sampleY), floorZ = e(sampleZ), fracX = sampleX - floorX, fracY = sampleY - floorY, fracZ = sampleZ - floorZ, total = 0, amplitude = .5;
    for (let octaveIndex = 0; octaveIndex < valueNoiseOctaves; octaveIndex++) {
        let tableOffset = floorX + (floorY << VALUE_NOISE_X_SHIFT_BITS) + (floorZ << VALUE_NOISE_Z_SHIFT_BITS);
        const blendX = cosineSmooth(fracX), blendY = cosineSmooth(fracY), blendZ = cosineSmooth(fracZ);
        lowerFront = valueNoiseTable[tableOffset & VALUE_NOISE_TABLE_MASK], lowerFront += blendX * (valueNoiseTable[tableOffset + 1 & VALUE_NOISE_TABLE_MASK] - lowerFront), upperFront = valueNoiseTable[tableOffset + VALUE_NOISE_X_STRIDE & VALUE_NOISE_TABLE_MASK],
            upperFront += blendX * (valueNoiseTable[tableOffset + VALUE_NOISE_X_STRIDE + 1 & VALUE_NOISE_TABLE_MASK] - upperFront), lowerFront += blendY * (upperFront - lowerFront), tableOffset += VALUE_NOISE_Z_STRIDE, lowerBack = valueNoiseTable[tableOffset & VALUE_NOISE_TABLE_MASK], lowerBack += blendX * (valueNoiseTable[tableOffset + 1 & VALUE_NOISE_TABLE_MASK] - lowerBack),
            upperBack = valueNoiseTable[tableOffset + VALUE_NOISE_X_STRIDE & VALUE_NOISE_TABLE_MASK], upperBack += blendX * (valueNoiseTable[tableOffset + VALUE_NOISE_X_STRIDE + 1 & VALUE_NOISE_TABLE_MASK] - upperBack), lowerBack += blendY * (upperBack - lowerBack), lowerFront += blendZ * (lowerBack - lowerFront),
            total += lowerFront * amplitude, amplitude *= valueNoiseFalloff, floorX <<= 1, fracX *= 2, floorY <<= 1, fracY *= 2, floorZ <<= 1, fracZ *= 2, fracX >= 1 && (floorX++,
            fracX--), fracY >= 1 && (floorY++, fracY--), fracZ >= 1 && (floorZ++, fracZ--);
    }
    return total;
}
function pointInPolygon(e, t) {
    let o = e[0], r = e[1], n = !1;
    for (let e = 0, i = t.length - 1; e < t.length; i = e++) {
        let l = t[e][0], a = t[e][1], s = t[i][0], f = t[i][1];
        a > r != f > r && o < (s - l) * (r - a) / (f - a) + l && (n = !n);
    }
    return n;
}
function polygonCentroid(e) {
    const t = e.reduce((e, t) => [e[0] + t[0], e[1] + t[1]], [0, 0]);
    return [t[0] / e.length, t[1] / e.length];
}
const vectorLength = e => f(e[0] * e[0] + e[1] * e[1]);
let polygonIdCounter = 0;
function allocatePolygonId() {
    return polygonIdCounter++;
}
var PolygonDetailMode;
!function (e) {
    e[e.none = 0] = "none", e[e.dots = 1] = "dots", e[e.lines = 2] = "lines", e[e.remove = 3] = "remove",
        e[e.null = 4] = "null";
}(PolygonDetailMode || (PolygonDetailMode = {}));
const extrusionFacesByDirection = {
    up: ["up", "upLeft", "upRight"],
    down: ["down", "downLeft", "downRight"],
    left: ["left", "upLeft", "downLeft"],
    right: ["right", "upRight", "downRight"],
    upLeft: ["up", "upLeft", "left"],
    upRight: ["up", "upRight", "right"],
    downLeft: ["down", "left", "downLeft"],
    downRight: ["down", "right", "downRight"]
}, ALL_DIRECTIONS = ["up", "down", "left", "right", "upLeft", "upRight", "downLeft", "downRight"], DIAGONAL_DIRECTIONS = ["downRight", "downLeft", "upLeft", "upRight"], gridCoordHash = (e, t) => 522133279 * e ^ t, directionVector = (e, t) => ({
    up: [0, -t],
    down: [0, t],
    left: [-t, 0],
    right: [t, 0],
    upLeft: [-t, -t],
    upRight: [t, -t],
    downLeft: [-t, t],
    downRight: [t, t]
}[e]), gridWidthToPx = e => e * cellWidthPx, gridHeightToPx = e => e * cellHeightPx, gridXToPx = e => gridWidthToPx(e) + gridMarginX, gridYToPx = e => gridHeightToPx(e) + gridMarginY, buildBackgroundPolygon = () => ({
    poly: [[0, 0], [gridWidthToPx(gridColumns), 0], [gridWidthToPx(gridColumns), gridHeightToPx(gridRows)], [0, gridHeightToPx(gridRows)]],
    id: allocatePolygonId(),
    label: "bg"
}), polygonTouchesBackgroundFrame = e => {
    let t = buildBackgroundPolygon().poly;
    for (let o of e)
        if (pointInPolygon(o, t))
            return !0;
    return !1;
}, buildSteppedShapeGroup = e => {
    let { gx: t = 0, gy: o = 0, gw: r = 1, gh: n = 1, extrusionDirection: i, stepDirection: l = "upLeft", extrusionLength: a = 1, stepCount: s = 3 } = e, f = {
        upLeft: ["upRight", "downLeft"],
        upRight: ["upLeft", "downRight"],
        downLeft: ["upLeft", "downRight"],
        downRight: ["upRight", "downLeft"]
    };
    f[l].includes(i) || (i = randomSource.choice(f[l]));
    const c = buildSteppedFrontFace([t, o], r, n, s, l);
    let u = [];
    a > 0 && (u = extrudePolygonFaces(c.poly, i, a));
    let d = [...u];
    return c.extrusionDirection = i, d.push(c), d;
}, buildBoxShapeGroup = e => {
    let { gx: t = 0, gy: o = 0, gw: r = 1, gh: n = 1, extrusionDirection: i = "downLeft", extrusionLength: l = 1 } = e;
    const a = buildBoxFrontFace(t, o, r, n, 0, 0);
    let s = [];
    return l > 0 && (s = extrudePolygonFaces(a.poly, i, l)), a.extrusionDirection = i, [...s, a];
}, buildCutCornerShapeGroup = e => {
    const { gx: t = 0, gy: o = 0, gw: r = 1, gh: n = 1, extrusionLength: i = 1, extrusionDirection: l = "upLeft" } = e;
    const a = buildCutCornerFrontFace(t, o, r, r, l);
    let s = [];
    return i > 0 && (s = extrudePolygonFaces(a.poly, l, i)), a.extrusionDirection = l, [...s, a];
}, occupiedCellCache = new Map, processedPolygonIds = new Map, collectEmptyGridCells = e => {
    let t = [], o = ALL_DIRECTIONS.map(e => directionVector(e, .3)), r = e.flat().filter(e => !processedPolygonIds.get(e.id));
    for (let e = -2; e < gridColumns + 2; e++)
        for (let n = -2; n < gridRows + 2; n++) {
            let i = !1;
            if (occupiedCellCache.get(gridCoordHash(e, n)))
                i = !0;
            else
                e: for (let t of r) {
                    let r = 0;
                    for (let i of o)
                        pointInPolygon(gridCellCenterPx([e + i[0], n + i[1]]), t.poly) && r++;
                    if (r === o.length) {
                        i = !0, occupiedCellCache.set(gridCoordHash(e, n), !0);
                        break e;
                    }
                }
            i || t.push([e, n]);
        }
    return r.map(e => processedPolygonIds.set(e.id, !0)), t;
}, collectFrontierCells = (e = !0, t = occupiedCellCache) => {
    const o = [], r = ALL_DIRECTIONS.map(e => ({
        pt: directionVector(e, 1),
        dir: e
    })), n = (e, o) => e >= -2 && o >= -2 && e < gridColumns + 2 && o < gridRows + 2 && !t.get(gridCoordHash(e, o));
    for (let t = -2; t < gridColumns + 2; t++)
        for (let i = -2; i < gridRows + 2; i++)
            if (!n(t, i))
                e: for (const l of r) {
                    let [r, a] = l.pt;
                    if (n(t + r, i + a)) {
                        if (!e) {
                            o.push({
                                pt: [t, i],
                                dir: l.dir
                            });
                            break e;
                        }
                        o.push({
                            pt: [t + r, i + a],
                            dir: l.dir
                        });
                    }
                }
    return o;
}, gridCellCenterPx = e => {
    const [t, o] = e;
    return [gridXToPx(t) + gridWidthToPx(.5), gridYToPx(o) + gridHeightToPx(.5)];
};
var Axis, DetailSelectionMode;
!function (e) {
    e[e.X = 0] = "X", e[e.Y = 1] = "Y";
}(Axis || (Axis = {})), function (e) {
    e[e.noise = 0] = "noise", e[e.gridCoords = 1] = "gridCoords";
}(DetailSelectionMode || (DetailSelectionMode = {}));
// Tags polygons with detail modes or removes them outright, using either noise sampling or explicit grid windows.
const assignPolygonDetailMode = (e, t, o = DetailSelectionMode.noise, r = []) => {
    let n = [], i = ALL_DIRECTIONS.map(e => directionVector(e, .3)), l = detailNoiseScale, a = 1 - detailNoiseThreshold, s = getNoiseStats(l);
    e: for (let f of e)
        t: for (let e of f)
            if (o == DetailSelectionMode.noise)
                for (let o = 0; o < gridRows; o++)
                    for (let r = 0; r < gridColumns; r++) {
                        if (remapRange(sampleValueNoise(gridXToPx(r) / l, gridYToPx(o) / l), s.min, s.max, 0, 1) > a)
                            for (let l of i) {
                                if (pointInPolygon(gridCellCenterPx([r + l[0], o + l[1]]), e.poly)) {
                                    e.detail = t, n.push(e);
                                    continue t;
                                }
                            }
                    }
            else if (o == DetailSelectionMode.gridCoords) {
                let t = r[0][0], o = r[1][0], l = r[0][1], a = r[1][1];
                for (let r = l; r < a; r++)
                    for (let l = t; l < o; l++)
                        for (let t of i) {
                            if (pointInPolygon(gridCellCenterPx([l + t[0], r + t[1]]), e.poly)) {
                                n.push(f);
                                continue e;
                            }
                        }
            }
    return n;
}, buildSteppedFrontFace = (gridOrigin, gridWidth = 4, gridHeight = 2, stepCount = 3, stepDirection = "downRight") => {
    let polygon = [], [gridX, gridY] = gridOrigin, startX = gridXToPx(gridX), startY = gridYToPx(gridY), widthPx = gridWidthToPx(gridWidth), heightPx = gridHeightToPx(gridHeight), pointsLeft = stepDirection.toLowerCase().endsWith("left"), pointsUp = stepDirection.startsWith("up"), pointsUpRight = !pointsLeft && pointsUp, pointsUpLeft = pointsLeft && pointsUp, totalHorizontalShift = 0, cursorX = startX, cursorY = startY;
    (pointsLeft && !pointsUpLeft || pointsUpRight) && (widthPx = -widthPx);
    for (let stepIndex = 0; stepIndex < stepCount; stepIndex++) {
        polygon.push([cursorX, cursorY]);
        let horizontalStep = 0 == stepIndex ? widthPx : widthPx / 2;
        totalHorizontalShift += horizontalStep, cursorX += horizontalStep, polygon.push([cursorX, cursorY]), cursorY += heightPx, polygon.push([cursorX, cursorY]);
    }
    for (let stepIndex = 0; stepIndex < stepCount; stepIndex++)
        cursorX -= 0 == stepIndex ? widthPx : widthPx / 2, polygon.push([cursorX, cursorY]), cursorY -= heightPx, polygon.push([cursorX, cursorY]);
    return (pointsLeft && !pointsUpLeft || pointsUpRight) && (polygon = polygon.reverse()), (pointsUp || pointsUpRight) && (polygon = translatePolygon(polygon, "up", gridHeight * (stepCount - 1)),
        polygon = translatePolygon(polygon, "left", totalHorizontalShift / cellWidthPx)), {
        poly: polygon,
        id: allocatePolygonId(),
        label: "front"
    };
}, buildBoxFrontFace = (gridX, gridY, gridWidth, gridHeight, skewX = 0, skewY = 0) => {
    const left = gridXToPx(gridX), top = gridYToPx(gridY), widthPx = gridWidthToPx(gridWidth), heightPx = gridHeightToPx(gridHeight), xOffset = widthPx / 2 * skewX, yOffset = heightPx / 2 * skewY;
    return {
        poly: [[left + xOffset, top + yOffset], [left + xOffset + widthPx, top - yOffset], [left - xOffset + widthPx, top - yOffset + heightPx], [left - xOffset, top + yOffset + heightPx]],
        id: allocatePolygonId(),
        label: "front"
    };
}, buildCutCornerFrontFace = (gridX, gridY, gridWidth, gridHeight, removedCorner = "upLeft") => {
    let polygon = buildBoxFrontFace(gridX, gridY, gridWidth, gridHeight), cornerIndex = DIAGONAL_DIRECTIONS.indexOf(removedCorner);
    return polygon.poly.splice(cornerIndex, 1), polygon;
}, findEdgesFacingDirection = (e, t) => {
    const o = directionVector(t, 1);
    return e.map((t, o) => [t, e[o + 1] || e[0]]).filter(e => {
        const [t, r] = e, n = [r[0] - t[0], r[1] - t[1]];
        return ((e, t) => {
            const o = ((e, t) => e[0] * t[0] + e[1] * t[1])(e, t), r = vectorLength(e) * vectorLength(t);
            return c(o / r);
        })(o, [n[1], -n[0]]) <= .7;
    });
}, extrudePolygonFaces = (e, t, o) => {
    let r = [];
    const n = extrusionFacesByDirection[t];
    let l = (e => {
        const t = {};
        for (const o of ALL_DIRECTIONS)
            t[o] = findEdgesFacingDirection(e, o);
        return t;
    })(e);
    for (let e of n)
        l[e].map(n => {
            let i = translatePolygon(n, t, o).reverse(), l = {
                id: allocatePolygonId(),
                label: e,
                poly: [...n, ...i]
            };
            r.push(l);
        });
    return r = r.filter(e => function (e) {
        let t = 0;
        const o = e.length;
        for (let r = 0; r < o; r++) {
            const [n, i] = e[r], [l, a] = e[(r + 1) % o];
            t += n * a - l * i;
        }
        return i(t) / 2;
    }(e.poly) > .3), r;
}, translatePolygon = (e, t, o) => {
    let r = o * gridCellSize, n = e.map(e => [...e]), i = directionVector(t, r);
    return n.forEach(e => {
        e[0] += i[0], e[1] += i[1];
    }), n;
};
let noiseStatsCache = {};
const getNoiseStats = (t, o = 5, r = 0, n = identity) => {
    const i = `${t}-${r}`;
    if (noiseStatsCache[i]?.min)
        return noiseStatsCache[i];
    let l = 0, a = -1 / 0, s = 1 / 0, f = 0, c = [];
    for (let e = 0; e < gridColumns; e++)
        for (let o = 0; o < gridRows; o++) {
            let i = n(sampleValueNoise(gridXToPx(e) / t, gridYToPx(o) / t, r));
            l += i, f += 1, i > a && (a = i), i < s && (s = i), c.push(i);
        }
    let u = {
        max: a,
        min: s,
        mean: l / f,
        indexValues: [],
        mostCommonIndex: 0,
        leastCommonIndex: 0
    };
    return c.map(t => {
        let r = e(remapClamped(t, u.min, u.max, 0, o - 1));
        u.indexValues[r] = u.indexValues[r] ? u.indexValues[r] + 1 : 1;
    }), u.mostCommonIndex = u.indexValues.reduce((e, t, o) => t > u.indexValues[e] ? o : e, 0),
        u.leastCommonIndex = u.indexValues.reduce((e, t, o) => t < u.indexValues[e] ? o : e, 0),
        noiseStatsCache[i] = u, u;
};
var HslChannel;
!function (e) {
    e[e.h = 0] = "h", e[e.s = 1] = "s", e[e.l = 2] = "l";
}(HslChannel || (HslChannel = {}));
let paletteFieldCache = [];
const hexToHsl = e => function (e) {
    let t, o, r = e[0] / 255, n = e[1] / 255, i = e[2] / 255, s = a(r, n, i), f = l(r, n, i), c = (s + f) / 2;
    if (s == f)
        t = o = 0;
    else {
        var u = s - f;
        switch (o = c > .5 ? u / (2 - s - f) : u / (s + f), s) {
            case r:
                t = (n - i) / u + (n < i ? 6 : 0);
                break;
            case n:
                t = (i - r) / u + 2;
                break;
            case i:
                t = (r - n) / u + 4;
        }
        t /= 6;
    }
    return [t, o, c];
}(function (e) {
    var t = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(e);
    if (!t)
        throw new Error(`${e}`);
    return [parseInt(t[1], 16), parseInt(t[2], 16), parseInt(t[3], 16)];
}(e));
let cachedPaletteVariants = [], resolvedPalettes = [];
const weightedHslDistance = (e, t, o) => {
    const r = {
        h: 1,
        s: 0,
        l: 0,
        ...o
    }, n = (e[HslChannel.h] - t[HslChannel.h]) * r.h, i = (e[HslChannel.s] - t[HslChannel.s]) * r.s, l = (e[HslChannel.l] - t[HslChannel.l]) * r.l;
    return f(n * n + i * i + l * l);
}, nearestColors = (e, t, o, r = 1) => {
    let n = [];
    for (const i of e) {
        const e = weightedHslDistance(t, i, o);
        n.length < r ? (n.push({
            color: i,
            distance: e
        }), n.sort((e, t) => e.distance - t.distance)) : e < n[n.length - 1].distance && (n.pop(),
            n.push({
                color: i,
                distance: e
            }), n.sort((e, t) => e.distance - t.distance));
    }
    return n.map(e => e.color);
}, hasMinimumVariance = (e, t = HslChannel.l, o = .2) => function (e) {
    const t = e.length, o = e.reduce((e, t) => e + t) / t;
    return f(e.map(e => n(e - o, 2)).reduce((e, t) => e + t) / t);
}(e.map(e => e[t])) >= o;
let paletteBuildRetries = 0;
const buildPaletteVariant = e => {
    if (!resolvedPalettes[e]) {
        let t = resolvedPalettes[e] = {};
        for (let e of Object.keys(activePalette))
            "name" !== e && "suitability" !== e && "theme" !== e && (t[e] = activePalette[e].map(e => hexToHsl(e)));
    }
    let t = resolvedPalettes[e];
    if (cachedPaletteVariants[e])
        return shuffleCopy(cachedPaletteVariants[e]);
    {
        let o, r, n = [];
        if (useGeneratedPalette) {
            let e = AUTHORED_PALETTES.map(e => e.name === activePalette.name ? [] : [...e.accent, ...e.line, ...e.base, ...e.bg, ...GENERATED_PALETTE_POOLS.flat()]).flat().map(hexToHsl);
            o = [...t.base, ...t.accent, ...t.line].map(t => randomSource.choice(nearestColors(e, t, paletteSimilarityWeights, 4)));
            let r = AUTHORED_PALETTES.map(e => e.name === activePalette.name ? [] : [...e.bg]).flat().map(hexToHsl);
            resolvedPalettes[PaletteCategory.base].bg = [randomSource.choice(nearestColors(r, t.bg[0], paletteSimilarityWeights, 2))];
            let n = AUTHORED_PALETTES.map(e => e.name === activePalette.name ? [] : [...e.line]).flat().map(hexToHsl);
            resolvedPalettes[PaletteCategory.base].line = [randomSource.choice(nearestColors(n, t.line[0], paletteSimilarityWeights, 2))];
        }
        else
            o = [...t.accent, ...t.base, ...t.line];
        r = clamp(s(o.length / 100 * paletteVariantPercent[e]), 3, 1e4);
        for (let e = 0; e < r; e++) {
            let t;
            t = 0 == e ? o[ze(o)] : randomSource.choice(o), t && n.push(t), o = o.filter(e => {
                return r = t, !((o = e)[HslChannel.h] === r[HslChannel.h] && o[HslChannel.s] === r[HslChannel.s] && o[HslChannel.l] === r[HslChannel.l]);
                var o, r;
            });
        }
        let i = hasMinimumVariance(n, HslChannel.l, .2);
        return paletteBuildRetries <= 100 && n.length <= 3 && !i ? (paletteBuildRetries++, buildPaletteVariant(e)) : (cachedPaletteVariants[e] = n, shuffleCopy(cachedPaletteVariants[e]));
    }
};
var PaletteCategory;
!function (e) {
    e[e.base = 0] = "base", e[e.alt = 1] = "alt", e[e.alt2 = 2] = "alt2", e[e.alt3 = 3] = "alt3";
}(PaletteCategory || (PaletteCategory = {}));
const pickPaletteColor = t => {
    let o = easeInOutSine, { pos: r = [0, 0], tension: n = 50, paletteVariant: i = 0, offsetPerVariant: l = 50, divisonsX: a = paletteDivisionsX, divisonsY: s = paletteDivisionsY, paletteCategory: f = PaletteCategory.base } = t;
    const c = clamp(e(r[0] / (designWidth / (a + 1))), 0, a), u = clamp(e(r[1] / (designHeight / (s + 1))), 0, s);
    ensureNestedPath(paletteFieldCache, [c, u, f, i], buildPaletteVariant.bind(null, f));
    let d = paletteFieldCache[c][u][f][i];
    n -= l, 0 == n && (n = .1);
    let h = getNoiseStats(n, d.length, 0, o);
    if (Ue(d) == h.mostCommonIndex) {
        let e = shuffleCopy(d), t = Ue(e), o = 0;
        for (; (t == h.mostCommonIndex || t == h.leastCommonIndex) && o < 100;)
            e = shuffleCopy(d),
                t = ze(e), o++;
        paletteFieldCache[c][u][f][i] = e;
    }
    return d[e(remapClamped(o(sampleValueNoise(r[0] / n, r[1] / n, 0)), h.min, h.max, 0, d.length - 1)) % d.length];
}, ze = e => e.reduce((t, o, r) => o[HslChannel.l] > e[t][HslChannel.l] ? r : t, 0), Ue = e => e.reduce((t, o, r) => o[HslChannel.l] < e[t][HslChannel.l] ? r : t, 0), assignPolygonPalette = (e, t, o) => {
    let r = !1, n = e.map(e => {
        let n;
        "bg" === e.label && (r = !0);
        let i = polygonCentroid(e.poly), l = pickPaletteColor({
            pos: o || i,
            paletteCategory: t,
            tension: paletteFieldTension,
            paletteVariant: separatePaletteVariants ? 0 : ALL_DIRECTIONS.indexOf(e.label) + 1
        });
        n = r ? resolvedPalettes[PaletteCategory.base].bg[0] : [...l];
        let a = getNoiseStats(paletteLightnessNoiseScale), s = remapClamped(sampleValueNoise(i[0] / paletteLightnessNoiseScale, i[1] / paletteLightnessNoiseScale, 0), a.min, a.max, -paletteLightnessJitter, paletteLightnessJitter), f = r ? 0 : s;
        return n[HslChannel.l] += f, ((e, t) => {
            let o = [...e];
            return o[HslChannel.l] += labelLightnessOffsets[t], o[HslChannel.h] += randomSource.num(-.01, .01), o[HslChannel.l] += randomSource.num(-.01, .01),
                o.map((e, t) => {
                    const o = t == HslChannel.l;
                    return clamp(e, o ? .1 : 0, o ? .81 : 1);
                });
        })(n, e.label);
    });
    return {
        isBackground: r,
        palette: n
    };
};
let gridColumns, gridRows, cellWidthPx, cellHeightPx, renderSeed, forcedExtrusionDirection, forcedStepDirection, activePalette, paletteSimilarityWeights = {
    h: 1,
    s: .9,
    l: .7
}, extrusionLengthWeights = [[2, 0], [4, 1], [1, .5], [1, 1.5], [2, 2], [1, 3]], paletteCountWeights = [[2, 10], [1, 40], [2, 70], [5, 100]], widthNoiseScale = 10, heightNoiseScale = 10, gridMarginX = 0, gridMarginY = 0, gridCellSize = 100, enableGridReplication = !1, replicationTileSize = [4, 6], frameMargin = 0, strokeBorder = !1, rejectNearFrame = !1, frameNoiseScale = 40, frameThresholdPx = 100, frameThresholdWarp = 1, shaderRandomValues = [], outlineChance = 100, shadingStrength = .6, paletteLightnessJitter = .15, paletteLightnessNoiseScale = 50, groupSkipChance = 0, desaturateOutput = !1, polygonPruneChance = 20, echoCopyChance = 10, maxEchoCopies = 2, targetFillPercent = 99.5, allowFractionalExtrusions = !0, maxShapeWidthCells = 2, maxShapeHeightCells = 2, maxStepCount = 5, enableWarpLayer = !1, uvWarpScale = 1, uvWarpStrength = 1, enableUvSpiralize = !1, uvSpiralizeScale = 1, uvSpiralizeStrength = 1, uvSpiralMapScale = 1e3, enableWaveNoiseMap = !0, enableWaveWarpX = !1, enableWaveWarpY = !1, enableWaveOffAxisY = !1, enableWaveOffAxisX = !1, waveWarpXMultiplier = 1, waveWarpYMultiplier = 1, waveWarpDivisor = 1, steppedShapeWeight = 1, boxShapeWeight = 2, cutCornerShapeWeight = 2, extrusionNoiseScale = 10, lineThickness = 0, lineContrast = 1, useGeneratedPalette = !1, paletteVariantPercent = [100, 100], enablePaletteSwapWarp = !1, paletteSwapWarpScale = 1, paletteSwapArmWidth = .1, paletteSwapNoiseOffset = .001, paletteFieldTension = 200, centroidPaletteChance = 80, separatePaletteVariants = !1, applyDetailPass = !0, detailNoiseThreshold = .1, detailNoiseScale = 1, singlePaletteMode = !1, resetLabelBias = !1, paletteDivisionsX = 2, paletteDivisionsY = 0, labelLightnessOffsets = {
    up: .1,
    down: -.12,
    left: .05,
    right: -.12,
    upLeft: .06,
    upRight: .1,
    downLeft: -.08,
    downRight: -.11,
    front: 0,
    bg: 0
}, diagonalLabelLightnessOffsets = {
    up: .1,
    down: -.12,
    right: .05,
    left: -.12,
    upLeft: .1,
    upRight: .3,
    downLeft: -.11,
    downRight: -.08,
    front: 0,
    bg: 0
}, useDiagonalLabelOffsets = () => {
    labelLightnessOffsets = diagonalLabelLightnessOffsets;
}, drawGrid = !0, drawGridDivisions = 2, gridBleedThroughChance = 10, gridLineWeight = 1;
const pickDiagonalDirections = () => {
    if (gridCellSize < 30)
        return;
    let e = randomSource.choice(["Left", "Right"]), t = randomSource.bool(50);
    forcedExtrusionDirection = (t ? "up" : "down") + e, forcedStepDirection = (t ? "down" : "up") + e;
}, configureSetupProfileD = () => {
    let t = 30, o = 65;
    randomSource.bool(10) ? (t = 15, o = 35, setGridResolution(25, 35)) : setGridResolution(t, o), frameMargin = 0, extrusionLengthWeights = extrusionLengthWeights.splice(0, randomSource.int(3, extrusionLengthWeights.length - (gridCellSize > 50 ? 2 : 1))),
        randomSource.int(1e3, 2e3), randomSource.num(6, 10);
    let r = randomSource.bool(3);
    strokeBorder = r, r ? (lineThickness = .9, lineContrast = 1) : (outlineChance = 0, lineThickness = 0, lineContrast = 0), groupSkipChance = 0, targetFillPercent = 99.5, echoCopyChance = randomSource.choice([0, 30, 80]),
        maxEchoCopies = randomSource.int(2, 5), gridLineWeight = randomSource.num(.7, 1), maxStepCount = randomSource.int(3, 5), maxShapeWidthCells = randomSource.int(2, 3), maxShapeHeightCells = randomSource.int(2, gridCellSize <= 35 ? 6 : 3),
        widthNoiseScale = randomSource.num(150, 250), heightNoiseScale = randomSource.num(120, 220), maxShapeHeightCells >= 3 && (maxShapeWidthCells = 1), shadingStrength = randomSource.bool(80) ? randomSource.num(.65, .8) : randomSource.num(.2, .65),
        randomSource.bool(4) && (shadingStrength = .2), enableWarpLayer = singlePaletteMode || randomSource.bool(r ? 10 : 65), enableUvSpiralize = randomSource.bool(enableWarpLayer ? 80 : 60),
        uvSpiralizeStrength = randomSource.num(.3, .8), uvSpiralizeScale = gridCellSize < 36 ? randomSource.num(.8, 1.1) : randomSource.num(.6, 1), uvSpiralMapScale = gridCellSize > 36 ? designWidth / 8 : designWidth / 4,
        polygonPruneChance = enableWarpLayer || enableUvSpiralize ? 20 : 50, enableGridReplication = !(!enableWarpLayer && !enableUvSpiralize) && randomSource.bool(20), uvWarpScale = remapClamped(gridCellSize, t, o, 1.65, 1.8),
        randomSource.bool(25) ? uvWarpScale *= 1.5 : uvWarpScale *= randomSource.num(.9, 1.1), uvWarpStrength = randomSource.num(1, 1), enablePaletteSwapWarp = randomSource.bool(50),
        paletteSwapWarpScale = randomSource.num(.01, .1), paletteSwapArmWidth = randomSource.num(0, .8), paletteSwapNoiseOffset = randomSource.num(0, .001), paletteFieldTension = randomSource.choice([10, 50, 100]),
        centroidPaletteChance = randomSource.choice([0, 50, 70, 80]), randomSource.choice([10, 50, 100]), randomSource.choice([0, 50, 80]),
        paletteDivisionsX = randomSource.int(0, gridCellSize <= 35 ? 8 : 4), paletteDivisionsY = randomSource.int(0, gridCellSize <= 35 ? 8 : 4), separatePaletteVariants = randomSource.bool(70),
        randomSource.bool(40), extrusionNoiseScale = randomSource.int(.1, 80), applyDetailPass = !0, detailNoiseThreshold = randomSource.num(gridCellSize > 50 ? .16 : .2, gridCellSize > 50 ? .18 : .23),
        enableWarpLayer || enableUvSpiralize || (detailNoiseThreshold *= .75), detailNoiseScale = (80 - gridCellSize) * randomSource.num(1, 1.15), rejectNearFrame = !0, frameThresholdPx = gridCellSize <= 38 ? 1.8 * cellWidthPx : cellWidthPx * randomSource.num(1.1, 1.6),
        frameThresholdWarp = gridCellSize > 50 ? 1 : 4, frameNoiseScale = randomSource.int(60, 150), enableWarpLayer || enableUvSpiralize || (frameThresholdPx = cellWidthPx, frameThresholdWarp = 1), allowFractionalExtrusions = randomSource.bool(0),
        gridBleedThroughChance = 30, waveWarpYMultiplier = 1, enableWaveWarpY = !r && randomSource.bool(enableWarpLayer || enableUvSpiralize ? 40 : 90), enableWaveWarpX = !r && enableWaveWarpY && randomSource.bool(40),
        waveWarpXMultiplier = waveWarpYMultiplier, waveWarpDivisor = waveWarpYMultiplier, !r && randomSource.bool(20) && pickDiagonalDirections(), replicationTileSize = [e(gridColumns / randomSource.int(2, 4)), e(gridRows / randomSource.int(2, 6))],
        desaturateOutput = randomSource.bool(5), paletteCountWeights[0] = [1, 10], paletteCountWeights[1] = [0, 40];
}, configureSetupProfileB = () => {
    randomSource.bool(10) ? setGridResolution(25, 35) : setGridResolution(70, 120), paletteCountWeights[0] = [0, 100], activePalette.accent.length <= 4 && (paletteCountWeights[1] = [1, 50]),
        enableGridReplication = randomSource.bool(20), drawGrid = randomSource.bool(70), singlePaletteMode = randomSource.bool(35), resetLabelBias = singlePaletteMode && randomSource.bool(50), frameMargin = gridMarginX > 10 ? gridMarginX : gridMarginY,
        frameMargin = gridMarginX > 100 ? gridMarginX / 2 : frameMargin, gridMarginX < gridMarginY && gridMarginY - gridMarginX < gridCellSize / 6 && (frameMargin = gridMarginY);
    let t = randomSource.bool(100);
    frameMargin < 10 && (frameMargin *= 4), frameMargin = t ? frameMargin : 0, outlineChance = 100;
    let o = randomSource.bool(10);
    if (strokeBorder = o, o ? (lineThickness = 1.1, lineContrast = 1) : (lineThickness = 0, lineContrast = 0), enableWarpLayer = randomSource.bool(o ? 5 : 15),
        uvWarpScale = randomSource.num(1.8, 4), uvWarpStrength = randomSource.num(.3, 2), enableUvSpiralize = !enableWarpLayer && randomSource.bool(20), uvSpiralizeStrength = randomSource.num(.6, 1.1),
        gridCellSize > 90 && (uvSpiralizeScale = .7), enableUvSpiralize && randomSource.bool(5) && (uvSpiralizeStrength = randomSource.num(1.2, 1.6), uvSpiralizeScale *= 1.1), targetFillPercent = 99,
        echoCopyChance = randomSource.int(0, 10), maxEchoCopies = randomSource.int(1, 4), shadingStrength = randomSource.num(.5, .8), polygonPruneChance = randomSource.int(20, 70), gridLineWeight = randomSource.num(.9, 1),
        enablePaletteSwapWarp = randomSource.bool(50), paletteSwapWarpScale = randomSource.num(.01, .04), paletteSwapArmWidth = randomSource.num(0, .4), paletteSwapNoiseOffset = randomSource.num(0, .01), rejectNearFrame = !0,
        frameThresholdPx = 10 * -cellWidthPx, groupSkipChance = 10, randomSource.int(600, 1200), randomSource.num(3, 12), maxShapeWidthCells = gridCellSize <= 35 ? randomSource.int(6, 12) : randomSource.int(1, 5),
        maxShapeHeightCells = gridCellSize <= 35 ? randomSource.int(6, 12) : randomSource.bool(20) ? 6 : randomSource.int(1, 6), maxShapeHeightCells >= 4 && (maxShapeWidthCells = 1),
        maxShapeWidthCells >= 4 && (maxShapeHeightCells = 1), allowFractionalExtrusions = !1, gridBleedThroughChance = randomSource.int(0, 15), paletteFieldTension = randomSource.choice([10, 50, 100]),
        centroidPaletteChance = randomSource.choice(singlePaletteMode || gridCellSize > 100 ? [0, 50, 70] : [0, 40, 65, 80]), randomSource.choice([10, 50, 100]),
        randomSource.choice([0, 50, 80]), separatePaletteVariants = randomSource.bool(gridCellSize > 100 ? 30 : 60), randomSource.bool(30), gridCellSize <= 35 && (paletteFieldTension /= 2),
        paletteDivisionsX = randomSource.int(0, randomSource.weightedChoice([1, 0], [2, 3])), paletteDivisionsY = randomSource.int(0, randomSource.weightedChoice([1, 0], [2, 3])),
        applyDetailPass = !0, detailNoiseThreshold = randomSource.num(.05, .16), detailNoiseScale = randomSource.num(.7, 1), maxStepCount = randomSource.int(2, 5), replicationTileSize = [e(gridColumns / randomSource.int(2, 4)), e(gridRows / randomSource.int(2, 4))],
        steppedShapeWeight = 2, cutCornerShapeWeight = 1, boxShapeWeight = 1, waveWarpYMultiplier = 1, enableWaveNoiseMap = randomSource.bool(50), o) {
        let e = randomSource.bool(50);
        enableWaveWarpY = e, enableWaveWarpX = !e;
    }
    else
        enableWaveWarpY = randomSource.bool(enableWarpLayer || enableUvSpiralize ? 80 : 99), enableWaveWarpX = enableWaveWarpY && randomSource.bool(60);
    waveWarpXMultiplier = waveWarpYMultiplier, waveWarpDivisor = waveWarpYMultiplier, randomSource.bool(50) && (waveWarpDivisor *= 2), extrusionNoiseScale = randomSource.int(1, 1e3), extrusionLengthWeights = [[randomSource.bool(10) ? 2 : randomSource.int(0, 1), 0], [1, .5], [2, 1], [1, 1.5], [randomSource.choice([1, 0, .5]), 2]],
        randomSource.bool(35) && pickDiagonalDirections(), desaturateOutput = randomSource.bool(5);
}, configureSetupProfileA = () => {
    randomSource.bool(5) ? setGridResolution(25, 35) : setGridResolution(70, 95), rejectNearFrame = !0, extrusionNoiseScale = randomSource.int(1, 40), frameThresholdPx = 1 * cellWidthPx, maxShapeWidthCells = 2,
        maxShapeHeightCells = randomSource.int(3, gridCellSize <= 35 ? 6 : 4), groupSkipChance = 0, polygonPruneChance = 30, enableUvSpiralize = randomSource.bool(0), uvSpiralizeScale = .6, enablePaletteSwapWarp = randomSource.bool(0),
        paletteSwapWarpScale = .1, paletteSwapArmWidth = .1, paletteSwapNoiseOffset = .001, randomSource.int(1800, 2e3), randomSource.num(8, 10), paletteFieldTension = randomSource.int(10, 180),
        centroidPaletteChance = randomSource.choice([0, 50, 70, 80]), randomSource.int(10, 180), randomSource.choice([0, 50, 80]), separatePaletteVariants = randomSource.bool(0),
        randomSource.bool(30), gridCellSize <= 35 && (paletteFieldTension /= 2);
    let e = randomSource.bool(50) ? 2 : 0;
    paletteDivisionsX = randomSource.int(0, gridCellSize <= 35 ? 8 : e), paletteDivisionsY = randomSource.int(0, gridCellSize <= 35 ? 8 : e), shadingStrength = randomSource.num(.1, .7),
        gridBleedThroughChance = 30, gridLineWeight = randomSource.num(.8, 1), enableWarpLayer = randomSource.bool(gridCellSize <= 80 && gridCellSize >= 35 ? 20 : 5), uvWarpScale = randomSource.num(2, 4),
        uvWarpStrength = randomSource.num(.8, 1.2);
    let t = randomSource.bool(30);
    enableWarpLayer || enableUvSpiralize || !t ? (outlineChance = 0, lineThickness = 0, lineContrast = 0) : (outlineChance = 100, strokeBorder = !0, lineThickness = 1.5, lineContrast = 1),
        steppedShapeWeight = 2, maxStepCount = randomSource.int(2, gridCellSize <= 35 ? 4 : 2), maxEchoCopies = randomSource.int(2, 4), applyDetailPass = !0, detailNoiseThreshold = randomSource.num(.1, .17),
        detailNoiseScale = randomSource.num(.7, 1.5), allowFractionalExtrusions = randomSource.bool(0), enableWaveNoiseMap = randomSource.bool(30), enableWaveOffAxisX = enableWaveNoiseMap && randomSource.bool(20), enableWaveOffAxisY = !enableWaveOffAxisX && enableWaveNoiseMap && randomSource.bool(20),
        waveWarpDivisor = randomSource.weightedChoice([2, 1], [1, 2]), waveWarpYMultiplier = randomSource.choice([.5, 1]), waveWarpXMultiplier = waveWarpYMultiplier, enableWaveWarpY = randomSource.bool(80),
        enableWaveWarpX = 1 == waveWarpDivisor && !t && randomSource.bool(70), frameThresholdWarp = 0, extrusionLengthWeights = [[1, 0], [.25, .5], [1, 1], [allowFractionalExtrusions ? .25 : 0, 1.5]],
        paletteCountWeights[0] = [0, 100];
}, configureSetupProfileC = () => {
    let t = randomSource.bool(35);
    setGridResolution(t ? 130 : 70, t ? 150 : 140), enableGridReplication = randomSource.bool(20);
    let o = !t && randomSource.bool(5);
    strokeBorder = o;
    let r = randomSource.bool(30);
    extrusionNoiseScale = randomSource.int(r ? 1 : 1e3, r ? 100 : 2e3), o ? (lineThickness = 1.2, lineContrast = 1) : (lineThickness = 0, lineContrast = 0),
        gridLineWeight = randomSource.num(.8, 1.1), enableUvSpiralize = randomSource.bool(t ? 55 : 40), uvSpiralizeScale = t ? randomSource.num(1, 1.6) : randomSource.num(.7, 1.1),
        uvSpiralizeStrength = randomSource.num(.3, t ? .3 : 1), enableUvSpiralize && randomSource.bool(5) && (uvSpiralizeStrength = randomSource.num(1.2, 2.7)), enablePaletteSwapWarp = randomSource.bool(30),
        paletteSwapWarpScale = randomSource.num(.015, .01), paletteSwapArmWidth = randomSource.num(0, .4), paletteSwapNoiseOffset = randomSource.num(0, .001), polygonPruneChance = 70, maxShapeWidthCells = t ? 2 : 3,
        maxShapeHeightCells = gridCellSize > 90 ? 6 : 8, enableWarpLayer = !o && randomSource.bool(30), uvWarpScale = randomSource.num(gridCellSize < 90 ? 2 : 3, gridCellSize < 90 ? 3.2 : 5),
        uvWarpStrength = randomSource.num(.4, 1.1), gridBleedThroughChance = 20, paletteFieldTension = randomSource.choice([10, 50, 100, 200]), centroidPaletteChance = randomSource.choice(gridCellSize > 100 ? [10, 30, 50, 60] : [10, 50, 70, 80]),
        randomSource.choice([10, 50, 100, 200]), randomSource.choice([10, 50, 70, 80]), paletteDivisionsX = randomSource.int(0, randomSource.weightedChoice([1, 0], [2, 3])),
        paletteDivisionsY = randomSource.int(0, randomSource.weightedChoice([1, 0], [2, 3])), separatePaletteVariants = randomSource.bool(50), applyDetailPass = !0, detailNoiseThreshold = randomSource.num(0, gridCellSize > 120 ? 0 : gridCellSize > 90 ? .01 : .1),
        detailNoiseScale = randomSource.num(.7, 1), frameMargin = gridMarginX > 10 ? gridMarginX : gridMarginY, frameMargin = gridMarginX > 100 ? gridMarginX / 2 : frameMargin, gridMarginX < gridMarginY && gridMarginY - gridMarginX < gridCellSize / 6 && (frameMargin = gridMarginY),
        frameMargin < 10 && (frameMargin *= 4), steppedShapeWeight = 2, enableWaveNoiseMap = randomSource.bool(50), waveWarpYMultiplier = 1, enableWaveWarpY = randomSource.bool(85), enableWaveWarpX = randomSource.bool(60),
        o && enableWaveWarpY && (enableWaveWarpX = !1), waveWarpXMultiplier = waveWarpYMultiplier, waveWarpDivisor = waveWarpYMultiplier, singlePaletteMode = randomSource.bool(t ? 50 : 30), resetLabelBias = singlePaletteMode && randomSource.bool(50),
        shadingStrength = randomSource.bool(70) ? randomSource.num(.6, .75) : randomSource.num(.3, .6), maxStepCount = gridCellSize > 120 ? 3 : 4, echoCopyChance = randomSource.int(90, 100),
        replicationTileSize = [e(gridColumns / randomSource.int(2, 3)), e(gridRows / randomSource.int(2, 6))], paletteCountWeights.splice(0, 2), extrusionLengthWeights = [[2, 0], [4, 1], [4, 2], [!t && randomSource.bool(90) ? 1 : 0, 3], [gridCellSize < 60 && randomSource.bool(50) ? 1 : 0, 4], [gridCellSize < 60 && randomSource.bool(50) ? 1 : 0, 5]],
        desaturateOutput = randomSource.bool(5);
}, setGridResolution = (e, t) => {
    gridCellSize = randomSource.int(e, t), gridColumns = designWidth / gridCellSize, gridRows = designHeight / gridCellSize, cellWidthPx = designWidth / gridColumns, cellHeightPx = designHeight / gridRows, gridMarginX = designWidth % gridCellSize / 2,
        gridMarginY = designHeight % gridCellSize / 2;
}, pickPaletteCountPercent = () => (singlePaletteMode && (paletteCountWeights[0] = [0, 100]), desaturateOutput && (paletteCountWeights = [[1, 100]]), randomSource.weightedChoice(...paletteCountWeights));
let loadingRoot, loadingOverlay, loadingTextColor = "#fff";
// Minimal boot overlay shown while geometry is generated and drawn incrementally.
const showLoadingOverlay = () => {
    loadingRoot = document.createElement("div"), loadingRoot.id = "loading";
    const e = loadingRoot.style;
    e.position = "absolute", e.fontSize = "1.25vmin", e.top = e.left = "0", e.width = "100%",
        e.height = "100%", e.zIndex = "1000", loadingOverlay = document.createElement("div");
    const t = loadingOverlay.style;
    t.backgroundColor = "rgba(0, 0, 0, 0.91)", t.textTransform = "uppercase", t.position = "fixed",
        t.lineHeight = "0", t.top = t.left = "0", t.width = "100vw", t.height = "100vh",
        t.height = "fill-available", t.display = "flex", t.justifyContent = t.alignItems = "center",
        t.flexDirection = "column", t.color = loadingTextColor, t.fontFamily = "system-ui", t.fontWeight = "400",
        loadingRoot.appendChild(loadingOverlay), document.body.appendChild(loadingRoot);
}, updateLoadingOverlay = (e, t = "Preparing") => {
    loadingOverlay || showLoadingOverlay(), loadingOverlay.innerHTML = ((e, t = "Preparing") => `<p>${t}</p><div style="max-width: 15vmin; margin-top: 1.25em; width: 100%; border: .5px solid ${loadingTextColor}"><div style="width: ${e || 0}%; height: .75vmin; background-color: ${loadingTextColor}; overflow: hidden;"></div>`)(e, t);
};
let canvas, canvasStyle, gl, abortRequested = !1, failRendering = e => {
    updateLoadingOverlay(0, e), abortRequested = !0;
};
const requestNextFrame = window.requestAnimationFrame, now = performance.now.bind(performance);
let designWidth, designHeight, designAspectRatio = 4 / 6;
const effectivePixelRatio = a(window.devicePixelRatio, 2);
let viewportWidth, viewportHeight;
// WebGL program wrappers.
class GlRendererBase {
    gl;
    renderCount;
    shaderProgram;
    positionAttribute;
    positionBuffer;
    framebuffer;
    renderbuffer;
    setUniform(e, t, o) {
        const r = this.gl, n = r.getUniformLocation(this.shaderProgram.program, e), i = "uniform" + t;
        if (t.endsWith("fv") || t.endsWith("iv"))
            r[i](n, o);
        else {
            const e = [n].concat(o);
            r[i].apply(r, e);
        }
        return this;
    }
    constructor(e, t, o) {
        this.gl = e, this.renderCount = 0, this.shaderProgram = new ShaderProgram(e, t, o);
    }
}
class ShaderProgram {
    program;
    constructor(e, t, o) {
        const r = this.compileShader(e, t, e.VERTEX_SHADER), n = this.compileShader(e, o, e.FRAGMENT_SHADER);
        if (this.program = e.createProgram(), e.attachShader(this.program, r), e.attachShader(this.program, n),
            e.linkProgram(this.program), !e.getProgramParameter(this.program, e.LINK_STATUS))
            throw new Error("Error: " + e.getProgramInfoLog(this.program));
    }
    compileShader(e, t, o) {
        const r = e.createShader(o);
        if (e.shaderSource(r, t), e.compileShader(r), !e.getShaderParameter(r, e.COMPILE_STATUS))
            throw new Error("An error occurred compiling the shaders: " + e.getShaderInfoLog(r));
        return r;
    }
}
class TrichroRenderer extends GlRendererBase {
    randomValues = shaderRandomValues;
    render(sceneLayer) {
        const { polygons, paletteByIdx, paletteByIdx2, backgroundColor, gridBleedThrough = !1, outerPolygon = [[0, 0], [designWidth, 0], [0, designHeight], [designWidth, designHeight]], depthInScene = 0, warpLayer = !1, drawFaces = !0, detail: detailSwitch, details, drawOutlines = !0, shadingStrength = 1, isBackground = !1, strokeBorder = !0, randomSeed = renderSeed, lineColor = hexToHsl(activePalette.line[0]), lineContrast = .5, lineThickness = 1, gridWidth = cellWidthPx, gridMX = gridMarginX, gridMY = gridMarginY } = sceneLayer, glContext = this.gl, setUniform = this.setUniform.bind(this);
        this.positionBuffer = this.positionBuffer || glContext.createBuffer(), glContext.bindBuffer(glContext.ARRAY_BUFFER, this.positionBuffer),
            glContext.bufferData(glContext.ARRAY_BUFFER, new Float32Array(outerPolygon.map(point => [point[0], point[1]]).flat()), glContext.STATIC_DRAW),
            this.positionAttribute = this.positionAttribute || glContext.getAttribLocation(this.shaderProgram.program, "a_position"),
            glContext.bindBuffer(glContext.ARRAY_BUFFER, this.positionBuffer), glContext.enableVertexAttribArray(this.positionAttribute),
            glContext.vertexAttribPointer(this.positionAttribute, 2, glContext.FLOAT, !1, 0, 0), 0 == this.renderCount && (glContext.viewport(0, 0, viewportWidth * effectivePixelRatio, viewportHeight * effectivePixelRatio),
            glContext.useProgram(this.shaderProgram.program), setUniform("resolution", "2f", [viewportWidth * effectivePixelRatio, viewportHeight * effectivePixelRatio]),
            setUniform("scaledResolution", "2f", [designWidth, designHeight]), setUniform("margin", "1f", frameMargin), setUniform("lineContrast", "1f", lineContrast),
            setUniform("lineThickness", "1f", lineThickness), setUniform("backgroundColor", "3f", backgroundColor), setUniform("desaturate", "1i", desaturateOutput ? 1 : 0),
            setUniform("lineColor", "3f", lineColor), setUniform("highlightColor", "3f", hexToHsl(activePalette.stroke[0])), setUniform("gridWidth", "1f", gridWidth),
            setUniform("gridMarginX", "1f", gridMX), setUniform("gridMarginY", "1f", gridMY), setUniform("randomValues", "1fv", this.randomValues),
            setUniform("randomValuesLength", "1i", this.randomValues.length), setUniform("randomSeed", "1f", randomSeed),
            setUniform("drawGrid", "1i", drawGrid ? 1 : 0), setUniform("gridLineWeight", "1f", gridLineWeight), setUniform("drawGridDivisions", "1i", drawGridDivisions),
            setUniform("shadingStrength", "1f", shadingStrength), setUniform("waveNoiseMapEnabled", "1i", enableWaveNoiseMap ? 1 : 0), setUniform("waveWarpX", "1i", enableWaveWarpX ? 1 : 0),
            setUniform("waveWarpY", "1i", enableWaveWarpY ? 1 : 0), setUniform("waveOffAxisY", "1i", enableWaveOffAxisY ? 1 : 0), setUniform("waveOffAxisX", "1i", enableWaveOffAxisX ? 1 : 0),
            setUniform("waveWarpXMult", "1f", waveWarpXMultiplier), setUniform("waveWarpYMult", "1f", waveWarpYMultiplier), setUniform("waveWarpDivisor", "1f", waveWarpDivisor),
            setUniform("uvSpiralMap", "1fv", uvSpiralMap)), setUniform("paletteSwapWarpEnabled", "1i", enablePaletteSwapWarp ? 1 : 0), setUniform("paletteSwapWarpScale", "1f", paletteSwapWarpScale),
            setUniform("paletteSwapArmWidth", "1f", paletteSwapArmWidth), setUniform("paletteSwapNoiseOffset", "1f", paletteSwapNoiseOffset), setUniform("paletteSwapInverted", "1i", 0),
            setUniform("warpLayer", "1i", warpLayer ? 1 : 0), setUniform("uvWarpScale", "1f", uvWarpScale), setUniform("uvWarpStrength", "1f", uvWarpStrength),
            setUniform("uvGlitchEnabled", "1i", 0), setUniform("uvSpiralizeEnabled", "1i", enableUvSpiralize ? 1 : 0), setUniform("uvSpiralizeStrength", "1f", uvSpiralizeStrength),
            setUniform("uvSpiralizeNoiseMapEnabled", "1i", 1), setUniform("uvSpiralizeScale", "1f", uvSpiralizeScale), setUniform("drawFaces", "1i", drawFaces ? 1 : 0),
            setUniform("drawOutlines", "1i", drawOutlines ? 1 : 0), setUniform("strokeBorder", "1i", strokeBorder ? 1 : 0), setUniform("gridBleedThrough", "1i", gridBleedThrough ? 1 : 0),
            setUniform("depthInScene", "1f", depthInScene), setUniform("detailSwitch", "1i", detailSwitch), setUniform("detailArray", "1iv", details),
            setUniform("isBackground", "1i", isBackground ? 1 : 0), setUniform("paletteAccentArray", "3fv", paletteByIdx.flat()), setUniform("paletteAccentArrayLength", "1i", paletteByIdx.length),
            setUniform("altPaletteAccentArray", "3fv", paletteByIdx2.flat()), setUniform("altPaletteAccentArrayLength", "1i", paletteByIdx2.length);
        const totalVertexCount = polygons.reduce((vertexCount, polygon) => vertexCount + polygon.length, 0), polygonVertexBuffer = new Float32Array(2 * totalVertexCount), polygonIndexBuffer = new Uint32Array(2 * polygons.length), polygonCount = polygons.length;
        let vertexWriteOffset = 0, polygonIndexOffset = 0;
        for (let polygon of polygons) {
            let flatVertices = polygon.flat();
            polygonVertexBuffer.set(flatVertices, vertexWriteOffset), polygonIndexBuffer.set([e(vertexWriteOffset / 2), e(flatVertices.length / 2)], polygonIndexOffset), polygonIndexOffset += 2, vertexWriteOffset += flatVertices.length;
        }
        if (setUniform("polyVertices", "2fv", polygonVertexBuffer), setUniform("polyIndices", "2uiv", polygonIndexBuffer), setUniform("numPolygons", "1i", polygonCount),
            glContext.drawArrays(glContext.TRIANGLE_FAN, 0, 4), this.renderCount % 10 == 0) {
            const e = new Uint8Array(4);
            glContext.readPixels(0, 0, 1, 1, glContext.RGBA, glContext.UNSIGNED_BYTE, e);
        }
        this.renderCount++;
    }
}
let renderer, polygonGroups = [], uvSpiralMap = [], renderedGroupIndex = 0, { parse: parseJson, stringify: stringifyJson } = JSON, deepCloneJson = e => parseJson(stringifyJson(e));
// Progressive scene generation and draw loop.
const renderNextPolygonGroup = () => {
    let polygonGroup = polygonGroups[renderedGroupIndex];
    if (!polygonGroup)
        return !0;
    let shouldSkipGroup = !1;
    if (rejectNearFrame || groupSkipChance > 0) {
        let hasBackgroundPolygon = !1;
        e: for (let polygon of polygonGroup)
            if ("bg" !== polygon.label) {
                if (rejectNearFrame)
                    for (let point of polygon.poly) {
                        const [pointX, pointY] = point;
                        let frameNoiseStats = getNoiseStats(frameNoiseScale), frameOffset = remapClamped(sampleValueNoise(pointX / frameNoiseScale, pointY / frameNoiseScale, 0), frameNoiseStats.min, frameNoiseStats.max, -cellWidthPx * frameThresholdWarp, cellWidthPx * frameThresholdWarp);
                        if (pointX < frameThresholdPx - gridMarginX + frameOffset || pointX > designWidth - frameThresholdPx + gridMarginX + frameOffset || pointY < 0 + frameThresholdPx - gridMarginY + frameOffset || pointY > designHeight - frameThresholdPx + gridMarginY + frameOffset || pointX < frameThresholdPx - gridMarginX || pointX > designWidth - frameThresholdPx + gridMarginX || pointY < 0 + frameThresholdPx - gridMarginY || pointY > designHeight - frameThresholdPx + gridMarginY) {
                            shouldSkipGroup = !0;
                            break e;
                        }
                    }
            }
            else
                hasBackgroundPolygon = !0;
        shouldSkipGroup || hasBackgroundPolygon || (shouldSkipGroup = randomSource.bool(groupSkipChance));
    }
    if (0 === polygonGroup.length || shouldSkipGroup)
        return renderedGroupIndex++, !1;
    let drawGroupOutlines = randomSource.bool(outlineChance);
    const groupCentroid = polygonCentroid(polygonGroup.map(e => e.poly).flat()), paletteOrigin = randomSource.bool(centroidPaletteChance) ? groupCentroid : null;
    let { palette: primaryPalette, isBackground: primaryIsBackground } = assignPolygonPalette(polygonGroup, PaletteCategory.base, paletteOrigin), { palette: secondaryPalette, isBackground: secondaryIsBackground } = assignPolygonPalette(polygonGroup, PaletteCategory.alt, paletteOrigin), isBackgroundGroup = primaryIsBackground || secondaryIsBackground;
    const flippedPolygons = polygonGroup.map(polygon => polygon.poly).map(polygon => polygon.map(point => [point[0], designHeight - point[1]])).map(polygon => polygon.map(point => [snapToStep(point[0], 1), snapToStep(point[1], 1)])), expandedBounds = function (polygons, padding = 0) {
        if (0 === polygons.length)
            throw new Error("Polygons array cannot be empty.");
        let minX = 1 / 0, minY = 1 / 0, maxX = -1 / 0, maxY = -1 / 0;
        for (const polygon of polygons)
            for (const [pointX, pointY] of polygon)
                minX = l(minX, pointX), minY = l(minY, pointY), maxX = a(maxX, pointX),
                    maxY = a(maxY, pointY);
        return [[minX - padding, minY - padding], [maxX + padding, minY - padding], [maxX + padding, maxY + padding], [minX - padding, maxY + padding]];
    }(flippedPolygons, 3 * gridCellSize);
    let useWarpLayer = enableWarpLayer && renderedGroupIndex % 1 == 0;
    isBackgroundGroup && (useWarpLayer = !1);
    let polygonDetails = polygonGroup.map(polygon => polygon.detail);
    return renderer.render({
        polygons: flippedPolygons,
        isBackground: isBackgroundGroup,
        backgroundColor: resolvedPalettes[PaletteCategory.base].bg[0],
        gridBleedThrough: randomSource.bool(gridBleedThroughChance),
        shadingStrength: shadingStrength,
        lineColor: resolvedPalettes[PaletteCategory.base].line[0],
        paletteByIdx: primaryPalette,
        paletteByIdx2: secondaryPalette,
        outerPolygon: expandedBounds,
        details: polygonDetails,
        depthInScene: renderedGroupIndex / polygonGroups.length,
        warpLayer: useWarpLayer,
        drawFaces: !0,
        drawOutlines: drawGroupOutlines,
        strokeBorder: strokeBorder,
        lineThickness: lineThickness,
        lineContrast: lineContrast
    }), renderedGroupIndex++, !1;
}, computeScene = () => {
    if (abortRequested)
        return;
    const t = function* () {
        renderer = new TrichroRenderer(gl, "#version 300 es\nprecision highp float;precision highp int;\n#define GLSLIFY 1\nin vec2 a_position;uniform vec2 resolution;uniform vec2 scaledResolution;void main(){vec2 rescaledPosition=a_position*(resolution/scaledResolution);vec2 clipSpacePosition=rescaledPosition/(resolution/2.0)-1.0;gl_Position=vec4(clipSpacePosition,.0,1.0);}", "#version 300 es\nprecision highp float;precision highp int;\n#define GLSLIFY 1\nuniform vec3 highlightColor;uniform vec3 backgroundColor;uniform vec3 paletteAccentArray[50];uniform int paletteAccentArrayLength;uniform int desaturate;uniform float margin;uniform int numPolygons;uniform vec2 polyVertices[128];uniform uvec2 polyIndices[128];uniform float gridWidth;uniform float gridMarginX;uniform float gridMarginY;uniform int drawGrid;uniform float gridLineWeight;uniform int drawGridDivisions;uniform int gridBleedThrough;uniform int detailArray[50];uniform int warpLayer;uniform float uvWarpScale;uniform float uvWarpStrength;uniform int waveNoiseMapEnabled;uniform int waveWarpX;uniform int waveWarpY;uniform int waveOffAxisY;uniform int waveOffAxisX;uniform float waveWarpXMult;uniform float waveWarpYMult;uniform float waveWarpDivisor;uniform int uvSpiralizeEnabled;uniform int uvSpiralizeNoiseMapEnabled;uniform float uvSpiralizeStrength;uniform float uvSpiralizeScale;uniform float uvSpiralMap[256];uniform int paletteSwapWarpEnabled;uniform int paletteSwapInverted;uniform float paletteSwapWarpScale;uniform float paletteSwapNoiseOffset;uniform float paletteSwapArmWidth;uniform int isBackground;uniform int drawOutlines;uniform int strokeBorder;uniform float shadingStrength;uniform float lineContrast;uniform float lineThickness;uniform vec3 lineColor;uniform float randomValues[256];uniform vec2 resolution;uniform vec2 scaledResolution;uniform vec3 altPaletteAccentArray[50];uniform int altPaletteAccentArrayLength;out vec4 outColor;const float pixelAA=1.5f;vec3 mod289(vec3 x){return x-floor(x*(1.0f/289.0f))*289.0f;}vec2 mod289(vec2 x){return x-floor(x*(1.0f/289.0f))*289.0f;}vec3 permute(vec3 x){return mod289(((x*34.0f)+10.0f)*x);}float snoise2D(vec2 v){const vec4 C=vec4(0.211324865405187f,0.366025403784439f,-0.577350269189626f,0.024390243902439f);vec2 i=floor(v+dot(v,C.yy));vec2 x0=v-i+dot(i,C.xx);vec2 i1;i1=(x0.x>x0.y)? vec2(1.0f,0.0f): vec2(0.0f,1.0f);vec4 x12=x0.xyxy+C.xxzz;x12.xy-=i1;i=mod289(i);vec3 p=permute(permute(i.y+vec3(0.0f,i1.y,1.0f))+i.x+vec3(0.0f,i1.x,1.0f));vec3 m=max(0.5f-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.0f);m=m*m;m=m*m;vec3 x=2.0f*fract(p*C.www)-1.0f;vec3 h=abs(x)-0.5f;vec3 ox=floor(x+0.5f);vec3 a0=x-ox;m*=1.79284291400159f-0.85373472095314f*(a0*a0+h*h);vec3 g;g.x=a0.x*x0.x+h.x*x0.y;g.yz=a0.yz*x12.xz+h.yz*x12.yw;return 130.0f*dot(m,g);}const float PI=acos(-1.f);float remap(float t,float a1,float b1,float a2,float b2){return a2+(b2-a2)*((t-a1)/(b1-a1));}float aastep(float threshold,float value){float afwidth=length(vec2(dFdx(value),dFdy(value)))*0.70710678118654757f;return smoothstep(threshold-afwidth,threshold+afwidth,value);}float hue2rgb(float p,float q,float t){if(t<0.0f)t+=1.0f;if(t>1.0f)t-=1.0f;if(t<1.0f/6.0f)return p+(q-p)*6.0f*t;if(t<1.0f/2.0f)return q;if(t<2.0f/3.0f)return p+(q-p)*(2.0f/3.0f-t)*6.0f;return p;}vec3 rgb2hsl(vec3 color){float fmin=min(min(color.r,color.g),color.b);float fmax=max(max(color.r,color.g),color.b);float delta=fmax-fmin;vec3 hsl;hsl.z=(fmax+fmin)/2.0f;if(delta==0.0f){hsl.x=0.0f;hsl.y=0.0f;}else{hsl.y=hsl.z>0.5f ? delta/(2.0f-fmax-fmin): delta/(fmax+fmin);float deltaR=(((fmax-color.r)/6.0f)+(delta/2.0f))/delta;float deltaG=(((fmax-color.g)/6.0f)+(delta/2.0f))/delta;float deltaB=(((fmax-color.b)/6.0f)+(delta/2.0f))/delta;if(color.r==fmax)hsl.x=deltaB-deltaG;else if(color.g==fmax)hsl.x=(1.0f/3.0f)+deltaR-deltaB;else if(color.b==fmax)hsl.x=(2.0f/3.0f)+deltaG-deltaR;if(hsl.x<0.0f)hsl.x+=1.0f;if(hsl.x>1.0f)hsl.x-=1.0f;}return hsl;}vec3 hsl2rgb(vec3 hsl){if(hsl.y==0.0f){return vec3(hsl.z);}else{float q=hsl.z<0.5f ? hsl.z*(1.0f+hsl.y): hsl.z+hsl.y-hsl.z*hsl.y;float p=2.0f*hsl.z-q;return vec3(hue2rgb(p,q,hsl.x+1.0f/3.0f),hue2rgb(p,q,hsl.x),hue2rgb(p,q,hsl.x-1.0f/3.0f));}}float fbm(vec2 v,int octaves,float frequency,float amplitude){float total=0.0f;float maxAmplitude=0.0f;for(int i=0;i<octaves;i++){total+=snoise2D(v*frequency)*amplitude;maxAmplitude+=amplitude;frequency*=2.0f;amplitude*=0.5f;}return total/maxAmplitude;}float pointLineSegSDF(vec2 p,vec2 a,vec2 b){vec2 pa=p-a;vec2 ba=b-a;float t=clamp(dot(pa,ba)/dot(ba,ba),0.0f,1.0f);return length(pa-ba*t);}bool isIntersecting(vec2 point,vec2 p1,vec2 p2){if(p1.y==p2.y){return false;}if(p1.y>point.y&&p2.y>point.y){return false;}if(p1.y<point.y&&p2.y<point.y){return false;}float intersectionX=p1.x+(point.y-p1.y)*(p2.x-p1.x)/(p2.y-p1.y);return intersectionX>point.x;}vec3 drawGridLines(vec2 uv,vec3 color,float gridDivisions,float brightness,vec3 lineBaseColor,bool bleedThrough){if(drawGrid==0)return color;brightness=1.05f-brightness;vec2 bounds=scaledResolution;float intensity=(bleedThrough||isBackground==1)? 0.28f : 0.42f;vec2 pos=uv-vec2(gridMarginX,gridMarginY)+gridLineWeight;float lineWeightNoise=snoise2D((pos+randomValues[10])/50.f)*.07f;float motionNoise=snoise2D((pos+randomValues[12])/9e1f)*.3f;pos+=motionNoise;float opacityNoise=clamp(snoise2D((pos+randomValues[13]))*0.25f,-1.f,0.1f);float offsetNoise=snoise2D((pos+randomValues[11])/20.f)*.1f;pos+=(offsetNoise);float borderDist=min(min(uv.x,bounds.x-uv.x),min(uv.y,bounds.y-uv.y));float lineDist=min(mod(pos.x,gridWidth/gridDivisions),mod(pos.y,gridWidth/gridDivisions));float lineWeight=gridLineWeight-lineWeightNoise;float borderWarp=(snoise2D((pos+randomValues[15])/50.f)-1.f)*40.f;float edgeFactor=smoothstep(30.f-borderWarp,10.f,borderDist);float colorLerp=remap(edgeFactor,0.f,1.f,clamp(0.6f+lineWeightNoise-opacityNoise+intensity+brightness,0.f,1.f),1.f);vec3 lineColor=mix(hsl2rgb(lineBaseColor),hsl2rgb((color)),colorLerp);float lineFactor=aastep(lineWeight*2.f,lineDist);return rgb2hsl(mix(lineColor,hsl2rgb(color),lineFactor));}vec2 pinchUV(vec2 uv){vec2 center=vec2(scaledResolution.x/2.f,scaledResolution.y/2.f);vec2 toCenter=center-uv;float distance=length(toCenter);float influence=remap(pow(distance,1.35f),0.f,scaledResolution.y/2.f,0.001f,.0f);return uv-(toCenter*influence);}vec2 lightBend(vec2 uv){if(isBackground==1)return uv;vec2 warpOffset=vec2(remap(randomValues[18],0.f,1.f,-1e3f,1e3f),remap(randomValues[19],0.f,1.f,-1e3f,1e3f));vec2 warpOffset2=vec2(remap(randomValues[20],0.f,1.f,-1e1f,1e1f),remap(randomValues[21],0.f,1.f,-1e1f,1e1f));vec2 pos=((uv+warpOffset)/1e4f);float direction=snoise2D((pos*4.f)+warpOffset2)*(2.f*PI);vec2 vector=vec2(cos(direction),sin(direction));float warpAmount=randomValues[22]*2.f;pos+=(vector*warpAmount);uv+=pos;return uv;}vec2 warpUvSimple(vec2 uv){float warpStrength=8e1f*uvWarpStrength;vec2 warpSpread=vec2(1.f)*uvWarpScale;vec2 warpOffset=vec2(remap(randomValues[1],0.f,1.f,-2e3f,2e3f),remap(randomValues[2],0.f,1.f,-2e3f,2e3f));float noiseMask=snoise2D((uv/warpSpread+warpOffset)/2.6e2f)+0.2f;float noiseMask2=snoise2D((uv/warpSpread+warpOffset)/6.5e2f);float noiseWarped=snoise2D(vec2(uv.x/3e1f*noiseMask2,uv.y/12e2f*noiseMask));float noiseWarped2=snoise2D(vec2(uv.x/3e2f*noiseMask2,uv.y/12e2f*noiseMask));noiseMask=clamp(noiseMask,0.f,1e10f);float result=((noiseWarped*1.f)*(noiseWarped2*1.f))*noiseMask;uv+=result*warpStrength;return uv;}vec2 warpChoice(vec2 uv){if(isBackground!=1){uv+=(fbm(uv,2,.004f,1.f)*2.f);}if(warpLayer==0)return uv;return warpUvSimple(uv);}vec2 rotateUvs(vec2 uv,vec2 lensCenter,float lensRadius,float magnification,float rotation){if(isBackground==1)return uv;vec2 translated=uv-lensCenter;float dist=length(translated);float normalizedDist=dist/lensRadius;if(normalizedDist>1.f)return uv;float angle=rotation*pow((1.f-normalizedDist),3.f);mat2 rot=mat2(cos(angle),-sin(angle),sin(angle),cos(angle));vec2 rotatedTranslated=(rot*translated)+lensCenter;return rotatedTranslated;}float getColourPaletteSwapWarp(vec2 uv){if(paletteSwapWarpEnabled==0)return 0.f;float warpOffset=remap(randomValues[10],0.f,1.f,-1e4f,1e4f);float noiseOffset=paletteSwapNoiseOffset*1e2f;float noiseMult=snoise2D((uv+warpOffset)/6e1f*paletteSwapWarpScale);float noiseMult2=snoise2D((uv+warpOffset)/(6e1f+noiseOffset)*paletteSwapWarpScale);float warpOffsetNoise=noiseMult*noiseMult2;warpOffsetNoise=smoothstep(0.f,paletteSwapArmWidth,warpOffsetNoise);float result=aastep(0.01f,warpOffsetNoise);if(paletteSwapInverted==1){return result;}else{return 1.f-result;}}vec3 noisePass(vec2 uv,vec3 color,float influence,int index){uv=uv+remap(randomValues[10+index],0.f,1.f,1.f,1e6f);float noiseMask=smoothstep(0.f,0.3f,fbm(uv,3,.01f,1.0f));float noiseMaskLarge=smoothstep(0.f,0.1f,fbm(uv,7,.04f,1.0f));float bigMask=noiseMask*noiseMaskLarge;float genericNoiseDivisor=4.f;float lumDarkDivisor=isBackground==1 ? 40.f : 35.f;float lumLightDivisor=isBackground==1 ? 30.f : 20.f;float subtleLuminanceWarpDark=fbm(uv,10,0.004f,.01f)/lumDarkDivisor;float subtleLuminanceWarpLight=fbm(uv,12,0.003f,.01f)/lumLightDivisor;float detailedLuminanceWarpDark=(fbm(uv,5,0.01f,.00001f)*bigMask)/20.f;float detailedLuminanceWarpLight=(fbm(uv,8,0.02f,.00001f)*bigMask)/25.f;float noisierValueLight=aastep(0.4f,fbm(uv,4,0.28f,1.0f))/11.f;float noisierValueDark=aastep(0.4f,fbm(uv,4,0.24f,1.0f))/15.f;float genericNoiseLight=aastep(0.6f,fbm(uv,6,0.35f,1.0f))/genericNoiseDivisor;float genericNoiseDark=aastep(0.6f,fbm(uv,12,0.33f,1.0f))/(genericNoiseDivisor*2.f);float luminanceShift=-subtleLuminanceWarpDark;luminanceShift-=subtleLuminanceWarpLight;luminanceShift-=detailedLuminanceWarpDark;luminanceShift+=detailedLuminanceWarpLight;luminanceShift+=noisierValueLight;luminanceShift-=noisierValueDark;luminanceShift+=genericNoiseLight;luminanceShift-=genericNoiseDark;float saturationShift=(subtleLuminanceWarpDark/2.f);vec3 outColor=vec3(color.x,color.y+saturationShift,color.z+luminanceShift);vec3 noisyBackground=vec3(backgroundColor.x,backgroundColor.y+saturationShift,backgroundColor.z+luminanceShift);float nastyMarksMoiseMask=smoothstep(0.4f,0.41f,fbm(uv,20,.005f*noiseMask,.0001f));float nastyMarks=aastep(-0.54f,fbm(uv*nastyMarksMoiseMask,12,.04f,0.001f)*nastyMarksMoiseMask);outColor=rgb2hsl(mix(hsl2rgb(noisyBackground),hsl2rgb(outColor),clamp(nastyMarks,0.8f,1.f)));return outColor;}vec3 addMarksAndScratches(vec2 uv,vec3 color,int offset){float warpOffset=remap(randomValues[offset+26],0.f,1.f,0.1f,0.15f);float warpSpread=remap(randomValues[offset+1],0.f,1.f,20.f,30.f);vec3 warpColor=highlightColor;vec2 warpOffsetOffsets=vec2(remap(randomValues[offset+24],0.f,1.f,-1e2f,1e2f),remap(randomValues[offset+28],0.f,1.f,-1e2f,1e2f));float warpSlide=-2.7f;float spreadInfluce=remap(randomValues[offset+27],0.f,1.f,40.f,50.f);float warpOffsetNoiseInfluence=snoise2D((uv+warpOffsetOffsets)/warpSpread/spreadInfluce)-warpSlide;vec2 uvOffset=(uv*warpOffsetNoiseInfluence);float warpOffsetNoise=snoise2D((uvOffset+remap(randomValues[offset+25],0.f,1.f,-1e2f,1e2f))/warpSpread)-warpOffset-(warpSlide/2.f);vec3 colorLerp=mix(hsl2rgb(warpColor),hsl2rgb(color),0.1f);return rgb2hsl(mix(colorLerp,hsl2rgb(color),aastep(.025f,warpOffsetNoise)));}vec2 waveUv(vec2 uv){if(isBackground==1){return uv;}float lookupRemap=remap(randomValues[10],0.f,1.f,-1e3f,1e3f);float influence=clamp(snoise2D((uv+lookupRemap)/1e3f),0.f,1.f);if(waveNoiseMapEnabled==0)influence=.9f+(influence/10.f);float strength=(gridWidth/(waveWarpDivisor*PI)-2.f)*influence;float sinX=sin(waveWarpXMult*PI*((uv.x-gridMarginX)/gridWidth))*strength;float sinY=sin(waveWarpYMult*PI*((uv.y-gridMarginY)/gridWidth))*strength;vec2 result=vec2(uv);if(waveWarpX==1)result.x=uv.x+sinX;if(waveWarpY==1)result.y=uv.y+sinY;if(waveOffAxisY==1)result.y=uv.y+sinX;if(waveOffAxisX==1)result.x=uv.x+sinY;return result;}vec2 spiralizeUV(vec2 uv){if(uvSpiralizeEnabled==0){return uv;}int count=0;bool useMap=uvSpiralizeNoiseMapEnabled==1;for(float x=gridWidth/2.f;x<scaledResolution.x;x+=gridWidth*4.f){for(float y=gridWidth/2.f;y<scaledResolution.y;y+=gridWidth*4.f){vec2 pos=vec2(x+gridMarginX+(gridWidth/2.f),y+gridMarginY+(gridWidth/2.f));float lookup=useMap ? uvSpiralMap[count]: randomValues[count];if(lookup>0.625f){float radius=remap(randomValues[count+2],0.f,1.f,gridWidth*2.f,gridWidth*6.f)*uvSpiralizeScale;float strength=remap(randomValues[count+6],0.f,1.f,-6.f,6.f)*uvSpiralizeStrength;uv=rotateUvs(uv,pos,radius,0.f,strength);}count++;}}return uv;}vec4 mainRender(vec2 screenUv){vec2 uv=warpChoice(screenUv);vec2 px=1.f/resolution*scaledResolution;uv=spiralizeUV(uv);uv=pinchUV(uv);uv=lightBend(uv);uv=waveUv(uv);float minDist=1e20f;float prevPolygonDist=1e20f;float minSelfDist=1e20f;float currDist;float alphaBlend=0.f;int secondClosestPolyEdgeIndex=-1;int closestPolyEdgeIndex=-1;int insidePolyIndex=-1;const float distanceThreshold=1.f/9.f;for(int i=0;i<numPolygons;i++){uvec2 polygonIndicies=polyIndices[i];int offset=int(polygonIndicies.x);int vertexCount=int(polygonIndicies.y);int intersections=0;currDist=1e20f;for(int j=0;j<vertexCount;j++){vec2 lineStart=polyVertices[j+offset];vec2 lineEnd=polyVertices[((j+1)% vertexCount)+offset];currDist=min(currDist,pointLineSegSDF(uv,lineStart,lineEnd));if(isIntersecting(uv,lineStart,lineEnd)){intersections++;}}if(intersections % 2==1){insidePolyIndex=i;minSelfDist=currDist;}if(currDist<minDist+distanceThreshold){prevPolygonDist=minDist;secondClosestPolyEdgeIndex=closestPolyEdgeIndex;minDist=currDist;closestPolyEdgeIndex=i;}}int currPolyIndex=insidePolyIndex % paletteAccentArrayLength;vec3 currentColor=currPolyIndex>=0 ? paletteAccentArray[currPolyIndex]: backgroundColor;vec3 closestOtherColor=closestPolyEdgeIndex>=0 ? paletteAccentArray[closestPolyEdgeIndex % paletteAccentArrayLength]: backgroundColor;vec3 currentColorAlt=insidePolyIndex>=0 ? altPaletteAccentArray[insidePolyIndex % altPaletteAccentArrayLength]: backgroundColor;vec3 closestOtherColorAlt=closestPolyEdgeIndex>=0 ? altPaletteAccentArray[closestPolyEdgeIndex % altPaletteAccentArrayLength]: backgroundColor;int currentDetail=detailArray[insidePolyIndex % numPolygons];int closestOtherDetail=detailArray[closestPolyEdgeIndex % numPolygons];bool skipPolyDraw=currentDetail==3;bool skipPolyDrawClosestOtherDetail=closestOtherDetail==3;float offsetWarp=getColourPaletteSwapWarp(screenUv);currentColor=rgb2hsl(mix(hsl2rgb(currentColor),hsl2rgb(currentColorAlt),offsetWarp));closestOtherColor=rgb2hsl(mix(hsl2rgb(closestOtherColor),hsl2rgb(closestOtherColorAlt),offsetWarp));vec3 color=currentColor;if(skipPolyDraw||isBackground==1){currentColor=backgroundColor;}if(skipPolyDrawClosestOtherDetail||isBackground==1){closestOtherColor=backgroundColor;}bool isInsidePoly=insidePolyIndex>-1;float sdfBlendDist=.1f;float lineWeight=lineThickness+((snoise2D(uv/60.f)+.5f)*.2f);float lineFactor=aastep(lineWeight,minDist);if(isInsidePoly){alphaBlend=1.f;float dist=prevPolygonDist>(minDist+sdfBlendDist)? sdfBlendDist : minSelfDist;float colorBlend=clamp(aastep(sdfBlendDist,dist),0.f,1.f);color=rgb2hsl(mix(hsl2rgb(closestOtherColor),hsl2rgb(currentColor),colorBlend));}else{color=closestOtherColor;alphaBlend=aastep(-(drawOutlines==1 ? 1.f-lineFactor :(px.y*(pixelAA))),-minDist);}if(drawOutlines==1){float lineLerp=clamp(lineContrast+snoise2D(uv/.2f)*0.15f,0.f,1.f);vec3 lineMixRGB=mix(hsl2rgb(color),hsl2rgb(lineColor),lineLerp);color=rgb2hsl(mix(hsl2rgb(color),lineMixRGB,1.f-lineFactor));}if(alphaBlend<=0.f){outColor=vec4(0.f);return outColor;}bool isInMargin=false;if(margin>0.f){float marginLinePos=margin+(lineThickness*2.f);if(strokeBorder==1){if(screenUv.x<marginLinePos||screenUv.x>scaledResolution.x-marginLinePos||screenUv.y<marginLinePos||screenUv.y>scaledResolution.y-marginLinePos){vec3 lineMixRGB=mix(backgroundColor,hsl2rgb(lineColor),lineContrast+0.2f);color=lineMixRGB;}}if(screenUv.x<margin||screenUv.x>scaledResolution.x-margin||screenUv.y<margin||screenUv.y>scaledResolution.y-margin){isInMargin=true;color=backgroundColor;}}float shadeWarp=snoise2D(screenUv/1.5e2f)*8.f;float shadeFactor=minSelfDist==1e20f ? 0.f : minSelfDist;float innerShadeFactor=skipPolyDraw ? 0.f : smoothstep(30.f,0.0f,shadeFactor+shadeWarp);float innerShadeFactorEdges=skipPolyDraw ? 0.f : smoothstep(10.f,0.0f,shadeFactor+(shadeWarp/1.2f));float innerShadeComposite=max(innerShadeFactor*0.1f,innerShadeFactorEdges*0.13f)*shadingStrength;float brightnessOffset=shadingStrength*0.05f;float saturationOffset=-0.025f;color=vec3(color.x,color.y+saturationOffset+(innerShadeComposite*.02f),color.z-(innerShadeComposite)+brightnessOffset);for(int i=0;i<3;i++){if(isBackground!=1&&!isInMargin&&!skipPolyDraw){color=addMarksAndScratches(screenUv,color,i+3);}}int noiseOffsetIndex=margin>0.f||skipPolyDraw ? 0 : currPolyIndex;bool gridBleedThroughEnabled=gridBleedThrough==1||skipPolyDraw;if(drawGridDivisions>0){color=drawGridLines(screenUv,color,1.f,1.f,lineColor,gridBleedThroughEnabled);}if(drawGridDivisions>1){color=drawGridLines(screenUv,color,2.f,.89f,lineColor,gridBleedThroughEnabled);}if(drawGridDivisions>2){color=drawGridLines(screenUv,color,4.f,.84f,lineColor,gridBleedThroughEnabled);}color=noisePass(screenUv,color,minSelfDist,noiseOffsetIndex);return mix(vec4(hsl2rgb(color),0.f),vec4(hsl2rgb(color),1.f),alphaBlend);}float randomNonDet(vec2 st){return fract(sin(dot(st.xy,vec2(12.9898f,78.233f)))*43758.5453123f);}vec4 adjustContrast(vec4 color,float factor){vec3 adjustedColor=(color.rgb-0.5f)*factor+0.5f;return vec4(adjustedColor,color.a);}vec4 desaturateRGBA(vec4 color,float factor){float gray=dot(color.rgb,vec3(0.299f,0.587f,0.114f));vec3 desaturatedColor=mix(color.rgb,vec3(gray),factor);return vec4(desaturatedColor,color.a);}vec4 postProcess(vec4 color){if(desaturate==1){vec4 newColor=color;newColor=desaturateRGBA(newColor,.98f);newColor=adjustContrast(newColor,1.2f);vec3 lumClamp=rgb2hsl(newColor.rgb);lumClamp=clamp(lumClamp,0.f,1.f);lumClamp.z=remap(lumClamp.z,0.f,1.f,0.1f,.95f);newColor=vec4(hsl2rgb(lumClamp),color.a);color=newColor;}else{color=adjustContrast(color,1.025f);}return color;}void main(){const vec2 H2=vec2(0.5698402909980532f,0.7548776662466927f);vec2 px=1.f/resolution*scaledResolution;px*=pixelAA;vec2 uv=gl_FragCoord.xy/resolution*scaledResolution;const float samples=6.f;vec4 sumColour;vec2 d0=vec2(randomNonDet(uv),randomNonDet(uv+1.f));for(float i=0.f;i<samples;i++){vec2 d=fract(i*H2+d0)-.5f;vec4 sampleColor=mainRender(d*px+uv);sampleColor.rgb*=aastep(0.5f,sampleColor.a);sumColour+=sampleColor;}vec4 averageColor=sumColour/samples;if(averageColor.a>0.01f){averageColor.rgb/=averageColor.a;}else{discard;}float gammaRemap=desaturate==1 ? 0.95f : 1.05f;vec4 result=vec4(pow(clamp(averageColor,0.f,1.f),vec4(1.f/gammaRemap)));vec4 postProcssed=clamp(postProcess(result),0.f,1.f);outColor=postProcssed;}");
        let spiralNoiseStats = getNoiseStats(uvSpiralMapScale, 100, 0), spiralMapIndex = 0;
        for (let sampleX = cellWidthPx / 2; sampleX < designWidth; sampleX += 4 * cellWidthPx)
            for (let sampleY = cellWidthPx / 2; sampleY < designHeight; sampleY += 4 * cellWidthPx)
                uvSpiralMap[spiralMapIndex] = remapClamped(sampleValueNoise(sampleX / uvSpiralMapScale, sampleY / uvSpiralMapScale, 0), spiralNoiseStats.min, spiralNoiseStats.max, 0, 1),
                    spiralMapIndex++;
        let attemptsRemaining = 1e8, emptyCells = collectEmptyGridCells(polygonGroups), totalGridCells = gridColumns * gridRows, candidateDirections = rotateArrayMany(DIAGONAL_DIRECTIONS, randomSource.int(0, ALL_DIRECTIONS.length - 2)), directionHistogram = [];
        for (; (totalGridCells - emptyCells.length) / totalGridCells < targetFillPercent / 100 && attemptsRemaining-- > 0;) {
            let frontierCells = collectFrontierCells(!0), frontierIndex = 0, selectedFrontier = randomSource.weightedChoice([frontierCells.length ? 8 : 0, frontierCells[frontierIndex]], [frontierCells.length > 0 ? 0 : 1, {
                    pt: [randomSource.int(0, gridColumns), randomSource.int(0, gridRows)],
                    dir: randomSource.choice(DIAGONAL_DIRECTIONS)
                }]), shapeBuilder = randomSource.weightedChoice([boxShapeWeight, buildBoxShapeGroup], [steppedShapeWeight, buildSteppedShapeGroup], [cutCornerShapeWeight, buildCutCornerShapeGroup]), directionNoiseOffset = 250, directionNoiseStats = getNoiseStats(extrusionNoiseScale, candidateDirections.length, directionNoiseOffset), extrusionDirection = candidateDirections[e(remapClamped(sampleValueNoise(gridXToPx(selectedFrontier.pt[0]) / extrusionNoiseScale, gridYToPx(selectedFrontier.pt[1]) / extrusionNoiseScale, directionNoiseOffset), directionNoiseStats.min, directionNoiseStats.max, 0, candidateDirections.length - 1)) % candidateDirections.length];
            directionHistogram[extrusionDirection] ? directionHistogram[forcedExtrusionDirection || extrusionDirection]++ : directionHistogram[forcedExtrusionDirection || extrusionDirection] = 1;
            let shapeNoiseOffset = 100, widthStats = getNoiseStats(widthNoiseScale, maxShapeWidthCells, shapeNoiseOffset), heightStats = getNoiseStats(heightNoiseScale, 10 * shapeNoiseOffset), snappedGridX = snapToStep(selectedFrontier.pt[0], 1), snappedGridY = snapToStep(selectedFrontier.pt[1], 1), shapeWidth = e(remapClamped(sampleValueNoise(snappedGridX / widthNoiseScale, snappedGridY / widthNoiseScale, shapeNoiseOffset), widthStats.min, widthStats.max, 1, maxShapeWidthCells)), shapeHeight = e(remapClamped(sampleValueNoise(snappedGridX / heightNoiseScale, snappedGridY / heightNoiseScale, 10 * shapeNoiseOffset), heightStats.min, heightStats.max, 1, maxShapeHeightCells)), shapeConfig = {
                gx: snappedGridX,
                gy: snappedGridY,
                extrusionDirection: forcedExtrusionDirection || extrusionDirection,
                extrusionLength: randomSource.weightedChoice(...extrusionLengthWeights),
                gw: shapeWidth,
                gh: shapeHeight,
                stepCount: randomSource.int(2, maxStepCount),
                stepDirection: forcedStepDirection || extrusionDirection
            };
            shapeBuilder == buildCutCornerShapeGroup && (shapeConfig.gw = 1, shapeConfig.gh = 1), shapeBuilder == buildSteppedShapeGroup && (shapeConfig.gw = 2, shapeConfig.gh = 1);
            let shapeGroup = shapeBuilder(shapeConfig), echoCopies = [];
            if (randomSource.bool(echoCopyChance)) {
                const echoVector = directionVector(randomSource.choice(candidateDirections), gridWidthToPx(randomSource.choice([2, 4])));
                for (let maxCopyIndex = randomSource.int(1, maxEchoCopies), copyIndex = 0; copyIndex <= maxCopyIndex; copyIndex++) {
                    let clonedGroup = deepCloneJson(shapeGroup);
                    clonedGroup = clonedGroup.map(polygon => (polygon.poly = polygon.poly.map(point => {
                        const [pointX, pointY] = point, [offsetX, offsetY] = echoVector;
                        return [pointX + offsetX * copyIndex, pointY + offsetY * copyIndex];
                    }), polygon.id = allocatePolygonId(), polygon)), echoCopies.push(clonedGroup);
                }
            }
            [shapeGroup, ...echoCopies].map(group => {
                if (randomSource.bool(polygonPruneChance) && group.length > 1)
                    for (let pruneIndex = 0; pruneIndex < e(group.length - 1); pruneIndex++)
                        group.splice(randomSource.int(0, group.length - 1), 1);
            }), polygonGroups = [...polygonGroups, shapeGroup, ...echoCopies.reverse()], emptyCells = collectEmptyGridCells(polygonGroups);
            let fillPercent = (totalGridCells - emptyCells.length) / totalGridCells;
            yield fillPercent;
        }
        let meanDirectionCount = Object.values(directionHistogram).reduce((total, count) => total + count, 0) / Object.keys(directionHistogram).length;
        if (directionHistogram?.upLeft > meanDirectionCount && useDiagonalLabelOffsets(), enableGridReplication) {
            let [e, t] = replicationTileSize, o = 0, r = 0, n = assignPolygonDetailMode(polygonGroups, PolygonDetailMode.none, DetailSelectionMode.gridCoords, [[0, 0], [e, t]]);
            n = shuffleCopy(n).slice(0, e * t);
            let l = [];
            for (let a = o; a <= gridColumns + i(2 * e); a += e)
                for (let e = r; e <= gridRows + i(2 * t); e += t)
                    rotateArrayMany(n, a + e).map(t => {
                        let o = deepCloneJson(t);
                        o.map(t => (t.poly = t.poly.map(t => {
                            const [o, r] = t;
                            return [o + gridWidthToPx(a), r + gridWidthToPx(e)];
                        }), t.id = allocatePolygonId(), t)), l.push(o);
                    });
            polygonGroups = l;
        }
        polygonGroups = polygonGroups.filter(e => {
            for (let t of e)
                if (polygonTouchesBackgroundFrame(t.poly))
                    return !0;
            return !1;
        }), polygonGroups = polygonGroups.filter(e => e.length > 0), applyDetailPass && assignPolygonDetailMode(polygonGroups, PolygonDetailMode.remove);
        const c = enableGridReplication ? polygonGroups : shuffleCopy(polygonGroups);
        polygonGroups = [[buildBackgroundPolygon()], ...c];
    }();
    let o = "Computing";
    updateLoadingOverlay(0, o);
    let r = () => {
        const e = now();
        let n = !1, i = 0;
        for (; !n && now() - e < 50;) {
            const e = t.next();
            i = e.value || 0, n = e.done;
        }
        n ? drawScene() : (updateLoadingOverlay(clamp(s(100 * i), 0, 100), o), requestNextFrame(r));
    };
    r();
}, drawScene = () => {
    if (abortRequested)
        return;
    updateLoadingOverlay(0, "Drawing");
    let e = () => {
        const t = now();
        let o = !1;
        for (; !o && now() - t < 50;)
            o = renderNextPolygonGroup();
        o ? finalizeRender() : (updateLoadingOverlay(s(renderedGroupIndex / polygonGroups.length * 100), "Drawing"), requestNextFrame(e));
    };
    e();
};
document.complete = !1;
now();
const finalizeRender = () => {
    document.body.removeChild(document.getElementById("loading")), document.complete = !0,
        now();
};
var rr;
((t = 2150) => {
    const { innerWidth: o, innerHeight: r } = window;
    canvas = document.createElement("canvas"), canvas.style.backgroundColor = "#000", canvasStyle = canvas.style,
        gl = canvas.getContext("webgl2", {
            antialias: !1,
            depth: !1,
            preserveDrawingBuffer: !0,
            premultipliedAlpha: !1,
            alpha: !1
        }), gl || failRendering("🚨 No WebGL2 support detected 🚨"), "drawingBufferColorSpace" in gl ? gl.drawingBufferColorSpace = "display-p3" : failRendering("🚨 No P3 Colour support detected 🚨"),
        gl.enable(gl.BLEND), gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA), gl.clearColor(1, 1, 1, 1),
        gl.clear(gl.COLOR_BUFFER_BIT), document.body.appendChild(canvas), designWidth = e(t * designAspectRatio), designHeight = e(t),
        o < r * designAspectRatio ? (viewportHeight = e(1.5 * o), viewportWidth = e(o)) : (viewportHeight = e(r - 0), viewportWidth = e((r - 0) * designAspectRatio)),
        canvas.width = e(viewportWidth * effectivePixelRatio), canvas.height = e(viewportHeight * effectivePixelRatio), canvasStyle.width = viewportWidth + "px", canvasStyle.height = viewportHeight + "px";
})(), randomSource = new DualHashRandom(rr || tokenHash), (() => {
    let e = document.createElement("a");
    addEventListener("keydown", t => {
        if ("s" === t.key) {
            e.setAttribute("download", `${tokenHash}.png`);
            let t = canvas.toDataURL("image/png").replace(/^data:image\/png/, "data:application/octet-stream");
            e.setAttribute("href", t), e.click();
        }
    });
})(), (() => {
    renderSeed = randomSource.dec();
    for (let e = 0; e < 500; e++)
        shaderRandomValues.push(randomSource.dec());
    activePalette = randomSource.choice(AUTHORED_PALETTES);
    let e = randomSource.weightedChoice([3, configureSetupProfileA], [4, configureSetupProfileB], [5, configureSetupProfileC], [5, configureSetupProfileD]);
    paletteSimilarityWeights.h = randomSource.num(.9, 1), paletteSimilarityWeights.s = randomSource.num(.9, 1);
    for (let e of Object.keys(labelLightnessOffsets)) {
        const t = labelLightnessOffsets[e] > 0;
        "bg" != e && "front" != e && (labelLightnessOffsets[e] = t ? labelLightnessOffsets[e] + .03 : labelLightnessOffsets[e] - .015);
    }
    uvSpiralMapScale = designWidth / 8, e(), "upLeft" == forcedExtrusionDirection && useDiagonalLabelOffsets(), useGeneratedPalette = activePalette.suitability == PaletteSuitability.generative || randomSource.bool(50),
        paletteVariantPercent[PaletteCategory.base] = pickPaletteCountPercent(), paletteVariantPercent[PaletteCategory.alt] = 10 == paletteVariantPercent[PaletteCategory.base] && randomSource.bool(50) ? 10 : pickPaletteCountPercent(), drawGridDivisions = randomSource.int(1, 3),
        singlePaletteMode && (shadingStrength = .1, paletteLightnessJitter = 0, resetLabelBias || (labelLightnessOffsets = {
            up: 0,
            down: 0,
            left: 0,
            right: 0,
            upLeft: 0,
            upRight: 0,
            downLeft: 0,
            downRight: 0,
            front: 0,
            bg: 0
        })), allowFractionalExtrusions || (extrusionLengthWeights = extrusionLengthWeights.filter(([e, t]) => !(t % 1)));
})(), requestNextFrame && requestNextFrame(() => {
    showLoadingOverlay(), computeScene();
});
