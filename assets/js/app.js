/* 四个底栏页的单页外壳（app shell）
   - 背景层 / 顶栏 / 底栏常驻，切底栏不刷新文档、不重建雪景 / 天空 / 烟花
   - 四个视图懒加载（/views/*.html），首次进来挂载并执行内联脚本，之后保活：
     失活时把 `.view` 节点摘出文档，保留 DOM / 事件 / 数据；只在激活时保留一个视图在文档里，
     这样各页相同的 id（如 count）不会互相抢，页面样式也只挂当前视图这一份
   - URL 沿用 /index.html、/pages/materials.html 等原地址，History API + popstate 接管前进后退 */
(function () {
    'use strict';

    var ROUTES = {
        index: {
            path: '/index.html',
            src: '/views/home.html?v=20270101a',
            title: 'ZDYZ Unofficial',
            desc: '曾都区第一高级中学（曾都一中）非官方网站，由学生维护。'
        },
        materials: {
            path: '/pages/materials.html',
            src: '/views/materials.html?v=20261231c',
            title: '资料 · ZDYZ Unofficial',
            desc: '曾都一中非官方资料整理：真题、讲义、笔记。'
        },
        lost: {
            path: '/pages/lost.html',
            src: '/views/lost.html?v=20261231b',
            title: '失物招领 · ZDYZ Unofficial',
            desc: '曾都一中非官方失物招领。'
        },
        search: {
            path: '/pages/search.html',
            src: '/views/search.html?v=20261231b',
            title: '搜索 · ZDYZ Unofficial',
            desc: '曾都一中非官方搜索：通知、资料、失物。'
        }
    };
    var ORDER = ['index', 'materials', 'lost', 'search'];

    var root = document.getElementById('viewRoot');
    if (!root) return;
    var tabbar = document.querySelector('.tabbar');
    var metaDesc = document.querySelector('meta[name="description"]');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var styleEl = document.createElement('style');
    styleEl.id = 'view-style';
    document.head.appendChild(styleEl);

    var cache = {};
    var pending = {};
    var current = null;
    var currentEntry = null;

    function pathToId(path) {
        if (!path) return 'index';
        var p = String(path).replace(/\/+$/, '') || '/';
        if (p === '/' || p === '/index.html') return 'index';
        if (p === '/pages/materials.html') return 'materials';
        if (p === '/pages/lost.html') return 'lost';
        if (p === '/pages/search.html') return 'search';
        return null;
    }

    function setActiveTab(id) {
        if (!tabbar) return;
        Array.prototype.forEach.call(tabbar.querySelectorAll('a[href]'), function (a) {
            var href = a.getAttribute('href');
            var target = null;
            try { target = pathToId(new URL(href, location.href).pathname); } catch (e) { }
            var on = target === id;
            a.classList.toggle('active', on);
            if (on) a.setAttribute('aria-current', 'page');
            else a.removeAttribute('aria-current');
        });
    }

    function applyMeta(id) {
        var r = ROUTES[id];
        if (!r) return;
        if (r.title) document.title = r.title;
        if (r.desc && metaDesc) metaDesc.setAttribute('content', r.desc);
    }

    function applySearchQuery() {
        if (current !== 'search') return;
        var input = document.getElementById('q');
        if (!input) return;
        var q = new URLSearchParams(location.search).get('q');
        var val = q == null ? '' : q;
        if (input.value === val) return;
        input.value = val;
        try { input.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) { }
    }

    function parseView(id, html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var el = document.createElement('div');
        el.className = 'view';
        el.setAttribute('data-view', id);

        var css = '';
        Array.prototype.forEach.call(doc.querySelectorAll('style'), function (st) {
            css += st.textContent + '\n';
            st.remove();
        });

        var scripts = [];
        Array.prototype.forEach.call(doc.body.childNodes, function (node) {
            if (node.nodeType === 1 && node.tagName === 'SCRIPT') {
                if (!node.getAttribute('src')) scripts.push(node.textContent);
                return;
            }
            if (node.nodeType === 1 && node.tagName === 'STYLE') return;
            el.appendChild(document.importNode(node, true));
        });

        return { id: id, el: el, css: css, scripts: scripts, mounted: false, scroll: 0 };
    }

    function loadView(id) {
        if (cache[id]) return Promise.resolve(cache[id]);
        if (pending[id]) return pending[id];
        pending[id] = fetch(ROUTES[id].src, { cache: 'default' })
            .then(function (r) {
                if (!r.ok) throw new Error('HTTP ' + r.status);
                return r.text();
            })
            .then(function (html) {
                var entry = parseView(id, html);
                cache[id] = entry;
                delete pending[id];
                return entry;
            }, function (err) {
                delete pending[id];
                throw err;
            });
        return pending[id];
    }

    function runScripts(entry) {
        entry.scripts.forEach(function (code) {
            var s = document.createElement('script');
            s.textContent = code;
            entry.el.appendChild(s);
        });
    }

    function show(id, initial) {
        if (current === id) return;
        var prev = current;
        if (currentEntry && currentEntry.el.parentNode) {
            currentEntry.scroll = window.scrollY || window.pageYOffset || 0;
            currentEntry.el.remove();
        }
        var entry = cache[id];
        if (!entry) return;

        current = id;
        currentEntry = entry;

        document.body.setAttribute('data-page', id);
        /* 切视图时按当前页能力重算一次主题（主题 tag 解析器在 page-nav.js） */
        if (window.zdyzAppearance && window.zdyzAppearance.refresh) window.zdyzAppearance.refresh();
        document.body.style.overflow = '';
        applyMeta(id);
        setActiveTab(id);
        styleEl.textContent = entry.css;

        root.appendChild(entry.el);
        if (!entry.mounted) {
            entry.mounted = true;
            runScripts(entry);
            if (window.UI && typeof window.UI.init === 'function') {
                try { window.UI.init(entry.el); } catch (e) { }
            }
        }

        var dir = 1;
        if (prev && prev !== id) {
            var a = ORDER.indexOf(prev), b = ORDER.indexOf(id);
            if (a >= 0 && b >= 0 && b < a) dir = -1;
        }
        entry.el.style.setProperty('--dir', String(dir));
        if (!initial && !reduce) {
            entry.el.classList.remove('is-enter');
            void entry.el.offsetWidth;
            entry.el.classList.add('is-enter');
        } else {
            entry.el.classList.remove('is-enter');
        }

        window.scrollTo(0, initial ? 0 : (entry.scroll || 0));
        if (id === 'search') applySearchQuery();
    }

    function go(id, url) {
        if (!cache[id]) {
            loadView(id).then(function () {
                history.pushState({ zdyzTab: id }, '', url);
                show(id, false);
            }, function () { });
            return;
        }
        if (current === id) {
            var full = location.pathname + location.search + location.hash;
            if (url && url !== full) history.pushState({ zdyzTab: id }, '', url);
            applySearchQuery();
            if (url && url.indexOf('#') < 0) {
                window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
            }
            return;
        }
        history.pushState({ zdyzTab: id }, '', url);
        show(id, false);
    }

    function resolveHref(a) {
        var raw = a.getAttribute('href');
        if (!raw || raw.charAt(0) === '#') return null;
        if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(raw)) return null;
        var u;
        try { u = new URL(raw, location.href); } catch (e) { return null; }
        if (u.origin !== location.origin) return null;
        var id = pathToId(u.pathname);
        if (!id) return null;
        return { id: id, url: u.pathname + u.search + u.hash, hash: u.hash };
    }

    /* 捕获阶段拦底栏 / 站内指向四个底栏页的链接，先于 page-nav.js 的整页退场动画 */
    document.addEventListener('click', function (e) {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var t = e.target;
        var a = t && t.closest ? t.closest('a[href]') : null;
        if (!a) return;
        if (a.target && a.target !== '_self') return;
        if (a.hasAttribute('download')) return;
        var r = resolveHref(a);
        if (!r) return;
        e.preventDefault();
        e.stopPropagation();
        var full = location.pathname + location.search + location.hash;
        if (r.id === current && r.url === full) {
            if (!r.hash) window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
            return;
        }
        go(r.id, r.url);
    }, true);

    window.addEventListener('popstate', function () {
        var id = pathToId(location.pathname);
        if (!id) return;
        if (!cache[id]) {
            showWhenReady(id);
            return;
        }
        show(id, false);
    });

    function showWhenReady(id, initial) {
        document.body.setAttribute('data-page', id);
        loadView(id).then(function () { show(id, !!initial); }, function () {
            root.innerHTML = '<div class="wrap"><div class="ui-empty">页面加载失败，刷新试试</div></div>';
        });
    }

    /* 清掉多页过渡可能留下的类，避免外壳首屏被隐藏 */
    document.documentElement.classList.remove('page-enter', 'page-exit');
    document.documentElement.style.removeProperty('--dir');

    var startId = pathToId(location.pathname) || 'index';
    showWhenReady(startId, true);
    window.__zdyzSpa = {
        go: function (id) { if (ROUTES[id]) go(id, ROUTES[id].path); },
        get current() { return current; }
    };
})();
