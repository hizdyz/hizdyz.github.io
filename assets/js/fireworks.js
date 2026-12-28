/* 夜空烟花 · 2027（季节主题「烟花」背景）
   从单文件实验页搬进来：只保留画面，去掉文案、声音和点击发射。
   全屏 fixed 背景，不随滚动、无滚动视差；切到后台自动暂停；系统减少动态效果时不启动。
   启动条件（enabled + mode）由 page-nav.js 首屏写好：window.zdyzFxNow = { on, mode }。 */
(function () {
    'use strict';

    var cfg = window.zdyzFxNow || (window.zdyzFxRead && window.zdyzFxRead()) || null;
    if (!cfg || !cfg.on || cfg.mode !== 'fireworks') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.__zdyzFireworks) return;
    window.__zdyzFireworks = true;

    var root = document.documentElement;
    root.setAttribute('data-fx', 'on');
    root.setAttribute('data-fx-mode', 'fireworks');

    /* 样式随脚本动态挂上：只有烟花模式才会加载 fireworks.css */
    if (!document.querySelector('link[data-fw-css]')) {
        var link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = '/assets/css/fireworks.css?v=20261227a';
        link.setAttribute('data-fw-css', '');
        document.head.appendChild(link);
    }

    var wrap = document.createElement('div');
    wrap.className = 'fw';
    wrap.setAttribute('aria-hidden', 'true');
    /* 样式表是异步挂上的，先把固定定位、夜空底色和画布尺寸直接写在内联样式里，
       免得 CSS 到达前画布占位或露白 */
    wrap.style.cssText = 'position:fixed;inset:0;z-index:0;overflow:hidden;pointer-events:none;' +
        'background:linear-gradient(#010207 0%,#02040b 60%,#070d1c 100%)';
    wrap.innerHTML =
        '<canvas class="fw-sk"></canvas><canvas class="fw-sm"></canvas><canvas class="fw-c"></canvas>' +
        '<canvas class="fw-cy"></canvas>' +
        '<div class="fw-bl"><canvas class="fw-g1"></canvas><canvas class="fw-g2"></canvas><canvas class="fw-g3"></canvas></div>';
    wrap.querySelectorAll('canvas').forEach(function (c) {
        c.style.cssText = 'position:absolute;left:0;width:100%;display:block;' +
            (c.classList.contains('fw-cy') ? 'bottom:0' : 'top:0;height:100%');
    });
    document.body.insertBefore(wrap, document.body.firstChild);

    var SK = wrap.querySelector('.fw-sk'), SM = wrap.querySelector('.fw-sm'),
        C = wrap.querySelector('.fw-c'), CY = wrap.querySelector('.fw-cy'),
        S = SK.getContext('2d'), M = SM.getContext('2d'), X = C.getContext('2d'),
        D = Math.min(window.devicePixelRatio || 1, 2),
        SP = [], SS = [], P = [], R = [], CT = [], HU = [42, 42, 38, 30, -1, -1, 2, 125, 215, 275],
        FL = [], SMK = [], W = 0, H = 0, Q = 1, CH = 100, ST = [], TP,
        tm = 0, nx = 0.6, lt = 7, fn = 36, lb = 1, last = performance.now(), raf = 0, Wd = 0;

    /* 发光点 / 烟雾精灵（13 个色相，最后一个为白） */
    function mk(z, st) {
        var c = document.createElement('canvas');
        c.width = c.height = z;
        var g = c.getContext('2d'), r = g.createRadialGradient(z / 2, z / 2, 0, z / 2, z / 2, z / 2);
        st.forEach(function (s) { r.addColorStop(s[0], s[1]); });
        g.fillStyle = r;
        g.fillRect(0, 0, z, z);
        return c;
    }
    for (var i = 0; i < 13; i++) {
        var hh = i * 30, sat = i < 12 ? 100 : 0;
        SP.push(mk(32, [[0, 'hsla(' + hh + ',' + sat + '%,92%,1)'], [.25, 'hsla(' + hh + ',' + sat + '%,62%,.7)'], [1, 'hsla(' + hh + ',' + sat + '%,50%,0)']]));
        SS.push(mk(64, [[0, 'hsla(' + hh + ',70%,62%,.5)'], [1, 'hsla(' + hh + ',70%,60%,0)']]));
    }

    /* 颜色表：[色相][白热/上色][透明度] */
    for (var h = 0; h < 25; h++) {
        CT[h] = [];
        for (var s = 0; s < 2; s++) {
            CT[h][s] = [];
            for (var a = 0; a < 8; a++) {
                CT[h][s][a] = 'hsla(' + h * 15 + ',' + (h == 24 ? 0 : s ? 90 : 30) + '%,' + (h == 24 ? 92 : s ? 62 : 90) + '%,' + (a + 1) / 9 + ')';
            }
        }
    }

    /* 泛光：把当前帧逐级缩小（1/2、1/4…），取三个尺度叠回全屏；每帧重算、整块清空，不留残影 */
    var BLOOM = 1, GE = [wrap.querySelector('.fw-g1'), wrap.querySelector('.fw-g2'), wrap.querySelector('.fw-g3')],
        GX = GE.map(function (c) { return c.getContext('2d'); }),
        GB = [.5, .4, .35], GF = [.5, .6, .8], GG = [1, 2, 3], GL = [], LI = [];

    function pyr() {
        GL.length = 0; LI.length = 0;
        var TH = [W / 3, W / 10, W / 36], w = C.width, h = C.height, n = 0;
        while (n < 3 && GL.length < 12) {
            w = Math.max(2, Math.ceil(w / 2));
            h = Math.max(2, Math.ceil(h / 2));
            var c = document.createElement('canvas');
            c.width = w; c.height = h;
            GL.push({ c: c, x: c.getContext('2d') });
            while (n < 3 && w <= TH[n]) {
                LI.push(GL.length - 1);
                GE[n].width = w; GE[n].height = h;
                n++;
            }
        }
    }

    function bloom() {
        var F = 0;
        for (var i = 0; i < FL.length; i++) if (FL[i].w) F += FL[i].a;
        F = Math.min(1, F);
        var src = C;
        for (var j = 0; j < GL.length; j++) {
            var L = GL[j];
            L.x.clearRect(0, 0, L.c.width, L.c.height);
            L.x.drawImage(src, 0, 0, L.c.width, L.c.height);
            src = L.c;
        }
        GE.forEach(function (g, idx) {
            var L = GL[LI[idx]];
            if (!L) return;
            var x = GX[idx];
            x.globalCompositeOperation = 'source-over';
            x.clearRect(0, 0, g.width, g.height);
            for (var k = 0; k < GG[idx]; k++) {
                x.drawImage(L.c, 0, 0);
                x.globalCompositeOperation = 'lighter';
            }
            g.style.opacity = Math.min(1, (GB[idx] + F * GF[idx]) * BLOOM);
        });
    }

    function city() {
        var hh2 = Math.max(90, H * .16), g = CY.getContext('2d');
        CH = hh2;
        CY.width = W * D; CY.height = hh2 * D;
        CY.style.height = hh2 + 'px';
        g.setTransform(D, 0, 0, D, 0, 0);
        for (var x = 0; x < W;) {
            var w = 14 + Math.random() * 34, b = hh2 * (.25 + Math.random() * .7);
            g.fillStyle = '#03050c';
            g.fillRect(x, hh2 - b, w + 1, b);
            for (var y = hh2 - b + 6; y < hh2 - 4; y += 7) {
                for (var u = x + 4; u < x + w - 4; u += 6) {
                    if (Math.random() < .18) {
                        g.fillStyle = 'rgba(255,200,110,' + (.25 + Math.random() * .4) + ')';
                        g.fillRect(u, y, 2.2, 3);
                    }
                }
            }
            x += w;
        }
    }

    function rs() {
        W = window.innerWidth; H = window.innerHeight;
        Q = Math.max(.7, Math.min(W, H) / 560);
        var cs = [SK, SM, C];
        for (var i = 0; i < cs.length; i++) { cs[i].width = W * D; cs[i].height = H * D; }
        X.setTransform(D, 0, 0, D, 0, 0);
        S.setTransform(D, 0, 0, D, 0, 0);
        M.setTransform(D, 0, 0, D, 0, 0);
        ST = Array.from({ length: Math.round(W * H / 5000) }, function () {
            return { x: Math.random() * W, y: Math.random() * H * .8, r: Math.random() * 1.2 + .4, p: Math.random() * 6.3, s: Math.random() * 2 + .5 };
        });
        city();
        pyr();
    }

    /* 粒子：沿运动方向画光带，颜色先白热、再上色、最后暗淡 */
    function sp(x, y, vx, vy, t, h, s, k, g, o) {
        if (P.length < 1800 || (o && o.dot)) {
            var p = { x: x, y: y, tx: x, ty: y, mx: x, my: y, vx: vx, vy: vy, t: t, m: t, h: h, s: s, k: k, g: g };
            if (o) for (var key in o) p[key] = o[key];
            P.push(p);
        }
    }
    function dir() {
        var z = 2 * Math.random() - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - z * z);
        return [r * Math.cos(a), r * Math.sin(a), z];
    }
    function pick() {
        var r = Math.random();
        return r < .3 ? 'c' : r < .5 ? 'p' : r < .62 ? 'g' : r < .76 ? 'w' : r < .88 ? 'r' : 'x';
    }
    function pts() {
        if (!TP) {
            var c = document.createElement('canvas'), w = 200, h = 70, g = c.getContext('2d');
            c.width = w; c.height = h;
            g.font = '800 64px system-ui,-apple-system,"PingFang SC",sans-serif';
            g.textAlign = 'center'; g.textBaseline = 'middle';
            g.fillText('2027', w / 2, h / 2);
            var d = g.getImageData(0, 0, w, h).data;
            TP = [];
            for (var y = 0; y < h; y += 2) for (var x = 0; x < w; x += 2) if (d[(y * w + x) * 4 + 3] > 128) TP.push([x - w / 2, y - h / 2]);
        }
        return TP;
    }

    function burst(x, y, kd) {
        var h1 = HU[Math.random() * 10 | 0], h2 = HU[Math.random() * 10 | 0],
            v = (330 + Math.random() * 100) * Q, g = 90 * Q,
            A = function () { return Math.random() * 6.283; }, r = Math.random;
        FL.push({ x: x, y: y, h: 42, a: .55, r: 7, w: 1 });
        lb = Math.round(Math.max(h1, 0) / 30) % 12;

        var i, a;
        if (kd == 'w') {
            for (i = 0; i < 100; i++) {
                a = A(); var sv = v * .75 * (.3 + .7 * r());
                sp(x, y, Math.cos(a) * sv, Math.sin(a) * sv, 3.4 + r() * 1.4, 42, 1.7, 1.8, 100 * Q, { tr: .1, fl: 1 });
            }
        } else if (kd == 'r') {
            var e = Math.cos(r() * 1.2), ph = r() * 3.14, cs = Math.cos(ph), sn = Math.sin(ph);
            for (i = 0; i < 80; i++) {
                a = i / 80 * 6.283;
                var ex = Math.cos(a) * v, ey = Math.sin(a) * v * e;
                sp(x, y, ex * cs - ey * sn, ex * sn + ey * cs, 2.2, h1, 1.9, 2.6, g, { fl: i % 3 == 0 });
            }
            for (i = 0; i < 40; i++) {
                a = A();
                sp(x, y, Math.cos(a) * v * .3, Math.sin(a) * v * .3, 1.2, h2, 1.6, 3, g);
            }
        } else if (kd == 'x') {
            for (i = 0; i < 30; i++) {
                var d2 = dir();
                sp(x, y, d2[0] * v * .8, d2[1] * v * .8, 1.6, h1, 2, 2.2, g, { xs: 1, h2: h2 });
            }
        } else if (kd == 't') {
            var f = Math.min(W * .36, 260) * 2.76 / 72;
            pts().forEach(function (pt, idx) {
                sp(x, y, pt[0] * f, pt[1] * f, 3.8, idx % 2 ? 42 : -1, 1.6, 2.76, 10 * Q, { dot: 1, fl: idx % 9 == 0 });
            });
        } else {
            var cc = kd == 'c', n = cc ? 150 : 120;
            for (i = 0; i < n; i++) {
                var d3 = dir(), s3 = v * (.9 + .1 * r());
                sp(x, y, d3[0] * s3, d3[1] * s3, (cc ? 2.4 : 1.8) + r() * .5, i % 4 ? h1 : h2, 1.5 + (d3[2] + 1) * .35, 2.6, g, { tr: cc ? .06 : 0, gl: kd == 'g' ? 1 : 0, fl: kd == 'g' });
            }
            if (r() < .4) {
                for (i = 0; i < 50; i++) {
                    var d4 = dir();
                    sp(x, y, d4[0] * v * .38, d4[1] * v * .38, 1.2, h2, 1.6, 3, g);
                }
            }
        }
    }

    function launch(tx, ty, k) {
        var x0 = Math.max(20, Math.min(W - 20, tx == null ? W * (.12 + .76 * Math.random()) : tx + (Math.random() - .5) * W * .2)),
            y0 = H - CH * .5,
            xt = tx == null ? x0 + (Math.random() - .5) * W * .3 : tx,
            yt = Math.min(ty == null ? H * (.16 + .4 * Math.random()) : ty, H - CH - 70),
            g = H * .85,
            vy = -Math.sqrt(2 * g * Math.max(60, y0 - yt));
        R.push({ x: x0, y: y0, vx: (xt - x0) / (-vy / g), vy: vy, g: g, k: k || pick() });
    }

    function frame(now) {
        raf = requestAnimationFrame(frame);
        var dt = Math.min((now - last) / 1e3, .05);
        last = now;
        tm += dt;
        Wd = 14 * Q * Math.sin(tm * .23);

        if (tm > nx) {
            var n = Math.random() < .2 ? 2 + (Math.random() * 2 | 0) : 1;
            for (var q = 0; q < n; q++) setTimeout(function () { launch(); }, q * 260);
            nx = tm + (n > 1 ? 2.4 : .7) + Math.random() * 1.4;
        }
        if (tm > lt) { launch(W / 2, H * .3, 't'); lt = tm + 26; }
        if (tm > fn) { for (var q2 = 0; q2 < 14; q2++) setTimeout(function () { launch(); }, q2 * 210); fn = tm + 48; }

        /* 星星 */
        S.clearRect(0, 0, W, H);
        S.fillStyle = '#fff';
        for (var si = 0; si < ST.length; si++) {
            var pa = ST[si];
            S.globalAlpha = .22 + .2 * Math.sin(tm * pa.s + pa.p);
            S.fillRect(pa.x, pa.y, pa.r, pa.r);
        }

        var gl = 0;
        for (var fi = 0; fi < FL.length; fi++) { FL[fi].a -= dt * FL[fi].r; if (!FL[fi].w) gl += FL[fi].a; }
        FL = FL.filter(function (f) { return f.a > 0; });
        gl = Math.min(1, gl);

        /* 烟雾：平时几乎看不见，被爆炸的光照亮时才显出来 */
        M.clearRect(0, 0, W, H);
        M.globalCompositeOperation = 'lighter';
        for (var mi = 0; mi < SMK.length; mi++) {
            var sm = SMK[mi];
            sm.t -= dt; sm.x += (sm.vx + Wd) * dt; sm.y += sm.vy * dt; sm.r += 7 * dt;
            M.globalAlpha = Math.min(1, sm.t / sm.m * 3) * Math.min(1, (sm.m - sm.t) * 1.5) * (.006 + gl * .5);
            M.drawImage(SS[lb], sm.x - sm.r, sm.y - sm.r, sm.r * 2, sm.r * 2);
        }
        SMK = SMK.filter(function (s2) { return s2.t > 0; });

        X.globalAlpha = 1;
        X.globalCompositeOperation = 'source-over';
        X.clearRect(0, 0, W, H);
        X.globalCompositeOperation = 'lighter';
        X.lineCap = 'round';

        for (var fj = 0; fj < FL.length; fj++) {
            var f2 = FL[fj], rr = Math.min(W, H) * (f2.w ? .06 : .6), gg = X.createRadialGradient(f2.x, f2.y, 0, f2.x, f2.y, rr);
            gg.addColorStop(0, f2.w ? 'hsla(' + f2.h + ',40%,92%,' + f2.a + ')' : 'hsla(' + f2.h + ',100%,60%,' + f2.a * .35 + ')');
            gg.addColorStop(1, 'hsla(0,0%,0%,0)');
            X.fillStyle = gg;
            X.fillRect(f2.x - rr, f2.y - rr, rr * 2, rr * 2);
        }

        for (var ri = R.length - 1; ri >= 0; ri--) {
            var rk = R[ri];
            rk.vy += rk.g * dt;
            rk.vx += (Math.random() - .5) * 60 * dt;
            rk.x += (rk.vx + Wd * .3) * dt;
            rk.y += rk.vy * dt;
            for (var rj = 0; rj < 2; rj++) sp(rk.x, rk.y, (Math.random() - .5) * 36, 20 + Math.random() * 50, .35 + Math.random() * .35, 42, .9, 1.5, 130 * Q, { fl: 1 });
            if (rk.vy >= -15) { burst(rk.x, rk.y, rk.k); R.splice(ri, 1); }
        }

        for (var pi = P.length - 1; pi >= 0; pi--) {
            var p2 = P[pi];
            p2.t -= dt;
            if (p2.t <= 0 || (p2.xs && p2.t < p2.m * .5)) {
                if (p2.xs && p2.t > 0) {
                    var a0 = Math.atan2(p2.vy, p2.vx);
                    for (var cj = 0; cj < 4; cj++) {
                        var aa = a0 + .785 + cj * 1.571;
                        sp(p2.x, p2.y, Math.cos(aa) * 150 * Q, Math.sin(aa) * 150 * Q, .9, p2.h2, 1.6, 3, 75 * Q);
                    }
                }
                if (p2.gl) for (var ck = 0; ck < 3; ck++) sp(p2.x, p2.y, (Math.random() - .5) * 90, (Math.random() - .5) * 90, .5, -1, .9, 2, 60, { fl: 1 });
                P[pi] = P[P.length - 1]; P.pop();
                continue;
            }
            var kk = Math.exp(-p2.k * dt);
            p2.vx = p2.vx * kk + Wd * dt;
            p2.vy = p2.vy * kk + p2.g * dt;
            p2.x += p2.vx * dt; p2.y += p2.vy * dt;
            var c1 = 1 - Math.exp(-dt * 7), c2 = 1 - Math.exp(-dt * 22);
            p2.tx += (p2.x - p2.tx) * c1; p2.ty += (p2.y - p2.ty) * c1;
            p2.mx += (p2.x - p2.mx) * c2; p2.my += (p2.y - p2.my) * c2;
            if (p2.tr && Math.random() < p2.tr) sp(p2.x, p2.y, 0, 0, .5, p2.h, .9, 2, 90 * Q);
            var f3 = p2.t / p2.m;
            if (p2.fl && f3 < .6 && Math.random() < .45) continue;
            var al = Math.min(7, (Math.min(1, f3 * 2.5) * 8) | 0);
            var col = CT[p2.h < 0 ? 24 : Math.round(p2.h / 15) % 24][f3 > .88 ? 0 : 1][al];
            if (p2.dot) { X.fillStyle = col; X.fillRect(p2.x - 1.2, p2.y - 1.2, 2.4, 2.4); continue; }
            var w2 = p2.s * Q * (.4 + .4 * f3);
            X.strokeStyle = col;
            X.lineWidth = w2 * .6;
            X.globalAlpha = .55;
            X.beginPath(); X.moveTo(p2.tx, p2.ty); X.lineTo(p2.mx, p2.my); X.stroke();
            X.globalAlpha = 1;
            X.lineWidth = w2;
            X.beginPath(); X.moveTo(p2.mx, p2.my); X.lineTo(p2.x, p2.y); X.stroke();
            if (p2.s > 1.3 && f3 > .15) {
                var r2 = p2.s * 1.5 * Q;
                X.globalAlpha = .3 * Math.min(1, f3 * 2.5);
                X.drawImage(SP[p2.h < 0 ? 12 : Math.round(p2.h / 30) % 12], p2.x - r2, p2.y - r2, r2 * 2, r2 * 2);
                X.globalAlpha = 1;
            }
        }

        X.globalAlpha = .6;
        for (var r4 = 0; r4 < R.length; r4++) X.drawImage(SP[12], R[r4].x - 3.5, R[r4].y - 3.5, 7, 7);
        X.globalAlpha = 1;
        bloom();
    }

    var resizeTimer = 0;
    window.addEventListener('resize', function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () { rs(); }, 160);
    }, { passive: true });

    /* 点击 / 触碰夜空发射烟花（和原实验页一致；passive，不拦默认点击行为） */
    window.addEventListener('pointerdown', function (e) {
        if (e.button !== undefined && e.button !== 0) return;
        launch(e.clientX, e.clientY);
    }, { passive: true });

    /* 切到后台就停，回来再继续（省电，也不让 rAF 积压） */
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
            if (raf) cancelAnimationFrame(raf);
            raf = 0;
        } else if (!raf) {
            last = performance.now();
            raf = requestAnimationFrame(frame);
        }
    });

    rs();
    raf = requestAnimationFrame(frame);
})();
