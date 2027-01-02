/* 页面切换过渡：以底部导航的顺序决定方向
   退场：内容模糊 + 淡出 + 向切换方向滑走，结束后再跳转
   入场：新页面从这里反向滑入 */
(function () {
    var root = document.documentElement;
    var ORDER = ['index.html', 'materials.html', 'lost.html', 'search.html'];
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

    /* ---------- 外观 / 主题：尽早套用，避免闪烁 ----------
       主题带有序 tag 列表（主主题在前，回退项在后），页面用 data-theme-tags 声明接受的 tag。
       解析时按主题 tag 顺序检查，取第一个页面接受且环境支持的 tag；都不接受就回退 default。
       存储统一到 zdyz.appearance，读取时自动迁移旧的 theme / zdyz.fx / zdyz.fx.mode。 */
    (function () {
        var STYLE_KEY = 'zdyz.appearance';
        var STYLES = ['default', 'ink', 'snow', 'fireworks', 'sky'];
        var THEME_TAGS = {
            default: ['default'],
            ink: ['ink', 'default'],
            snow: ['snow', 'default'],
            fireworks: ['fireworks', 'default'],
            sky: ['sky', 'default']
        };
        var FX_TAGS = { snow: 1, fireworks: 1, sky: 1 };

        var rawTags = root.getAttribute('data-theme-tags') || 'default';
        var pageTags = rawTags.trim().split(/\s+/).filter(Boolean);
        if (pageTags.indexOf('default') < 0) pageTags.push('default');

        var webgl2 = null;
        function hasWebGL2() {
            if (webgl2 !== null) return webgl2;
            try {
                var c = document.createElement('canvas');
                webgl2 = !!(window.WebGL2RenderingContext && (c.getContext('webgl2') || c.getContext('experimental-webgl2')));
            } catch (e) { webgl2 = false; }
            return webgl2;
        }

        /* 天空主题的亮暗：按曾都一中的日出日落算（与 sky.js 同一套公式），不跟系统。
           首屏先写 data-sky-day，避免白天先闪一下深色；手动调过时间就按存的时间算。 */
        function skyDayNow() {
            var time = null;
            try {
                var s = JSON.parse(localStorage.getItem('zdyz.sky') || 'null');
                if (s) {
                    var manual = s.auto === false ||
                        (s.auto === undefined && s.autoTime === false && s.autoWeather === false);
                    if (manual && typeof s.time === 'number' && isFinite(s.time)) {
                        time = ((s.time % 1440) + 1440) % 1440;
                    }
                }
            } catch (e) { }
            var d = new Date();
            if (time === null) time = d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
            var lat = 31.7195 * Math.PI / 180, lon = 113.3443;
            var start = new Date(d.getFullYear(), 0, 0);
            var doy = Math.floor((d - start) / 864e5);
            var g = 2 * Math.PI / 365 * (doy - 1 + .5);
            var eq = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) -
                .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g));
            var decl = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) -
                .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) -
                .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g);
            var tz = -d.getTimezoneOffset();
            var noon = 720 - 4 * lon - eq + tz;
            var cosH = Math.cos(90.833 * Math.PI / 180) / (Math.cos(lat) * Math.cos(decl)) -
                Math.tan(lat) * Math.tan(decl);
            if (cosH <= -1) return true;
            if (cosH >= 1) return false;
            var H = Math.acos(cosH) * 180 / Math.PI;
            return time >= (noon - 4 * H) && time < (noon + 4 * H);
        }

        function readJsonStyle() {
            try {
                var raw = localStorage.getItem(STYLE_KEY);
                if (!raw) return null;
                var o = JSON.parse(raw);
                var st = typeof o === 'string' ? o : (o && o.style);
                return STYLES.indexOf(st) >= 0 ? st : null;
            } catch (e) { return null; }
        }

        function mirrorLegacy(style) {
            try {
                localStorage.setItem('theme', style === 'ink' ? 'ink' : 'default');
                localStorage.setItem('zdyz.fx', FX_TAGS[style] ? 'on' : 'off');
                if (FX_TAGS[style]) localStorage.setItem('zdyz.fx.mode', style);
            } catch (e) { }
        }

        /* 旧键迁移：theme + zdyz.fx + zdyz.fx.mode → zdyz.appearance；
           没有旧键返回 null（未选择，走季节默认，不写存储） */
        function migrateLegacy() {
            try {
                var th = localStorage.getItem('theme');
                var fx = localStorage.getItem('zdyz.fx');
                var mode = localStorage.getItem('zdyz.fx.mode');
                if (th === null && fx === null && mode === null) return null;
                var style;
                if (fx === 'on') style = (mode === 'fireworks' || mode === 'sky') ? mode : 'snow';
                else if (th === 'ink') style = 'ink';
                else style = 'default';
                writeStyle(style, true);
                return style;
            } catch (e) { return null; }
        }

        function storedStyle() {
            return readJsonStyle() || migrateLegacy();
        }

        function writeStyle(style, quiet) {
            if (STYLES.indexOf(style) < 0) style = 'default';
            try { localStorage.setItem(STYLE_KEY, JSON.stringify({ style: style })); } catch (e) { }
            mirrorLegacy(style);
            if (!quiet) queryOverride = null;
        }

        function seasonalStyle() {
            try {
                var day = '';
                try {
                    day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(new Date());
                } catch (e) {
                    day = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
                }
                if (/-12-31$/.test(day) || /-01-01$/.test(day)) return 'fireworks';
            } catch (e) { }
            return 'default';
        }

        /* 调试参数：?theme=ink|default、?fx=snow|fireworks|sky|1|0、?fxmode=… */
        function queryStyle() {
            var out = null;
            try {
                var sp = new URLSearchParams(location.search);
                var q = sp.get('theme');
                if (q === 'ink' || q === 'default') out = q;
                var fq = sp.get('fx'), fq2 = sp.get('fxmode');
                if (fq === '1' || fq === 'on') {
                    var cur = out || storedStyle();
                    out = FX_TAGS[cur] ? cur : 'snow';
                } else if (fq === '0' || fq === 'off') {
                    var cur2 = out || storedStyle();
                    out = cur2 === 'ink' ? 'ink' : 'default';
                } else if (fq === 'snow' || fq === 'fireworks' || fq === 'sky') out = fq;
                if (fq2 === 'snow' || fq2 === 'fireworks' || fq2 === 'sky') out = fq2;
            } catch (e) { }
            return out;
        }
        var queryOverride = queryStyle();

        function selectedStyle() {
            if (queryOverride) return queryOverride;
            return storedStyle() || seasonalStyle();
        }

        function tagRuntimeOk(tag) {
            if (FX_TAGS[tag] && reduce) return false;
            if (tag === 'sky' && !hasWebGL2()) return false;
            return true;
        }

        function fallbackReason(primary) {
            if (pageTags.indexOf(primary) >= 0) {
                if (primary === 'sky' && !hasWebGL2()) return '当前环境不支持 WebGL2';
                if (FX_TAGS[primary] && reduce) return '系统开启了「减少动态效果」';
            }
            return '当前页不支持该主题';
        }

        function resolveStyle(style) {
            var tags = THEME_TAGS[style] || THEME_TAGS.default;
            var primary = tags[0];
            for (var i = 0; i < tags.length; i++) {
                var t = tags[i];
                if (pageTags.indexOf(t) >= 0 && tagRuntimeOk(t)) {
                    return {
                        style: style, selected: style, tag: t, resolved: t, effective: t,
                        ok: i === 0, fallback: t !== style,
                        reason: i === 0 ? '' : fallbackReason(primary)
                    };
                }
            }
            return {
                style: style, selected: style, tag: 'default', resolved: 'default', effective: 'default',
                ok: false, fallback: style !== 'default', reason: fallbackReason(primary)
            };
        }

        function applyAppearance() {
            var style = selectedStyle();
            var res = resolveStyle(style);
            root.setAttribute('data-appearance', style);
            if (res.tag === 'ink') root.setAttribute('data-theme', 'ink');
            else root.removeAttribute('data-theme');
            if (FX_TAGS[res.tag]) {
                root.setAttribute('data-fx', 'on');
                if (res.tag === 'snow') root.removeAttribute('data-fx-mode');
                else root.setAttribute('data-fx-mode', res.tag);
            } else {
                root.removeAttribute('data-fx');
                root.removeAttribute('data-fx-mode');
            }
            /* 天空主题的亮暗永远按自己的日出日落算，即使页面回退成 default 也不跟系统 */
            var skyNight = false;
            if (style === 'sky') {
                var isDay = skyDayNow();
                skyNight = !isDay;
                if (res.tag !== 'sky' || root.getAttribute('data-sky-day') !== (isDay ? '1' : '0')) {
                    root.setAttribute('data-sky-day', isDay ? '1' : '0');
                }
            } else {
                root.removeAttribute('data-sky-day');
            }
            /* 烟花固定夜间暗色；天空在夜间也强制暗色。回退到 default 同样保持，不随系统 */
            if (style === 'fireworks' || skyNight) root.setAttribute('data-dark', '1');
            else root.removeAttribute('data-dark');
            root.setAttribute('data-resolved-theme', res.tag);
            return res;
        }

        function readFx() {
            var res = resolveStyle(selectedStyle());
            var on = !!FX_TAGS[res.tag];
            return { on: on, mode: on ? res.tag : 'snow' };
        }

        function applyAll() {
            var res = applyAppearance();
            window.zdyzFxNow = readFx();
            return res;
        }

        window.zdyzFxRead = readFx;
        var lastRes = applyAll();

        /* 回退到普通页面的天空主题没有 sky.js 推时间，自己每分钟重算一次昼夜 */
        try {
            if (selectedStyle() === 'sky' && !root.hasAttribute('data-fx')) {
                setInterval(function () { applyAll(); }, 60000);
            }
        } catch (e) { }

        window.zdyzAppearance = {
            STYLE_KEY: STYLE_KEY,
            STYLES: STYLES.slice(),
            THEME_TAGS: THEME_TAGS,
            pageTags: pageTags.slice(),
            stored: storedStyle,
            current: function () {
                var style = selectedStyle();
                var res = resolveStyle(style);
                res.selected = style;
                res.effective = res.tag;
                res.mode = FX_TAGS[res.tag] ? res.tag : null;
                return res;
            },
            resolve: resolveStyle,
            setStyle: function (style) {
                writeStyle(style);
                lastRes = applyAll();
                return lastRes;
            },
            refresh: function () {
                lastRes = applyAll();
                return lastRes;
            }
        };

        /* ---------- 主题色 ----------
           默认主题 / 雪景下可换，纸感由 CSS 忽略；不存在这里也能用 ?accent= 预览 */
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
