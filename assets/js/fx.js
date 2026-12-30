/* 冬季雪景分层（调试版）
   - 一个写背景 SVG 的层，滚动时轻微上移
   - 前后两个 canvas：远景雪在内容后，近景/超近景雪在内容前
   - 每颗雪花的 z 决定大小、速度、模糊、视差和透明度
   - 超近景用预模糊贴图，运行时不调用 filter */

(function () {
    'use strict';

    const KEY = 'zdyz.fx';
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const params = new URLSearchParams(location.search);
    const fcfg = window.zdyzFxNow || (window.zdyzFxRead && window.zdyzFxRead()) || null;

    /* ?fx=1 临时打开，?fx=0 临时关闭，方便调试；页面导航已经算好的 fcfg 优先（含烟花默认日） */
    function enabled() {
        if (document.documentElement.hasAttribute('data-fxlab')) return true;
        if (fcfg) return fcfg.on && (fcfg.mode === 'snow' || !fcfg.mode);
        const q = params.get('fx');
        if (q === '1') return true;
        if (q === '0') return false;
        try {
            if (localStorage.getItem('zdyz.fx') !== 'on') return false;
            return (localStorage.getItem('zdyz.fx.mode') || 'snow') === 'snow';
        } catch (e) { return false; }
    }

    if (!enabled() || reduced.matches) return;

    document.documentElement.setAttribute('data-fx', 'on');

    const debug = params.get('fxdebug') === '1';
    let dbgEl = null;
    if (debug) {
        dbgEl = document.createElement('div');
        dbgEl.className = 'fx-debug';
        dbgEl.textContent = '雪景 · 统计中…';
        window.addEventListener('error', (e) => {
            dbgEl.textContent = 'ERR ' + (e.message || '').slice(0, 60);
        });
        document.body.appendChild(dbgEl);
    }

    /* ---------- 画布 ---------- */
    const back = document.querySelector('.fx-snow-back');
    const front = document.querySelector('.fx-snow-front');
    if (!back || !front) return;

    const bctx = back.getContext('2d');
    const fctx = front.getContext('2d');

    let W = 0, H = 0, DPR = 1;

    function resize() {
        DPR = Math.min(window.devicePixelRatio || 1, 2);
        W = window.innerWidth;
        /* 只增不减：手机底栏收起会让 innerHeight 变大或变小，
           跟着变就会重建粒子，看着像背景跳一下 */
        H = Math.max(H || 0, window.innerHeight,
            (window.visualViewport && window.visualViewport.height) || 0);
        [back, front].forEach((c) => {
            c.width = Math.round(W * DPR);
            c.height = Math.round(H * DPR);
            c.style.width = W + 'px';
            c.style.height = H + 'px';
        });
        [bctx, fctx].forEach((c) => {
            c.setTransform(DPR, 0, 0, DPR, 0, 0);
        });
    }

    /* ---------- 预模糊贴图：只在启动时算一次 ---------- */
    function makeSprite(size, blur, alpha) {
        const pad = Math.ceil(blur * 2 + size);
        const c = document.createElement('canvas');
        c.width = c.height = pad * 2;
        const x = c.getContext('2d');
        x.filter = `blur(${blur}px)`;
        /* 纯白，靠天空颜色给对比；不要描边，模糊后会变成灰团 */
        x.fillStyle = `rgba(255,255,255,${alpha})`;
        x.beginPath();
        x.arc(pad, pad, size, 0, Math.PI * 2);
        x.fill();
        c.discRatio = (size * 2) / c.width;   // 视觉圆盘占整张贴图的比例
        return c;
    }

    /* 每组预渲染三档虚实：0 实 1 半虚 2 很虚。
       运行时只是换贴图，不做实时模糊。 */
    function spriteSet(size, blur, alpha) {
        return [
            makeSprite(size, blur * 0.45, alpha),
            makeSprite(size, blur * 1.2, alpha),
            makeSprite(size, blur * 2.6, alpha)
        ];
    }

    const SPRITES = {
        far: spriteSet(2, 1, .95),
        mid: spriteSet(3, 2, .95),
        near: spriteSet(5, 4, .95),
        ultra: spriteSet(10, 9, .95)
    };

    /* ---------- 粒子 ---------- */
    /* 远景多、近景少；z 越大越近 */
    /* 雪量等级：1 小雪 / 2 中雪 / 3 大雪 / 4 暴雪
       数量、速度、风、背景滤镜、雾气都跟着变 */
    const PROFILES = {
        1: { count: 0.35, speed: 0.72, wind: 0.55, size: 0.9, filter: 'none', haze: 0 },
        2: { count: 1, speed: 1, wind: 1, size: 1, filter: 'brightness(.98) saturate(.94)', haze: 0.05 },
        3: { count: 1.9, speed: 1.38, wind: 1.9, size: 1.12, filter: 'brightness(.92) saturate(.8) contrast(1.03)', haze: 0.18 },
        4: { count: 3.4, speed: 1.9, wind: 3.1, size: 1.3, filter: 'brightness(.78) saturate(.55) contrast(1.06) blur(1px)', haze: 0.42 }
    };

    let level = 2;
    try {
        const q = Number(params.get('fxlevel'));     // ?fxlevel=4 方便调试
        const saved = q >= 1 && q <= 4 ? q : Number(localStorage.getItem('zdyz.fx.level'));
        if (saved >= 1 && saved <= 4) level = saved;
    } catch (e) { }
    let prof = PROFILES[level] || PROFILES[2];

    const GROUPS = [
        { name: 'far', n: 70, z: [0.05, 0.35], back: true, speed: [8, 22], size: [2, 3.4], alpha: [.3, .55] },
        { name: 'mid', n: 30, z: [0.35, 0.6], back: true, speed: [18, 40], size: [3, 4.6], alpha: [.4, .7] },
        { name: 'near', n: 12, z: [0.6, 0.85], back: false, speed: [40, 70], size: [5, 7], alpha: [.55, .85] },
        { name: 'ultra', n: 4, z: [0.85, 1], back: false, speed: [70, 110], size: [10, 16], alpha: [.3, .5] }
    ];

    const parts = { far: [], mid: [], near: [], ultra: [] };
    const all = [];

    function spawn(g, initial) {
        const z = g.z[0] + Math.random() * (g.z[1] - g.z[0]);
        /* 远处大多数是实点，越近越容易是虚的（景深） */
        const softBias = g.name === 'far' ? 0.12 : g.name === 'mid' ? 0.35 : 0.72;
        const v = Math.random() < softBias
            ? (Math.random() < 0.55 ? 1 : 2)
            : 0;

        return {
            g: g.name,
            back: g.back,
            z,
            v,
            x: Math.random() * W,
            y: initial ? Math.random() * H : -20,
            vy: (g.speed[0] + Math.random() * (g.speed[1] - g.speed[0])) * prof.speed,
            vx: (-6 + Math.random() * 12) * prof.wind,
            size: (g.size[0] + Math.random() * (g.size[1] - g.size[0])) * prof.size,
            alpha: g.alpha[0] + Math.random() * (g.alpha[1] - g.alpha[0]),
            phase: Math.random() * Math.PI * 2
        };
    }

    function rebuild() {
        all.length = 0;
        GROUPS.forEach((g) => {
            parts[g.name].length = 0;
            const n = Math.round(g.n * prof.count);
            for (let i = 0; i < n; i++) {
                const p = spawn(g, true);
                parts[g.name].push(p);
                all.push(p);
            }
        });
    }

    /* ---------- 视差 ---------- */
    let scrollY = window.scrollY;
    let scrollSmooth = scrollY;

    window.addEventListener('scroll', () => { scrollY = window.scrollY; }, { passive: true });

    /* ---------- 主循环 ---------- */
    const bgEl = document.querySelector('.fx-bg');
    let haze = null;

    /* 雪量档位可实时切换：背景滤镜 / 雾气跟着更新（粒子由 rebuild 重建） */
    function applyProfile() {
        if (bgEl) bgEl.style.filter = prof.filter === 'none' ? '' : prof.filter;
        if (prof.haze > 0 && !haze) {
            haze = document.createElement('div');
            haze.className = 'fx-haze';
            const fx = document.querySelector('.fx');
            if (fx) fx.appendChild(haze);
        }
        if (haze) haze.style.opacity = String(prof.haze || 0);
    }
    applyProfile();
    /* 每层山给一点不同的视差，纵深才出来 */
    const depthEls = [...document.querySelectorAll('[data-fx-depth]')].map((el) => ({
        el,
        d: Number(el.dataset.fxDepth) || 0
    }));

    let last = performance.now();
    let raf = 0;
    let frames = 0;
    let fpsTime = 0;
    let fps = 0;

    function frame(now) {
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        try {

        scrollSmooth += (scrollY - scrollSmooth) * 0.12;

        /* 背景：整层向上挪，慢于滚动 */
        if (window.__fxParallax !== false) {
            for (const it of depthEls) {
                it.el.style.transform = `translate3d(0, ${-scrollSmooth * it.d}px, 0)`;
            }
        }

        bctx.clearRect(0, 0, W, H);
        fctx.clearRect(0, 0, W, H);

        for (const g of GROUPS) {
            const ctx = g.back ? bctx : fctx;
            const sprites = SPRITES[g.name];
            const base = g.back ? 1 : 1;

            for (const p of parts[g.name]) {
                p.y += p.vy * (0.35 + p.z) * dt;
                const gust = prof.wind > 2 ? Math.sin(now / 620 + p.phase * 2.3) * 26 : 0;
                p.x += (p.vx + Math.sin(now / 2200 + p.phase) * 6 * prof.wind + gust) * dt;

                /* 视差：越近跟得越多，但要限幅，别把雪甩出屏幕 */
                const par = Math.max(-H * 0.5, Math.min(H * 0.5, -scrollSmooth * p.z * 0.25));
                let y = p.y + par;

                /* 进出场按「屏幕上的位置」判断：原来的写法只看 p.y，
                   加上视差之后粒子被推出去就再也回不来 */
                if (y > H + 40) { p.y = -40 - par; p.x = Math.random() * W; y = p.y + par; }
                else if (y < -40) { p.y = H + 40 - par; p.x = Math.random() * W; y = p.y + par; }

                if (p.x < -30) p.x = W + 20;
                if (p.x > W + 30) p.x = -20;

                if (y < -80 || y > H + 80) continue;

                const sprite = sprites[p.v] || sprites[0];
                let s2 = sprite.width * (p.size / 5) * base;
                let alpha = p.alpha;

                /* 按「视觉圆盘」限直径：贴图含模糊边距，直接卡贴图宽会把虚片压没 */
                const MAX_DISC = 40;
                const disc = s2 * (sprite.discRatio || 0.6);
                if (disc > MAX_DISC) {
                    const k = MAX_DISC / disc;
                    alpha *= Math.pow(k, 1.2);
                    s2 *= k;
                }

                ctx.globalAlpha = alpha;
                ctx.drawImage(sprite, p.x - s2 / 2, y - s2 / 2, s2, s2);
            }
            ctx.globalAlpha = 1;
        }

        const dbgLive = document.querySelector('.fx-debug');
        if (dbgLive && (debug || window.__fxDebug)) {
            frames += 1;
            fpsTime += dt;
            if (fpsTime >= 0.5) {
                fps = Math.round(frames / fpsTime);
                frames = 0;
                fpsTime = 0;
                dbgLive.textContent = `${fps} fps · ${all.length} flakes · dpr ${DPR}`;
            }
        }

        } catch (err) {
            if (dbgEl) dbgEl.textContent = 'ERR ' + String(err && err.message || err).slice(0, 70);
        }

        raf = requestAnimationFrame(frame);
    }

    function start() {
        resize();
        rebuild();
        last = performance.now();
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(frame);
    }

    function stop() {
        cancelAnimationFrame(raf);
        raf = 0;
        bctx.clearRect(0, 0, W, H);
        fctx.clearRect(0, 0, W, H);
        document.documentElement.removeAttribute('data-fx');
    }

    let resizeTimer = 0;
    let lastW = window.innerWidth;

    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            const w = window.innerWidth;
            resize();
            /* 只有宽度变了才重建粒子；纯高度变化（底栏收放）不重建 */
            if (w !== lastW) {
                lastW = w;
                rebuild();
            }
        }, 200);
    });

    /* 切到后台就停，回来再继续 */
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
        else if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    });

    reduced.addEventListener('change', (e) => {
        if (e.matches) stop();
    });

    /* 设置雪量：立即重建粒子并更新背景滤镜 / 雾气，不用刷新页面 */
    function setLevel(v) {
        v = Math.min(4, Math.max(1, Number(v) || 2));
        if (v === level) return;
        level = v;
        prof = PROFILES[level] || PROFILES[2];
        applyProfile();
        rebuild();
    }

    /* 给关于页 / 主题页用 */

    window.zdyzFx = {
        enable() { try { localStorage.setItem(KEY, 'on'); } catch (e) { } location.reload(); },
        disable() { try { localStorage.setItem(KEY, 'off'); } catch (e) { } location.reload(); },
        setLevel: setLevel,
        get level() { return level; },
        get running() { return Boolean(raf); }
    };

    start();
})();
