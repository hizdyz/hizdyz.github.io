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
    })();

    function currentFile() {
        var f = location.pathname.split('/').pop();
        return f || 'index.html';
    }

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
                var file = href.split('?')[0];
                if (file === currentFile()) { e.preventDefault(); return; }
                e.preventDefault();
                leave(href);
            });
        });
    });
})();
