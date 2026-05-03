// ═══════════════════════════════════════════════════════════════════════
// INCOMPLETE CONTROL — Original on-chain source (beautified)
// Artist: Tyler Hobbs. Art Blocks Curated, Project #228, December 2021.
// Source: https://generator.artblocks.io/1/0xa7d8d9ef8d8ce8992df33d8b8cf4aebabd5bd270/228000015
// License: All Rights Reserved (Tyler Hobbs)
// ═══════════════════════════════════════════════════════════════════════
//
// Usage: load this file with p5.js v1.0.0.
// Set tokenData.hash to a 66-char hex string ("0x" + 64 hex chars).
//
// Key systems:
//   - Custom PRNG (multiply-with-carry, not SFC32)
//   - Flow field with Gaussian perturbations
//   - Shape generation via curve pairs + sigmoid interpolation
//   - Warm/muted color palette (off-white, grays, occasional red/blue/yellow/pink/green)
//   - Multi-layer rendering (1–4 rounds)
// ═══════════════════════════════════════════════════════════════════════

let tokenData = {
    tokenId: "228000015",
    hash: "0xb4d7e151d98f4b23bb755b0b4740d6a1cb6f3c1781f70c553abae0ed429ff87c"
};

const eps = Math.pow(2, -32),
    m0 = 32557,
    m1 = 19605,
    m2 = 62509,
    m3 = 22609,
    a0 = 33103,
    a1 = 63335,
    a2 = 31614,
    a3 = 5125,
    state = new Uint16Array(4),
    dv = new DataView(state.buffer);
let _nG = null,
    _hNG = !1;
const rnd = () => {
        const t = state[0],
            n = state[1],
            e = state[2],
            s = state[3],
            r = a0 + m0 * t | 0,
            o = a1 + m0 * n + (m1 * t + (r >>> 16)) | 0,
            l = a2 + m0 * e + m1 * n + (m2 * t + (o >>> 16)) | 0,
            c = a3 + m0 * s + (m1 * e + m2 * n) + (m3 * t + (l >>> 16));
        state[0] = r, state[1] = o, state[2] = l, state[3] = c;
        const i = (s << 21) + ((s >> 2 ^ e) << 5) + ((e >> 2 ^ n) >> 11);
        return eps * ((i >>> (s >> 11) | i << (31 & -(s >> 11))) >>> 0)
    },
    hash32 = (t, n = 0) => {
        const e = 16;
        for (var s, r = 1540483477, o = t.length, l = n ^ o, c = 0; o >= 4;) s = (65535 & (s = 255 & t[c] | (255 & t[++c]) << 8 | (255 & t[++c]) << 16 | (255 & t[++c]) << 24)) * r + (((s >>> e) * r & 65535) << e), l = (65535 & l) * r + (((l >>> e) * r & 65535) << e) ^ (s = (65535 & (s ^= s >>> 24)) * r + (((s >>> e) * r & 65535) << e)), o -= 4, ++c;
        switch (o) {
            case 3:
                l ^= (255 & t[c + 2]) << e;
            case 2:
                l ^= (255 & t[c + 1]) << 8;
            case 1:
                l = (65535 & (l ^= 255 & t[c])) * r + (((l >>> e) * r & 65535) << e)
        }
        return l = (65535 & (l ^= l >>> 13)) * r + (((l >>> e) * r & 65535) << e), (l ^= l >>> 15) >>> 0
    },
    set_seed = t => {
        _hNG = !1, _nG = null;
        const n = ~~((t.length - 2) / 2),
            e = [];
        for (let s = 0; s < n; s++) {
            const n = 2 + 2 * s;
            e.push(parseInt(t.slice(n, n + 2), 16))
        }
        const s = hash32(e, 1690382925),
            r = hash32(e, 72970470);
        dv.setUint32(0, s), dv.setUint32(4, r)
    },
    rng = (t, n) => (void 0 === n && (n = t, t = 0), rnd() * (n - t) + t),
    gssn = (t = 0, n = 1) => {
        if (_hNG) {
            _hNG = !1;
            var e = _nG;
            return _nG = null, t + n * e
        }
        var s = 0,
            r = 0,
            o = 0;
        do {
            o = (s = 2 * rnd() - 1) * s + (r = 2 * rnd() - 1) * r
        } while (o >= 1 || 0 === o);
        var l = Math.sqrt(-2 * Math.log(o) / o);
        return _nG = r * l, _hNG = !0, t + n * (s * l)
    };
let c, ww, wh, wr, LX, RX, TY, BY, spc;
const dw = 2e3,
    dh = 2500;

function setup() {
    windowHeight >= 1.25 * windowWidth ? (ww = windowWidth, wh = 1.25 * windowWidth) : (wh = windowHeight, ww = .8 * windowHeight), wr = ww / dw, c = createCanvas(ww, wh), noLoop(), colorMode(HSB, 360, 100, 100, 100), LX = -.05 * dw, RX = 1.12 * dw, TY = -.6 * dh, BY = 1.6 * dh, spc = Math.floor(.0025 * dw)
}

function w(t) {
    return void 0 === t ? dw : dw * t
}

function h(t) {
    return void 0 === t ? dh : dh * t
}

function vrtx(t, n) {
    vertex(t * wr, n * wr)
}

function sWeight(t) {
    strokeWeight(t * wr)
}

function pi(t) {
    return Math.PI * t
}

function odds(t) {
    return rnd() <= t
}

function rscl(t, n, e, s, r) {
    return s + (r - s) / (e - n) * (t - n)
}

function pAng(t, n) {
    const e = atan2(n[1] - t[1], n[0] - t[0]);
    return e < 0 ? e + pi(2) : e
}

function adjFlw(t, n, e, s, r) {
    for (let o = 0; o < t.length; o++) {
        const l = LX + spc * o;
        for (let c = 0; c < t[0].length; c++) {
            const i = dist(n, e, l, TY + spc * c);
            if (i < s) {
                const n = rscl(i, 0, s, r, 0);
                t[o][c] += n
            }
        }
    }
}

function flwP(t) {
    const n = [];
    for (let e = LX; e < RX; e += spc) {
        const e = [];
        for (let n = TY; n < BY; n += spc) e.push(t);
        n.push(e)
    }
    let e = pi(.02);
    for (let t = 0; t < 30; t++) {
        const t = rng(LX, RX),
            s = rng(h(-.1), h(1.1)),
            r = gssn(0, e);
        adjFlw(n, t, s, Math.max(w(.1), Math.abs(gssn(w(.35), w(.15)))), r)
    }
    return n
}

function flwL(t, n, e, s) {
    const r = t.length,
        o = t[0].length,
        l = w(.001),
        c = [];
    for (let i = 0; i < n.length; i++) {
        const h = [];
        let u = n[i][0],
            w = n[i][1];
        for (let n = 0; n < e; n++) {
            h.push([u, w]);
            const n = Math.floor((u - LX) / spc),
                e = Math.floor((w - TY) / spc);
            let c = s;
            e >= 0 && e < o && n >= 0 && n < r && (c = t[n][e]), u += l * cos(c), w += l * sin(c)
        }
        c.push(h)
    }
    return c
}

function lrp(t, n, e) {
    return t * (1 - e) + n * e
}

function crvL(t) {
    if (t.length < 2) return 0;
    let n = 0;
    for (let e = 0; e < t.length - 1; e++) {
        const [s, r] = t[e], [o, l] = t[e + 1];
        n += dist(s, r, o, l)
    }
    return n
}

function lerpCrv(t, n, e) {
    const s = t[0],
        r = t[t.length - 1];
    if (n <= 0) return s;
    if (n >= 1) return r;
    if (2 === t.length) {
        return [lrp(s[0], r[0], n), lrp(s[1], r[1], n)]
    }
    const o = e * n;
    let l = 0;
    for (let n = 1; n < t.length; n++) {
        const [e, s] = t[n - 1], [r, c] = t[n], i = dist(e, s, r, c), h = l + i;
        if (h > o) {
            const t = (o - l) / i;
            return [lrp(e, r, t), lrp(s, c, t)]
        }
        l = h
    }
    return r
}

function wc(t) {
    const n = rnd();
    let e = 0;
    for (let s = 0; s < t.length - 1; s += 2) {
        const r = t[s];
        if (n < (e += t[s + 1])) return r
    }
    return t[t.length - 2]
}

function choice(t) {
    return t[Math.floor(rng(0, t.length))]
}
const offWht = [40, 5, 95],
    wmGr = [40, 12, 80],
    wmMidGr = [40, 10, 65],
    wmDrkGr = [40, 10, 40],
    wmXDrkGr = [40, 10, 33],
    red = [6, 63, 82],
    plYllw = [43, 58, 98],
    yllw = [43, 86, 98],
    pnk = [6, 24, 94],
    plGrn = [150, 13, 83],
    grn = [148, 40, 65],
    blue = [200, 35, 75],
    prpl = [300, 9, 56];

function strngClr() {
    return wc([offWht, .08, red, .07, plYllw, .15, yllw, .08, pnk, .1, blue, .1, plGrn, .1, wmDrkGr, .23, wmXDrkGr, .09])
}

function mkStrngClrFn() {
    let t = [];
    for (let n = 0; n < 4; n++) t.push(strngClr());
    return () => wc([t[0], .3, t[1], .25, t[2], .25, t[3], .2])
}

function wkClr() {
    return wc([
        [40, 8, 92], .2, [40, 8, 91], .2, [40, 10, 90], .1, [40, 11, 89], .15, [40, 12, 87], .1, [40, 13, 86], .05, wmGr, .1, wmMidGr, .1
    ])
}

function pckClr() {
    return odds(.5) ? wc([
        [40, 6, 95], .1, [40, 7, 94], .1, [40, 8, 92], .2, [40, 9, 91], .2, [40, 10, 90], .1, [40, 11, 89], .125, [40, 12, 87], .1, [40, 13, 86], .05, [40, 14, 85], .025
    ]) : wc([red, .035, plYllw, .07, yllw, .03, pnk, .08, plGrn, .1, grn, .025, blue, .35, prpl, .02, wmGr, .105, wmMidGr, .09, wmDrkGr, .065, wmXDrkGr, .03])
}

function pckClrMulti() {
    return odds(.78) ? wc([
        [40, 6, 95], .03, [40, 7, 94], .05, [40, 8, 92], .15, [40, 9, 91], .22, [40, 10, 90], .25, [40, 11, 89], .18, [40, 12, 87], .05[86], .05, [40, 14, 85], .02
    ]) : wc([red, .035, plYllw, .07, yllw, .03, pnk, .08, plGrn, .1, grn, .025, blue, .35, prpl, .02, wmGr, .105, wmMidGr, .09, wmDrkGr, .065, wmXDrkGr, .03])
}

function sigmoid(t) {
    let n = pi(t);
    return n += pi(.5), n = sin(n), n *= -1, n += 1, n /= 2
}

function clrEQ(t, n) {
    return t[0] === n[0] && t[1] === n[1] && t[2] === n[2]
}

function clrNoise(t) {
    if (null == t) return t;
    let [n, e, s] = t;
    return clrEQ(t, blue) ? [gssn(n, 2), gssn(e, 2), s - Math.abs(gssn(0, 5))] : clrEQ(t, pnk) ? [gssn(n, 1.5) % 360, gssn(e, 1.5), Math.min(97, gssn(s, 1.5))] : clrEQ(t, yllw) || clrEQ(t, plYllw) ? [Math.min(44, gssn(n, 1)), gssn(e, 1.5), Math.min(98, gssn(s, 1.5))] : [gssn(n, 1.5) % 360, gssn(e, 1.5), Math.min(98, gssn(s, 1.5))]
}

function fllShp(t, n, e) {
    const s = t.topCurve,
        r = t.botCurve,
        o = t.leftCurve,
        l = [...t.rightCurve];
    l.reverse();
    const c = gssn(0, 100),
        i = gssn(1, .1),
        u = gssn(1.15, .05);
    if (null === t.width || null === t.aspectRatio) return;
    if (t.width > w(.15)) {
        if (t.aspectRatio > 2.5) return
    } else if (t.aspectRatio > 3.5) return;
    if (t.area < w(.1)) {
        fill(n[0], n[1], n[2]), noStroke(), beginShape();
        for (const n of t.points) vrtx(n[0], n[1]);
        return void endShape()
    }
    if (s.length <= 1 || r.length <= 1) return;
    noFill(), strokeCap(SQUARE);
    const a = crvL(s),
        f = crvL(o),
        p = crvL(l),
        d = pAng(s[s.length - 1], s[0]) - (l.length > 1 ? pAng(l[0], l[l.length - 1]) : pi(.5)),
        g = gssn(w(.0045), w(.002));
    let m;
    m = d > pi(.4) ? w(3e-4) / a : d > pi(.3) ? w(4e-4) / a : d > pi(.2) ? w(6e-4) / a : w(.0015) / a;
    let v, M = w(5e-4) / f,
        G = [];
    for (let t = 0; t < 1.001; t += M) {
        const n = lerpCrv(o, t, f),
            e = lerpCrv(l, t, p);
        G.push([n, e])
    }
    v = odds(.3) ? n : clrNoise(n);
    for (let t = 0; t < 1.01; t += m) {
        const r = gssn(t, m),
            [o, l] = lerpCrv(s, r, a);
        if (!odds(e * u * (noise(o / w(.05) + c, l / w(.05)) + .5))) continue;
        let f = .4 * noise(o / w(.05) + c, l / w(.05)) + .8;
        (clrEQ(n, red) || clrEQ(n, blue)) && (f *= 1.1), f *= .8, sWeight(f *= wc([w(6e-4), .6, w(.0012), .3, w(.003), .1]));
        const p = Math.min(100, gssn(90, 10)),
            d = gssn(0, h(3e-4));
        stroke(v[0], v[1], v[2], p), beginShape();
        for (const t of G) {
            const [n, e] = t;
            if (null == n || null == e) continue;
            let s = lerp(n[0], e[0], r),
                o = lerp(n[1], e[1], r);
            const l = s / w(.04),
                h = o / w(.04),
                u = noise(l + c, h) - .5,
                a = noise(l + 10 + c, h + 10) - .5;
            if (vrtx(s += u * g * i, o = o + a * g * .2 * i + d), odds(4e-4)) break
        }
        endShape()
    }
}

function crtShp(t, n, e, s, r, o, l, c, i) {
    const u = odds(i) ? gssn(0, h(.03)) : 0,
        a = odds(i) ? gssn(0, w(.03)) : 0;
    let f;
    f = odds(.8) ? l : odds(.7) ? c : r();
    const p = odds(o) ? f : null,
        d = [],
        g = s.slice(0, n.end).slice(t.end);
    for (const t of g) d.push([t[0] + a, t[1] + u]);
    const m = [],
        v = e.slice(0, n.start).slice(t.start);
    v.reverse();
    for (const t of v) m.push([t[0] + a, t[1] + u]);
    const M = [];
    for (const n of t.points) M.push([n[0] + a, n[1] + u]);
    const G = [];
    for (const t of n.points) G.push([t[0] + a, t[1] + u]);
    G.reverse();
    const C = M.concat(d, G, m);
    let k = {
        color: p,
        intendedColor: f,
        points: C,
        topCurve: m,
        botCurve: d,
        leftCurve: M,
        rightCurve: G,
        width: null,
        aspectRatio: null,
        centerX: null,
        centerY: null,
        visible: !1,
        area: null
    };
    if (0 === C.length) return k;
    let S = w(999),
        b = w(-999),
        X = h(999),
        Y = h(-999);
    for (const t of C) {
        const [n, e] = t;
        S = Math.min(S, n), b = Math.max(b, n), X = Math.min(X, e), Y = Math.max(Y, e)
    }
    return k.centerX = (S + b) / 2, k.centerY = (X + Y) / 2, k.width = b - S, k.height = Y - X, k.aspectRatio = height > 0 ? k.width / k.height : null, k.visible = k.centerX > w(.02) && k.centerX < w(.98) && k.centerY > h(.02) && k.centerY < h(.98), k.area = k.width * k.height, k
}

function crtShpsForCrvs(t, n, e, s, r) {
    const o = t.length,
        l = Math.max(7, gssn(30, 15)),
        c = [];
    for (let t = 0; t < l; t++) c.push(Math.floor(rng(0, o)));
    c.sort();
    const i = [0].concat(c, [o - 1]);
    i.reverse();
    const h = Math.max(8, gssn(15, 8)),
        u = e(),
        w = e();
    let a = [];
    for (const e of i) {
        const s = Math.max(3, gssn(20, 40)),
            r = Math.max(1, gssn(10, 10));
        let o = s,
            l = e,
            c = 0;
        const i = [];
        for (; o > r;) {
            const e = odds(.95) ? 1 : gssn(1, 6),
                s = l,
                r = l + h;
            let u = [];
            for (let e = 0; e < Math.min(t.length, n.length); e++) u.push([t[e], n[e]]);
            u = u.slice(l, l + h);
            const w = [];
            for (let t = 0; t < u.length; t++) {
                const [n, s] = u[t];
                let r = rscl(t, 0, h, 0, e);
                r = sigmoid(r), w.push([lerp(n[0], s[0], r), lerp(n[1], s[1], r)])
            }
            const a = {
                start: s,
                end: r,
                points: w
            };
            l = c % 2 == 0 ? l + o : l + 2, o *= .75, c += 1, i.push(a)
        }
        a = a.concat(i)
    }
    if (a.sort((t, n) => t.start === n.start ? t.end === n.end ? t.points.length > 0 && n.points.length > 0 ? t.points[t.points.length - 1] > n.points[n.points.length - 1] ? 1 : -1 : 0 : t.end > n.end ? 1 : -1 : t.start > n.start ? 1 : -1), a.length < 2) return [];
    const f = [];
    for (let o = 0; o < a.length - 1; o++) {
        const l = crtShp(a[o], a[o + 1], t, n, e, s, u, w, r);
        null !== l.area && f.push(l)
    }
    return f
}

function noSqz(t) {
    const n = [t[0]];
    let e = t[0];
    for (let s = 1; s < t.length - 1; s++) {
        const r = e[1],
            o = t[s],
            l = t[s + 1],
            c = o[1],
            i = l[1];
        Math.abs(r - c) >= w(.015) && Math.abs(i - c) >= w(.015) && (n.push(o), e = o)
    }
    return n.push(t[t.length - 1]), n
}

function noGaps(t) {
    const n = [];
    prev = t[0];
    for (let e = 0; e < t.length; e++) {
        const s = prev[1],
            r = t[e],
            [o, l] = r,
            c = l - s;
        if (c > w(.3)) {
            const t = [o, s + .5 * c];
            n.push(t)
        }
        n.push(r), prev = r
    }
    return n
}

function slctShp(t, n) {
    const e = [];
    for (const n of t) n.visible && (n.width > w(.15) ? n.aspectRatio < 2.5 && (n.width < w(.3) || n.aspectRatio < 1) && e.push(n) : n.aspectRatio < 3.5 && e.push(n));
    return e.sort((t, n) => t.area > n.area ? -1 : 1), e.slice(0, n)
}

function outln(t, n, e) {
    noFill();
    for (const s of t) {
        if (!odds(n)) continue;
        const [t, r] = s.points[0], o = t / w(.35), l = r / w(.35), c = noise(o, l);
        if (c >= gssn(.93, .06)) continue;
        const i = 100 * (c - .5);
        let h = e[2];
        h = Math.min(87, gssn(h + i, 8)), sWeight(Math.max(w(25e-5), gssn(w(7e-4), w(25e-5)))), stroke(40, 10, h, 90);
        const u = [];
        for (const t of s.points) odds(.75) ? u.push(t) : u.push([gssn(t[0], w(7e-5)), gssn(t[1], w(7e-5))]);
        beginShape();
        for (const t of u) vrtx(t[0], t[1]);
        endShape(CLOSE)
    }
}

function fllChcShps(t, n, e) {
    for (const s of t) {
        let t;
        fllShp(s, t = s.centerX > w(.46) && s.centerX < w(.54) && s.centerY > h(.46) && s.centerY < h(.54) ? wkClr() : odds(.35) ? n() : s.intendedColor, e), beginShape();
        for (const t in s.points) vrtx(t[0], t[1]);
        endShape()
    }
}

function doRnd(t, n, e, r, s) {
    let o = "mid";
    o = wc(4 === t ? ["high", .05, "mid", .25, "low", .7] : 3 === t ? ["high", .1, "mid", .3, "low", .6] : 2 === t ? ["high", .15, "mid", .3, "low", .55] : ["high", .25, "mid", .4, "low", .35]);
    r && odds(.7);
    let l, c;
    l = wc("high" === o ? [.14, .45, .26, .45, .34, .1] : [.14, .3, .26, .4, .34, .3]), 2 === t ? l /= 1.6 : 3 === t ? l /= 2 : 4 === t && (l /= 2.4), c = "high" === o ? 95 : "mid" === o ? 72 : 33;
    const i = wc([.05, .3, .1, .2, .2, .3, .7, .2]),
        u = t > 1 ? [40, 8, Math.min(87, gssn(85, 4)), .9] : [40, 8, Math.min(87, gssn(78, 5)), .9],
        f = t > 1 ? pckClrMulti : pckClr,
        a = mkStrngClrFn();
    let p, d;
    let g;
    if (p = choice(t > 1 ? [1, .95, .9, .75, .625] : [1, .95, .9]), 1 === t ? d = .95 : 2 === t ? d = .57 : 3 === t ? d = .42 : 4 === t && (d = .3), odds(.7)) {
        g = [
            [w(1.1), h(-.59)],
            [w(1.1), h(1.59)]
        ];
        for (let t = 0; t < c; t++) {
            const t = choice(s),
                n = gssn(t, h(.12));
            g.push([w(1.1), n])
        }
        g.sort((t, n) => t[1] > n[1] ? 1 : -1)
    } else {
        let t;
        t = h("high" === o ? .03 : "mid" === o ? .055 : .1);
        const n = odds(.5);
        g = [];
        for (let e = h(-.59); e < h(1.591); e += t)
            if (odds(.7)) {
                const r = n ? gssn(e, .05 * t) : e;
                g.push([w(1.1), r])
            }
    }
    const m = flwL(n, g = noGaps(g = noSqz(g)), 1600, e);
    let v, M = [];
    for (let t = 0; t < m.length - 1; t++) {
        const n = crtShpsForCrvs(m[t], m[t + 1], f, l, i);
        M = M.concat(n)
    }
    const G = slctShp(M, v = "high" === o ? 9 : "mid" === o ? 7 : 5);
    outln(M, d, u);
    for (const t of M) null !== t.color && fllShp(t, t.color, p);
    fllChcShps(G, a, p)
}

function draw() {
    console.log(tokenData.hash);
    set_seed(tokenData.hash), randomSeed(Math.floor(rng(1e4))), noiseSeed(Math.floor(rng(1e4))), background(40, 10, 90);
    const t = wc([1, .12, 2, .43, 3, .35, 4, .1]),
        n = wc([pi(.96), .2, pi(.98), .2, pi(1), .2, pi(1.02), .2, pi(1.04), .2]),
        e = flwP(n),
        r = odds(.5);
    let s = [];
    if (r)
        for (let t = h(-.35); t < h(1.351); t += h(.2)) s.push(t);
    else {
        let t = 0;
        for (; t < 7;) {
            const n = rng(h(-.35), h(1.35));
            let e = !1;
            for (const t of s) {
                Math.abs(t - n) < h(.07) && (e = !0)
            }
            e || (t += 1, s.push(n))
        }
    }
    for (let o = 0; o < t; o++) doRnd(t, e, n, r, s)
}