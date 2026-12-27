/**
 * Live2D 小人加载器
 *
 * 用法：mountMascot(el, { model: '314701', base: '/assets/mascot/' })
 * 返回 Promise<{ model, app, destroy }>。
 *
 * 这个模型（以及同一套导出流程出来的模型）里混着一批「纯白占位四边形」，
 * 名字叫 bone*，是游戏侧挂特效用的定位点。直接画出来就是白方块，
 * 所以加载后要按名单隐藏（见 hidePlaceholders）。
 */
(function () {
    'use strict';

    const VENDOR = '/assets/mascot/vendor/';
    const scripts = [
        VENDOR + 'live2dcubismcore.min.js',
        VENDOR + 'pixi.min.js',
        VENDOR + 'cubism4.min.js',
    ];

    let ready = null;

    function loadScripts() {
        if (ready) return ready;
        ready = scripts.reduce((p, src) => p.then(() => new Promise((ok, fail) => {
            const s = document.createElement('script');
            s.src = src;
            s.onload = ok;
            s.onerror = () => fail(new Error('脚本加载失败：' + src));
            document.head.appendChild(s);
        })), Promise.resolve());
        return ready;
    }

    function supportsWebGL() {
        try {
            const c = document.createElement('canvas');
            return !!(window.WebGLRenderingContext &&
                (c.getContext('webgl2') || c.getContext('webgl')));
        } catch (e) { return false; }
    }

    /**
     * 算出角色实际占用的画布区域（不含四周留白）。
     * Live2D 的画布通常比角色本身大一圈，直接用画布底边对齐会让角色「浮」起来，
     * 所以这里遍历所有网格顶点，换算到画布坐标。
     */
    function measureContent(model) {
        try {
            const core = model.internalModel.coreModel;
            const raw = (core.getModel && core.getModel()) || core._model;
            const d = raw.drawables;
            const info = raw.canvasinfo || {};
            const H = info.CanvasHeight;
            const P = info.PixelsPerUnit || 1;
            const OX = info.CanvasOriginX || 0;
            const OY = info.CanvasOriginY || 0;
            if (!H) return null;

            let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
            for (let i = 0; i < d.count; i++) {
                const vs = d.vertexPositions[i];
                if (!vs) continue;
                for (let k = 0; k + 1 < vs.length; k += 2) {
                    const X = vs[k] * P + OX;
                    const Y = (H - OY) + vs[k + 1] * P;   // 换算成「从画布顶往下」的坐标
                    if (X < x0) x0 = X;
                    if (X > x1) x1 = X;
                    if (Y < y0) y0 = Y;
                    if (Y > y1) y1 = Y;
                }
            }
            if (!Number.isFinite(x0)) return null;
            return { x0, y0, x1, y1, W: info.CanvasWidth, H };
        } catch (e) {
            return null;
        }
    }

    /**
     * 隐藏占位图元：
     *   1. 先按名字 /^bone\d*$/i
     *   2. 再用启发式兜底：4 顶点 + 贴图区域纯白不透明 + 没遮罩 + UV 很小
     * 同时保护：任何作为别人遮罩源的图元都不隐藏。
     */
    function hidePlaceholders(core, textures) {
        const raw = (core.getModel && core.getModel()) || core._model;
        const d = raw.drawables;

        // 遮罩源保护名单（不同版本的 core 暴露方式不同，两种都兼容）
        const maskSrc = new Set();
        if (Array.isArray(d.masks)) {
            for (let i = 0; i < d.count; i++) {
                const m = d.masks[i];
                if (!m) continue;
                for (let k = 0; k < m.length; k++) maskSrc.add(m[k]);
            }
        } else if (d.maskIndices) {
            let off = 0;
            for (let i = 0; i < d.count; i++) {
                for (let k = 0; k < d.maskCounts[i]; k++) maskSrc.add(d.maskIndices[off + k]);
                off += d.maskCounts[i];
            }
        }

        const hide = new Set();
        const banned = [];

        // 1. 名字优先
        for (let i = 0; i < d.count; i++) {
            if (/^bone\d*$/i.test(d.ids[i])) {
                if (maskSrc.has(i)) banned.push(d.ids[i]);
                else hide.add(i);
            }
        }

        // 2. 启发式兜底：需要读贴图像素，失败就算了
        try {
            const cache = new Map();
            const canvasOf = (ti) => {
                if (cache.has(ti)) return cache.get(ti);
                const texture = textures && textures[ti];
                const src = texture && texture.baseTexture && texture.baseTexture.resource &&
                    texture.baseTexture.resource.source;
                let cv = null;
                if (src && src.width) {
                    cv = document.createElement('canvas');
                    cv.width = src.width; cv.height = src.height;
                    cv.getContext('2d').drawImage(src, 0, 0);
                }
                cache.set(ti, cv);
                return cv;
            };

            for (let i = 0; i < d.count; i++) {
                if (hide.has(i) || maskSrc.has(i)) continue;
                if (d.vertexCounts[i] !== 4 || d.maskCounts[i] > 0) continue;
                const cv = canvasOf(d.textureIndices[i]);
                const uvs = d.vertexUvs[i];
                if (!cv || !uvs) continue;

                let u0 = 9, u1 = -9, v0 = 9, v1 = -9;
                for (let k = 0; k + 1 < uvs.length; k += 2) {
                    const u = uvs[k], v = uvs[k + 1];
                    if (!Number.isFinite(u) || !Number.isFinite(v)) continue;
                    u0 = Math.min(u0, u); u1 = Math.max(u1, u);
                    v0 = Math.min(v0, v); v1 = Math.max(v1, v);
                }
                if (!(u1 > u0) || (u1 - u0) > 0.12 || (v1 - v0) > 0.12) continue;

                const x = Math.floor(u0 * cv.width);
                const y = Math.floor((1 - v1) * cv.height);
                const w = Math.max(1, Math.floor((u1 - u0) * cv.width));
                const h = Math.max(1, Math.floor((v1 - v0) * cv.height));
                try {
                    const data = cv.getContext('2d').getImageData(x, y, w, h).data;
                    let white = true;
                    for (let q = 0; q < data.length; q += 4) {
                        if (data[q + 3] < 250 || data[q] < 245 || data[q + 1] < 245 || data[q + 2] < 245) {
                            white = false;
                            break;
                        }
                    }
                    if (white) hide.add(i);
                } catch (e) { /* 读取失败就不动它 */ }
            }
        } catch (e) { }

        // 在加入舞台之前就包好 update，避免首帧闪一下白块
        const upd = core.update.bind(core);
        core.update = function () {
            upd();
            hide.forEach((i) => { d.opacities[i] = 0; });
        };

        if (hide.size) {
            console.info('[mascot] 隐藏占位图元 ' + hide.size + ' 个：' +
                [...hide].map((i) => d.ids[i]).join(', '));
        }
        if (banned.length) {
            console.warn('[mascot] 这些是别人的遮罩源，未隐藏：' + banned.join(', '));
        }
        return { hidden: [...hide], banned };
    }

    /** 探测 CDN 是否可用：只拉 model3.json，几 KB，超时就放弃 */
    function probe(url, ms) {
        return new Promise((resolve) => {
            const ctrl = window.AbortController ? new AbortController() : null;
            const timer = setTimeout(() => {
                if (ctrl) ctrl.abort();
                resolve(false);
            }, ms);
            fetch(url, ctrl ? { signal: ctrl.signal, cache: 'force-cache' } : { cache: 'force-cache' })
                .then((r) => { clearTimeout(timer); resolve(r.ok); })
                .catch(() => { clearTimeout(timer); resolve(false); });
        });
    }

    async function mountMascot(el, opts) {
        const o = Object.assign({ model: '314701', base: '/assets/mascot/', dock: false, cdn: '' }, opts || {});

        if (!supportsWebGL()) {
            throw new Error('这台设备不支持 WebGL');
        }
        await loadScripts();

        const app = new PIXI.Application({
            backgroundAlpha: 0,
            antialias: true,
            autoDensity: true,
            resolution: Math.min(window.devicePixelRatio || 1, 3),
            preserveDrawingBuffer: true,
            resizeTo: el,
        });
        el.appendChild(app.view);

        // CDN 优先（配置了才试）；超时或报错就整体退回本地
        const loadFrom = (base) => PIXI.live2d.Live2DModel.from(
            base + o.model + '/' + o.model + '.model3.json',
            { autoInteract: false }
        );
        const withTimeout = (p, ms) => Promise.race([
            p,
            new Promise((_, reject) => setTimeout(() => reject(new Error('CDN 超时')), ms)),
        ]);

        let model;
        if (o.cdn) {
            const cdnBase = o.cdn.replace(/\/?$/, '/') + 'assets/mascot/';
            try {
                model = await withTimeout(loadFrom(cdnBase), 12000);
                console.info('[mascot] 模型来自 CDN');
            } catch (e) {
                console.warn('[mascot] CDN 不可用，退回本地：' + e.message);
                model = await loadFrom(o.base);
            }
        } else {
            model = await loadFrom(o.base);
        }

        hidePlaceholders(model.internalModel.coreModel, model.textures);

        if (model.anchor && typeof model.anchor.set === 'function') model.anchor.set(0.5, 1);

        app.stage.addChild(model);

        let dragEnabled = !o.dock;

        // 回到「按画布尺寸」的简单算法：这个模型用它在全屏下显示是正常的。
        // （按网格顶点量内容区域的尝试失败过，先不用。）
        const hasAnchor = Boolean(model.anchor && typeof model.anchor.set === 'function');
        if (hasAnchor) model.anchor.set(0.5, 1);

        let baseScale = 1;
        let zoom = 1;
        let panX = 0;
        let panY = 0;

        function applyZoom() {
            const W = el.clientWidth || 1;
            const H = el.clientHeight || 1;
            model.scale.set(baseScale * zoom);
            if (hasAnchor) {
                model.x = W / 2 + panX;
                model.y = H * 0.98 + panY;
            }
        }

        function layout() {
            const W = el.clientWidth || 1;
            const H = el.clientHeight || 1;

            // 容器尺寸可能在挂载后才定下来，渲染器要跟着改，
            // 否则绘制缓冲区比 CSS 尺寸小，画面会被放大裁掉。
            try {
                if (app.renderer.screen.width !== W || app.renderer.screen.height !== H) {
                    app.renderer.resize(W, H);
                }
            } catch (e) { }

            model.scale.set(1);
            const baseW = model.width || 1;
            const baseH = model.height || 1;

            const scale = Math.min((H * 0.94) / baseH, (W * 0.96) / baseW);
            baseScale = scale;
            applyZoom();

            if (hasAnchor) {
                model.x = W / 2;
                model.y = H * 0.98;
            } else {
                model.x = W / 2 - model.width / 2;
                model.y = H * 0.98 - model.height;
            }
        }

        layout();
        requestAnimationFrame(layout);
        if (window.ResizeObserver) {
            const ro = new ResizeObserver(() => layout());
            ro.observe(el);
        }

        // 拖动 / 轻点
        let dragging = false, moved = 0, dx = 0, dy = 0, lastX = 0, lastY = 0;
        const cv = app.view;

        cv.addEventListener('pointerdown', (e) => {
            if (!dragEnabled) return;
            dragging = true; moved = 0;
            lastX = e.clientX; lastY = e.clientY;
            dx = model.x - e.clientX;
            dy = model.y - e.clientY;
            try { cv.setPointerCapture(e.pointerId); } catch (err) { }
        });

        cv.addEventListener('pointermove', (e) => {
            if (!dragging) return;
            moved += Math.abs(e.clientX - lastX) + Math.abs(e.clientY - lastY);
            lastX = e.clientX; lastY = e.clientY;
            model.x = e.clientX + dx;
            model.y = e.clientY + dy;
            panX = model.x - (el.clientWidth / 2);
            panY = model.y - (el.clientHeight * 0.98);
        });

        cv.addEventListener('pointerup', (e) => {
            if (!dragEnabled) return;
            const wasDrag = moved > 10;
            dragging = false;
            try { cv.releasePointerCapture(e.pointerId); } catch (err) { }
            if (!wasDrag) {
                const groups = Object.keys(model.internalModel.motionManager.definitions)
                    .filter((k) => k !== 'Idle');
                if (groups.length) model.motion(groups[Math.floor(Math.random() * groups.length)]);
            }
        });

        cv.addEventListener('pointercancel', () => { dragging = false; });

        // ---- 放大：双指捏合 / 滚轮 ----
        if (!o.dock) {
            const pointers = new Map();
            let pinchStart = 0;
            let zoomStart = 1;

            const dist = () => {
                const [a, b] = [...pointers.values()];
                return Math.hypot(a.x - b.x, a.y - b.y);
            };

            cv.addEventListener('pointerdown', (e) => {
                pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
                if (pointers.size === 2) {
                    pinchStart = dist();
                    zoomStart = zoom;
                    dragging = false;
                }
            });

            cv.addEventListener('pointermove', (e) => {
                if (!pointers.has(e.pointerId)) return;
                pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
                if (pointers.size === 2 && pinchStart > 0) {
                    const k = dist() / pinchStart;
                    zoom = Math.min(4, Math.max(1, zoomStart * k));
                    applyZoom();
                }
            });

            const drop = (e) => {
                pointers.delete(e.pointerId);
                if (pointers.size < 2) pinchStart = 0;
            };
            cv.addEventListener('pointerup', drop);
            cv.addEventListener('pointercancel', drop);

            cv.addEventListener('wheel', (e) => {
                e.preventDefault();
                zoom = Math.min(4, Math.max(1, zoom * (e.deltaY < 0 ? 1.1 : 0.9)));
                applyZoom();
            }, { passive: false });

            // 双击复位：缩放和位移一起回正
            cv.addEventListener('dblclick', () => {
                zoom = 1;
                panX = 0;
                panY = 0;
                layout();
            });
        }

        window.addEventListener('pointermove', (e) => { if (!dragging) model.focus(e.clientX, e.clientY); });
        window.addEventListener('resize', layout);

        function setZoom(z) {
            zoom = Math.min(4, Math.max(1, z));
            applyZoom();
        }

        window.__mascot = { model, app, el, layout, setZoom };

        return {
            model,
            app,
            zoomIn: () => setZoom(zoom * 1.25),
            zoomOut: () => setZoom(zoom / 1.25),
            resetZoom: () => { zoom = 1; panX = 0; panY = 0; layout(); },
            destroy() {
                try { app.destroy(true, { children: true }); } catch (e) { }
            },
        };
    }

    window.mascot = { mount: mountMascot, supportsWebGL };
})();
