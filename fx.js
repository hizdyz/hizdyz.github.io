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

    /* ?fx=1 临时打开，?fx=0 临时关闭，方便调试 */
    function enabled() {
        const q = params.get('fx');
        if (q === '1') return true;
        if (q === '0') return false;
        try { return localStorage.getItem(KEY) === 'on'; } catch (e) { return false; }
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

    /* 量页高时先把画布藏起来：画布本身就是 body 的子元素，
       直接用 scrollHeight 会把自己算进去，越滚越长 */
    function docHeight() {
        back.style.display = 'none';
        front.style.display = 'none';
        const h = Math.max(
            document.documentElement.scrollHeight,
            window.innerHeight
        );
        back.style.display = '';
        front.style.display = '';
        return Math.min(20000, h);
    }

    function resize() {
        DPR = Math.min(window.devicePixelRatio || 1, 2);
        W = window.innerWidth;
        H = docHeight();
        [back, front].forEach((c) => {
            c.width = Math.round(W * DPR);
            c.height = Math.round(H * DPR);
            c.style.width = W + 'px';
            c.style.height = H + 'px';
            c.style.top = '0px';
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
            vy: g.speed[0] + Math.random() * (g.speed[1] - g.speed[0]),
            vx: -6 + Math.random() * 12,
            size: g.size[0] + Math.random() * (g.size[1] - g.size[0]),
            alpha: g.alpha[0] + Math.random() * (g.alpha[1] - g.alpha[0]),
            phase: Math.random() * Math.PI * 2
        };
    }

    function rebuild() {
        all.length = 0;
        const scale = Math.max(0.6, Math.min(2.2, H / 900));

        GROUPS.forEach((g) => {
            parts[g.name].length = 0;
            const n = Math.round(g.n * scale);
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
        for (const it of depthEls) {
            it.el.style.transform = `translate3d(0, ${-scrollSmooth * it.d}px, 0)`;
        }

        bctx.clearRect(0, 0, W, H);
        fctx.clearRect(0, 0, W, H);

        for (const g of GROUPS) {
            const ctx = g.back ? bctx : fctx;
            const sprites = SPRITES[g.name];
            const base = g.back ? 1 : 1;

            for (const p of parts[g.name]) {
                p.y += p.vy * (0.35 + p.z) * dt;
                p.x += (p.vx + Math.sin(now / 2200 + p.phase) * 6) * dt;

                if (p.y > H + 30) { p.y = -30; p.x = Math.random() * W; }
                if (p.x < -30) p.x = W + 20;
                if (p.x > W + 30) p.x = -20;

                const y = p.y;
                if (y < -60 || y > H + 60) continue;

                const sprite = sprites[p.v] || sprites[0];
                const s2 = sprite.width * (p.size / 5) * base;
                ctx.globalAlpha = p.alpha;
                ctx.drawImage(sprite, p.x - s2 / 2, y - s2 / 2, s2, s2);
            }
            ctx.globalAlpha = 1;
        }

        if (debug) {
            frames += 1;
            dbgEl.dataset.n = String(frames);
            fpsTime += dt;
            if (fpsTime >= 0.5) {
                fps = Math.round(frames / fpsTime);
                frames = 0;
                fpsTime = 0;
                dbgEl.textContent = `${fps} fps · ${all.length} flakes · dpr ${DPR}`;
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
    function relayout() {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => { resize(); rebuild(); }, 200);
    }

    window.addEventListener('resize', relayout);

    /* 内容变长（通知加载完）也要跟着长 */
    if (window.ResizeObserver) {
        const ro = new ResizeObserver(relayout);
        const target = document.querySelector('.wrap') || document.body;
        ro.observe(target);
    }

    /* 切到后台就停，回来再继续 */
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
        else if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    });

    reduced.addEventListener('change', (e) => {
        if (e.matches) stop();
    });

    /* 给关于页用 */
    window.zdyzFx = {
        enable() { try { localStorage.setItem(KEY, 'on'); } catch (e) { } location.reload(); },
        disable() { try { localStorage.setItem(KEY, 'off'); } catch (e) { } location.reload(); },
        get running() { return Boolean(raf); }
    };

    start();
})();
