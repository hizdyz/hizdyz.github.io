/* 雪景自动挂载：页面只引 fx.css + 本文件，就自动把背景、雪层、山脊生成装上。
   特殊页面（海报/演示/月份/诗歌等）不引这个文件。 */
(function () {
    'use strict';

    var params = new URLSearchParams(location.search);
    /* 以 page-nav.js 算好的状态为准（含 zdyz.fx.mode 和 12-31、1-1 默认烟花）；没加载时退回旧规则 */
    var fcfg = window.zdyzFxNow || (window.zdyzFxRead && window.zdyzFxRead()) || null;
    function enabled() {
        if (document.documentElement.hasAttribute('data-fxlab')) return true;
        if (fcfg) return fcfg.on;
        if (params.get('fx') === '1') return true;
        if (params.get('fx') === '0') return false;
        try { return localStorage.getItem('zdyz.fx') === 'on'; } catch (e) { return false; }
    }

    if (!enabled()) return;

    /* 烟花 / 天空模式：不注入雪景 SVG，直接加载对应背景脚本（禁用页不引本文件，自然一起禁用） */
    if (fcfg && (fcfg.mode === 'fireworks' || fcfg.mode === 'sky')) {
        var fw = document.createElement('script');
        fw.src = fcfg.mode === 'sky' ? '/assets/js/sky.js?v=20261229e' : '/assets/js/fireworks.js?v=20261228b';
        document.body.appendChild(fw);
        return;
    }

    if (document.querySelector('.fx')) return;          // 首页自带，别重复

    var TP = "<div class=\"fx\" aria-hidden=\"true\">\n        <div class=\"fx-bg\">\n            <svg viewBox=\"0 0 1440 900\" preserveAspectRatio=\"xMidYMax slice\" shape-rendering=\"geometricPrecision\">\n                <defs>\n                    <linearGradient id=\"fxSky\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\">\n                        <stop offset=\"0\" class=\"fx-sky-1\"/>\n                        <stop offset=\"55%\" class=\"fx-sky-2\"/>\n                        <stop offset=\"100%\" class=\"fx-sky-3\"/>\n                    </linearGradient>\n    \n                    <radialGradient id=\"fxMoonGlow\">\n                        <stop offset=\"0\" class=\"fx-glow-1\"/>\n                        <stop offset=\"60%\" class=\"fx-glow-2\"/>\n                        <stop offset=\"100%\" class=\"fx-glow-3\"/>\n                    </radialGradient>\n    \n                    <linearGradient id=\"fxMist\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\">\n                        <stop offset=\"0\"   class=\"fx-mist-0\"/>\n                        <stop offset=\"42%\" class=\"fx-mist-1\"/>\n                        <stop offset=\"100%\" class=\"fx-mist-2\"/>\n                    </linearGradient>\n    \n                    <radialGradient id=\"fxLampGrad\">\n                        <stop offset=\"0\" class=\"fx-lamp-1\"/>\n                        <stop offset=\"55%\" class=\"fx-lamp-2\"/>\n                        <stop offset=\"100%\" class=\"fx-lamp-3\"/>\n                    </radialGradient>\n    \n                    <linearGradient id=\"fxWater\" gradientUnits=\"userSpaceOnUse\" x1=\"0\" y1=\"786\" x2=\"0\" y2=\"900\">\n                        <stop offset=\"0\" class=\"fx-water-1\"/>\n                        <stop offset=\"100%\" class=\"fx-water-2\"/>\n                    </linearGradient>\n    \n                    <!-- 窗光：先模糊再叠回原图形，形成柔和的辉光 -->\n                    <filter id=\"fxLamp\" x=\"-120%\" y=\"-120%\" width=\"340%\" height=\"340%\">\n                        <feGaussianBlur stdDeviation=\"6\" result=\"b\"/>\n                        <feMerge>\n                            <feMergeNode in=\"b\"/>\n                            <feMergeNode in=\"SourceGraphic\"/>\n                        </feMerge>\n                    </filter>\n                </defs>\n    \n                <!-- 垫底：任何视差露边都落在这一层，不会露出天空色 -->\n                <rect class=\"fx-base\" x=\"0\" y=\"-500\" width=\"1440\" height=\"1500\"/>\n    \n                <rect x=\"0\" y=\"0\" width=\"1440\" height=\"900\" fill=\"url(#fxSky)\"/>\n    \n                <!-- 月亮与光晕 -->\n                <g data-fx-depth=\"0.02\">\n                    <circle cx=\"868\" cy=\"168\" r=\"120\" fill=\"url(#fxMoonGlow)\"/>\n                    <circle cx=\"868\" cy=\"168\" r=\"22\" class=\"fx-moon\"/>\n                </g>\n    \n                <!-- 山脊由脚本生成（种子随机，见文件末尾） -->\n                <g id=\"fxRidgesA\"></g>\n    \n                <rect x=\"0\" y=\"520\" width=\"1440\" height=\"190\" fill=\"url(#fxMist)\" data-fx-depth=\"0.05\"/>\n    \n                <g id=\"fxRidgesB\"></g>\n    \n                <!-- 水 -->\n                <g data-fx-depth=\"0.16\">\n                    <path class=\"fx-water\" d=\"M0 786\n                        C 220 766, 400 800, 620 790\n                        C 860 780, 1080 804, 1300 792\n                        C 1350 789, 1400 786, 1440 784\n                        L1440 2400 L0 2400 Z\"/>\n                    <path class=\"fx-water-line\" d=\"M120 808 C 320 796, 520 818, 700 810 C 900 801, 1120 820, 1320 810\"/>\n                    <path class=\"fx-water-line thin\" d=\"M240 828 C 420 820, 600 836, 780 830 C 980 824, 1160 838, 1340 830\"/>\n                </g>\n    \n                <!-- 岸边树影 -->\n                <g data-fx-depth=\"0.16\" class=\"fx-trees\" transform=\"translate(0,-6) scale(1.15)\">\n                    <path d=\"M0 792 l10 -26 10 26 z M22 796 l9 -22 9 22 z M40 790 l8 -20 8 20 z\n                             M56 798 l9 -24 9 24 z M74 792 l8 -18 8 18 z M90 798 l9 -22 9 22 z\n                             M186 800 l8 -20 8 20 z M202 794 l9 -24 9 24 z M220 800 l7 -18 7 18 z\"/>\n                </g>\n    \n                <!-- 谷底人家：屋子暗，窗子亮，水里有倒影 -->\n                <g data-fx-depth=\"0.16\" class=\"fx-village\">\n                    <!-- 1 -->\n                    <g transform=\"translate(520,742)\">\n                        <circle class=\"fx-lampglow\" fill=\"url(#fxLampGrad)\" cx=\"14\" cy=\"12\" r=\"26\"/>\n                        <path class=\"fx-house\" d=\"M0 20 L0 6 L14 0 L28 6 L28 20 Z\"/>\n                        <rect class=\"fx-chimney\" x=\"20\" y=\"-4\" width=\"4\" height=\"8\"/>\n                        <rect class=\"fx-window\" x=\"5\" y=\"9\" width=\"6\" height=\"6\" rx=\"1\"/>\n                        <rect class=\"fx-window\" x=\"17\" y=\"9\" width=\"6\" height=\"6\" rx=\"1\"/>\n                        <rect class=\"fx-reflect\" x=\"5\" y=\"50\" width=\"6\" height=\"18\" rx=\"1\"/>\n                        <rect class=\"fx-reflect\" x=\"17\" y=\"50\" width=\"6\" height=\"13\" rx=\"1\"/>\n                    </g>\n    \n                    <!-- 2 -->\n                    <g transform=\"translate(600,752) scale(0.85)\">\n                        <circle class=\"fx-lampglow\" fill=\"url(#fxLampGrad)\" cx=\"9\" cy=\"12\" r=\"18\"/>\n                        <path class=\"fx-house\" d=\"M0 20 L0 6 L14 0 L28 6 L28 20 Z\"/>\n                        <rect class=\"fx-window\" x=\"6\" y=\"9\" width=\"6\" height=\"6\" rx=\"1\"/>\n                        <rect class=\"fx-reflect\" x=\"6\" y=\"48\" width=\"6\" height=\"12\" rx=\"1\"/>\n                    </g>\n    \n                    <!-- 3：大一点的屋子 -->\n                    <g transform=\"translate(690,736) scale(1.25)\">\n                        <circle class=\"fx-lampglow\" fill=\"url(#fxLampGrad)\" cx=\"14\" cy=\"12\" r=\"34\"/>\n                        <path class=\"fx-house\" d=\"M0 20 L0 6 L14 0 L28 6 L28 20 Z\"/>\n                        <rect class=\"fx-chimney\" x=\"6\" y=\"-5\" width=\"4\" height=\"9\"/>\n                        <circle class=\"fx-smoke\" cx=\"8\" cy=\"-8\" r=\"2.4\"/>\n                        <circle class=\"fx-smoke late\" cx=\"8\" cy=\"-8\" r=\"2\"/>\n                        <rect class=\"fx-window\" x=\"4\" y=\"9\" width=\"6\" height=\"6\" rx=\"1\"/>\n                        <rect class=\"fx-window\" x=\"18\" y=\"9\" width=\"6\" height=\"6\" rx=\"1\"/>\n                        <rect class=\"fx-reflect\" x=\"4\" y=\"46\" width=\"6\" height=\"20\" rx=\"1\"/>\n                        <rect class=\"fx-reflect\" x=\"18\" y=\"46\" width=\"6\" height=\"14\" rx=\"1\"/>\n                    </g>\n    \n                    <!-- 4 -->\n                    <g transform=\"translate(790,750) scale(0.75)\">\n                        <circle class=\"fx-lampglow\" fill=\"url(#fxLampGrad)\" cx=\"10\" cy=\"12\" r=\"16\"/>\n                        <path class=\"fx-house\" d=\"M0 20 L0 6 L14 0 L28 6 L28 20 Z\"/>\n                        <rect class=\"fx-window\" x=\"8\" y=\"9\" width=\"6\" height=\"6\" rx=\"1\"/>\n                        <rect class=\"fx-reflect\" x=\"8\" y=\"56\" width=\"6\" height=\"10\" rx=\"1\"/>\n                    </g>\n    \n                    <!-- 5 -->\n                    <g transform=\"translate(862,744) scale(0.95)\">\n                        <circle class=\"fx-lampglow\" fill=\"url(#fxLampGrad)\" cx=\"14\" cy=\"12\" r=\"22\"/>\n                        <path class=\"fx-house\" d=\"M0 20 L0 6 L14 0 L28 6 L28 20 Z\"/>\n                        <rect class=\"fx-window\" x=\"5\" y=\"9\" width=\"6\" height=\"6\" rx=\"1\"/>\n                        <rect class=\"fx-window\" x=\"17\" y=\"9\" width=\"6\" height=\"6\" rx=\"1\"/>\n                        <rect class=\"fx-reflect\" x=\"5\" y=\"52\" width=\"6\" height=\"14\" rx=\"1\"/>\n                        <rect class=\"fx-reflect\" x=\"17\" y=\"52\" width=\"6\" height=\"11\" rx=\"1\"/>\n                    </g>\n                </g>\n    \n                <!-- 地平线雾 -->\n                <rect x=\"0\" y=\"690\" width=\"1440\" height=\"210\" fill=\"url(#fxMist)\" opacity=\".5\"/>\n            </svg>\n        </div>\n    </div>";

    var holder = document.createElement('div');
    holder.innerHTML = TP;
    var fx = holder.firstElementChild;
    document.body.insertBefore(fx, document.body.firstChild);

    var back = document.createElement('canvas');
    back.className = 'fx-snow fx-snow-back';
    back.setAttribute('aria-hidden', 'true');
    fx.parentNode.insertBefore(back, fx.nextSibling);

    var front = document.createElement('canvas');
    front.className = 'fx-snow fx-snow-front';
    front.setAttribute('aria-hidden', 'true');
    document.body.appendChild(front);

    /* 山脊生成（和首页同一套参数） */
    (function () {
        var seed = 1;
        function rnd() { seed = seed * 16807 % 2147483647; return seed / 2147483647; }
        function smooth(p) {
            var d = 'M' + p[0];
            for (var i = 0; i < p.length - 1; i++) {
                var a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
                d += 'C' + (b[0] + (c[0] - a[0]) / 6).toFixed(1) + ' ' + (b[1] + (c[1] - a[1]) / 6).toFixed(1) + ' ' +
                    (c[0] - (e[0] - b[0]) / 6).toFixed(1) + ' ' + (c[1] - (e[1] - b[1]) / 6).toFixed(1) + ' ' + c[0] + ' ' + c[1];
            }
            return d;
        }
        function ridge(n, y, amp, s) {
            seed = s;
            var p = [];
            for (var i = 0; i <= n; i++) {
                var x = Math.round(-60 + i * 1560 / n);
                var py = y - amp * (0.55 * Math.sin(i * 1.35 + s) + 0.45 * rnd());
                p.push([x, Math.round(py)]);
            }
            return smooth(p) + 'V1500H-60Z';
        }
        function fill(id, list) {
            var box = fx.querySelector('#' + id);
            if (!box) return;
            box.innerHTML = list.map(function (l) {
                return '<g data-fx-depth="' + l.d + '"><path class="' + l.c + '" d="' + ridge(l.n, l.y, l.amp, l.s) + '"/></g>';
            }).join('');
        }
        fill('fxRidgesA', [
            { n: 6, y: 470, amp: 62, s: 3, c: 'fx-ridge-0', d: '0.04' },
            { n: 7, y: 548, amp: 58, s: 7, c: 'fx-ridge-1', d: '0.07' }
        ]);
        fill('fxRidgesB', [
            { n: 7, y: 640, amp: 54, s: 13, c: 'fx-ridge-2', d: '0.11' },
            { n: 6, y: 736, amp: 46, s: 21, c: 'fx-ridge-3', d: '0.16' }
        ]);
    })();

    /* 再加载雪层逻辑 */
    var s = document.createElement('script');
    s.src = '/assets/js/fx.js?v=20261229a';
    document.body.appendChild(s);
})();
