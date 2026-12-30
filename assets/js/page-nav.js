/* 页面切换过渡：以底部导航的顺序决定方向
   退场：内容模糊 + 淡出 + 向切换方向滑走，结束后再跳转
   入场：新页面从这里反向滑入 */
(function () {
    var root = document.documentElement;
    var ORDER = ['index.html', 'timetable.html', 'materials.html', 'lost.html', 'search.html'];
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- 强制桌面版 ----------
       把 viewport 钉成 1280，浏览器就会按桌面布局渲染再缩放，
       媒体查询自然命中大屏那套规则。关掉时恢复原来的 viewport。 */
    var FORCE_KEY = 'zdyz.forceDesktop';
    var viewportMeta = document.querySelector('meta[name="viewport"]');
    var originalViewport = viewportMeta ? viewportMeta.getAttribute('content') : '';

    function applyForceDesktop(on) {
        root.classList.toggle('force-desktop', !!on);
        if (!viewportMeta) return;
        if (on) viewportMeta.setAttribute('content', 'width=1280');
        else viewportMeta.setAttribute('content', originalViewport);
    }

    var forced = false;
    try { forced = localStorage.getItem(FORCE_KEY) === '1'; } catch (e) { }
    applyForceDesktop(forced);

    window.zdyzLayout = {
        get forced() { return forced; },
        set: function (on) {
            forced = !!on;
            try { localStorage.setItem(FORCE_KEY, forced ? '1' : '0'); } catch (e) { }
            applyForceDesktop(forced);
        }
    };

    /* 手机开「桌面模式」时视口会被撑宽，但物理屏还是窄的。
       标记一下，让 CSS 退回手机式的窄栏排版。
       注意：用户主动开了强制桌面版时不做这个兜底。 */
    (function () {
        try {
            if (forced) return;
            var physical = Math.min(screen.width || 9999, screen.height || 9999);
            if (physical < 600 && window.matchMedia('(min-width: 900px)').matches) {
                root.classList.add('phone-shell');
            }
        } catch (e) { }
    })();

    /* ---------- 主题：尽早套用，避免闪烁 ---------- */
    (function () {
        try {
            var t = localStorage.getItem('theme');
            try {
                var q = new URLSearchParams(location.search).get('theme');
                if (q === 'ink' || q === 'default') t = q;      // 方便调试/分享
            } catch (e) { }
            if (t === 'ink') root.setAttribute('data-theme', 'ink');
            else if (t && t !== 'default') localStorage.removeItem('theme');
        } catch (e) { }

        /* 主题色：默认主题 / 雪景下可换，纸感由 CSS 忽略；不存就在这里也能用 ?accent= 预览 */
        var ACCENTS = ['blue', 'cyan', 'green', 'orange', 'purple', 'pink'];
        var accent = 'blue';
        try { accent = localStorage.getItem('zdyz.accent') || 'blue'; } catch (e) { }
        try {
            var aq = new URLSearchParams(location.search).get('accent');
            if (aq && ACCENTS.indexOf(aq) >= 0) accent = aq;
        } catch (e) { }
        if (ACCENTS.indexOf(accent) < 0) accent = 'blue';
        root.setAttribute('data-accent', accent);

        /* 季节特效（雪景 / 烟花）：首屏就写好 html 属性，避免毛玻璃闪一下。
           zdyz.fx = on/off；zdyz.fx.mode = snow/fireworks/sky（没写按 snow）。
           没选过时，12-31 和 1-1（东八区）默认开启烟花；只在引入 fx.css 的页面生效（禁用页保持原样）。 */
        function readFx() {
            var on = false, mode = 'snow', set = false;
            try {
                var v = localStorage.getItem('zdyz.fx');
                if (v === 'on') { on = true; set = true; }
                else if (v === 'off') { on = false; set = true; }
                var m = localStorage.getItem('zdyz.fx.mode');
                if (m === 'fireworks' || m === 'snow' || m === 'sky') mode = m;
            } catch (e) { }
            var fq = null, fq2 = null;
            try {
                var sp = new URLSearchParams(location.search);
                fq = sp.get('fx'); fq2 = sp.get('fxmode');
            } catch (e) { }
            if (fq === '1' || fq === 'on') { on = true; set = true; }
            else if (fq === '0' || fq === 'off') { on = false; set = true; }
            else if (fq === 'snow' || fq === 'fireworks' || fq === 'sky') { on = true; set = true; mode = fq; }
            if (fq2 === 'snow' || fq2 === 'fireworks' || fq2 === 'sky') { mode = fq2; if (!set) { on = true; set = true; } }
            if (!set) {
                var th = 'default';
                try { th = localStorage.getItem('theme') || 'default'; } catch (e) { }
                if (th !== 'ink') {
                    var day = '';
                    try {
                        day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(new Date());
                    } catch (e) {
                        day = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
                    }
                    if (/-12-31$/.test(day) || /-01-01$/.test(day)) { on = true; mode = 'fireworks'; }
                }
            }
            return { on: on, mode: mode };
        }
        window.zdyzFxRead = readFx;
        var fcfg = readFx();
        window.zdyzFxNow = fcfg;
        try {
            if (fcfg.on && !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
                document.querySelector('link[href*="fx.css"]')) {
                root.setAttribute('data-fx', 'on');
                if (fcfg.mode === 'fireworks' || fcfg.mode === 'sky') root.setAttribute('data-fx-mode', fcfg.mode);
            }
        } catch (e) { }
    })();

    function currentFile() {
        var f = location.pathname.split('/').pop();
        return f || 'index.html';
    }

    /* 浏览器往返缓存（bfcache）：退场时 html 上留着 .page-exit，.wrap 动画以 opacity:0 收尾。
       如果直接从历史返回，页面从缓存恢复但脚本不会重跑，会一直停在全透明的空白状态。
       离开前清掉过渡类，恢复时再兜底清一次。 */
    function clearPageTransition() {
        root.classList.remove('page-exit', 'page-enter');
        root.style.removeProperty('--dir');
    }
    window.addEventListener('pagehide', clearPageTransition);
    window.addEventListener('pageshow', function (e) {
        if (e.persisted) clearPageTransition();
    });

    /* ---------- 入场 ---------- */
    try {
        var dir = sessionStorage.getItem('navDir');
        if (dir && !reduce) {
            root.style.setProperty('--dir', dir);
            root.classList.add('page-enter');
            sessionStorage.removeItem('navDir');
            window.addEventListener('animationend', function (e) {
                if (e.target === document.querySelector('.wrap')) {
                    root.classList.remove('page-enter');
                    root.style.removeProperty('--dir');
                }
            });
            // 兜底，防止动画事件丢失
            setTimeout(function () {
                root.classList.remove('page-enter');
                root.style.removeProperty('--dir');
            }, 600);
        }
    } catch (e) { /* 隐私模式下 storage 可能不可用，直接不播 */ }

    /* ---------- 退场 ---------- */
    function leave(href) {
        var from = ORDER.indexOf(currentFile());
        var to = ORDER.indexOf(href.split('?')[0].split('/').pop());
        var dir = (to >= from) ? 1 : -1;

        try { sessionStorage.setItem('navDir', dir); } catch (e) {}

        var wrap = document.querySelector('.wrap');
        if (reduce || !wrap) { location.href = href; return; }

        root.style.setProperty('--dir', dir);
        root.classList.add('page-exit');

        var done = false;
        function go() {
            if (done) return;
            done = true;
            location.href = href;
        }
        wrap.addEventListener('animationend', go, { once: true });
        setTimeout(go, 420);
    }

    document.addEventListener('DOMContentLoaded', function () {
        document.querySelectorAll('a[href]').forEach(function (a) {
            var href = a.getAttribute('href');
            if (!href) return;
            if (a.target && a.target !== '_self') return;
            if (!/\.html(\?|$)/.test(href)) return;            // 只拦站内页面
            if (/^(https?:|mailto:|\/\/)/.test(href)) return;

            a.addEventListener('click', function (e) {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                var file = href.split('?')[0].split('#')[0].split('/').pop();
                if (file === currentFile()) { e.preventDefault(); return; }
                e.preventDefault();
                leave(href);
            });
        });
    });
})();
