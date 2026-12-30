/* The moving parts: a scroll-driven film in five scenes, and a paper plane that is
   folded and unfolded along its real creases. Runs only when <html> has .cinema. */
window.PremFilm = function () {
    'use strict';
    var $ = function (s, c) { return (c || document).querySelector(s); };
    var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
    var PI = Math.PI, sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max;
    var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
    var mix = function (a, b, t) { return a + (b - a) * t; };
    var ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
    var soft = function (t) { return t * t * (3 - 2 * t); };
    var INK = '#17214a', SUN = '#ffd21f', CORAL = '#ff7a6b', SKY = '#8ed3ff', LEAF = '#5fd08f';

    /* ---------- Timeline, in screen heights ---------- */
    var STEP = 1.8, CUT = 0.75, FIRST = 0.2, END = 9.4;
    var enter = function (k) { return FIRST + (k - 1) * STEP; };
    var film = $('#film'), stage = $('.film__stage'), hud = $('#hud'), reel = $('.reel');
    var saral = $('#saral'), pin = $('.saral__pin'), pinBox = $('.saral__pin > .wrap'), sheet = $('#sheet'), contact = $('#contact'), email = $('#copy-email');
    var W, H, DPR, T = 0, mouse = { x: 0, y: 0, tx: 0, ty: 0 };

    var ORIGIN = [null, [0.3, 1], [0.9, 1], [0.55, 1], [0.55, 1], [0.47, 1]];
    var shots = $$('.shot').map(function (el, k) {
        var s = { el: el, cam: $('.shot__cam', el), bg: $('.bg', el), me: $('.me', el), word: $('.shot__word', el), cap: $('.cap', el), fx: $('.shot__fx', el), k: k, on: false };
        s.g = s.fx.getContext('2d');
        return s;
    });
    var heroMe = $('.hero__me'), bubble = $('.bubble'), perch = 0;

    var sky = $('#sky'), S = sky.getContext('2d');
    function resize() {
        var d = min(window.devicePixelRatio || 1, 2);
        if (W === stage.clientWidth && H === stage.clientHeight && DPR === d) return; // only the address bar moved
        W = stage.clientWidth; H = stage.clientHeight; DPR = d;
        sky.width = W * DPR; sky.height = H * DPR;
        var probe = document.createElement('div'), root = document.documentElement; // smallest visible height
        probe.style.cssText = 'position:absolute;visibility:hidden;height:100svh;width:1px;top:0';
        document.body.appendChild(probe);
        var low = probe.offsetHeight;
        probe.remove();
        perch = bubble.offsetTop + bubble.offsetHeight + min(W, H) * 0.15;
        root.classList.toggle('short', low < 700);
        root.classList.toggle('tiny', low < 600);
        place(low);
        shots.forEach(function (s) {
            s.fx.width = W; s.fx.height = H;
            if (!s.k) return;
            var k = max(W / 1274, H / 952), f = parseFloat(getComputedStyle(s.el).getPropertyValue('--fx')) / 100;
            s.map = { k: k, x: (W - 1274 * k) * f, y: (H - 952 * k) * 0.12 };
            [s.bg, s.me].forEach(function (i) { i.style.left = s.map.x + 'px'; i.style.top = s.map.y + 'px'; i.style.width = 1274 * k + 'px'; i.style.height = 952 * k + 'px'; });
            s.bg.style.transformOrigin = (W / 2 - s.map.x) + 'px ' + (H / 2 - s.map.y) + 'px';
            s.me.style.transformOrigin = (ORIGIN[s.k][0] * W - s.map.x) + 'px ' + (ORIGIN[s.k][1] * H - s.map.y) + 'px';
            s.fx.style.transformOrigin = ORIGIN[s.k][0] * 100 + '% ' + ORIGIN[s.k][1] * 100 + '%';
        });
        kick();
    }
    // On phones the city name sits right on top of its caption, unless that would hide his face.
    function place(low) {
        shots.forEach(function (s) {
            if (!s.k) return;
            var top = s.cap.offsetTop - s.word.offsetHeight * 0.96;
            s.word.style.setProperty('--wt', top + 'px');
            s.word.style.visibility = W <= 820 && top < low * 0.36 ? 'hidden' : '';
        });
    }
    if (document.fonts) document.fonts.ready.then(function () { W = 0; resize(); });
    // A point in the 1274 x 952 artwork, on screen.
    function at(s, x, y) { return [s.map.x + x * s.map.k, s.map.y + y * s.map.k]; }

    /* ---------- Paper plane ---------- */
    var TOP = 1.414, KEEL = 0.3, LEN = 2 * TOP, KX = KEEL / LEN;
    var PANELS = [
        { id: 0, p: [[0, TOP], [KEEL, -TOP], [0, -TOP]] },
        { id: 1, wing: 1, p: [[0, TOP], [1, TOP - 1], [1, -TOP], [KEEL, -TOP]] },
        { id: 2, flap: 1, p: [[0, TOP], [1, TOP], [1, TOP - KX]] },
        { id: 3, wing: 1, flap: 1, p: [[0, TOP], [1, TOP - KX], [1, TOP - 1]] }
    ];
    // What is printed on the sheet: from, to, thickness, colour. Each panel draws its own share.
    var print = [[[-0.66, 1.03], [0.66, 1.03], 0.085, INK], [[-0.42, 0.85], [0.42, 0.85], 0.085, INK]];
    [0.53, 0.35, 0.17, -0.01, -0.31, -0.49].forEach(function (y, i) { print.push([[-0.76, y], [i === 3 ? 0.26 : i === 5 ? -0.06 : 0.76, y], 0.05, '#8d97bb']); });
    [[-0.58, 0.28], [-0.26, 0.44], [0.06, 0.22], [0.38, 0.56], [0.7, 0.38]].forEach(function (b) { print.push([[b[0], -1.18], [b[0], -1.18 + b[1]], 0.16, CORAL]); });
    function spin(p, o, a, t) { // rotate p about the axis a through o
        var x = p[0] - o[0], y = p[1] - o[1], z = p[2], c = cos(t), s = sin(t), d = (a[0] * x + a[1] * y + a[2] * z) * (1 - c);
        return [o[0] + x * c + (a[1] * z - a[2] * y) * s + a[0] * d, o[1] + y * c + (a[2] * x - a[0] * z) * s + a[1] * d, z * c + (a[0] * y - a[1] * x) * s + a[2] * d];
    }
    var NOSE = [0, TOP], R2 = Math.SQRT1_2, wl = Math.hypot(KEEL, LEN), WINGAX = [KEEL / wl, -LEN / wl, 0];
    function fold(x, y, id, side, f) { // f: corner, half, wing, each in radians
        var q = PANELS[id], p = [x * side, y, 0];
        if (q.flap && f.c) p = spin(p, NOSE, [R2, -R2, 0], f.c);
        if (q.wing && f.w) p = spin(p, NOSE, WINGAX, -f.w);
        if (f.h) p = spin(p, [0, 0], [0, -1, 0], f.h);
        p[0] *= side;
        return p;
    }
    var cross = function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; };
    var unit = function (a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

    function drawPlane(g, px, py, size, basis, f, alpha) {
        var r = basis[0], n = basis[1], u = basis[2];
        function proj(p) {
            var x = r[0] * p[0] + n[0] * p[1] + u[0] * p[2], y = r[1] * p[0] + n[1] * p[1] + u[1] * p[2], z = r[2] * p[0] + n[2] * p[1] + u[2] * p[2], k = 9 / (9 - z);
            return [px + x * size * k, py - y * size * k, z];
        }
        var faces = [];
        [-1, 1].forEach(function (side) {
            PANELS.forEach(function (q) {
                var pts = q.p.map(function (c) { return proj(fold(c[0] * side, c[1], q.id, side, f)); }), area = 0, z = 0;
                pts.forEach(function (a, i) { var b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; z += a[2] / pts.length; });
                var front = (area > 0) === (side > 0);
                faces.push({ q: q, side: side, pts: pts, front: front, z: z + (q.flap ? (u[2] > 0 ? 0.06 : -0.06) * (f.c > 1 ? 1 : 0) : 0), area: Math.abs(area) });
            });
        });
        faces.sort(function (a, b) { return a.z - b.z; });
        var flat = 1 - clamp((f.h + f.c) / 0.5);
        g.save(); g.globalAlpha = alpha; g.lineJoin = 'round'; g.lineCap = 'round';
        faces.forEach(function (a) {
            var full = size * size * (a.q.id === 1 ? 2.2 : 0.9), lit = clamp(a.area / full), base = a.front ? [255, 255, 255] : [222, 230, 255], d = mix(mix(0.74, 1, lit), 1, flat);
            g.beginPath(); a.pts.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); g.closePath();
            g.fillStyle = 'rgb(' + base.map(function (c) { return Math.round(c * d); }).join() + ')'; g.fill();
            g.lineWidth = max(1.6, size * 0.035); g.strokeStyle = 'rgba(23,33,74,' + mix(1, 0.14, flat) + ')'; g.stroke();
            if (!a.front) return;
            g.save(); g.clip(); g.lineCap = 'butt';
            print.forEach(function (l) {
                var p = proj(fold(l[0][0], l[0][1], a.q.id, a.side, f)), q = proj(fold(l[1][0], l[1][1], a.q.id, a.side, f));
                g.lineWidth = l[2] * size; g.strokeStyle = l[3]; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke();
            });
            g.restore();
        });
        if (flat > 0.02) { // the outline of the open sheet
            g.globalAlpha = alpha * flat; g.lineWidth = max(2, size * 0.055); g.strokeStyle = INK; g.beginPath();
            [[-1, TOP], [1, TOP], [1, -TOP], [-1, -TOP]].forEach(function (c, i) { var p = proj(fold(c[0], c[1], c[1] > 0 ? 2 : 1, c[0], f)); g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); });
            g.closePath(); g.stroke();
        }
        g.restore();
    }

    // The flight plan: time, x, y (share of the screen), size (share of its short side)
    var PLAN = [
        [0.0, 0.5, 0.2, 0.06], [0.2, 0.56, 0.24, 0.07], [0.5, 0.62, 0.42, 0.13], [0.95, 0.7, 0.3, 0.075],
        [1.5, 0.78, 0.14, 0.05], [2.0, 0.6, 0.12, 0.065], [2.2, 0.95, 0.2, 0.1], [2.5, 0.5, 0.62, 0.2], [2.8, 0.1, 0.4, 0.09],
        [3.3, 0.2, 0.2, 0.05], [3.8, 0.36, 0.13, 0.055], [4.0, 0.55, 0.3, 0.07], [4.35, 0.5, 0.5, 0.022], [4.6, 0.5, 0.46, 0.05],
        [4.9, 0.3, 0.24, 0.11], [5.3, 0.1, 0.18, 0.06], [5.6, 0.5, 0.1, 0.05], [5.8, 0.75, 0.16, 0.08], [6.1, 0.66, -0.14, 0.12], [6.2, 0.3, 1.16, 0.12],
        [6.6, 0.14, 0.42, 0.06], [7.0, 0.1, 0.2, 0.045], [7.4, 0.2, 0.14, 0.05], [7.7, 0.24, 0.36, 0.08], [8.1, 0.16, 0.3, 0.12],
        [8.45, 0.3, 0.12, 0.07], [8.8, 0.66, 0.1, 0.055], [9.1, 0.82, 0.14, 0.07], [9.4, 0.6, 0.2, 0.11], [9.9, 0.3, 0.42, 0.13], [10.4, 0.5, 0.5, 0.15]
    ];
    function plan(t) {
        var i = 1;
        while (i < PLAN.length - 1 && PLAN[i][0] < t) i++;
        var b = PLAN[i], a = PLAN[i - 1], z = PLAN[max(0, i - 2)], c = PLAN[min(PLAN.length - 1, i + 1)], q = clamp((t - a[0]) / (b[0] - a[0]));
        return [1, 2, 3].map(function (n) {
            var m1 = (b[n] - z[n]) / 2, m2 = (c[n] - a[n]) / 2, q2 = q * q, q3 = q2 * q;
            return (2 * q3 - 3 * q2 + 1) * a[n] + (q3 - 2 * q2 + q) * m1 + (3 * q2 - 2 * q3) * b[n] + (q3 - q2) * m2;
        });
    }

    var pl = { x: -80, y: 200, s: 40, vx: 200, vy: 0, vz: 0, open: 0, face: 0, a: 0, trail: [], bank: 0, launch: 0 };
    function flightBasis(t) {
        var f = unit([pl.vx + 90, -pl.vy + 26 + 16 * sin(t * 1.3), pl.vz * 2 + 34 + 26 * sin(t * 0.9)]), up = [sin(pl.bank) * 0.8, 0.72, 0.7];
        var r = unit(cross(f, up));
        return [r, f, cross(r, f)];
    }
    function blend(b, q) {
        if (q <= 0) return b;
        var id = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], n = unit([0, 1, 2].map(function (i) { return mix(b[1][i], id[1][i], q); })), u0 = [0, 1, 2].map(function (i) { return mix(b[2][i], id[2][i], q); }), r = unit(cross(n, u0));
        return [r, n, cross(r, n)];
    }

    /* ---------- What each scene does ---------- */
    var rnd = function (a, b) { return a + Math.random() * (b - a); };
    var bits = [];
    for (var i = 0; i < 90; i++) bits.push({ x: Math.random(), y: Math.random(), z: rnd(0.3, 1), r: Math.random() * 7, c: i });
    var SCENE = [
        function rays(g, t) {
            var cx = W * (W > 820 ? 0.72 : 0.5), cy = H * (W > 820 ? 0.45 : 0.66), R = Math.hypot(W, H), n = 28, burst = clamp(t / 0.9), gr = g.createRadialGradient(cx, cy, R * 0.09, cx, cy, R * 0.5);
            gr.addColorStop(0, 'rgba(255,230,120,0)'); gr.addColorStop(1, '#ffe373'); g.fillStyle = gr; g.beginPath();
            for (var i = 0; i < n; i++) { var a = i / n * 2 * PI + t * 0.07; g.moveTo(cx, cy); g.arc(cx, cy, R * ease(burst), a, a + PI / n * 0.95); }
            g.fill();
        },
        function dawn(g, t, u, s) {
            var p = at(s, 1078, 397), k = s.map.k, q, i, b;
            q = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], 330 * k * (1 + 0.06 * sin(t)));
            q.addColorStop(0, 'rgba(255,244,190,.85)'); q.addColorStop(0.25, 'rgba(255,214,110,.35)'); q.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H);
            g.strokeStyle = INK; g.lineCap = 'round';
            for (i = 0; i < 9; i++) { // a flock crossing the sky
                b = bits[i]; var x = ((b.x + t * 0.025 * (0.7 + b.z * 0.5) + u * 0.5) % 1.2 - 0.1) * W, y = H * (0.1 + b.y * 0.2) + sin(t + i) * 8, w = 13 * b.z * (W > 820 ? 1.3 : 0.9), f = sin(t * 7 + b.r) * 0.6;
                g.lineWidth = 2.6 * b.z + 0.6; g.beginPath(); g.moveTo(x - w, y - w * f); g.quadraticCurveTo(x - w * 0.4, y - w * 0.35, x, y); g.quadraticCurveTo(x + w * 0.4, y - w * 0.35, x + w, y - w * f); g.stroke();
            }
            g.fillStyle = '#fff3b8';
            for (i = 10; i < 60; i++) { b = bits[i]; g.globalAlpha = 0.35 + 0.5 * sin(t * 1.6 + b.r); if (g.globalAlpha > 0) { g.beginPath(); g.arc(((b.x + t * 0.008 * b.z) % 1) * W, ((b.y - t * 0.018 * b.z - u * 0.3 + 9) % 1) * H, 2.6 * b.z, 0, 7); g.fill(); } }
            g.globalAlpha = 1;
        },
        function night(g, t, u, s) {
            var p = at(s, 25, 250), k = s.map.k, q = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], 420 * k), fl = 0.42 + 0.05 * sin(t * 9) * sin(t * 3.1);
            q.addColorStop(0, 'rgba(255,206,110,' + fl + ')'); q.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H);
            p = at(s, 1120, 640); q = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], 460 * k); q.addColorStop(0, 'rgba(60,220,255,' + (0.3 + 0.08 * sin(t * 2)) + ')'); q.addColorStop(1, 'rgba(60,220,255,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H);
            // blueprint marks rise on the left, code on the right
            var code = ['{ }', 'def', '01', '=', '[ ]', 'df', '( )', 'for', '%', 'sum']; g.textAlign = 'center'; g.textBaseline = 'middle';
            for (var i = 0; i < 26; i++) {
                var b = bits[i], life = (b.y + t * 0.05 * (0.6 + b.z) + u * 0.4) % 1, left = i % 2, x = left ? b.x * 0.4 * W : (0.56 + b.x * 0.44) * W, y = H * (0.86 - life * 0.86), z = (14 + 22 * b.z) * (W > 820 ? 1 : 0.75);
                g.save(); g.globalAlpha = sin(life * PI) * 0.85; g.translate(x + sin(t + b.r) * 14, y); g.rotate(sin(t * 0.5 + b.r) * 0.5);
                if (left) { g.strokeStyle = '#ffe9b0'; g.lineWidth = 2.4; g.beginPath(); if (i % 3 === 0) { g.moveTo(-z, z * 0.7); g.lineTo(z, z * 0.7); g.lineTo(-z, -z * 0.8); g.closePath(); } else if (i % 3 === 1) { g.moveTo(-z, z * 0.5); g.lineTo(z, z * 0.5); g.moveTo(-z * 0.5, z * 0.5); g.lineTo(-z * 0.5, -z); g.lineTo(z, z * 0.5); g.moveTo(-z * 0.5, -z); g.lineTo(-z, z * 0.5); } else { g.arc(0, 0, z * 0.7, 0, 7); g.moveTo(-z, 0); g.lineTo(z, 0); g.moveTo(0, -z); g.lineTo(0, z); } g.stroke(); }
                else { g.fillStyle = i % 4 ? '#8ff0ff' : SUN; g.font = '900 ' + z * 1.25 + 'px "Zen Maru Gothic", sans-serif'; g.fillText(code[i % 10], 0, 0); }
                g.restore();
            }
        },
        function reelFlow(g, t, u, s) {
            var k = s.map.k, cols = [CORAL, SKY, SUN, LEAF, '#a9b8ff'], n = 15;
            for (var i = 0; i < n; i++) { // pages fly in from the left, turn over behind his head, leave as frames
                var q = (i / n + t * 0.035 + u * 0.35) % 1, x = mix(-0.1, 1.1, q) * W, y = H * (0.4 - 0.27 * sin(q * PI)) + sin(t * 1.4 + i) * 9 + (i % 3 - 1) * 46 * k, turn = clamp((q - 0.36) / 0.2), sx = cos(turn * PI), w = 92 * k * (W > 820 ? 1 : 0.72), h = w * 0.66;
                g.save(); g.translate(x, y); g.rotate(0.22 * sin(t + i * 2)); g.scale(max(0.04, Math.abs(sx)), 1); g.lineWidth = 3.5; g.strokeStyle = INK;
                g.fillStyle = sx > 0 ? '#fff' : cols[i % 5]; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 8); g.fill(); g.stroke();
                if (sx > 0) { g.strokeStyle = '#8d97bb'; g.lineWidth = 3; g.beginPath(); for (var l = -1; l < 2; l++) { g.moveTo(-w * 0.34, l * h * 0.24); g.lineTo(w * (l ? 0.34 : 0.2), l * h * 0.24); } g.stroke(); }
                else { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-w * 0.11, -h * 0.24); g.lineTo(w * 0.17, 0); g.lineTo(-w * 0.11, h * 0.24); g.closePath(); g.fill(); g.lineWidth = 3; g.stroke(); }
                g.restore();
            }
        },
        function monsoon(g, t, u, s) {
            var k = s.map.k, a = at(s, 215, 0), b = at(s, 1274, 640), i, d;
            g.save(); g.beginPath(); g.rect(a[0], 0, b[0] - a[0] + W, b[1]); g.clip();
            var fl = max(0, 1 - ((t % 8) / 0.7)); if (fl > 0) { g.fillStyle = 'rgba(255,255,255,' + 0.38 * fl * fl + ')'; g.fillRect(0, 0, W, H); }
            g.strokeStyle = '#fff'; g.lineCap = 'round';
            for (i = 0; i < 90; i++) { d = bits[i]; var len = 60 * d.z * k + 18, y = ((d.y + t * (1.1 + d.z)) % 1.2 - 0.1) * H, x = ((d.x + 1 - y / H * 0.13) % 1) * W; g.globalAlpha = 0.3 + 0.5 * d.z; g.lineWidth = 2.4 * d.z; g.beginPath(); g.moveTo(x, y); g.lineTo(x - len * 0.17, y + len); g.stroke(); }
            g.restore();
            // the glass carries on past his shoulder; the fingerprint draws itself on it
            var P = [at(s, 452, 414), at(s, -60, 372), at(s, -60, 1010), at(s, 452, 1010)];
            g.beginPath(); P.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); g.closePath(); g.fillStyle = 'rgba(66,158,190,.62)'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(P[0][0], P[0][1]); g.lineTo(P[1][0], P[1][1]); g.stroke();
            var c = at(s, 206, 660), grow = clamp((u - 0.22) / 0.3), R = 172 * k; g.lineCap = 'round';
            for (i = 0; i < 13; i++) {
                var q = clamp(grow * 1.9 - i * 0.07), rr = R * (i + 0.7) / 13; if (q <= 0) continue;
                g.beginPath();
                for (var m = 0; m <= 46; m++) { var th = -PI * 0.5 + (m / 46 - 0.5) * 2 * PI * 0.9 * q + i * 0.5, wob = 1 + 0.05 * sin(th * 3 + i) + 0.025 * sin(t * 2 + i * 0.7 + th * 2), xx = c[0] + cos(th) * rr * 0.76 * wob, yy = c[1] + sin(th) * rr * 1.12 * wob; g[m ? 'lineTo' : 'moveTo'](xx, yy); }
                g.strokeStyle = i % 4 === 2 ? '#ffb45e' : '#c9fbff'; g.lineWidth = 5.2 * k; g.stroke();
            }
            if (grow > 0) { var sy = c[1] + sin(t * 1.5) * R * 1.05, gr = g.createLinearGradient(0, sy - 46 * k, 0, sy); gr.addColorStop(0, 'rgba(150,245,255,0)'); gr.addColorStop(1, 'rgba(190,250,255,.6)'); g.fillStyle = gr; g.fillRect(c[0] - R * 0.95, sy - 46 * k, R * 1.9, 46 * k); }
        },
        function lift(g, t, u, s) {
            var k = s.map.k, p = at(s, 150, 320), i, b, R = Math.hypot(W, H);
            g.save(); g.globalCompositeOperation = 'lighter'; for (i = 0; i < 9; i++) { var a = -0.5 + i * 0.27 + 0.05 * sin(t * 0.6 + i), w = 0.05 + 0.03 * sin(t * 0.9 + i * 2), gr = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], R * 0.8); gr.addColorStop(0, 'rgba(255,226,120,.34)'); gr.addColorStop(1, 'rgba(255,226,120,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(p[0], p[1]); g.arc(p[0], p[1], R, a - w, a + w); g.fill(); } g.restore();
            var cols = [CORAL, SUN, SKY, LEAF];
            for (i = 0; i < 22; i++) { // papers lift off and turn into video, podcast and slides
                b = bits[i]; var q = (b.y + t * 0.04 * (0.6 + b.z) + u * 0.6) % 1, x = b.x * W + sin(t * 0.8 + b.r) * 40, y = H * (1.05 - q * 1.2), z = 62 * k * (0.5 + b.z * 0.7) * (W > 820 ? 1 : 0.7), sx = cos(t * 1.1 + b.r), done = q > 0.45;
                g.save(); g.translate(x, y); g.rotate(sin(t * 0.7 + b.r) * 0.6); g.scale(max(0.08, Math.abs(sx)), 1); g.lineWidth = 3.4; g.strokeStyle = INK;
                if (!done) { g.fillStyle = '#fff'; g.beginPath(); g.rect(-z * 0.36, -z * 0.5, z * 0.72, z); g.fill(); g.stroke(); g.strokeStyle = '#8d97bb'; g.beginPath(); for (var l = -2; l < 3; l++) { g.moveTo(-z * 0.22, l * z * 0.16); g.lineTo(z * 0.22, l * z * 0.16); } g.stroke(); }
                else {
                    g.fillStyle = cols[i % 3 === 0 ? 0 : i % 3 === 1 ? 1 : 2]; g.beginPath(); g.roundRect(-z * 0.5, -z * 0.4, z, z * 0.8, z * 0.17); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.lineCap = 'round'; g.beginPath();
                    if (i % 3 === 0) { g.moveTo(-z * 0.13, -z * 0.2); g.lineTo(z * 0.2, 0); g.lineTo(-z * 0.13, z * 0.2); g.closePath(); g.fill(); } else if (i % 3 === 1) { g.roundRect(-z * 0.1, -z * 0.28, z * 0.2, z * 0.34, z * 0.1); g.fill(); g.stroke(); g.beginPath(); g.arc(0, -z * 0.02, z * 0.19, 0.2, PI - 0.2); g.moveTo(0, z * 0.18); g.lineTo(0, z * 0.28); } else { [-0.26, -0.02, 0.22].forEach(function (v, n) { g.moveTo(v * z, z * 0.22); g.lineTo(v * z, z * (0.05 - n * 0.12)); }); g.lineWidth = z * 0.11; }
                    g.stroke();
                }
                g.restore();
            }
        }
    ];

    /* ---------- One frame ---------- */
    var QUAD = [[1066, 500], [1274, 478], [1274, 716], [1008, 754]];
    function setOn(el, v, c) { if (el['_' + (c || 'on')] !== v) { el['_' + (c || 'on')] = v; el.classList.toggle(c || 'is-on', v); } }

    function drawFilm(t, dt) {
        var P = [pl.x, pl.y], wide = W > 820;
        shots.forEach(function (s) {
            var k = s.k, qi = k ? clamp((T - enter(k)) / CUT) : 1, qo = k < 5 ? clamp((T - enter(k + 1)) / CUT) : 0, live = qi > 0 && qo < 1;
            setOn(s.el, live, 'is-live'); setOn(s.el, !live, 'is-past');
            if (!live) { if (k) setOn(s.el, false, 'is-in'); return; }
            var u = k ? clamp((T - enter(k)) / (STEP + CUT)) : 0, L = T - enter(k) - CUT, tr = '', cam = '', clip = 'none', mask = 'none', z = k;
            // transitions in
            if (k === 1) clip = qi < 1 ? 'circle(' + (Math.pow(qi, 2.2) * Math.hypot(W, H) * 1.1 + qi * 40) + 'px at ' + P[0] + 'px ' + P[1] + 'px)' : 'none';
            if (k === 2 && qi < 1) { var e = ease(qi), X = W * 1.22 - e * W * 1.5, sk = W * 0.22; clip = 'polygon(' + (X + sk) + 'px 0,101% 0,101% 100%,' + (X - sk) + 'px 100%)'; tr = 'translateX(' + (1 - e) * 14 + '%)'; }
            if (k === 3 && qi < 1) {
                var d = dive(qi), sc = max(d.w / W, d.h / H), cx = d.x - W * sc / 2, cy = d.y - H * sc / 2, grow = 1 + 3 * Math.pow(qi, 7);
                tr = 'translate(' + cx + 'px,' + cy + 'px) scale(' + sc + ')';
                clip = 'polygon(' + d.q.map(function (p) { return ((d.x + (p[0] - d.x) * grow - cx) / sc) + 'px ' + ((d.y + (p[1] - d.y) * grow - cy) / sc) + 'px'; }).join() + ')';
                s.el.style.opacity = clamp(qi / 0.16);
            } else if (k === 3) s.el.style.opacity = 1;
            var roll = k === 4 ? qi : k === 3 ? qo : 0;
            if (roll > 0 && roll < 1) { var r = ease(roll), sh = 1 - 0.17 * sin(r * PI); tr = 'translate(' + W * (1 - sh) / 2 + 'px,' + ((k === 4 ? 1 - r : -r) * H * (sh + 0.045) + H * (1 - sh) / 2) + 'px) scale(' + sh + ')'; }
            if (k === 5 && qi < 1) {
                var tip = at(shots[4], 345, 610), D = Math.hypot(W, H) * 1.35 * Math.pow(qi, 1.7), c = '#000 0,#000 ' + D * 0.58 + 'px', n = 7;
                for (var i = 0; i < n; i++) { var r0 = D * (0.58 + 0.42 * i / n), gap = D * 0.42 / n * (0.3 + 0.55 * i / n); c += ',transparent ' + r0 + 'px,transparent ' + (r0 + gap) + 'px,#000 ' + (r0 + gap) + 'px,#000 ' + D * (0.58 + 0.42 * (i + 1) / n) + 'px'; }
                mask = 'radial-gradient(circle at ' + clamp(tip[0] / W) * W + 'px ' + tip[1] + 'px,' + c + ',transparent ' + D + 'px)';
            }
            // transitions out, on the camera
            if (k === 0 && qo > 0) cam = 'translate(' + -W * 0.12 * qo + 'px,' + -H * 0.12 * qo + 'px) scale(' + (1 + 0.24 * qo) + ')';
            if (k === 1 && qo > 0) cam = 'translateX(' + -10 * ease(qo) + '%)';
            if (k === 2 && qo > 0) cam = dive(qo).css;
            s.el.style.transform = tr; s.el.style.clipPath = clip; s.el.style.zIndex = z; s.cam.style.transform = cam;
            s.el.style.webkitMaskImage = s.el.style.maskImage = mask;
            // camera move inside the scene: near things travel more than far things
            var mx = mouse.x, my = mouse.y;
            if (k) {
                var o = ORIGIN[k], b = 1.07 + 0.05 * u, m = (desk ? 1.05 : 1.02) + (desk ? 0.09 : 0.15) * u + 0.004 * sin(t * 1.7), desk = k === 2 || k === 3, side = wide && !desk ? -W * 0.03 : 0;
                s.bg.style.transform = 'translate(' + (side * 0.6 - mx * 9) + 'px,' + -my * 5 + 'px) scale(' + b + ')';
                s.meT = [side + mx * (desk ? 5 : 20), 6 + my * 4, m, o]; s.me.style.transform = 'translate(' + s.meT[0] + 'px,' + s.meT[1] + 'px) scale(' + m + ')';
                s.word.style.transform = 'translate(' + (side - mx * 3) + 'px,' + (0.35 - u) * H * 0.09 + 'px) scale(' + (1 + 0.07 * u) + ')';
                s.fx.style.transform = k === 4 ? s.me.style.transform : '';
                setOn(s.el, L > -0.16 && qo < 0.16, 'is-in');
                var v = soft(clamp((L - 0.04) / 0.5));
                if (Math.abs((s.v || 0) - v) > 0.001) { s.v = v; s.cap.style.setProperty('--v', v); if (k === 1) s.cap.style.setProperty('--w', v < 1 ? 62 * Math.pow(v, 0.7) + 5 * sin(v * 9) * (1 - v) * v * 3 : 62); }
            } else { heroMe.style.transform = 'translate(' + mx * 14 + 'px,' + my * 6 + 'px)'; bubble.style.translate = mx * -9 + 'px ' + my * -6 + 'px'; }
            s.g.setTransform(1, 0, 0, 1, 0, 0); s.g.globalAlpha = 1; s.g.clearRect(0, 0, W, H); SCENE[k](s.g, t, u, s);
        });
        var rl = clamp((T - enter(4)) / CUT), show = rl > 0 && rl < 1;
        reel.style.opacity = show ? clamp(min(rl, 1 - rl) * 9) : 0; if (show) reel.style.setProperty('--y', -ease(rl) * H * 1.9 + 'px'); reel.style.zIndex = 9;
        var pr = clamp((T - enter(1) - CUT) / (4 * STEP));
        hud.style.setProperty('--p', pr); hud.style.zIndex = 12; setOn(hud, T > enter(1) + CUT * 0.7);
        $$('button', hud).forEach(function (b, i) { setOn(b, pr >= i * 0.25 - 0.02); });
        // ink that belongs to a cut
        var q1 = clamp((T - enter(1)) / CUT), q2 = clamp((T - enter(2)) / CUT);
        if (q1 > 0 && q1 < 1) { var R = Math.pow(q1, 2.2) * Math.hypot(W, H) * 1.1 + q1 * 40; [[34, INK], [18, '#fff']].forEach(function (c) { S.lineWidth = c[0] * (0.3 + q1); S.strokeStyle = c[1]; S.beginPath(); S.arc(P[0], P[1], R, 0, 7); S.stroke(); }); }
        if (q2 > 0 && q2 < 1) {
            var e2 = ease(q2), X2 = W * 1.22 - e2 * W * 1.5, k2 = W * 0.22, bend = sin(q2 * PI);
            [[0, 60, INK], [14, 20, SUN], [44, 8, '#fff']].forEach(function (c) { var w = c[1] * bend, x = X2 + c[0] * bend; S.fillStyle = c[2]; S.beginPath(); S.moveTo(x + k2 - 24 * bend, -4); S.lineTo(x + k2 + w - 24 * bend, -4); S.lineTo(x - k2 + w - 24 * bend, H + 4); S.lineTo(x - k2 - 24 * bend, H + 4); S.fill(); });
        }
    }
    // The dive through the laptop screen in Patna
    function dive(q) {
        var s = shots[2], m = s.meT || [0, 0, 1, ORIGIN[2]], ox = m[3][0] * W, oy = m[3][1] * H;
        var pts = QUAD.map(function (p) { var a = at(s, p[0], p[1]); return [ox + (a[0] - ox) * m[2] + m[0], oy + (a[1] - oy) * m[2] + m[1]]; });
        var x0 = min(pts[0][0], pts[3][0]), x1 = max(pts[1][0], pts[2][0]), y0 = min(pts[0][1], pts[1][1]), y1 = max(pts[2][1], pts[3][1]), fx = (x0 + x1) / 2, fy = (y0 + y1) / 2, w = x1 - x0, h = y1 - y0;
        var e = ease(q), sc = Math.pow(1 / max(w / W, h / H), e), c = soft(clamp(q * 1.5)), tx = max(mix(fx, W / 2, c), W - (x1 - fx) * sc), ty = mix(fy, H / 2, c);
        return { css: 'translate(' + (tx - fx * sc) + 'px,' + (ty - fy * sc) + 'px) scale(' + sc + ')', x: tx, y: ty, w: w * sc, h: h * sc, q: pts.map(function (p) { return [tx + (p[0] - fx) * sc, ty + (p[1] - fy) * sc]; }) };
    }

    /* ---------- SARAL AI: the plane lands and unfolds ---------- */
    var parts = { name: $('.flow__card', saral), w1: $$('.flow__wire', saral)[0], core: $('.flow__core', saral), w2: $$('.flow__wire', saral)[1], outs: $$('.flow__out div', saral) };
    function drawSaral(p) {
        setOn(parts.name, p > 0.44); setOn(sheet, p > 0.46); setOn(parts.core, p > 0.56);
        parts.w1.style.setProperty('--w', soft(clamp((p - 0.47) / 0.1))); parts.w2.style.setProperty('--w', soft(clamp((p - 0.6) / 0.14)));
        parts.outs.forEach(function (o, i) { setOn(o, p > 0.71 + i * 0.06); });
    }

    /* ---------- Loop ---------- */
    var last = 0, running = false, start = performance.now(), idle = 0;
    function kick() { idle = 0; if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
    function frame(now) {
        var dt = min(0.05, (now - last) / 1000), t = (now - start) / 1000; last = now;
        var fr = film.getBoundingClientRect(), pr = pin.getBoundingClientRect(), cr = contact.getBoundingClientRect(), view = innerHeight;
        var goal = max(0, min(END, -fr.top / H)), jump = Math.abs(goal - T) > 3;
        T = jump ? goal : T + (goal - T) * (1 - Math.exp(-dt * 9));
        if (Math.abs(goal - T) < 0.0004) T = goal;
        mouse.x += (mouse.tx - mouse.x) * (1 - Math.exp(-dt * 5)); mouse.y += (mouse.ty - mouse.y) * (1 - Math.exp(-dt * 5));

        var inFilm = fr.bottom > 0, travel = pr.height - pinBox.offsetHeight, pinned = travel > H * 0.6, sp = pinned ? clamp(-pr.top / travel) : clamp((view * 0.55 - pr.top) / (view * 0.7));
        var toSaral = clamp((H - pr.top) / H), nearEnd = cr.top < view * 0.75 && cr.bottom > 0;
        drawSaral(sp);

        // where should the plane be?
        var tx, ty, ts, open = 0, gain = 10, alive = true, m = min(W, H);
        if (nearEnd) {
            var er = email.getBoundingClientRect();
            tx = er.right - er.width * 0.06 + sin(t * 0.9) * 34; ty = er.top - m * 0.1 + sin(t * 1.8) * 16; ts = m * (W > 820 ? 0.075 : 0.1); gain = 3.4;
            if (pl.launch) { var g = t - pl.launch, a = -PI / 2 + g * 5.4; if (g < 1.15) { tx = er.right - 130 + cos(a + PI) * -150 - g * 50; ty = er.top - 180 + sin(a + PI) * 130; ts *= 1.2; gain = 9; } else if (g < 2.4) { tx = W * 1.5; ty = -H * 0.4; ts *= 0.5; gain = 2.6; } else { pl.launch = 0; pl.x = -90; pl.y = H * 0.7; pl.trail.length = 0; } }
        } else if (inFilm || pr.top < H) {
            var pt = plan(inFilm && pr.top >= H ? T : END + toSaral), idleHero = clamp(1 - T / 0.2);
            tx = pt[0] * W + idleHero * (sin(t * 0.8) * W * 0.09 + mouse.x * 60); ty = pt[1] * H + idleHero * (sin(t * 1.6) * H * 0.045 + mouse.y * 34); ts = pt[2] * m * (W > 820 ? 1 : 1.25);
            if (W <= 820) { tx = mix(tx, W * 0.84 + sin(t * 0.8) * W * 0.03, idleHero); ty = mix(ty, perch + sin(t * 1.6) * 9, idleHero); } // beside his head, never over the words
            tx += sin(t * 1.1) * 7; ty += cos(t * 1.7) * 6;
            if (pr.top < H * 0.5) {
                open = soft(clamp(sp / 0.24)); var sr = sheet.getBoundingClientRect(), land = soft(clamp((sp - 0.27) / 0.18)), big = m * (W > 820 ? 0.155 : 0.2);
                if (!pinned) land = clamp(sp * 2.2);
                tx = mix(mix(tx, W * 0.5, open), sr.left + sr.width / 2, land); ty = mix(mix(ty, H * (W > 820 ? 0.67 : 0.6), open), sr.top + sr.height / 2, land); ts = mix(mix(ts, big, open), sr.width / 2 * (100 / 106), land); gain = 10 + 40 * open;
                if (sp > 0.47) alive = false;
            }
            if (pr.bottom < 0) alive = false;
        } else alive = false;

        if (alive) {
            if (jump || pl.a === 0 && !nearEnd && T > 0.3) { pl.x = tx; pl.y = ty; pl.s = ts; pl.trail.length = 0; }
            if (nearEnd && pl.a === 0) { pl.x = -80; pl.y = H * 0.35; pl.s = ts; pl.trail.length = 0; }
            var e = 1 - Math.exp(-dt * gain), ox = pl.x, oy = pl.y, os = pl.s;
            pl.x += (tx - pl.x) * e; pl.y += (ty - pl.y) * e; pl.s += (ts - pl.s) * e;
            var sm = 1 - Math.exp(-dt * 8), vx = (pl.x - ox) / (dt || 0.016), vy = (pl.y - oy) / (dt || 0.016), vz = (pl.s - os) / (dt || 0.016) * 5;
            pl.bank += (clamp(Math.abs(vx - pl.vx) / 900) * (vx > pl.vx ? 1 : -1) - pl.bank) * sm; pl.vx += (vx - pl.vx) * sm; pl.vy += (vy - pl.vy) * sm; pl.vz += (vz - pl.vz) * sm;
            pl.open = open; pl.a = min(1, pl.a + dt * 5);
        } else pl.a = sheet._on || pr.bottom < 0 ? 0 : max(0, pl.a - dt * 5);

        S.setTransform(DPR, 0, 0, DPR, 0, 0); S.clearRect(0, 0, W, H);
        if (inFilm) drawFilm(t, dt);
        if (pl.a > 0) {
            var tr = pl.trail, h = tr[tr.length - 1];
            if (alive && open < 0.1 && (!h || Math.hypot(pl.x - h[0], pl.y - h[1]) > 17)) tr.push([pl.x, pl.y, t, pl.s]);
            while (tr.length && (t - tr[0][2] > 1.5 || tr.length > 60)) tr.shift();
            tr.forEach(function (d, i) { if (i > tr.length - 3 || i % 2) return; var f = clamp(1 - (t - d[2]) / 1.5), w = d[3] * 0.12 * f + 1.4; S.globalAlpha = f * pl.a; S.fillStyle = INK; S.beginPath(); S.arc(d[0], d[1], w + 2.2, 0, 7); S.fill(); S.fillStyle = '#fff'; S.beginPath(); S.arc(d[0], d[1], w, 0, 7); S.fill(); });
            S.globalAlpha = 1;
            // unfold in the real order: wings, then the middle, then the corners
            var o = pl.open, f = { w: (1.24 + 0.05 * sin(t * 5)) * (1 - soft(clamp(o / 0.45))), h: 1.36 * (1 - soft(clamp((o - 0.12) / 0.5))), c: PI * (1 - soft(clamp((o - 0.55) / 0.45))) };
            drawPlane(S, pl.x, pl.y, pl.s, blend(flightBasis(t), soft(clamp(o * 1.5))), f, pl.a);
        }
        var busy = inFilm || pr.top < H && pr.bottom > 0 || nearEnd || pl.a > 0;
        idle = busy ? 0 : idle + 1;
        if (idle < 3 && !document.hidden) requestAnimationFrame(frame); else running = false;
    }

    addEventListener('scroll', kick, { passive: true });
    addEventListener('resize', resize);
    document.addEventListener('visibilitychange', kick);
    if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', function (e) { mouse.tx = e.clientX / W * 2 - 1; mouse.ty = e.clientY / H * 2 - 1; kick(); }, { passive: true });
    $$('button', hud).forEach(function (b) {
        b.addEventListener('click', function () { scrollTo({ top: film.offsetTop + (enter(+b.getAttribute('data-go')) + CUT + 0.3) * H, behavior: 'smooth' }); });
    });
    // Scenes load one after the other, next one first, and are decoded before they are needed.
    function load(k) {
        if (k > 5) return;
        var s = shots[k], both = [s.bg, s.me];
        s.el.classList.remove('shot--waits');
        Promise.all(both.map(function (i) { i.loading = 'eager'; return i.decode().catch(function () {}); })).then(function () { load(k + 1); });
    }
    var warm = 0;
    addEventListener('scroll', function () { // keep the next scene ready to paint
        var k = Math.floor((T - FIRST) / STEP) + 2;
        if (k > warm && k <= 5 && shots[k].bg.complete) { warm = k; shots[k].bg.decode().catch(function () {}); shots[k].me.decode().catch(function () {}); }
    }, { passive: true });
    if (document.readyState === 'complete') load(2); else addEventListener('load', function () { load(2); });

    resize();
    return { launch: function () { pl.launch = (performance.now() - start) / 1000; kick(); } };
};
