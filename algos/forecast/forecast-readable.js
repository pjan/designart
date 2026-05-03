// ═══════════════════════════════════════════════════════════════════════
// FORECAST — Readable version with descriptive variable and function names
// Based on the on-chain generator by Manuel Larino (Art Blocks project 470)
// Source: https://generator.artblocks.io/1/0xababababab20053426ad1c782de9ea8444358070/470000000
// License: CC BY-NC 4.0
// See FORECAST_ALGORITHM.md for full documentation
// ═══════════════════════════════════════════════════════════════════════
//
// Usage: load this file with p5.js v1.0.0.
// Set tokenData.hash to a 66-char hex string ("0x" + 64 hex chars) to reproduce
// a specific piece, or change the hash for exploration.
//
// Key systems:
//   - Dual SFC32 PRNG (Art Blocks standard Random class)
//   - 16 weather-themed color palettes (weighted random selection)
//   - 28 cloud type templates defining arc arrangements
//   - Rain simulation: 8 rain types × 6 direction variants
//   - Hurricane/cyclone special modes (spiral/drift attractors)
//   - Perlin noise weather forecast (barometric pressure + rainfall %)
//   - Multi-pass rendering pipeline (renderStep 0–9)
//
// Naming conventions:
//   Functions:    verb-phrase camelCase (renderFog, drawSparkleDots, computeGapLength)
//   Globals:      noun-phrase camelCase (cloudVolumeTier, barometricPressure, rainAngle)
//   Palette keys: descriptive (name, weight, inkColor, paperColor, bgCircleColors, ...)
//   Rectangles:   descriptive (gridCol, gridRow, gridWidth, gridHeight, arcType, layer)
//   Bubbles:      descriptive (pos, radius, area)
// ═══════════════════════════════════════════════════════════════════════

// --- Token input ---
// Set hash to reproduce a specific piece (66 chars: "0x" + 64 hex)
let tokenData = {
    tokenId: "470000000",
    hash: "0xfb9ff8c6bd1f1a4c203b1fdbaef9ed9d71227b8af1daddfafb6dd81b6627abf4"
};

function setup() {
    let e = getURLParams();
    ratio = e.ratio ? int(e.ratio) : 0, frameRate(5), prng = new Random;
    const r = parseInt(tokenData.hash.slice(0, 16), 16);
    noiseSeed(r), drawEllipse = ellipse, colorMode(HSB), noiseScaleH = prng.rn(30, 45), noiseScaleV = prng.rn(55, 65);
    let a = prng.e([0, 0, 1]);
    for (let e = 0; e < 410; e++) precomputedRandom.push(prng.rd());
    noiseDetail(1), 0 == ratio ? (outputWidth = 1440, outputHeight = 1920) : 1 == ratio ? (outputWidth = 1440, outputHeight = 2560) : (outputWidth = 1920, outputHeight = 1920), aspectRatio = outputHeight / outputWidth;
    const t = windowWidth < windowHeight / aspectRatio ? windowWidth : windowHeight;
    windowWidth * aspectRatio < windowHeight ? createCanvas(t, t * aspectRatio) : createCanvas(t / aspectRatio, t), angleMode(DEGREES);
    const c = pixelDensity();
    pixelDensity(2 * c), outputWidth = 1440, outputHeight = 1920, aspectRatio = outputHeight / outputWidth;
    let d = [{
            name: "Unforgettable Summers",
            weight: 2,
            fillColor: "#ccd8c6",
            inkColor: "#1e846d",
            paperColor: "#e5eae0",
            bgRectColor: "#e5eae0",
            bgCircleColors: ["#e5eae0", "#e5eae0", "#e5eae0", "#e5eae0", "#e5eae0", "#e5eae0", "#e5eae0", "#b0cfa8", "#b0cea3", "#deda98", "#bdd46e", "#cfdb91", "#d8e0bb", "#c9dac1"],
            fgCircleColors: ["#ccd8c6", "#ccd8c6", "#ccd8c6", "#ccd8c6", "#ccd8c6", "#c7d499", "#9fc7a8", "#9ecba0", "#c5d2bf", "#d9de9e", "#e1bf6e", "#bbd773", "#d7e0ac", "#d9e2bb", "#c6d9bd"],
            sparkleColorsLight: ["#a3b757", "#2f9d6f", "#63ac76", "#085551", "#e7b828", "#d58f00", "#9cc91e", "#c2d854", "#cfd9a4", "#a8cca2", "#004945", "#85ba8b"],
            sparkleColorsDark: ["#056859", "#a8bc5d", "#2ba374", "#63b173", "#024b48", "#e7af28", "#e29e08", "#d38700", "#91c305", "#77ad13", "#bbcb20", "#bcd05a", "#d3deab", "#9fca97", "#03615c", "#004945"],
            extraBgColor: "#e5eae0",
            uiColor: "#e5eae002"
        }, {
            name: "Galicia",
            weight: 2,
            fillColor: "#eff3e5",
            inkColor: "#9eb797",
            paperColor: "#f6f7f3",
            bgRectColor: "#f6f7f3",
            bgCircleColors: ["#e9f2df", "#ebf5e2", "#e4eddb", "#d8e0cf", "#dfe8d6", "#d0d9c8", "#c4d9ba", "#b6d1ad", "#b5c8ac", "#adc7a5", "#a6bf9e"],
            fgCircleColors: ["#e9f2df", "#ebf5e2", "#e4eddb", "#d8e0cf", "#dfe8d6", "#d0d9c8", "#c4d9ba", "#b6d1ad", "#b5c8ac", "#adc7a5", "#a6bf9e"],
            sparkleColorsLight: ["#d9eb7c", "#d1e632", "#cdea8a", "#007a78", "#12a884", "#329971", "#4bb589", "#7ccab3"],
            sparkleColorsDark: ["#ddef80", "#d5ed41", "#bfe980", "#006f72", "#129f81", "#2e8d72", "#43aa6e", "#66bca5"],
            uiColor: "#f6f7f302"
        }, {
            name: "Happy Sunset",
            weight: 1,
            fillColor: "#fdc580",
            inkColor: "#ff613b",
            paperColor: "#f9dab3",
            bgRectColor: "#f9dab3",
            bgCircleColors: ["#f9dab3", "#f9dab3", "#f9dab3", "#f1d9a0", "#fdb784", "#fccf7a", "#f2d379", "#ffbb84"],
            fgCircleColors: ["#fdc580", "#fdc580", "#eed69c", "#fda96b", "#ffb373", "#fdca63", "#f2d379", "#faa66a"],
            sparkleColorsLight: ["#e6d48c", "#ff613b", "#ffa73b", "#ffbf2d", "#e9c944", "#fa843a", "#ef6500", "#fe7d00", "#fe9914", "#fd834d", "#fd6c53", "#fa5536", "#ffe4a7"],
            sparkleColorsDark: ["#eadc95", "#f3552b", "#ffa038", "#ffba29", "#ffaa17", "#fd7826", "#fb5c3d", "#ef5200", "#fe6900", "#fe8714", "#fd754d", "#fd5e53", "#fa4536", "#ffdd92"],
            uiColor: "#f9dab302"
        }, {
            name: "Gloom",
            weight: 1,
            fillColor: "#202020",
            inkColor: "#626262",
            paperColor: "#1b1b1b",
            bgRectColor: "#1b1b1b",
            bgCircleColors: ["#1d1d1d", "#212121", "#1c1c1c", "#303030"],
            fgCircleColors: ["#1d1d1d", "#292929", "#303030", "#383838"],
            sparkleColorsLight: ["#131313", "#353535", "#2c2c2c", "#3d3d3d", "#505050"],
            sparkleColorsDark: ["#7c7c7c", "#585858", "#1a1a1a", "#292929", "#404040", "#242424", "#3b3b3b", "#171717"],
            uiColor: "#1b1b1b02"
        }, {
            name: "Muddy Monday",
            weight: 3,
            fillColor: "#edefdc",
            inkColor: "#a39d5a",
            paperColor: "#f4f5ee",
            bgRectColor: "#f4f5ee",
            bgCircleColors: ["#f4f5ee", "#ebead0", "#e3e1c6", "#f5f1c7", "#f4f7e3", "#ecebc7"],
            fgCircleColors: ["#cbc484", "#f8fbe8", "#cbc484", "#b4aa67", "#c0b776", "#d9e9b1", "#d1d098", "#e8d86a", "#f0f0d7", "#f2f5cb", "#d0c66a", "#e0ddb6", "#d3cea5", "#d9d6ae", "#e8f2cf", "#f0e8a7"],
            sparkleColorsLight: ["#e07704", "#fdb41f", "#a43102", "#a65108", "#592100", "#9d9006", "#f9ec9d", "#ff815f", "#9ec489", "#ffbfa9", "#e3dd1f"],
            sparkleColorsDark: ["#db7009", "#f2b12b", "#9d2c06", "#9b4b06", "#602a04", "#b47a2c", "#fbeea8", "#f87c5b", "#9abe86", "#ffbaa3", "#ddd806", "#ddd806", "#4f2203"],
            uiColor: "#f4f5ee01"
        }, {
            name: "Melancholy",
            weight: 3.4,
            fillColor: "#d4dbdb",
            inkColor: "#3f747a",
            paperColor: "#e5e5e4",
            bgRectColor: "#e5e5e4",
            bgCircleColors: ["#e5e5e4", "#e5e5e4", "#b6d0cf", "#a5c4c9", "#bfd1d0"],
            fgCircleColors: ["#c4d8d7", "#b3cbcb", "#bed0cf", "#a5c4c9", "#d4dbdb"],
            sparkleColorsLight: ["#428c7e", "#173a4e", "#c6d6bd", "#a0c2bb", "#084349", "#4f939b", "#0e4350", "#175160", "#aecab6", "#ddc1bd", "#65a7ac"],
            sparkleColorsDark: ["#418679", "#123448", "#cadac2", "#a6c8c1", "#508e96", "#124a58", "#0e4857", "#81b3b5", "#2d817a", "#5fa3a9"],
            uiColor: "#e5e5e402"
        }, {
            name: "Memories",
            weight: 1.5,
            fillColor: "#dadbcd",
            inkColor: "#558c99",
            paperColor: "#e5e5db",
            bgRectColor: "#e5e5db",
            bgCircleColors: ["#e5e5db", "#ddddd1", "#d9dfce", "#e0e1d6", "#e5e5db"],
            fgCircleColors: ["#5e919d", "#d7d6b8", "#1e5b72", "#ecca4b", "#5d929e", "#a9c5ad", "#f1a29b", "#ceddc4", "#d2d693"],
            sparkleColorsLight: ["#5f94a1", "#dddbac", "#205e76", "#ecc138", "#518594", "#a9c6b2", "#fe938e", "#d73a46", "#cedcc5", "#f75565", "#c7cc85"],
            sparkleColorsDark: ["#558c99", "#dfdda2", "#19556c", "#e7ba2b", "#4b8196", "#99bca4", "#fc837e", "#ce2f3b", "#c2d4b3", "#f6455d", "#bfc479", "#81a592", "#b5212d", "#c3d0a7", "#005263"],
            uiColor: "#e5e5db02"
        }, {
            name: "Monday",
            weight: 1,
            fillColor: "#e7e8de",
            inkColor: "#5b869f",
            paperColor: "#f1f1ea",
            bgRectColor: "#f1f1ea",
            bgCircleColors: ["#f1f1ea", "#d1e0dd", "#e0e7e3", "#d7dfdb", "#d7e3e0", "#a5c9cc", "#c8dada", "#b3c6c7", "#b2d0d3"],
            fgCircleColors: ["#e7e8de", "#cbd5d1", "#d9ded6", "#b0c8c8", "#bdd0cf"],
            sparkleColorsLight: ["#013256", "#074470", "#00345e", "#1c4c7b", "#0f6092", "#277299", "#1b91ae", "#59a6b9", "#559fb4", "#1681a0", "#1a89ab", "#dcbd59"],
            sparkleColorsDark: ["#146892", "#237399", "#145979", "#003a55", "#30799c", "#1e859b", "#0080ab", "#006587", "#007fa3", "#71c0cb"],
            uiColor: "#f1f1ea01"
        }, {
            name: "Allnighter",
            weight: 2,
            fillColor: "#112c3a",
            inkColor: "#7895a8",
            paperColor: "#112c3a",
            bgRectColor: "#112c3a",
            bgCircleColors: ["#112c3a"],
            fgCircleColors: ["#112c3a"],
            sparkleColorsLight: ["#23606e", "#ef9222", "#cc3d40", "#f7b45a", "#f5a499", "#1fa177", "#dc5760", "#2d7c89", "#476f2b", "#b5dcc5", "#dcdeb5", "#07242f", "#ecae21", "#1d485b", "#082129", "#62a54a", "#a8d1aa", "#247081", "#b5dcc5"],
            sparkleColorsDark: ["#206674", "#ef8b22", "#c5393b", "#f7b04f", "#faa794", "#259b75", "#e1524c", "#307784", "#4b7329", "#a8d5ba", "#dfe1b5", "#0a2732", "#f1b226", "#1c4255", "#001f29", "#5ba14f", "#acd6ae", "#217487", "#a8d5ba"],
            uiColor: "#112c3a02"
        }, {
            name: "Introspection",
            weight: 1,
            fillColor: "#dcd7da",
            inkColor: "#6a6189",
            paperColor: "#f6f3ec",
            bgRectColor: "#f6f3ec",
            bgCircleColors: ["#f6f3ec", "#c2b7ca", "#dcd2db", "#e1ded9", "#d7c9d3", "#cfcdd6", "#b8adc2", "#cccad5", "#9b95b0", "#e8e6e0"],
            fgCircleColors: ["#dcd7da", "#8b7f9c", "#b5a9c7", "#E6E6E9", "#E3E3E6", "#d5d4d9", "#c4c2cf", "#e1dfde", "#7A7EAE", "#8B8CB6", "#A7A5C3"],
            sparkleColorsLight: ["#19215F", "#262E6D", "#374381", "#43508B", "#5C699E", "#c6cb63", "#efbe56", "#A09DBC"],
            sparkleColorsDark: ["#10124B", "#202865", "#2B3775", "#3F4B87", "#515F96", "#505296"],
            uiColor: "#f6f3ec01"
        }, {
            name: "Sarasota",
            weight: 2,
            paperColor: "#eee9de",
            bgRectColor: "#eee9de",
            fillColor: "#d0e0c5",
            inkColor: "#4e91a2",
            bgCircleColors: ["#eee9de", "#eee9de", "#eee9de", "#eee9de", "#eee9de", "#eee9de", "#eee9de", "#eee9de", "#eee9de", "#eee9de", "#eee9de", "#eee9de", "#e2c003", "#90d1c2", "#8fc7a7", "#b5db9d", "#d2e4b9", "#e2dfb0", "#d3dd91", "#e5ce55", "#a6d5c3", "#b2d2b9", "#d3e0c1", "#c5dbae", "#d8dca5"],
            fgCircleColors: ["#e2c003", "#0f8296", "#33778c", "#5bc8ba", "#7ed2bb", "#8fc7a7", "#add595", "#c5ddb4", "#e2dfb0", "#d3dd91"],
            sparkleColorsLight: ["#f1a521", "#e5cd1c", "#178aa5", "#1c778b", "#47c5b6", "#7bcbb7", "#81c6a9", "#b2da97", "#c5ddb4", "#e2dfb0", "#cbd880"],
            sparkleColorsDark: ["#00556e", "#f0ca20", "#e8c703", "#12819d", "#287084", "#51c1af", "#7bcbb7", "#95ccad", "#add595", "#d2dc84"],
            uiColor: "#eee9de01"
        }, {
            name: "Rhapsody",
            weight: 1.5,
            fillColor: "#ebebeb",
            inkColor: "#0c7096",
            paperColor: "#f4f3ef",
            bgRectColor: "#f4f3ef",
            bgCircleColors: ["#ebebeb"],
            fgCircleColors: ["#ebebeb"],
            sparkleColorsLight: ["#ffb4b8", "#233448", "#f8565c", "#00a4aa", "#ffca00", "#ff8a4c", "#0ea44a"],
            sparkleColorsDark: ["#ffa8a8", "#ff7e4c", "#ff5e64", "#ffc216"],
            uiColor: "#f4f3ef02"
        }, {
            name: "Isas",
            weight: 2,
            fillColor: "#eeeee6",
            inkColor: "#284745",
            paperColor: "#fafaf7",
            bgRectColor: "#fafaf7",
            bgCircleColors: ["#EBEBE4", "#eeeee6", "#f0f0e8", "#f4f4ef", "#f7f7f2", "#fafaf7"],
            fgCircleColors: ["#EBEBE4", "#eeeee6", "#f0f0e8", "#f4f4ef", "#f7f7f2"],
            sparkleColorsLight: ["#79b9a8", "#91cabb", "#e1942e", "#e28f8b", "#294e41", "#97144e", "#dd7c7f", "#d44c3f", "#cfcb37", "#86b63a"],
            sparkleColorsDark: ["#6aafa0", "#8bc1b3", "#db8e34", "#d57941", "#28473a", "#8b1a4e", "#d5787c", "#ca493c", "#c1be2c", "#83b23e"],
            uiColor: "#fafaf702"
        }, {
            name: "Rain or Shine",
            weight: 2,
            fillColor: "#6cb1ab",
            inkColor: "#d8ecde",
            paperColor: "#d8ecde",
            bgRectColor: "#6cb1ab",
            bgCircleColors: ["#6cb1ab"],
            fgCircleColors: ["#6cb1ab", "#076d74", "#099091"],
            sparkleColorsLight: ["#c5ebcf", "#098f90", "#086872", "#ab4264", "#dbf2bb", "#c1e6b9", "#a8d111", "#c6d90a", "#e3c712", "#e0d815"],
            sparkleColorsDark: ["#068a8c", "#00727a", "#94dbb9", "#b8e4c0", "#a2cb17", "#048587", "#009e9c", "#cde038", "#005860", "#32aba7", "#004f58", "#06a5a2"],
            uiColor: "#d8ecde01"
        }, {
            name: "Umbrella Bonding",
            weight: 2,
            fillColor: "#a1c4a5",
            inkColor: "#7c9850",
            paperColor: "#b1cdb1",
            bgRectColor: "#b1cdb1",
            bgCircleColors: ["#b1cdb1"],
            fgCircleColors: ["#a1c4a5"],
            sparkleColorsLight: ["#fd9153", "#f17063", "#005817", "#00745b", "#007873", "#054242", "#136b77", "#e7d4a1", "#cf5317", "#cbdea3", "#78a313", "#d0e5c0", "#a9c359", "#357e40", "#7e284c", "#7b984f", "#bedaac"],
            sparkleColorsDark: ["#fb9858", "#ef7468", "#045319", "#008569", "#0f4e68", "#053a3a", "#0b8471", "#e7cea1", "#cf5f17", "#d5dea3", "#7aa80e", "#d9eacc", "#adc953", "#338344", "#7a2c46", "#8bac58", "#bad8ab"],
            uiColor: "#a1c4a502"
        }, {
            name: "Tuesday",
            weight: 1.5,
            fillColor: "#dcdcda",
            inkColor: "#7f7f80",
            paperColor: "#eaeaea",
            bgRectColor: "#eaeaea",
            bgCircleColors: ["#eaeaea", "#eaeaea", "#cbced0", "#c6c7ca", "#d1d9d7"],
            fgCircleColors: ["#bfc4c6", "#c2c2c5", "#b3b9bb", "#bcbfc1", "#dcdcda", "#d4dad8"],
            sparkleColorsLight: ["#2e2f3b", "#a7b0b2", "#7d838a", "#a7b1b5", "#7d828d", "#d8d8d8", "#d2d2cb", "#cad1cd", "#d9d9d2", "#252534", "#a5a9ad"],
            sparkleColorsDark: ["#6b6c7a", "#2c2a35", "#292732", "#34414f", "#95a0a2", "#646a72", "#cbd0cd", "#9597a0", "#ccd1ce", "#24222a", "#9daab0"],
            uiColor: "#eaeaea01"
        }],
        weightedPalettes = d.map(e => ({
            value: e,
            weight: e.weight
        })),
        l = weightedRandomSelect(weightedPalettes);
    selectedPalette = l, bgCircleColors = selectedPalette.bgCircleColors, fillColor = selectedPalette.fillColor, bgRectColor = selectedPalette.bgRectColor, inkColor = selectedPalette.inkColor, paperColor = selectedPalette.paperColor, fgCircleColors = selectedPalette.fgCircleColors, sparkleColorsDark = selectedPalette.sparkleColorsDark, sparkleColorsLight = selectedPalette.sparkleColorsLight, uiColor = selectedPalette.uiColor, fgColorThreshold = prng.rn(.6, .9);
    selectedPalette.name;
    for (fx = prng.e([0, 1]), fy = prng.e([0, 1]), fillStyle = prng.e([0, 1, 1, 2, 2]), strokeWeightMode = prng.e([1, 1, 2, 4, 4, 4, 5, 6, 6]), angleRandomness = prng.ri(30, 70), spiralTwist = prng.rn(2, 3), tailCount = prng.e([1, 2, 2, 2, 2]), fadeMode = "Allnighter" == selectedPalette.name ? prng.e([0, 0]) : "Gloom" == selectedPalette.name || "Isas" == selectedPalette.name || "Umbrella Bonding" == selectedPalette.name ? prng.e([0, 0, 0, 1]) : prng.e([0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2]), tailDecrement = 1 == strokeWeightMode ? 1 : 2 == strokeWeightMode ? 2 : prng.e([1, 2]), rainDirectionVariant = prng.e([0, 1, 2, 3, 4, 5]), raindropDensity = prng.e([1, 2, 2, 3, 3, 3, 4, 4, 4, 5]), cloudType = weightedRandomSelect(5 == strokeWeightMode || 6 == strokeWeightMode ? [{
            value: 7,
            weight: 1.5
        }, {
            value: 12,
            weight: 1
        }, {
            value: 13,
            weight: 1.5
        }, {
            value: 15,
            weight: 1.5
        }, {
            value: 17,
            weight: .9
        }, {
            value: 18,
            weight: 1.2
        }, {
            value: 19,
            weight: 1.2
        }, {
            value: 20,
            weight: 1
        }, {
            value: 22,
            weight: 1
        }, {
            value: 23,
            weight: 1
        }, {
            value: 24,
            weight: 1
        }, {
            value: 27,
            weight: .9
        }] : [{
            value: 1,
            weight: 1.5
        }, {
            value: 2,
            weight: 1.2
        }, {
            value: 3,
            weight: 1.2
        }, {
            value: 4,
            weight: 1
        }, {
            value: 5,
            weight: 1.2
        }, {
            value: 6,
            weight: 1
        }, {
            value: 7,
            weight: 1.5
        }, {
            value: 8,
            weight: 1
        }, {
            value: 9,
            weight: 1.2
        }, {
            value: 10,
            weight: 1.5
        }, {
            value: 11,
            weight: 1.6
        }, {
            value: 12,
            weight: 1
        }, {
            value: 13,
            weight: 1.5
        }, {
            value: 14,
            weight: 1.2
        }, {
            value: 15,
            weight: 1.5
        }, {
            value: 16,
            weight: 1.5
        }, {
            value: 17,
            weight: .9
        }, {
            value: 18,
            weight: 1.2
        }, {
            value: 19,
            weight: 1.2
        }, {
            value: 20,
            weight: 1
        }, {
            value: 21,
            weight: 1
        }, {
            value: 22,
            weight: 1
        }, {
            value: 23,
            weight: 1
        }, {
            value: 24,
            weight: 1
        }, {
            value: 25,
            weight: 1.2
        }, {
            value: 26,
            weight: 1
        }, {
            value: 27,
            weight: .9
        }, {
            value: 28,
            weight: 1
        }]), showOutlines = 2 == strokeWeightMode && cloudType >= 1 && cloudType <= 5 ? 1 : prng.e([1, 0, 0]), dotDensityMultiplier = prng.e([1, 2, 3]), cloudType >= 1 && cloudType <= 5 ? (cloudVolumeTier = 0, cloudinessLevel = prng.e([0, 1, 1, 2, 3])) : cloudType > 5 && cloudType <= 9 ? (cloudVolumeTier = 1, cloudinessLevel = prng.e([0, 1, 2, 3, 4])) : cloudType > 9 && cloudType <= 16 ? (cloudVolumeTier = 2, cloudinessLevel = prng.e([2, 3, 4])) : cloudType > 16 && cloudType <= 19 ? (cloudVolumeTier = 3, cloudinessLevel = prng.e([3, 4])) : cloudType > 19 && cloudType <= 28 && (cloudVolumeTier = 4, cloudinessLevel = prng.e([4])), tailLength = cloudVolumeTier <= 1 ? prng.e([2, 3]) : prng.e([4, 6]), gapStyle = prng.e([0, 0, 1, 2]), lineWeight = prng.e([1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 5]), 0 == cloudVolumeTier && (maxBubbleRadius = prng.rn(70, 160), minBubbleRadius = prng.rn(30, 50)), 1 == cloudVolumeTier && (maxBubbleRadius = prng.rn(90, 350), minBubbleRadius = prng.rn(40, 75)), 2 == cloudVolumeTier && (maxBubbleRadius = prng.rn(120, 430), minBubbleRadius = prng.rn(40, 80)), 3 == cloudVolumeTier && (maxBubbleRadius = prng.rn(160, 480), minBubbleRadius = prng.rn(40, 120)), 4 == cloudVolumeTier && (maxBubbleRadius = prng.rn(190, 550), minBubbleRadius = prng.rn(40, 150)), 0 == cloudVolumeTier && (rainfallPercent = map(maxBubbleRadius, 70, 160, 60, 98)), 1 == cloudVolumeTier && (rainfallPercent = map(maxBubbleRadius, 90, 350, 60, 98)), 2 == cloudVolumeTier && (rainfallPercent = map(maxBubbleRadius, 120, 430, 60, 98)), 3 == cloudVolumeTier && (rainfallPercent = map(maxBubbleRadius, 160, 480, 60, 98)), 4 == cloudVolumeTier && (rainfallPercent = map(maxBubbleRadius, 190, 550, 60, 98)), 0 == cloudVolumeTier && (noiseRadiusOffset = prng.rn(40, 100)), 1 == cloudVolumeTier && (noiseRadiusOffset = prng.rn(30, 90)), 2 == cloudVolumeTier && (noiseRadiusOffset = prng.rn(20, 70)), 3 == cloudVolumeTier && (noiseRadiusOffset = prng.rn(10, 50)), 4 == cloudVolumeTier && (noiseRadiusOffset = prng.rn(0, 30)), 0 == cloudVolumeTier && (barometricPressure = map(noiseRadiusOffset, 40, 100, 978, 1025)), 1 == cloudVolumeTier && (barometricPressure = map(noiseRadiusOffset, 30, 90, 978, 1025)), 2 == cloudVolumeTier && (barometricPressure = map(noiseRadiusOffset, 20, 70, 978, 1025)), 3 == cloudVolumeTier && (barometricPressure = map(noiseRadiusOffset, 10, 50, 978, 1025)), 4 == cloudVolumeTier && (barometricPressure = map(noiseRadiusOffset, 0, 30, 978, 1025)), barometricPressure = Math.round(barometricPressure), rainfallPercent = rainfallPercent.toFixed(0), lineWeight > 3 && selectedPalette.extraBgColor && selectedPalette.sparkleColorsDark.push(selectedPalette.extraBgColor), densityGridCols = 51, densityGridRows = 71, cellSize = 24, borderOffset = (outputWidth - 24 * (densityGridCols - 1)) / 2, x = 0; x < densityGridCols; x++) {
        let e = [];
        tileDensityGrid.push(e)
    }
    switch (cloudType) {
        case 1:
            placeRectangles([5], [5]);
            break;
        case 2:
            placeRectangles([5], [10]), placeRectangles([5], [5]);
            break;
        case 3:
            placeRectangles([10], [5]), placeRectangles([5], [5]);
            break;
        case 4:
            placeRectangles([5, 10], [5]), placeRectangles([5], [5]);
            break;
        case 5:
            placeRectangles([5], [5, 10]), placeRectangles([5], [5]);
            break;
        case 6:
            placeRectangles([5, 10], [10]), placeRectangles([5, 10], [10, 5]), placeRectangles([5], [10, 5]), placeRectangles([10, 5], [5]), placeRectangles([5], [5]);
            break;
        case 7:
            placeRectangles([10], [10]);
            break;
        case 8:
            placeRectangles([10], [10, 5]), placeRectangles([5, 10], [10, 5]), placeRectangles([5], [10, 5]), placeRectangles([10, 5], [5]), placeRectangles([5], [5]);
            break;
        case 9:
            placeRectangles([10], [5, 10]), placeRectangles([5, 10], [5]), placeRectangles([5], [10, 5]), placeRectangles([5], [5]);
            break;
        case 10:
            placeRectangles([10], [5, 10, 20]), placeRectangles([10], [5, 10]), placeRectangles([10], [10]), placeRectangles([10], [5]), placeRectangles([5], [10]), placeRectangles([5], [5]);
            break;
        case 11:
            placeRectangles([10], [10, 20]), placeRectangles([10, 5], [10, 5]), placeRectangles([10], [10]), placeRectangles([5], [10]), placeRectangles([10], [5]), placeRectangles([5], [5]);
            break;
        case 12:
            placeRectangles([10], [10, 20]), placeRectangles([20], [10, 20]), placeRectangles([20], [10]), placeRectangles([10], [10]);
            break;
        case 13:
            placeRectangles([10], [10, 20]), placeRectangles([10], [10, 20]), placeRectangles([20], [10]), placeRectangles([10], [20]), placeRectangles([20], [10]), placeRectangles([10], [20]), placeRectangles([10], [10]);
            break;
        case 14:
            placeRectangles([20, 10, 5], [10]), placeRectangles([20, 10], [10]), placeRectangles([10], [10]), placeRectangles([10], [5]), placeRectangles([5], [10]), placeRectangles([5], [5]);
            break;
        case 15:
            placeRectangles([20], [10]), placeRectangles([10], [10, 20]), placeRectangles([10], [10]);
            break;
        case 16:
            placeRectangles([20, 5], [10]), placeRectangles([10], [10]), placeRectangles([10], [5]), placeRectangles([5], [10]), placeRectangles([5], [5]);
            break;
        case 17:
            placeRectangles([20], [10, 20]), placeRectangles([10, 20], [20]), placeRectangles([10], [20]), placeRectangles([20], [10, 20]), placeRectangles([10], [10]), placeRectangles([5], [10]), placeRectangles([10], [5]);
            break;
        case 18:
            placeRectangles([20, 10], [20]), placeRectangles([20, 10], [10]), placeRectangles([20], [10]), placeRectangles([10], [20]), placeRectangles([10], [10]);
            break;
        case 19:
            placeRectangles([20], [40, 20, 10]), placeRectangles([10], [20, 10]), placeRectangles([10], [20]), placeRectangles([10], [10]);
            break;
        case 20:
            placeRectangles([40], [20]), placeRectangles([20, 10], [10]), placeRectangles([10], [20]), placeRectangles([10], [10]);
            break;
        case 21:
            placeRectangles([30], [15, 30]), placeRectangles([20], [20]), placeRectangles([10], [20]), placeRectangles([10], [10]), placeRectangles([10], [5]);
            break;
        case 22:
            placeRectangles([40, 20, 10], [20]), placeRectangles([20, 10], [10]), placeRectangles([10], [20]), placeRectangles([20], [10]), placeRectangles([10], [10]);
            break;
        case 23:
            placeRectangles([40, 20], [20]), placeRectangles([20, 10], [10]), placeRectangles([20], [10]), placeRectangles([10], [20]), placeRectangles([10], [10]);
            break;
        case 24:
            placeRectangles([40, 10], [20]), placeRectangles([10], [20]), placeRectangles([20], [10]), placeRectangles([10], [10]);
            break;
        case 25:
            placeRectangles([25], [25, 50]), placeRectangles([25], [25, 50]), placeRectangles([25], [25]), placeRectangles([20], [10, 20]), placeRectangles([10], [20]), placeRectangles([20], [10]), placeRectangles([10], [10]);
            break;
        case 26:
            placeRectangles([25, 50], [25, 50]), placeRectangles([25], [25, 50]), placeRectangles([25], [25]), placeRectangles([10, 20], [10, 20]), placeRectangles([20], [10]), placeRectangles([10], [20]), placeRectangles([10], [10]);
            break;
        case 27:
            placeRectangles([30], [30, 60]), placeRectangles([20], [40]), placeRectangles([10, 20], [20]), placeRectangles([20], [10]), placeRectangles([10], [20]), placeRectangles([10], [10]);
            break;
        case 28:
            placeRectangles([25], [25, 50]), placeRectangles([25], [25]), placeRectangles([40], [20]), placeRectangles([10], [10, 20]), placeRectangles([10], [10])
    }
    background("#c6c6c6"), stroke(inkColor), strokeWeight(lineWeight), strokeCap(ROUND), noFill(), 0 == a ? (hurricaneOffsetX = 0, hurricaneOffsetY = 84) : (hurricaneOffsetX = -184, hurricaneOffsetY = 154)
}

function draw() {
    if (1 == fx && (scale(1, -1), translate(0, -height)), 1 == fy && (scale(-1, 1), translate(-width, 0)), 1 == ratio && (translate(0, height / 8), document.body.style.backgroundColor = paperColor), 2 == ratio && (translate(width / 8, 0), document.body.style.backgroundColor = paperColor), 1 == ratio && (outputHeight = 2560), 2 == ratio && (outputWidth = 1920), scale(width / outputWidth, height / outputHeight), 1 == ratio && (outputHeight = 1920), 2 == ratio && (outputWidth = 1440), 0 == renderStep) {
        initWeatherMode(), generateCloudBubbles(), computePrecipitation(), drawCurvedArcs(), background("#c6c6c6"), assignGridSizes(), findOverlappingCircles();
        for (let e = 0; e < rectangleData.length; e++) r = rectangleData[e], fill("#d1d1d1"), stroke("#ffffff"), rect(r.gridCol * cellSize + borderOffset, r.gridRow * cellSize + borderOffset, r.gridWidth * cellSize, r.gridHeight * cellSize), noFill(), noStroke()
    }
    if (1 == renderStep) {
        for (let e = 0; e < circleGrid.length; e++) dx = circleGrid[e].x, dy = circleGrid[e].y, stroke("#000000"), strokeWeight(3), o(dx, dy, 20);
        strokeWeight(lineWeight)
    }
    if (2 == renderStep && (drawDotPass(3), noStroke()), 3 == renderStep && drawDotPass(0), 4 == renderStep && drawBubbleDebug(cloudBubbles), 5 == renderStep && renderRain(0), 6 == renderStep && renderRain(1), 7 == renderStep && drawBorderMask(0), 8 == renderStep) {
        background(fillColor), drawFilledRectangles(), drawCurvedArcs(), drawFilledRectangles(), drawCurvedArcs(), drawBorderMask(2), renderTexture(20, 400), renderTexture(30, 300), renderTexture(10, 100), drawMicroDots(100, 4, bgRectColor, 0), drawArcStrokeOutlines();
        for (let e = 0; e < rectangleData.length; e++) strokeWeight(lineWeight), r = rectangleData[e], noFill(), 1 == showOutlines ? stroke(inkColor) : noStroke(), rect(r.gridCol * cellSize + borderOffset, r.gridRow * cellSize + borderOffset, r.gridWidth * cellSize, r.gridHeight * cellSize);
        drawSparkleDots(15 * dotDensityMultiplier, 3, 2), drawSparkleDots(30 * dotDensityMultiplier, 5, 1), drawMicroDots(3 * dotDensityMultiplier, 8, bgRectColor, 1), noStroke(), drawSparkleDots(2 * dotDensityMultiplier, 4, 1), outlineWidth = 1 == showOutlines ? lineWeight : 0, renderRain(3), drawBorderMask(1), renderTexture(20, 200), drawDotPass(1), renderFog(1), drawMicroDots(3 * dotDensityMultiplier, 6, fillColor, 1), renderRain(2), renderTexture(20, 200), drawSparkleDots(5 * dotDensityMultiplier, 8, 2), renderFog(2), drawBorderMask(1)
    }
    9 == renderStep && (renderGrain(1), renderGrain(0), noLoop()), renderStep++
}

function renderFog(e) {
    blendMode(BURN);
    let r = floor(outputHeight / 4),
        a = floor(outputWidth / 4);
    noStroke(), "Sarasota" == selectedPalette.name || "Muddy Monday" == selectedPalette.name || "Rain or Shine" == selectedPalette.name || "Monday" == selectedPalette.name || "Umbrella Bonding" == selectedPalette.name || "Allnighter" == selectedPalette.name || "Gloom" == selectedPalette.name ? (fogColorLight1 = "#fcfcfc", fogColorDark1 = "#f9f9f9", fogColorLight2 = "#fcfcfc", fogColorDark2 = "#f9f9f9") : (fogColorLight1 = "#e9e9e9", fogColorDark1 = "#e3e3e3", fogColorLight2 = "#e9e9e9", fogColorDark2 = "#e3e3e3");
    let f = 0;
    for (let t = 0; t < r; t++) {
        let r = 0,
            c = 4 * t + 1,
            d = map(t, 0, outputHeight, 1, -1);
        d <= 0 && (d = 0);
        for (let t = 0; t < a; t++) {
            let a = 4 * t + 1,
                n = noise(r, f, 0),
                l = prng.rn(0, 40),
                b = prng.rn(0, 15),
                s = prng.rn(0, 5),
                i = prng.rn(0, 30),
                h = prng.rn(0, 60),
                g = prng.rd(),
                p = prng.rn(0, 2),
                y = prng.rn(0, 20),
                k = prng.rn(.5, 1),
                m = prng.rn(.1, .5),
                x = prng.rn(.1, .2),
                u = prng.rn(.2, 1),
                z = prng.rn(1, 1.5);
            1 == e && (n >= .168 && n < .172 ? (fill(fogColorLight1), o(a + l, c + l, d / 2 + g), o(a - l, c - l, d / 2 + g)) : n >= .182 && n < .186 ? (fill(fogColorDark1), o(a + b, c + b, d / 2 + g), o(a + s, c + s, d + p), o(a + i, c + i, d + p), o(a - h, c - h, d + p), o(a - h, c - h, d + p)) : n >= .186 && n < .19 && (fill(fogColorLight1), o(a + l, c + l, d / 2 + g), o(a - l, c - l, d / 2 + g))), 2 == e && (n >= .159 && n < .162 ? (fill(fogColorLight2), o(a + y, c + y, d / 2 + g), o(a - l, c - l, d / 2 + g), o(a + y, c + l, d + g)) : n >= .162 && n < .165 ? (fill(fogColorDark2), o(a + b, c + b, d / 2 + k, d / 2 + k), o(a + b, c + b, d / 3 + m, d / 3 + m), o(a + b, c - b, d / 2 + x, d / 2 + x), o(a + b, c - b, d / 3 + m, d / 3 + m), o(a + b, c - b, d / 2 + x, d / 2 + x), o(a + b, c - b, d / 3 + m, d / 3 + m), o(a + b, c - b, d / 2 + x, d / 2 + x), o(a + b, c - b, d / 3 + m, d / 3 + m), o(a + b, c - b, d + u, d + u), o(a + s, c + s, d + k, d + k), o(a + s, c - s, d / 3 + k, d / 3 + k), o(a + y, c + y, d + z, d + z), o(a + y, c - y, d / 2 + k, d / 2 + k)) : n >= .165 && n < .17 && (fill(fogColorLight2), o(a + y, c + y, d / 2 + g), o(a - l, c - l, d / 2 + g), o(a + y, c + l, d + g))), r += .07
        }
        f += .19
    }
    blendMode(BLEND)
}

function renderTexture(e, r) {
    let a, f, t;
    noStroke(), fill(uiColor), f = prng.rn(1, 2), t = prng.rn(4, 8);
    for (var c = 0; c <= e; c++) {
        a = prng.rn(.005, 3) * r;
        let e = borderOffset + a + 10,
            d = outputWidth - borderOffset - a - 10,
            l = borderOffset + a + 10,
            b = outputHeight - borderOffset - a - 10;
        8 == rainType ? (rx = prng.rn(e, outputWidth / f - borderOffset - a), ry = prng.rn(l, outputHeight / f - borderOffset - a)) : (rx = prng.rn(outputWidth / t + a + borderOffset, d), ry = prng.rn(outputHeight / t + a + borderOffset, b));
        let s = 2 * a,
            i = 2 * a;
        rx - s / 2 >= borderOffset && rx + s / 2 <= outputWidth - borderOffset && ry - i / 2 >= borderOffset && ry + i / 2 <= outputHeight - borderOffset && o(rx, ry, s - 4 * c, i - 4 * c)
    }
}

function drawFilledRectangles() {
    for (let e = 0; e < rectangleData.length; e++) r = rectangleData[e], noFill(), noStroke(), fill(r.fillColor), rect(r.gridCol * cellSize + borderOffset, r.gridRow * cellSize + borderOffset, r.gridWidth * cellSize, r.gridHeight * cellSize)
}

function drawBorderMask(e) {
    dF = lineWeight / 2, fill(paperColor), 0 == e ? fill("#eaeaea") : 2 == e && (dF = 0), noStroke(), 1 == ratio && (beginShape(QUADS), vertex(0, 40), vertex(0, -1040), vertex(outputWidth, -1e3), vertex(outputWidth, 40), endShape(CLOSE), beginShape(QUADS), vertex(0, outputHeight - 40), vertex(outputWidth, outputHeight - 40), vertex(outputWidth, outputHeight + 1e3 + dF), vertex(0, outputHeight + 1e3 + dF), endShape(CLOSE)), 2 == ratio && (beginShape(QUADS), vertex(outputWidth + 600, 0), vertex(outputWidth - borderOffset + dF, 0), vertex(outputWidth - borderOffset + dF, outputHeight), vertex(outputWidth + 600, outputHeight), endShape(CLOSE), beginShape(QUADS), vertex(-400, 0), vertex(borderOffset - dF, 0), vertex(borderOffset - dF, outputHeight), vertex(-400, outputHeight), endShape(CLOSE)), beginShape(QUADS), vertex(0, 0), vertex(0, borderOffset - dF), vertex(outputWidth, borderOffset - dF), vertex(outputWidth, 0), endShape(CLOSE), beginShape(QUADS), vertex(0, outputHeight), vertex(outputWidth, outputHeight), vertex(outputWidth, outputHeight - borderOffset + dF), vertex(0, outputHeight - borderOffset + dF), endShape(CLOSE), beginShape(QUADS), vertex(outputWidth, 0), vertex(outputWidth - borderOffset + dF, 0), vertex(outputWidth - borderOffset + dF, outputHeight), vertex(outputWidth, outputHeight), endShape(CLOSE), beginShape(QUADS), vertex(0, 0), vertex(borderOffset - dF, 0), vertex(borderOffset - dF, outputHeight), vertex(0, outputHeight), endShape(CLOSE), 1 == e && 1 == showOutlines && (strokeWeight(lineWeight), stroke(inkColor), noFill(), rect(borderOffset, borderOffset, outputWidth - 2 * borderOffset, outputHeight - 2 * borderOffset)), noFill()
}

function RectangleShape(e, r, a, o, f, t, c) {
    this.gridCol = e, this.gridRow = r, this.gridWidth = a, this.gridHeight = o, this.arcType = f, this.layer = t, this.quadrant = c, this.fillColor = cf
}

function placeRectangles(e, r) {
    for (let a = 0; a < densityGridCols - max(e); a++)
        for (let o = 0; o < densityGridRows - max(r); o++) {
            if (l = prng.e(e), m = prng.e(r), prng.rn(0, 1) >= fgColorThreshold ? cf = prng.e(fgCircleColors) : cf = fillColor, l == m ? (h = 0 == fillStyle ? prng.e([1, 2, 3, 4, 5, 6]) : 1 == fillStyle ? prng.e([3, 4, 6]) : prng.e([4, 6]), q = prng.ri(0, 3)) : (h = 0 == fillStyle ? prng.e([1, 2, 3, 4, 5]) : 1 == fillStyle ? prng.e([1, 3, 4]) : prng.e([2, 3, 4]), q = prng.e([0, 2])), 1 == strokeWeightMode || 2 == strokeWeightMode ? z = strokeWeightMode : 4 == strokeWeightMode ? z = prng.e([1, 2]) : 5 == strokeWeightMode ? z = prng.e([2, 3]) : 6 == strokeWeightMode && (z = prng.e([1, 2, 3])), 3 == z && (10 == m && 5 == l || 5 == m && 10 == l) && 4 == h && (h = prng.e([1, 2, 3])), (a + l > densityGridCols || o + m > densityGridRows) && (cE = !1), l == m || 2 * l == m || 2 * m == l ? cE = !0 : cE = !1, cE)
                for (let e = a; e < a + l; e++)
                    for (let r = o; r < o + m; r++) 0 == tileDensityGrid[e][r] && (cE = !1);
            if (cE) {
                for (let e = a; e < a + l; e++)
                    for (let r = o; r < o + m; r++) tileDensityGrid[e][r] = !1;
                rectangleData.push(new RectangleShape(a, o, l, m, h, z, q, cf))
            }
        }
}

function drawSparkleDots(e, r, a) {
    let f;
    sparkleColorsLight = "Gloom" == selectedPalette.name ? ["#6aafa0", "#8bc1b3", "#db8e34", "#d57941", "#28473a", "#8b1a4e", "#d5787c", "#ca493c", "#c1be2c", "#83b23e"] : "Tuesday" == selectedPalette.name ? ["#418679", "#123448", "#cadac2", "#a6c8c1", "#508e96", "#124a58", "#0e4857", "#81b3b5", "#2d817a", "#5fa3a9"] : selectedPalette.sparkleColorsLight, noStroke(), r = r;
    for (var t = 0; t <= e; t++) {
        co = prng.e(sparkleColorsLight), fill(co), f = prng.rn(.1, 1) * r, rx = prng.rn(0, outputWidth), ry = prng.rn(0, outputHeight / a);
        let e = prng.rn(1, 3),
            t = prng.rn(0, 2),
            c = prng.rn(0, 1),
            d = prng.rn(0, 2);
        for (let r = 0; r <= 4; r++) o(rx + e, ry + c - r / 7, f + t + r / 5, f + t), o(rx + t, ry + d - r / 7, f + t + r / 5, f + t), o(rx + 2 * t, ry + 2 * d - r / 7, f + t + r / 5, f + t);
        for (let r = 0; r <= 3; r++) o(rx + e + r / 7, ry + d, f + t - r / 3, f + d), o(rx + t + r / 7, ry + c, f + t - r / 3, f + d)
    }
    sparkleColorsLight = selectedPalette.sparkleColorsLight
}

function drawMicroDots(e, r, a, f) {
    let t;
    noStroke(), 0 == f ? (blendMode(BURN), fill("#f6f6f6")) : fill(a), r = r;
    for (var c = 0; c <= e; c++) {
        rx = prng.rn(0, outputWidth), ry = prng.rn(0, outputHeight);
        let e = prng.rn(2, 5),
            a = prng.rn(2, 6),
            c = prng.rn(2, 9),
            d = prng.rn(2, 10);
        if (0 == f)
            for (let f = 0; f <= 1; f++) t = prng.rn(.1, 1.5) * r, o(rx + e, ry + a, t, t + 1);
        else {
            for (let f = 0; f <= 5; f++) t = prng.rn(.1, 1.5) * r, o(rx + e, ry + a, t, t + 1);
            for (let e = 0; e <= 4; e++) t = prng.rn(.1, 2) * r, o(rx + c, ry + d, t / 2, t / 2 + 1)
        }
    }
    blendMode(BLEND)
}

function computeArcCorrections() {
    if (arcCorrectionA = arcCorrectionB = arcCorrectionC = 0, 3 == r.arcType && (1 == r.layer ? (5 == r.gridHeight && 5 == r.gridWidth && (arcCorrectionA = -1, arcCorrectionB = 1, arcCorrectionC = .5), 10 == r.gridHeight && 10 == r.gridWidth && (arcCorrectionA = -2, arcCorrectionB = 2, arcCorrectionC = .5)) : 2 == r.layer ? (5 == r.gridHeight && 5 == r.gridWidth && (arcCorrectionA = 1, arcCorrectionB = -1), 25 == r.gridHeight && 25 == r.gridWidth && (arcCorrectionA = -5, arcCorrectionB = 5), 10 == r.gridHeight && 10 == r.gridWidth && (arcCorrectionA = 2, arcCorrectionB = -2)) : 3 == r.layer && (6 == r.gridHeight && 6 == r.gridWidth && (arcCorrectionA = arcCorrectionB = 2), 10 == r.gridHeight && 10 == r.gridWidth && (arcCorrectionA = -2, arcCorrectionB = 2, arcCorrectionC = -2), 30 == r.gridHeight && 30 == r.gridWidth && (arcCorrectionA = -2, arcCorrectionB = 2, arcCorrectionC = -2))), 6 == r.arcType) switch (r.layer) {
        case 1:
            arcCorrectionA = [1.5, 1, 1.5, .5, .5, 0, 15][
                [5, 10, 20, 25, 30, 40, 50].indexOf(r.gridHeight)
            ], arcCorrectionB = [.5, 3, 6, 9.5, 9.5, 10, 5][
                [5, 10, 20, 25, 30, 40, 50].indexOf(r.gridHeight)
            ];
            break;
        case 2:
            arcCorrectionA = [.5, 3, 6, 7.5, 6, 8][
                [5, 10, 20, 25, 30, 50].indexOf(r.gridHeight)
            ], arcCorrectionB = [1.5, 1, 2, 2.5, 5, 10][
                [5, 10, 20, 25, 30, 50].indexOf(r.gridHeight)
            ];
            break;
        case 3:
            arcCorrectionA = [3, 0, 5][
                [10, 20, 30].indexOf(r.gridHeight)
            ], arcCorrectionB = [1, 0, 7][
                [10, 20, 30].indexOf(r.gridHeight)
            ];
            break;
        default:
            arcCorrectionA = arcCorrectionB = arcCorrectionC = 0
    }
}

function drawCurvedArcs() {
    for (let e = 0; e < rectangleData.length; e++) {
        r = rectangleData[e], noFill(), computeArcCorrections();
        let a = r.gridWidth * cellSize,
            o = r.gridCol * cellSize + borderOffset + a / 2,
            f = r.gridRow * cellSize + borderOffset + r.gridHeight * cellSize / 2,
            t = r.gridHeight * cellSize / 2,
            c = a / 2,
            d = r.gridHeight * cellSize;
        r.gridWidth == r.gridHeight && (push(), translate(o, f), 1 == r.arcType && drawFilledArc(0, 0, r.gridHeight, 0, 4, r.gridCol, r.gridRow, 0, 0, r.layer), 2 == r.arcType && drawFilledArc(0, -t, r.gridHeight, 0, 2, r.gridCol, r.gridRow, r.quadrant, 0, r.layer), 3 == r.arcType && (drawFilledArc(0, -t, r.gridHeight, 0, 2, r.gridCol, r.gridRow, r.quadrant, 0, r.layer), drawFilledArc(-t, t, r.gridHeight - arcCorrectionA, 3, 4, r.gridCol, r.gridRow, r.quadrant, 1, r.layer), drawFilledArc(t, t, r.gridHeight - arcCorrectionB, 2, 3, r.gridCol, r.gridRow, r.quadrant, 2, r.layer)), 4 == r.arcType && drawFilledArc(c, t, 2 * r.gridHeight, 2, 3, r.gridCol, r.gridRow, r.quadrant, 2, r.layer), 5 == r.arcType && (drawFilledArc(0, -t, r.gridHeight, 0, 2, r.gridCol, r.gridRow, r.quadrant, 0, r.layer), drawFilledArc(0, t, r.gridHeight, 2, 4, r.gridCol, r.gridRow, r.quadrant, 3, r.layer)), 6 == r.arcType && (drawFilledArc(d / 2, -t, r.gridHeight - 2 * -arcCorrectionA, 1, 2, r.gridCol, r.gridRow, r.quadrant, 4, r.layer), drawFilledArc(-d / 2, t, r.gridHeight - 2 * -arcCorrectionB, 3, 0, r.gridCol, r.gridRow, r.quadrant, 1, r.layer)), pop()), r.gridWidth > r.gridHeight && (push(), translate(o, f), 1 == r.arcType ? drawFilledArc(0, d / 2, r.gridWidth, 2, 4, r.gridCol, r.gridRow, r.quadrant, 3, r.layer) : 2 == r.arcType ? (drawFilledArc(d, -d / 2, r.gridWidth, 1, 2, r.gridCol, r.gridRow, r.quadrant, 0, r.layer), drawFilledArc(-c, -d / 2, r.gridWidth, 4, 1, r.gridCol, r.gridRow, r.quadrant, 0, r.layer)) : 3 == r.arcType ? (2 == r.quadrant && scale(-1, 1), drawFilledArc(-c, d / 2, r.gridWidth, 3, 4, r.gridCol, r.gridRow, r.quadrant, 3, r.layer), drawFilledArc(d, -d / 2, r.gridWidth, 1, 2, r.gridCol, r.gridRow, r.quadrant, 0, r.layer), 2 == r.quadrant && scale(1, -1)) : 4 == r.arcType ? (2 == r.quadrant && scale(-1, 1), drawFilledArc(0, d / 2, r.gridWidth, 2, 3, r.gridCol, r.gridRow, r.quadrant, 3, r.layer), drawFilledArc(0, -d / 2, r.gridWidth, 0, 1, r.gridCol, r.gridRow, r.quadrant, 0, r.layer), 2 == r.quadrant && scale(1, -1)) : 5 == r.arcType && (2 == r.quadrant && scale(-1, 1), drawFilledArc(-c, d / 2, r.gridWidth, 3, 4, r.gridCol, r.gridRow, r.quadrant, 3, r.layer), 2 == r.quadrant && scale(1, -1)), pop()), r.gridWidth < r.gridHeight && (push(), translate(o, f), 1 == r.arcType ? drawFilledArc(-c, 0, r.gridHeight, 3, 1, r.gridCol, r.gridRow, r.quadrant, 5, r.layer) : 2 == r.arcType ? (drawFilledArc(-c, a, r.gridHeight, 3, 4, r.gridCol, r.gridRow, r.quadrant, 1, r.layer), drawFilledArc(-c, -a, r.gridHeight, 4, 1, r.gridCol, r.gridRow, r.quadrant, 6, r.layer)) : 3 == r.arcType ? (2 == r.quadrant && scale(-1, 1), drawFilledArc(-c, a, r.gridHeight, 3, 4, r.gridCol, r.gridRow, r.quadrant, 3, r.layer), drawFilledArc(c, -a, r.gridHeight, 1, 2, r.gridCol, r.gridRow, r.quadrant, 0, r.layer), 2 == r.quadrant && scale(1, -1)) : 4 == r.arcType ? (2 == r.quadrant && scale(-1, 1), drawFilledArc(c, 0, r.gridHeight, 2, 3, r.gridCol, r.gridRow, r.quadrant, 7, r.layer), drawFilledArc(-c, 0, r.gridHeight, 4, 1, r.gridCol, r.gridRow, r.quadrant, 7, r.layer), 2 == r.quadrant && scale(1, -1)) : 5 == r.arcType && (2 == r.quadrant && scale(-1, 1), drawFilledArc(c, -a, r.gridHeight, 1, 2, r.gridCol, r.gridRow, r.quadrant, 0, r.layer), 2 == r.quadrant && scale(1, -1)), pop())
    }
}

function drawArcStrokeOutlines() {
    for (let e = 0; e < rectangleData.length; e++) {
        r = rectangleData[e], noFill();
        let a = 0,
            o = 0;
        3 == r.arcType && (1 == r.layer ? (5 == r.gridHeight && 5 == r.gridWidth && (a = .5, o = -.5), (10 == r.gridHeight && 5 == r.gridWidth || 5 == r.gridHeight && 10 == r.gridWidth) && (a = 0, o = 0), 10 == r.gridHeight && 10 == r.gridWidth && (a = 1, o = -1)) : 2 == r.layer ? (5 == r.gridHeight && 5 == r.gridWidth && (a = -.5, o = .5), 25 == r.gridHeight && 25 == r.gridWidth && (a = 2.5, o = -2.5), 10 == r.gridHeight && 10 == r.gridWidth && (a = -1, o = 1), (10 == r.gridHeight && 5 == r.gridWidth || 5 == r.gridHeight && 10 == r.gridWidth) && (a = 0, o = 0)) : 3 == r.layer && (6 == r.gridHeight && 6 == r.gridWidth && (a = -1, o = -1), 10 == r.gridHeight && 10 == r.gridWidth && (a = 1, o = -1), 30 == r.gridHeight && 30 == r.gridWidth && (a = 1, o = -1))), 6 == r.arcType && (1 == r.layer ? (5 == r.gridHeight && 5 == r.gridWidth && (a = -1.5, o = -.5), 10 == r.gridHeight && 10 == r.gridWidth && (a = -1, o = -3), 20 == r.gridHeight && 20 == r.gridWidth && (a = -1.5, o = -6), 25 == r.gridHeight && 25 == r.gridWidth && (a = -.5, o = -9.5), 30 == r.gridHeight && 30 == r.gridWidth && (a = -.5, o = -9.5), 40 == r.gridHeight && 40 == r.gridWidth && (a = 0, o = -10), 50 == r.gridHeight && 50 == r.gridWidth && (a = -15, o = -5)) : 2 == r.layer ? (5 == r.gridHeight && 5 == r.gridWidth && (a = -.5, o = -1.5), 10 == r.gridHeight && 10 == r.gridWidth && (a = -3, o = -1), 20 == r.gridHeight && 20 == r.gridWidth && (a = -6, o = -2), 25 == r.gridHeight && 25 == r.gridWidth && (a = -7.5, o = -2.5), 30 == r.gridHeight && 30 == r.gridWidth && (a = -6, o = -5), 50 == r.gridHeight && 50 == r.gridWidth && (a = -8, o = -10)) : 3 == r.layer && (a = -4, o = 4, 6 == r.gridHeight && 6 == r.gridWidth && (a = -1, o = -1), 8 == r.gridHeight && 8 == r.gridWidth && (a = -2, o = 0), 7 == r.gridHeight && 7 == r.gridWidth && (a = 1.5, o = -2.5), 10 == r.gridHeight && 10 == r.gridWidth && (a = -3, o = -1), 12 == r.gridHeight && 12 == r.gridWidth && (a = -2, o = -2), 16 == r.gridHeight && 16 == r.gridWidth && (a = -2, o = -4), 20 == r.gridHeight && 20 == r.gridWidth && (a = 0, o = 0), 24 == r.gridHeight && 24 == r.gridWidth && (a = -8, o = -2), 30 == r.gridHeight && 30 == r.gridWidth && (a = -5, o = -7)));
        let f = r.gridWidth * cellSize,
            t = r.gridCol * cellSize + borderOffset + r.gridWidth * cellSize / 2,
            c = r.gridRow * cellSize + borderOffset + r.gridHeight * cellSize / 2,
            d = r.gridHeight * cellSize / 2,
            heightPx = r.gridHeight * cellSize,
            l = a * cellSize,
            b = o * cellSize;
        stroke(inkColor), r.gridWidth == r.gridHeight && (push(), translate(t, c), 1 == r.arcType && drawOutlineArc(0, 0, f / 2, 2, 4, 0, r.layer), 2 == r.arcType && drawOutlineArc(0, -d, f / 2 + l, 4, 2, r.quadrant, r.layer), 3 == r.arcType && (drawOutlineArc(0, -d, f / 2, 4, 2, r.quadrant, r.layer), drawOutlineArc(-d, d, f / 2 + l, 3, 1, r.quadrant, r.layer), drawOutlineArc(d, d, f / 2 + b, 2, 1, r.quadrant, r.layer)), 4 == r.arcType && drawOutlineArc(f / 2, d, f + l, 2, 1, r.quadrant, r.layer), 5 == r.arcType && (drawOutlineArc(0, -d, f / 2, 4, 2, r.quadrant, r.layer), drawOutlineArc(0, d, f / 2, 2, 2, r.quadrant, r.layer)), 6 == r.arcType && (drawOutlineArc(heightPx / 2, -d, f / 2 - l, 1, 1, r.quadrant, r.layer), drawOutlineArc(-heightPx / 2, d, f / 2 - b, 3, 1, r.quadrant, r.layer)), pop()), r.gridWidth > r.gridHeight && (push(), translate(t, c), 1 == r.arcType ? drawOutlineArc(0, heightPx / 2, heightPx, 2, 2, r.quadrant, r.layer) : 2 == r.arcType ? (drawOutlineArc(heightPx, -heightPx / 2, heightPx - l, 1, 1, r.quadrant, r.layer), drawOutlineArc(-f / 2, -heightPx / 2, heightPx - b, 4, 1, r.quadrant, r.layer)) : 3 == r.arcType ? (2 == r.quadrant && scale(-1, 1), drawOutlineArc(-f / 2, heightPx / 2, heightPx, 3, 1, r.quadrant, r.layer), drawOutlineArc(heightPx, -heightPx / 2, heightPx, 1, 1, r.quadrant, r.layer), 2 == r.quadrant && scale(1, -1)) : 4 == r.arcType ? (2 == r.quadrant && scale(-1, 1), drawOutlineArc(0, heightPx / 2, heightPx, 2, 1, r.quadrant, r.layer), drawOutlineArc(0, -heightPx / 2, heightPx, 4, 1, r.quadrant, r.layer), 2 == r.quadrant && scale(1, -1)) : 5 == r.arcType && (2 == r.quadrant && scale(-1, 1), drawOutlineArc(-f / 2, heightPx / 2, heightPx, 3, 1, r.quadrant, r.layer), 2 == r.quadrant && scale(1, -1)), pop()), r.gridWidth < r.gridHeight && (push(), translate(t, c), 1 == r.arcType ? drawOutlineArc(-f / 2, 0, f, 3, 2, r.quadrant, r.layer) : 2 == r.arcType ? (drawOutlineArc(-f / 2, f, f - l, 3, 1, r.quadrant, r.layer), drawOutlineArc(-f / 2, -f, f - b, 4, 1, r.quadrant, r.layer)) : 3 == r.arcType ? (2 == r.quadrant && scale(-1, 1), drawOutlineArc(f / 2, -f, heightPx / 2 - l, 1, 1, r.quadrant, r.layer), drawOutlineArc(-f / 2, f, heightPx / 2 - b, 3, 1, r.quadrant, r.layer), 2 == r.quadrant && scale(1, -1)) : 4 == r.arcType ? (2 == r.quadrant && scale(-1, 1), drawOutlineArc(f / 2, 0, f - l, 2, 1, r.quadrant, r.layer), drawOutlineArc(-f / 2, 0, f - b, 4, 1, r.quadrant, r.layer), 2 == r.quadrant && scale(1, -1)) : 5 == r.arcType && (2 == r.quadrant && scale(-1, 1), drawOutlineArc(f / 2, -f, heightPx / 2 - l, 1, 1, r.quadrant, r.layer), 2 == r.quadrant && scale(1, -1)), pop()), noStroke()
    }
}

function drawFilledArc(e, a, o, f, t, c, d, quadrantRotation, l, b) {
    push(), noStroke(), rotate(90 * quadrantRotation), 0 == b && (concentricStep = .5), 1 == b && (concentricStep = 1), 2 == b && (concentricStep = 2), 3 == b && (concentricStep = 4);
    for (let r = 0; o >= r;) 1 == raindropDensity ? prng.rn(0, 1) >= .48 ? (dC = prng.e(bgCircleColors), fill(dC)) : fill(bgRectColor) : 2 == raindropDensity ? prng.rn(0, 1) >= .68 ? (dC = prng.e(bgCircleColors), fill(dC)) : fill(bgRectColor) : 3 == raindropDensity ? prng.rn(0, 1) >= .78 ? (dC = prng.e(bgCircleColors), fill(dC)) : fill(bgRectColor) : 4 == raindropDensity ? prng.rn(0, 1) >= .88 ? (dC = prng.e(bgCircleColors), fill(dC)) : fill(bgRectColor) : prng.rn(0, 1) >= .98 ? (dC = prng.e(bgCircleColors), fill(dC)) : fill(bgRectColor), arc(e, a, o * cellSize - r * cellSize, o * cellSize - r * cellSize, 90 * f, 90 * t), r += concentricStep;
    c = c * cellSize + borderOffset, d = d * cellSize + borderOffset;
    let s, i, h = r.gridWidth * cellSize / 2 + e + c,
        g = r.gridHeight * cellSize / 2 + a + d,
        p = r.gridWidth * cellSize,
        y = r.gridHeight * cellSize;
    0 == l && (0 == quadrantRotation && (s = 0, i = 0), 1 == quadrantRotation && (s = p / 2, i = y / 2), 2 == quadrantRotation && (s = 0, i = y), 3 == quadrantRotation && (s = -p / 2, i = y / 2)), 1 == l && (0 == quadrantRotation && (s = 0, i = 0), 1 == quadrantRotation && (s = 0, i = -y), 2 == quadrantRotation && (s = p, i = -y), 3 == quadrantRotation && (s = p, i = 0)), 2 == l && (0 == quadrantRotation && (s = 0, i = 0), 1 == quadrantRotation && (s = -p, i = 0), 2 == quadrantRotation && (s = -p, i = -y), 3 == quadrantRotation && (s = 0, i = -y)), 3 == l && (0 == quadrantRotation && (s = 0, i = 0), 1 == quadrantRotation && (s = -p / 2, i = -y / 2), 2 == quadrantRotation && (s = 0, i = -y), 3 == quadrantRotation && (s = p / 2, i = -y / 2)), 4 == l && (0 == quadrantRotation && (s = 0, i = 0), 1 == quadrantRotation && (s = 0, i = y), 2 == quadrantRotation && (s = -p, i = y), 3 == quadrantRotation && (s = -p, i = 0)), 5 == l && (0 == quadrantRotation && (s = 0, i = 0), 2 == quadrantRotation && (s = p, i = 0)), 6 == l && (0 == quadrantRotation && (s = 0, i = 0), 2 == quadrantRotation && (s = p, i = y)), 7 == l && (s = 0, i = 0);
    let k = {
        x: h + s,
        y: g + i,
        color: prng.e(sparkleColorsLight)
    };
    circleGrid.push(k);
    let m = r.gridWidth * r.gridHeight,
        x = r.arcType,
        u = {
            x: h + s,
            y: g + i,
            aR: m,
            z: b,
            iD: x
        };
    allCircleCenters.push(u), arcWidths.push(r.gridWidth), arcHeights.push(r.gridHeight), arcLayers.push(r.layer), arcTypeIds.push(r.arcType), pop()
}

function drawOutlineArc(e, r, a, o, f, t, c) {
    let d, n, l, b;
    push(), rotate(90 * t), translate(e, r), rotate(90 * o), d = a, n = 0, noFill();
    for (let e = 0; a > e + 1;) {
        beginShape(), 1 == c && (concentricStep = .5), 2 == c && (concentricStep = 1), 3 == c && (concentricStep = 2);
        for (var s = 0; s <= 90 * f; s += 1 / a * 20) strokeWeight(lineWeight), l = a * cos(s), b = a * sin(s), d = l, n = b, vertex(d, n), vertex(l, b);
        endShape(), a -= concentricStep * cellSize
    }
    pop()
}

function generateCloudBubbles() {
    let e = 0;
    for (; e < 5e4;) {
        e++, p = cloudType > 20 ? createVector(prng.rn(0, outputWidth), prng.rn(0, outputHeight)) : createVector(prng.rn(0, outputWidth - 400) + 200, prng.rn(0, outputHeight - 400) + 200), hurricanePadding = 1 == hurricaneCycloneMode ? 150 : 2 == hurricaneCycloneMode ? 50 : 0;
        let r = floor(min(signedBubbleDistance(p, cloudBubbles), maxBubbleRadius + prng.rn(10, 40) + hurricanePadding)),
            a = floor(PI * (r * r));
        r > minBubbleRadius && cloudBubbles.push({
            pos: p,
            radius: r,
            area: a
        }), totalBubbleArea = 0;
        for (let e = 0; e < cloudBubbles.length; e++) totalBubbleArea += cloudBubbles[e].area
    }
    return cloudBubbles
}

function computePrecipitation() {
    let e = [];
    for (let a = 0; a <= cloudBubbles.length - 1; a++) {
        var r = floor(cloudBubbles[a].area / totalBubbleArea * 100);
        e.push(r)
    }
    canvasArea = (outputWidth - 2 * borderOffset) * (outputHeight - 2 * borderOffset), areaRatio = floor(100 * totalBubbleArea / canvasArea);
    let a = [];
    for (let r = 0; r <= cloudBubbles.length - 1; r++) {
        var o = floor(e[r] * areaRatio / 100);
        a.push(o)
    }
    precipitationPercent = 0;
    for (let e = 0; e < cloudBubbles.length; e++) precipitationPercent += a[e];
    precipitationPercent = Math.min(precipitationPercent, 100), rainfallPercent = Math.floor(rainfallPercent), precipitationPercent = Math.floor(precipitationPercent)
}

function signedBubbleDistance(e, r) {
    1 == hurricaneCycloneMode && 0 == cloudVolumeTier ? noiseRadiusOffset = 0 : 1 == hurricaneCycloneMode && 0 != cloudVolumeTier && (noiseRadiusOffset = 150);
    let a = r.map(r => Math.sqrt(Math.pow(r.pos.x - e.x, 2) + Math.pow(r.pos.y - e.y, 2)) - r.radius - noiseRadiusOffset);
    return min(a)
}

function drawBubbleDebug(e) {
    noStroke();
    for (let {
            pos: r,
            radius: a
        }
        of e) fill("#00000030"), o(r.x, r.y, 2 * a), noStroke()
}

function assignGridSizes() {
    for (let e = 0; e < circleGrid.length; e++) {
        if (dx = circleGrid[e].x, dy = circleGrid[e].y, da = arcWidths[e], dl = arcHeights[e], did = arcTypeIds[e], dd = arcLayers[e], co2 = prng.e(sparkleColorsLight), 1 == dd) {
            const e = {
                25: 6 == did || 4 == did || 3 == did ? [1, 2, 3, 4] : [1, 2, 3],
                50: [1, 2, 3, 4, 5, 6],
                100: [1, 2, 3, 4, 5, 6, 7, 8, 9],
                200: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
                225: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
                400: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
                450: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
                625: 6 == did || 4 == did || 3 == did ? [4, 6, 8, 10, 12, 14] : [3, 5, 7, 9, 11, 13, 15, 17],
                800: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18],
                900: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19],
                1250: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19],
                1600: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19],
                1800: [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19],
                2500: [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]
            };
            yw = prng.shuffle(e[da * dl]) || [1, 2, 3], toneSize = prng.e(yw), toneGrid.push(toneSize), co = prng.e(sparkleColorsLight), colorGrid2.push(co), colorGrid3.push(co2)
        }
        if (2 == dd) {
            const e = {
                25: 6 == did || 4 == did || 3 == did ? [2, 4] : [1, 3, 5],
                50: [2, 4, 6],
                100: [2, 4, 6],
                200: [2, 4, 6],
                225: [2, 4, 6, 8],
                400: [2, 4, 6, 8, 10, 12],
                450: [2, 4, 6, 8, 10, 12],
                625: 6 == did || 4 == did || 3 == did ? [4, 6, 8, 10, 12, 14] : [3, 5, 7, 9, 11, 13, 15, 17],
                800: [2, 4, 6, 8, 10, 12, 14, 16, 18],
                900: [2, 4, 6, 8, 10, 12, 14, 16, 18],
                1250: [4, 6, 8, 10, 12, 14, 16, 18],
                1600: [4, 6, 8, 10, 12, 14, 16, 18, 20],
                1800: [8, 10, 12, 14, 16, 18, 20],
                2500: [10, 12, 14, 16, 18, 20]
            };
            yw = prng.shuffle(e[da * dl]) || [2, 4, 6], toneSize = prng.e(yw), toneGrid.push(toneSize), co = prng.e(sparkleColorsLight), colorGrid2.push(co), colorGrid3.push(co2)
        }
        if (3 == dd) {
            const e = {
                25: [2, 4, 6],
                50: [2, 4, 6, 8],
                100: 1 == did || 2 == did || 3 == did || 5 == did ? [2, 6] : [4, 8],
                200: 3 == did ? [4, 8, 12] : [4, 8],
                225: 3 == did ? [4, 8, 12] : [4, 8],
                400: [4, 8, 12],
                450: [4, 8, 12, 16],
                625: [4, 8, 12, 16, 20],
                800: [4, 8, 12, 16, 20],
                900: [4, 8, 12, 16, 20, 24],
                1250: [4, 8, 12, 16, 20, 24],
                1600: [4, 8, 12, 16, 20, 24, 28],
                1800: [8, 12, 16, 20, 24, 28],
                2500: [12, 16, 20, 24, 28, 32]
            };
            yw = prng.shuffle(e[da * dl]) || [2, 4, 6], toneSize = prng.e(yw), toneGrid.push(toneSize), co = prng.e(sparkleColorsLight), colorGrid2.push(co), colorGrid3.push(co2)
        }
        circleGrid[e].size = toneSize, dotRandomValues.push(prng.rn(0, 1)), colorGrid2.push(co), colorGrid3.push(co2)
    }
}

function drawDotPass(e) {
    for (let r = 0; r < circleGrid.length; r++) {
        if (dx = circleGrid[r].x, dy = circleGrid[r].y, co = circleGrid[r].color, cg2 = colorGrid3[r], 0 == e) fill("#00000090"), noStroke(), cg2 = color(0, 0, 0, 40);
        else if (1 == e) {
            let e = randomizeColor(co, 2, 3, 3);
            fill(e), stroke(e)
        } else 3 == e && fill("#000000");
        dotActive = 1, 0 == cloudinessLevel ? dotRandomValues[r] >= .1 && (noFill(), noStroke(), dotActive = 0) : 1 == cloudinessLevel ? dotRandomValues[r] >= .2 && (noFill(), noStroke(), dotActive = 0) : 2 == cloudinessLevel ? dotRandomValues[r] >= .4 && (noFill(), noStroke(), dotActive = 0) : 3 == cloudinessLevel ? dotRandomValues[r] >= .7 && (noFill(), noStroke(), dotActive = 0) : 4 == cloudinessLevel && dotRandomValues[r] >= .99 && (noFill(), noStroke(), dotActive = 0), strokeWeight(lineWeight + .5), 0 == e || 1 == e ? o(dx, dy, circleGrid[r].size * cellSize) : o(dx, dy, 20), 0 != e && 1 != e || 0 != dotActive && dotRandomValues[r] >= .8 && circleGrid[r].size > 4 && (fill(cg2), stroke(cg2), o(dx, dy, circleGrid[r].size / 1.5 * cellSize))
    }
    noFill(), noStroke()
}

function findOverlappingCircles() {
    return overlappingCircles = allCircleCenters.filter(e => cloudBubbles.some(r => Math.sqrt(Math.pow(e.x - r.pos.x, 2) + Math.pow(e.y - r.pos.y, 2)) < r.radius)), overlappingCircles
}

function computeGapLength() {
    if (1 == dd || 2 == dd) switch (aR) {
        case 25:
            gapRatio = 0 == gapStyle ? prng.e([.5, 1, 2]) : 1 == gapStyle ? prng.e([.5, 1]) : prng.e([.5, 2]);
            break;
        case 50:
            gapRatio = 0 == gapStyle ? prng.e([.5, 1, 2, 3]) : 1 == gapStyle ? prng.e([.5, 1]) : prng.e([.5, 3]);
            break;
        case 100:
        case 200:
        case 225:
            gapRatio = 0 == gapStyle ? prng.e([.5, 1, 2, 3, 4]) : 1 == gapStyle ? prng.e([.5, 1, 2]) : prng.e([.5, 1, 4]);
            break;
        case 400:
            gapRatio = 0 == gapStyle ? prng.e([.5, 1, 2, 3, 4, 5]) : 1 == gapStyle ? prng.e([.5, 1, 2]) : prng.e([.5, 1, 4, 5]);
            break;
        case 450:
            gapRatio = 0 == gapStyle ? prng.e([.5, 1, 2, 3, 4, 5, 6, 7]) : 1 == gapStyle ? prng.e([.5, 1, 2, 3]) : prng.e([.5, 1, 6, 7]);
            break;
        case 625:
            gapRatio = 0 == gapStyle ? prng.e([1, 2, 3, 4, 5, 6, 7]) : 1 == gapStyle ? prng.e([1, 2, 3]) : prng.e([1, 2, 6, 7]);
            break;
        case 800:
            gapRatio = 0 == gapStyle ? prng.e([2, 3, 4, 5, 6, 7, 8]) : 1 == gapStyle ? prng.e([2, 3, 4]) : prng.e([2, 3, 7, 8]);
            break;
        case 900:
            gapRatio = 0 == gapStyle ? prng.e([3, 4, 5, 6, 7, 8]) : 1 == gapStyle ? prng.e([3, 4, 5]) : prng.e([3, 4, 7, 8]);
            break;
        case 1250:
            gapRatio = 0 == gapStyle ? prng.e([4, 6, 8]) : 1 == gapStyle ? prng.e([3, 4, 6]) : prng.e([4, 8]);
            break;
        case 1600:
        case 1800:
            gapRatio = 0 == gapStyle ? prng.e([4, 6, 8, 10, 12]) : 1 == gapStyle ? prng.e([4, 6]) : prng.e([4, 6, 10, 12]);
            break;
        case 2500:
            gapRatio = 0 == gapStyle ? prng.e([2, 4, 6, 8, 10, 12]) : 1 == gapStyle ? prng.e([2, 4]) : prng.e([2, 4, 10, 12]);
            break;
        default:
            gapRatio = 4
    }
    if (3 == dd) switch (aR) {
        case 25:
            gapRatio = prng.e([2, 4]);
            break;
        case 50:
        case 100:
        case 200:
        case 225:
            gapRatio = 0 == gapStyle ? prng.e([1, 2, 4]) : 1 == gapStyle ? prng.e([1, 2]) : prng.e([1, 4]);
            break;
        case 400:
            gapRatio = 0 == gapStyle ? prng.e([1, 2, 4, 5, 6, 7]) : 1 == gapStyle ? prng.e([1, 2, 4]) : prng.e([1, 2, 6, 7]);
            break;
        case 450:
        case 625:
            gapRatio = 0 == gapStyle ? prng.e([2, 4, 5, 6, 7, 8]) : 1 == gapStyle ? prng.e([2, 4, 5]) : prng.e([2, 4, 7, 8]);
            break;
        case 800:
            gapRatio = 0 == gapStyle ? prng.e([2, 4, 5, 6, 7, 8, 9]) : 1 == gapStyle ? prng.e([2, 4, 5]) : prng.e([2, 4, 8, 9]);
            break;
        case 900:
        case 1250:
        case 1600:
        case 1800:
        case 2500:
            gapRatio = 0 == gapStyle ? prng.e([2, 4, 5, 6, 7, 8, 9, 10]) : 1 == gapStyle ? prng.e([2, 4, 5, 6]) : prng.e([2, 4, 9, 10]);
            break;
        default:
            gapRatio = 4
    }
    return gapRatio
}

function computeGapSize() {
    if (1 == dd || 2 == dd) switch (gapRatio) {
        case .5:
            gapSize = prng.e([2, 4]);
            break;
        case 1:
            gapSize = 4;
            break;
        case 2:
            gapSize = 6;
            break;
        case 3:
            gapSize = prng.e([6, 8]);
            break;
        case 4:
            gapSize = prng.e([8, 10]);
            break;
        case 5:
            gapSize = prng.e([10, 12, 14]);
            break;
        case 6:
            gapSize = prng.e([12, 14]);
            break;
        case 7:
            gapSize = prng.e([14, 16, 18]);
            break;
        case 8:
            gapSize = prng.e([18, 20, 22]);
            break;
        case 9:
        case 10:
        case 12:
            gapSize = prng.e([22, 24, 26]);
            break;
        default:
            gapSize = 4
    } else if (3 == dd) switch (gapRatio) {
        case .5:
            gapSize = 1 == did || 2 == did ? 2 : 4;
            break;
        case 1:
            gapSize = 5 == did ? 6 : 4;
            break;
        case 2:
            gapSize = 5 == did ? 8 : 6;
            break;
        case 3:
            gapSize = 10;
            break;
        case 4:
            gapSize = 1 == did || 2 == did || 5 == did ? 8 : 12;
            break;
        case 5:
        case 6:
            gapSize = prng.e([12, 16]);
            break;
        case 7:
            gapSize = 16;
            break;
        case 8:
            gapSize = 18;
            break;
        case 9:
        case 10:
            gapSize = prng.e([20, 24]);
            break;
        case 12:
            gapSize = prng.e([24, 26, 28, 30, 32]);
            break;
        default:
            gapSize = 0
    }
    return gapSize
}

function initWeatherMode() {
    rainTypeWeights = 4 == cloudVolumeTier ? [1, 2, 2, 3, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6, 7, 7, 7, 7] : [1, 2, 2, 3, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6, 7, 7, 7, 7, 8, 8, 8, 8], rainfallPercent >= 70 && barometricPressure <= 999 && cloudType < 9 ? (hurricaneCycloneMode = prng.rd() < .5 ? 1 : 0, rainType = 1 == hurricaneCycloneMode ? 10 : prng.e(rainTypeWeights)) : rainfallPercent > 50 && rainfallPercent < 70 && barometricPressure <= 1020 && cloudType >= 3 && cloudType <= 19 ? (hurricaneCycloneMode = prng.rd() < .4 ? 2 : 0, rainType = 2 == hurricaneCycloneMode ? 9 : prng.e(rainTypeWeights)) : (hurricaneCycloneMode = 0, rainType = prng.e(rainTypeWeights))
}

function rainTypes(e, r) {
    switch (rainType) {
        case 1:
            rainAngle = 0;
            break;
        case 2:
            rainAngle = 225;
            break;
        case 3:
            rainAngle = 270;
            break;
        case 4:
            rainAngle = map(e, 0, 1, 10, 45) + particlePositions[r].y / noiseScaleH;
            break;
        case 5:
            0 == rainDirectionVariant ? rainAngle = map(e, 0, 1, 50, 135) - particlePositions[r].x / noiseScaleH : 1 == rainDirectionVariant ? rainAngle = map(e, 0, 1, 50, 135) - particlePositions[r].y / noiseScaleH : 2 == rainDirectionVariant ? rainAngle = map(e, 0, 1, 70, 120) : 3 == rainDirectionVariant ? rainAngle = map(e, 0, 1, 10, 120) - particlePositions[r].x / noiseScaleV + particlePositions[r].y / (2 * noiseScaleV) : 4 == rainDirectionVariant ? rainAngle = map(e, 0, 1, 20, 115) - particlePositions[r].x / noiseScaleH + particlePositions[r].y / noiseScaleH : 5 == rainDirectionVariant && (rainAngle = map(e, 0, 1, 0, 120) + particlePositions[r].y / (1.9 * noiseScaleV));
            break;
        case 6:
            0 == rainDirectionVariant ? rainAngle = map(e, 0, 1, 260, 282) + particlePositions[r].y / noiseScaleH : 1 == rainDirectionVariant ? rainAngle = map(e, 0, 1, 250, 290) + particlePositions[r].x / noiseScaleV : 2 == rainDirectionVariant ? rainAngle = map(e, 0, 1, 245, 275) + particlePositions[r].x / (1.9 * noiseScaleH) : 3 == rainDirectionVariant ? rainAngle = map(e, 0, 1, 250, 290) + particlePositions[r].x / (1.2 * noiseScaleH) : 4 == rainDirectionVariant ? rainAngle = map(e, 0, 1, 265, 282) - particlePositions[r].x / (1.5 * noiseScaleV) : 5 == rainDirectionVariant && (rainAngle = map(e, 0, 1, 220, 292) + (particlePositions[r].y + particlePositions[r].x) / (1.5 * noiseScaleH));
            break;
        case 7:
            0 == rainDirectionVariant ? rainAngle = map(e, 0, 1, -16, -18) + particlePositions[r].y / noiseScaleV : 1 == rainDirectionVariant ? rainAngle = map(e, 0, 1, 45, -8) - particlePositions[r].x / noiseScaleV : 2 == rainDirectionVariant ? rainAngle = map(e, 0, 1, 30, -20) - particlePositions[r].y / noiseScaleV : 3 == rainDirectionVariant ? rainAngle = map(e, 0, 1, -1, -28) + particlePositions[r].y / noiseScaleV : 4 == rainDirectionVariant ? rainAngle = map(e, 0, 1, 10, -20) - particlePositions[r].y / noiseScaleV : 5 == rainDirectionVariant && (rainAngle = map(e, 0, 1, -30, -180) + (particlePositions[r].y + particlePositions[r].x) / noiseScaleH);
            break;
        case 8:
            0 == rainDirectionVariant ? rainAngle = map(e, 0, 1, 70, 180) + particlePositions[r].y / noiseScaleV : 1 == rainDirectionVariant ? rainAngle = map(e, 0, 1, 40, 110) - particlePositions[r].y / (1.6 * noiseScaleH) : 2 == rainDirectionVariant ? rainAngle = map(e, 0, 1, 60, 240) + particlePositions[r].x / noiseScaleH : 3 == rainDirectionVariant ? rainAngle = map(e, 0, 1, 65, 185) + particlePositions[r].y / noiseScaleH * .7 : 4 == rainDirectionVariant ? rainAngle = map(e, 0, 1, 80, 240) + particlePositions[r].x / noiseScaleV * .1 : 5 == rainDirectionVariant && (rainAngle = map(e, 0, 1, 40, 200) + particlePositions[r].y / noiseScaleH * .8)
    }
}

function renderRain(e) {
    1 == rainType || 5 == rainType || 7 == rainType ? 2 == tailCount ? overlappingCircles.sort((e, r) => e.x - r.x) : overlappingCircles.sort((e, r) => r.y - e.y) : 4 == rainType || 8 == rainType ? 2 == tailCount ? overlappingCircles.sort((e, r) => e.y + r.y) : overlappingCircles.sort((e, r) => e.x - r.x) : overlappingCircles.sort((e, r) => r.y - e.y);
    for (let e = overlappingCircles.length - 1; e >= 0; e--) {
        if (0 == hurricaneCycloneMode) var r = createVector(overlappingCircles[e].x, overlappingCircles[e].y);
        else r = createVector(overlappingCircles[e].x - (outputWidth / 2 + hurricaneOffsetX), overlappingCircles[e].y - (outputHeight / 2 + hurricaneOffsetY));
        var a = overlappingCircles[e].aR,
            f = overlappingCircles[e].z,
            t = overlappingCircles[e].iD;
        particlePositions.push(r), particleAreas.push(a), particleLayers.push(f),
            particleTypeIds.push(t)
    }
    1 != hurricaneCycloneMode && 2 != hurricaneCycloneMode || translate(outputWidth / 2 + hurricaneOffsetX, outputHeight / 2 + hurricaneOffsetY);
    for (let r = 0; r < particlePositions.length; r++)
        if (aR = particleAreas[r], dd = particleLayers[r], did = particleTypeIds[r], drawTailFlag = prng.rd() < 1 / 7 ? 1 : 0, 0 == e ? (rainParticleSize = .3, rainInitialSize = 2, dC = color("#000000"), fill(dC), stroke(dC)) : 1 == e ? (computeGapLength(), computeGapSize(), gapLengths.push(gapRatio), gapSizes.push(gapSize), rainParticleSize = gapLengths[r], rainInitialSize = gapSizes[r], dC = color("#000000"), fill(dC), stroke(dC)) : 2 == e ? (rainParticleSize = gapLengths[r], rainInitialSize = gapSizes[r], dC = prng.e(sparkleColorsDark), jitteredRainColor = randomizeColor(dC, 0, 2, 3), fill(jitteredRainColor), stroke(jitteredRainColor), strokeWeight(lineWeight + .5)) : 3 == e && (rainParticleSize = 0, rainInitialSize = gapSizes[r] + tailLength), 1 == hurricaneCycloneMode)
            for (let a = 0; a < 1e4; a++) {
                if (3 == e && (1 == drawTailFlag ? (fill(bgRectColor), stroke(inkColor), strokeWeight(lineWeight)) : (noFill(), noStroke())), 3 == e && 0 == a)
                    for (; rainInitialSize > 0;) o(particlePositions[r].x, particlePositions[r].y, rainInitialSize * cellSize), rainInitialSize -= tailDecrement;
                if (0 == a && o(particlePositions[r].x, particlePositions[r].y, rainInitialSize * cellSize), noStroke(), 2 == e) {
                    fadeStart = 400, fadeEnd = 2e4, yy = a < fadeStart ? 0 : (a - fadeStart) / (fadeEnd - prng.rn(0, 1));
                    let e, r = brightness(jitteredRainColor);
                    e = r > 50 ? lerpRGBColor(jitteredRainColor, paperColor, yy) : jitteredRainColor, fill(e), stroke(e)
                }
                o(particlePositions[r].x, particlePositions[r].y, rainParticleSize * cellSize + a / angleRandomness);
                let f = createVector(spiralTwist * particlePositions[r].x + 3 * particlePositions[r].y, -spiralTwist * particlePositions[r].x + 2 * particlePositions[r].y);
                particlePositions[r].x += 5e-4 * f.x, particlePositions[r].y += 5e-4 * f.y
            } else if (2 == hurricaneCycloneMode)
                for (let a = 0; a < 5e3; a++) {
                    if (3 == e && (1 == drawTailFlag ? (fill(bgRectColor), stroke(inkColor), strokeWeight(lineWeight)) : (noFill(), noStroke())), 3 == e && 0 == a)
                        for (; rainInitialSize > 0;) o(particlePositions[r].x, particlePositions[r].y, rainInitialSize * cellSize), rainInitialSize -= tailDecrement;
                    if (0 == a && o(particlePositions[r].x, particlePositions[r].y, rainInitialSize * cellSize), noStroke(), 2 == e) {
                        0 == fadeMode ? (fadeStart = 1200 + 10 * rainParticleSize, fadeEnd = 9800) : 1 == fadeMode ? (fadeStart = 1e3 + 10 * rainParticleSize, fadeEnd = 5800) : (fadeStart = 800 + 10 * rainParticleSize, fadeEnd = 2200), yy = a < fadeStart ? 0 : (a - fadeStart) / (fadeEnd - prng.rn(0, 1));
                        let e, r = brightness(jitteredRainColor);
                        e = lerpRGBColor(jitteredRainColor, paperColor, r > 50 ? yy : yy / 20), fill(e), stroke(e)
                    }
                    o(particlePositions[r].x, particlePositions[r].y, rainParticleSize * cellSize);
                    let f = createVector(1 * particlePositions[r].x + 0 * particlePositions[r].y, 0 * particlePositions[r].x + 1 * particlePositions[r].y);
                    particlePositions[r].x += .001 * f.x, particlePositions[r].y += .001 * f.y
                } else if (0 == hurricaneCycloneMode)
                    for (jj = 0; jj <= 27e3; jj++) {
                        if (2 == e) {
                            0 == fadeMode ? (fadeStart = 500 + 150 * rainParticleSize, fadeEnd = 37e4) : 1 == fadeMode ? (fadeStart = 500 + 350 * rainParticleSize, fadeEnd = 85e3) : (fadeStart = 760 + 450 * rainParticleSize, fadeEnd = 18e3), jj < fadeStart ? yy = 0 : yy = (jj - fadeStart) / (fadeEnd - prng.rn(0, 600));
                            let e, r = brightness(jitteredRainColor);
                            e = lerpRGBColor(jitteredRainColor, paperColor, r > 50 ? yy : yy / 20), fill(e), stroke(e)
                        }
                        let a = 5e-4;
                        if (3 == e && (1 == drawTailFlag ? (fill(bgRectColor), stroke(inkColor), strokeWeight(lineWeight)) : (noFill(), noStroke())), precomputedRandom[r] >= precipitationPercent / 100 && (noFill(), noStroke()), 3 == e && 0 == jj)
                            for (; rainInitialSize > 0;) o(particlePositions[r].x, particlePositions[r].y, rainInitialSize * cellSize), rainInitialSize -= tailDecrement;
                        let f = noise(particlePositions[r].x * a, particlePositions[r].y * a);
                        rainTypes(f, r), 0 == jj && o(particlePositions[r].x, particlePositions[r].y, rainInitialSize * cellSize + .3 + r / 5), noStroke();
                        let t = 1;
                        particlePositions[r].add(createVector(cos(rainAngle) * t, sin(rainAngle) * t)), o(particlePositions[r].x, particlePositions[r].y, rainParticleSize * cellSize), particlePositions[r].x > outputWidth + 50 && (particlePositions[r].x = particlePositions.x), particlePositions[r].y > outputHeight + 50 && (particlePositions[r].y = particlePositions.y), 400 != jj || null === rainAngle || isNaN(rainAngle) || angleVariances.push(rainAngle)
                    }
    1 != hurricaneCycloneMode && 2 != hurricaneCycloneMode || translate(-outputWidth / 2 - hurricaneOffsetX, -outputHeight / 2 - hurricaneOffsetY), particlePositions.length = 0, noFill(), noStroke()
}

function renderGrain(e) {
    if (noFill(), noStroke(), 0 == e)
        for (it = 0; it < 2e5; it++) {
            let e = prng.rn(0, outputWidth),
                r = prng.rn(0, outputHeight),
                a = prng.rn(1, 2),
                f = prng.rn(1, 2);
            "Gloom" == selectedPalette.name ? prng.rd() > .5 ? fill("#00000012") : fill("#ffffff06") : "Introspection" == selectedPalette.name ? prng.rd() > .5 ? fill("#00000011") : fill("#ffffff08") : prng.rd() > .5 ? fill("#00000009") : fill("#ffffff10"), o(e, r, a, f)
        }
    if (1 == e)
        for (it = 0; it < 12e5; it++) {
            let e = prng.rn(0, outputWidth),
                r = prng.rn(0, outputHeight),
                a = prng.rn(.5, 1),
                f = prng.rn(.5, 1);
            "Gloom" == selectedPalette.name ? prng.rd() > .5 ? fill("#00000012") : fill("#ffffff06") : "Introspection" == selectedPalette.name ? prng.rd() > .5 ? fill("#00000010") : fill("#ffffff08") : prng.rd() > .5 ? fill("#00000009") : fill("#ffffff10"), o(e, r, a, f)
        }
    noFill(), noStroke()
}

function lerpRGBColor(e, r, a) {
    if (colorMode(RGB, 255), a <= 0) return color(e);
    if (a >= 1) return color(r);
    let o = red(e),
        f = green(e),
        t = blue(e),
        c = 255,
        d = red(r),
        n = green(r),
        l = blue(r),
        b = c,
        s = constrain(o + (d - o) * a, 0, 255),
        i = constrain(f + (n - f) * a, 0, 255),
        R = constrain(t + (l - t) * a, 0, 255),
        h = b,
        g = color(s, i, R, h);
    return colorMode(HSB), g
}

function randomizeColor(e, r, a, o) {
    colorMode(HSB);
    let f = hue(e),
        t = saturation(e),
        c = brightness(e),
        d = 100,
        n = f + prng.ri(-r, r),
        l = t + prng.ri(-a, a),
        b = c + prng.ri(-o, o),
        s = d;
    n = (n + 360) % 360, l = constrain(l, 0, 100), b = constrain(b, 0, 100), s = s;
    let i = color(n, l, b, s);
    return i
}

function weightedRandomSelect(e) {
    let r = 0;
    for (let a = 0; a < e.length; a++) r += e[a].weight;
    let a = prng.rd() * r;
    for (let r = 0; r < e.length; r++) {
        if (a < e[r].weight) return e[r].value;
        a -= e[r].weight
    }
}

function keyTyped() {
    "s" != key && "S" != key || saveCanvas(tokenData.hash, "png")
}

function keyPressed() {
    if ("0" === key && (window.location.href = window.location.pathname + "?ratio=0"), "1" === key && (window.location.href = window.location.pathname + "?ratio=1"), "2" === key && (window.location.href = window.location.pathname + "?ratio=2"), "ArrowLeft" === key)
        if (0 === debugStep) renderRain(0), debugStep = 1;
        else if (1 === debugStep) drawBubbleDebug(cloudBubbles), debugStep = 2;
    else if (2 === debugStep) {
        for (let e = 0; e < circleGrid.length; e++) dx = circleGrid[e].x, dy = circleGrid[e].y, stroke("#000000"), strokeWeight(3), noFill(), fill("#000000"), o(dx, dy, 20);
        debugStep = 3
    } else if (3 === debugStep) {
        background("#c6c6c6");
        for (let e = 0; e < rectangleData.length; e++) r = rectangleData[e], fill("#d1d1d1"), stroke("#ffffff"), rect(r.gridCol * cellSize + borderOffset, r.gridRow * cellSize + borderOffset, r.gridWidth * cellSize, r.gridHeight * cellSize), noFill(), noStroke();
        for (let e = 0; e < circleGrid.length; e++) dx = circleGrid[e].x, dy = circleGrid[e].y, stroke("#000000"), strokeWeight(3), o(dx, dy, 20);
        strokeWeight(lineWeight), drawDotPass(3), drawDotPass(0), drawBubbleDebug(cloudBubbles), renderRain(1), debugStep = 4
    } else 4 === debugStep && window.location.reload();
    else "ArrowRight" === key && window.location.reload()
}
p5.disableFriendlyErrors = !0;
let gapStyle, yw, jitteredRainColor, fadeMode, fadeEnd, fadeStart, uiColor, tailCount, tailDecrement, drawTailFlag, tailLength, spiralTwist, angleRandomness, hurricanePadding, barometricPressure, rainfallPercent, fogColorLight1, fogColorDark1, fogColorLight2, fogColorDark2, minBubbleRadius, maxBubbleRadius, prng, noiseRadiusOffset, cellSize, rainDirectionVariant, rainInitialSize, rainParticleSize, gapRatio, dotActive, noiseScaleH, noiseScaleV, fillStyle, hurricaneCycloneMode, fgCircleColors, sparkleColorsLight, sparkleColorsDark, selectedPalette, bgCircleColors, fillColor, inkColor, paperColor, bgRectColor, fgColorThreshold, totalBubbleArea, cloudinessLevel, toneSize, gapSize, strokeWeightMode, z, lineWeight, outlineWidth, showOutlines, q, cloudVolumeTier, cloudType, raindropDensity, dotDensityMultiplier, rainType, rainAngle, concentricStep, borderOffset, aR, debugStep = 0,
    ratio = 0,
    renderStep = 0,
    canvasArea = [],
    angleVariances = [],
    circleGrid = [],
    tileDensityGrid = [];
precomputedRandom = [], gapLengths = [], gapSizes = [], colorGrid2 = [], colorGrid3 = [], dotRandomValues = [], toneGrid = [], cloudBubbles = [], rectangleData = [], allCircleCenters = [], overlappingCircles = [], arcWidths = [], arcHeights = [], arcLayers = [], arcTypeIds = [], precipitationPercent = [], particlePositions = [], particleAreas = [], particleLayers = [], particleTypeIds = [];
class Random {
    constructor() {
        this.useA = !1;
        let e = function(e) {
            let r = parseInt(e.substring(0, 8), 16),
                a = parseInt(e.substring(8, 16), 16),
                o = parseInt(e.substring(16, 24), 16),
                f = parseInt(e.substring(24, 32), 16);
            return function() {
                r |= 0, a |= 0, o |= 0, f |= 0;
                let e = (r + a | 0) + f | 0;
                return f = f + 1 | 0, r = a ^ a >>> 9, a = o + (o << 3) | 0, o = o << 21 | o >>> 11, o = o + e | 0, (e >>> 0) / 4294967296
            }
        };
        this.prngA = new e(tokenData.hash.substring(2, 34)), this.prngB = new e(tokenData.hash.substring(34, 66));
        for (let e = 0; e < 1e6; e += 2) this.prngA(), this.prngB()
    }
    rd() {
        return this.useA = !this.useA, this.useA ? this.prngA() : this.prngB()
    }
    rn(e, r) {
        return e + (r - e) * this.rd()
    }
    ri(e, r) {
        return Math.floor(this.rn(e, r + 1))
    }
    rb(e) {
        return this.rd() < e
    }
    e(e) {
        return e[this.ri(0, e.length - 1)]
    }
    shuffle(e) {
        let r, a, o = e.length;
        for (; 0 !== o;) a = this.ri(0, o - 1), o--, r = e[o], e[o] = e[a], e[a] = r;
        return e
    }
} //for Isi and Isa