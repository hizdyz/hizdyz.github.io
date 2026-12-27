/* 发邮件分步引导
   用法：页面里任何 a[href^="mailto:"] 点击都会自动走这里，
   也可以直接调用 openMailGuide({ subject, body }) */
(function () {
    var MAIL = 'suyulin1596@gmail.com';
    var step = 0;
    var cfg = {};
    var root = null;

    /* 统一风格的线性图标 */
    var I = {
        mail: '<svg class="mg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="m4 7.5 8 5.5 8-5.5"/></svg>',
        search: '<svg class="mg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="6.5"/><path d="m16.2 16.2 4.3 4.3"/></svg>',
        store: '<svg class="mg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1.2 11a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M9 8V6.8a3 3 0 0 1 6 0V8"/></svg>',
        chat: '<svg class="mg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5h16v10H9.5L5.5 19v-3.5H4z"/></svg>',
        user: '<svg class="mg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8.2" r="3.4"/><path d="M5.5 19.2c1.2-3.2 3.6-4.8 6.5-4.8s5.3 1.6 6.5 4.8"/></svg>',
        send: '<svg class="mg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 3.5 3.8 10.4l6.3 2.6 2.6 6.3z"/></svg>'
    };

    var TAP = '<span class="mg-tap"></span>';

    var STEPS = [
        {
            title: '五步把邮件发出去',
            desc: '点右下角「下一步」往后翻，一共 5 步。到最后一步，同一个位置会变成「打开邮箱」，点它才真正跳转。',
            html:
                '<div class="mg-phone"><div class="mg-flow">' +
                '<span class="mg-flow-item">本站 · 准备完毕</span>' +
                '<span class="mg-flow-arrow">↓</span>' +
                '<span class="mg-flow-item hot">系统「打开方式」</span>' +
                '<span class="mg-flow-arrow">↓</span>' +
                '<span class="mg-flow-item">QQ 邮箱 · 写信</span>' +
                '</div></div>'
        },
        {
            title: '系统问用什么打开',
            desc: '在弹出来的列表里选第一个「QQ 邮箱 · 通过邮件发送」。',
            html:
                '<div class="mg-phone"><div class="mg-sheet">' +
                '<div class="mg-sheet-title">打开方式</div>' +
                '<div class="mg-apps">' +
                '<div class="mg-app hot"><i class="mg-target">' + I.mail + TAP + '</i><b>QQ 邮箱</b><span>通过邮件发送</span></div>' +
                '<div class="mg-app"><i>' + I.mail + '</i><b>QQ 邮箱</b><span>保存到记事本</span></div>' +
                '<div class="mg-app"><i>' + I.mail + '</i><b>Gmail</b></div>' +
                '<div class="mg-app"><i>' + I.mail + '</i><b>邮件</b></div>' +
                '</div></div></div>'
        },
        {
            title: '没装就先下载',
            desc: '列表里没有 QQ 邮箱，就是还没装。去应用商店搜「QQ 邮箱」装一个，再回来点一次。',
            html:
                '<div class="mg-phone"><div class="mg-store">' +
                '<div class="mg-store-head">应用商店</div>' +
                '<div class="mg-search">' + I.search + 'QQ 邮箱</div>' +
                '<div class="mg-store-app">' +
                '<span class="mg-appicon">' + I.store + '</span>' +
                '<span class="mg-store-name">QQ 邮箱<em>邮件 · 免费</em></span>' +
                '<span class="mg-get mg-target">获取' + TAP + '</span>' +
                '</div></div></div>'
        },
        {
            title: '第一次打开要添加账号',
            desc: 'QQ 邮箱会先停在这个页面，选第一项「QQ 邮箱」。',
            html:
                '<div class="mg-phone"><div class="mg-addacct">' +
                '<div class="mg-addacct-head">添加账号<em>请选择要添加的邮箱</em></div>' +
                '<div class="mg-acct-list">' +
                '<div class="mg-acct hot mg-target"><i>QQ</i><span>QQ 邮箱<em>mail.qq.com</em></span>' + TAP + '</div>' +
                '<div class="mg-acct"><i>163</i><span>163 邮箱</span></div>' +
                '<div class="mg-acct"><i>G</i><span>Gmail</span></div>' +
                '<div class="mg-acct"><i>+</i><span>其他邮箱</span></div>' +
                '</div></div></div>'
        },
        {
            title: '用 QQ 登录',
            desc: '选完账号会到登录页，点「QQ 登录」，用 QQ 号登进去就行。',
            html:
                '<div class="mg-phone"><div class="mg-login">' +
                '<div class="mg-login-logo">' + I.mail + '</div>' +
                '<div class="mg-login-title">QQ 邮箱</div>' +
                '<div class="mg-login-sub">登录后就能收发邮件</div>' +
                '<div class="mg-login-row">' +
                '<span class="mg-login-btn"><i>' + I.chat + '</i>微信登录</span>' +
                '<span class="mg-login-btn hot"><i class="mg-target">' + I.user + TAP + '</i>QQ 登录</span>' +
                '</div></div></div>'
        },
        {
            title: '检查并发送',
            desc: '收件人、主题、正文都填好了，看完点右上角「发送」就投过来了。',
            html:
                '<div class="mg-phone"><div class="mg-compose">' +
                '<div class="mg-comp-head"><span>取消</span><b>写邮件</b>' +
                '<span class="mg-send mg-target">发送' + TAP + '</span></div>' +
                '<div class="mg-field"><label>收件人</label><span>' + MAIL + '</span></div>' +
                '<div class="mg-field"><label>主题</label><span>ZDYZ Unofficial 投稿</span></div>' +
                '<div class="mg-body">（写在这里）\n\n——\n投稿人（可匿名）：</div>' +
                '</div></div>'
        }
    ];

    function esc(s) {
        return String(s || '').replace(/[&<>"]/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
        });
    }

    function build() {
        var el = document.createElement('div');
        el.className = 'mg';
        el.innerHTML =
            '<div class="mg-mask" data-close></div>' +
            '<div class="mg-panel" role="dialog" aria-modal="true" aria-labelledby="mgTitle">' +
            '<div class="mg-handle"></div>' +
            '<div class="mg-head"><b id="mgTitle">用邮箱投稿</b>' +
            '<button class="mg-close" type="button" data-close aria-label="关闭">×</button></div>' +
            '<div class="mg-progress">' + STEPS.map(function () { return '<i></i>'; }).join('') + '</div>' +
            '<div class="mg-stage"></div>' +
            '<div class="mg-foot">' +
            '<button class="ui-btn" type="button" id="mgPrev">上一步</button>' +
            '<button class="ui-btn ui-btn--primary" type="button" id="mgNext">下一步</button>' +
            '</div>' +
            '<p class="mg-hint">没装 QQ 邮箱？选 Gmail 或系统「邮件」也行，' +
            '<button type="button" id="mgCopy">复制地址</button></p>' +
            '</div>';
        document.body.appendChild(el);
        root = el;

        el.addEventListener('click', function (e) {
            if (e.target.hasAttribute('data-close')) close();
        });

        el.querySelector('#mgPrev').addEventListener('click', function () {
            if (step > 0) { step--; paint(-1); }
        });

        el.querySelector('#mgNext').addEventListener('click', function () {
            if (step < STEPS.length - 1) { step++; paint(1); }
            else { send(); }
        });

        el.querySelector('#mgCopy').addEventListener('click', function () {
            var done = function () {
                var b = el.querySelector('#mgCopy');
                var t = b.textContent;
                b.textContent = '已复制';
                setTimeout(function () { b.textContent = t; }, 1400);
            };
            if (navigator.clipboard) navigator.clipboard.writeText(MAIL).then(done).catch(done);
            else done();
        });

        document.addEventListener('keydown', onKey);
        return el;
    }

    function onKey(e) {
        if (!root || root.hidden) return;
        if (e.key === 'Escape') close();
        if (e.key === 'ArrowRight') { if (step < STEPS.length - 1) { step++; paint(1); } }
        if (e.key === 'ArrowLeft') { if (step > 0) { step--; paint(-1); } }
    }

    var timer = null;
    var heightTimer = null;

    function paint(dir) {
        var s = STEPS[step];
        var stage = root.querySelector('.mg-stage');
        var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        var canAnim = !reduce && typeof stage.animate === 'function';
        var html = '<p class="mg-caption">' + esc(s.title) + '<small>' + esc(s.desc) + '</small></p>' + s.html;

        root.querySelectorAll('.mg-progress i').forEach(function (i, idx) {
            i.classList.toggle('on', idx <= step);
        });

        root.querySelector('#mgPrev').disabled = step === 0;
        root.querySelector('#mgNext').textContent = step === STEPS.length - 1 ? '打开邮箱' : '下一步';

        clearTimeout(timer);

        function finishHeight() {
            stage.style.height = '';
            stage.style.overflow = '';
        }

        function swap() {
            stage.getAnimations().forEach(function (a) { a.cancel(); });

            // 高度：先锁住旧高度（强制重排让它生效），换完内容再过渡到新高度
            var from = stage.offsetHeight;
            stage.style.overflow = 'hidden';
            stage.style.height = from + 'px';
            void stage.offsetHeight;

            stage.innerHTML = html;

            if (canAnim) {
                // 量出内容自然高度：先放开再锁回去，否则 scrollHeight 会被旧高度撑住
                stage.style.height = 'auto';
                var to = stage.offsetHeight;
                stage.style.height = from + 'px';
                void stage.offsetHeight;
                stage.style.height = to + 'px';

                stage.animate([
                    { opacity: 0, transform: 'translateX(' + (dir < 0 ? -10 : 10) + 'px)' },
                    { opacity: 1, transform: 'none' }
                ], { duration: 220, easing: 'cubic-bezier(.33,1,.68,1)' });

                clearTimeout(heightTimer);
                heightTimer = setTimeout(finishHeight, 280);
            } else {
                finishHeight();
            }
        }

        if (canAnim && stage.dataset.painted === '1' && dir) {
            stage.getAnimations().forEach(function (a) { a.cancel(); });
            stage.animate([
                { opacity: 1, transform: 'none' },
                { opacity: 0, transform: 'translateX(' + (dir < 0 ? 8 : -8) + 'px)' }
            ], { duration: 110, easing: 'ease-in', fill: 'forwards' });
            timer = setTimeout(swap, 115);
        } else {
            swap();
        }

        stage.dataset.painted = '1';
    }

    function send() {
        var subject = encodeURIComponent(cfg.subject || 'ZDYZ Unofficial 投稿');
        var body = encodeURIComponent(cfg.body || '（写在这里）\n\n——\n投稿人（可匿名）：');
        location.href = 'mailto:' + (cfg.to || MAIL) + '?subject=' + subject + '&body=' + body;
    }

    function open(opts) {
        cfg = opts || {};
        step = 0;
        if (!root) build();
        root.hidden = false;
        document.body.style.overflow = 'hidden';
        var stage = root.querySelector('.mg-stage');
        stage.dataset.painted = '';
        paint(0);
        requestAnimationFrame(function () { root.classList.add('show'); });
    }

    function close() {
        if (!root) return;
        root.classList.remove('show');
        document.body.style.overflow = '';
        setTimeout(function () { root.hidden = true; }, 260);
    }

    window.openMailGuide = open;

    /* 页面里所有 mailto 链接统一走引导 */
    document.addEventListener('click', function (e) {
        var a = e.target.closest ? e.target.closest('a[href^="mailto:"]') : null;
        if (!a) return;
        e.preventDefault();
        var href = a.getAttribute('href');
        var q = href.indexOf('?');
        var subject = '';
        var body = '';
        if (q > -1) {
            href.slice(q + 1).split('&').forEach(function (kv) {
                var p = kv.split('=');
                if (p[0] === 'subject') subject = decodeURIComponent(p[1] || '');
                if (p[0] === 'body') body = decodeURIComponent(p[1] || '');
            });
        }
        open({ subject: subject, body: body });
    });
})();
