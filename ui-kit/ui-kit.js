/* ============================================================
   ZDYZ Unofficial · 设计规范库（ui-kit）交互
   零依赖。所有行为都挂在 data-ui-* 上，组件不用写内联脚本。
   ============================================================ */
(function (global) {
    'use strict';

    var UI = global.UI = global.UI || {};
    var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

    var activeModal = null;
    var modalLastFocus = null;
    var bodyOverflowBeforeModal = '';
    var activeSheet = null;
    var globalsInstalled = false;

    function init(root) {
        root = root || document;
        initTabs(root);
        initSegmented(root);
        initChips(root);
        initSliders(root);
        initMenus(root);
        initSelects(root);
        initSwatches(root);
        initFolds(root);
        initGalleries(root);
        installGlobals();
    }

    function isVisible(el) {
        return !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length));
    }

    function prefersReducedMotion() {
        return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    function controlLabel(trigger) {
        if (!trigger) return '';
        var label = trigger.getAttribute('aria-label') || '';
        if (label) return label;
        if (trigger.id) {
            var labels = document.querySelectorAll('label[for]');
            for (var i = 0; i < labels.length; i++) {
                if (labels[i].htmlFor === trigger.id) {
                    var text = (labels[i].textContent || '').replace(/\s+/g, ' ').trim();
                    if (text) return text;
                }
            }
        }
        var labelledBy = trigger.getAttribute('aria-labelledby');
        if (labelledBy) {
            var parts = [];
            labelledBy.split(/\s+/).forEach(function (id) {
                var el = document.getElementById(id);
                if (el) parts.push((el.textContent || '').trim());
            });
            var joined = parts.join(' ').replace(/\s+/g, ' ').trim();
            if (joined) return joined;
        }
        return '';
    }


    /* ---------- Swatches（色点单选组） ---------- */
    function selectSwatch(group, swatch, focus) {
        var items = group.querySelectorAll('.ui-swatch');
        Array.prototype.forEach.call(items, function (item) {
            var on = item === swatch;
            item.setAttribute('aria-checked', on ? 'true' : 'false');
            item.setAttribute('tabindex', on ? '0' : '-1');
        });
        if (focus) swatch.focus();
    }

    function emitSwatchChange(group, swatch, index) {
        var label = swatch.getAttribute('aria-label') || swatch.getAttribute('title') || '';
        group.dispatchEvent(new CustomEvent('ui:swatchchange', {
            bubbles: true,
            detail: {
                value: swatch.getAttribute('data-value') || '',
                label: label,
                index: index,
                swatch: swatch
            }
        }));
    }

    function initSwatches(root) {
        var groups = root.querySelectorAll('[data-ui-swatches]');
        Array.prototype.forEach.call(groups, function (group) {
            if (group.__uiSwatchesReady) return;
            group.__uiSwatchesReady = true;
            var swatches = Array.prototype.slice.call(group.querySelectorAll('.ui-swatch'));
            if (!swatches.length) return;
            var hasChecked = swatches.some(function (s) { return s.getAttribute('aria-checked') === 'true'; });
            if (!hasChecked) selectSwatch(group, swatches[0], false);

            function pick(index, focus) {
                var target = swatches[index];
                if (!target || target.disabled) return;
                var was = target.getAttribute('aria-checked') === 'true';
                selectSwatch(group, target, focus);
                if (!was || focus) emitSwatchChange(group, target, index);
            }

            function nextEnabled(from, dir) {
                var i = from;
                for (var n = 0; n < swatches.length; n++) {
                    i = (i + dir + swatches.length) % swatches.length;
                    if (!swatches[i].disabled) return i;
                }
                return from;
            }

            swatches.forEach(function (swatch, idx) {
                swatch.addEventListener('click', function () {
                    if (swatch.getAttribute('aria-checked') === 'true') {
                        selectSwatch(group, swatch, false);
                        return;
                    }
                    pick(idx, false);
                });
                swatch.addEventListener('keydown', function (e) {
                    var key = e.key;
                    var to = -1;
                    if (key === 'ArrowRight' || key === 'ArrowDown') to = nextEnabled(idx, 1);
                    else if (key === 'ArrowLeft' || key === 'ArrowUp') to = nextEnabled(idx, -1);
                    else if (key === 'Home') to = nextEnabled(swatches.length - 1, 1);
                    else if (key === 'End') to = nextEnabled(0, -1);
                    if (to < 0 || to === idx) return;
                    e.preventDefault();
                    pick(to, true);
                });
            });
        });
    }

    /* ---------- Folds（可展开信息盒子） ---------- */
    function setFold(fold, open) {
        var head = fold.querySelector('.ui-entry-fold__head');
        var panel = fold.querySelector('.ui-entry-fold__panel');
        if (!head || !panel) return;
        fold.classList.toggle('is-open', open);
        head.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (prefersReducedMotion()) {
            panel.style.maxHeight = open ? 'none' : '0px';
            return;
        }
        if (open) {
            panel.style.maxHeight = panel.scrollHeight + 'px';
        } else {
            panel.style.maxHeight = panel.scrollHeight + 'px';
            requestAnimationFrame(function () { panel.style.maxHeight = '0px'; });
        }
    }

    function initFolds(root) {
        var folds = root.querySelectorAll('[data-ui-fold]');
        Array.prototype.forEach.call(folds, function (fold) {
            if (fold.__uiFoldReady) return;
            fold.__uiFoldReady = true;
            var head = fold.querySelector('.ui-entry-fold__head');
            if (!head) return;
            head.addEventListener('click', function () {
                setFold(fold, !fold.classList.contains('is-open'));
            });
        });
    }

    /* ---------- Galleries（图片画廊，点开才加载图片） ---------- */
    function initGalleries(root) {
        var gals = root.querySelectorAll('[data-ui-gallery]');
        Array.prototype.forEach.call(gals, function (gal) {
            if (gal.__uiGalleryReady) return;
            gal.__uiGalleryReady = true;
            var btn = gal.querySelector('.ui-gallery__btn');
            var box = gal.querySelector('.ui-gallery__box');
            var label = gal.querySelector('[data-ui-gallery-label]');
            var imgs = [];
            try { imgs = JSON.parse(gal.getAttribute('data-ui-gallery-imgs') || '[]'); } catch (e) { imgs = []; }
            if (!btn || !box || !imgs.length) return;
            if (imgs.length === 1) box.classList.add('ui-gallery__box--single');
            if (label) label.textContent = '查看图片 · ' + imgs.length + ' 张';
            btn.addEventListener('click', function () {
                var open = btn.getAttribute('aria-expanded') === 'true';
                if (open) {
                    box.hidden = true;
                    btn.setAttribute('aria-expanded', 'false');
                    if (label) label.textContent = '查看图片 · ' + imgs.length + ' 张';
                    return;
                }
                if (!box.children.length) {
                    imgs.forEach(function (src) {
                        var url = /^(https?:|\/)/.test(src) ? src : '/' + src;
                        var a = document.createElement('a');
                        a.className = 'ui-gallery__item is-loading';
                        a.href = url;
                        a.target = '_blank';
                        a.rel = 'noopener';
                        var img = document.createElement('img');
                        img.className = 'ui-gallery__img';
                        img.alt = '投稿图片';
                        img.loading = 'lazy';
                        img.decoding = 'async';
                        img.addEventListener('load', function () {
                            img.classList.add('is-loaded');
                            a.classList.remove('is-loading');
                        });
                        img.addEventListener('error', function () {
                            a.classList.remove('is-loading');
                            a.classList.add('is-error');
                        });
                        img.src = url;
                        a.appendChild(img);
                        box.appendChild(a);
                    });
                }
                box.hidden = false;
                btn.setAttribute('aria-expanded', 'true');
                if (label) label.textContent = '收起图片';
            });
        });
    }

    /* ---------- Sliders ---------- */
    function paintSlider(input) {
        var min = Number(input.min || 0);
        var max = Number(input.max || 100);
        var value = Number(input.value || 0);
        var percent = max > min ? ((value - min) / (max - min)) * 100 : 0;
        input.style.setProperty('--p', percent.toFixed(1) + '%');
        var outputId = input.getAttribute('data-ui-slider-output');
        if (outputId) {
            var out = document.getElementById(outputId.replace(/^#/, ''));
            if (out) out.textContent = input.value + (input.getAttribute('data-ui-slider-suffix') || '');
        }
    }

    function initSliders(root) {
        var sliders = root.querySelectorAll('.ui-slider');
        Array.prototype.forEach.call(sliders, function (input) {
            if (input.__uiSliderReady) return;
            input.__uiSliderReady = true;
            input.addEventListener('input', function () { paintSlider(input); });
            paintSlider(input);
        });
    }

    /* ---------- Tabs ---------- */
    function initTabs(root) {
        var groups = root.querySelectorAll('[data-ui-tabs]');
        Array.prototype.forEach.call(groups, function (group) {
            if (group.__uiTabsReady) return;
            group.__uiTabsReady = true;
            var tabs = Array.prototype.slice.call(group.querySelectorAll('[role="tab"]'));
            var panels = Array.prototype.slice.call(group.querySelectorAll('[role="tabpanel"]'));
            if (!tabs.length) return;

            function activate(tab, focusTab) {
                tabs.forEach(function (t) {
                    var on = t === tab;
                    t.setAttribute('aria-selected', on ? 'true' : 'false');
                    t.tabIndex = on ? 0 : -1;
                    t.classList.toggle('is-active', on);
                });
                var panelId = tab.getAttribute('aria-controls');
                var activePanel = null;
                panels.forEach(function (panel) {
                    var show = panel.id === panelId;
                    panel.hidden = !show;
                    if (show) activePanel = panel;
                });
                if (focusTab) tab.focus();
                group.dispatchEvent(new CustomEvent('ui:tabchange', {
                    bubbles: true,
                    detail: { tab: tab, panel: activePanel }
                }));
            }

            tabs.forEach(function (tab, index) {
                tab.addEventListener('click', function () { activate(tab, false); });
                tab.addEventListener('keydown', function (e) {
                    var next = null;
                    if (e.key === 'ArrowRight') next = (index + 1) % tabs.length;
                    else if (e.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
                    else if (e.key === 'Home') next = 0;
                    else if (e.key === 'End') next = tabs.length - 1;
                    if (next == null) return;
                    e.preventDefault();
                    activate(tabs[next], true);
                });
            });

            var selected = tabs.filter(function (t) {
                return t.getAttribute('aria-selected') === 'true';
            })[0] || tabs[0];
            activate(selected, false);
        });
    }

    /* ---------- Segmented ---------- */
    function initSegmented(root) {
        var groups = root.querySelectorAll('[data-ui-segmented]');
        Array.prototype.forEach.call(groups, function (group) {
            if (group.__uiSegmentedReady) return;
            group.__uiSegmentedReady = true;
            var items = Array.prototype.slice.call(group.querySelectorAll('.ui-segmented__item'));
            if (!items.length) return;
            items.forEach(function (item) {
                item.addEventListener('click', function () {
                    items.forEach(function (x) {
                        var on = x === item;
                        x.setAttribute('aria-pressed', on ? 'true' : 'false');
                        x.classList.toggle('is-active', on);
                    });
                    group.dispatchEvent(new CustomEvent('ui:segmentchange', {
                        bubbles: true,
                        detail: { item: item }
                    }));
                });
            });
        });
    }

    /* ---------- 过滤胶囊组 ---------- */
    function initChips(root) {
        var groups = root.querySelectorAll('[data-ui-chip-group]');
        Array.prototype.forEach.call(groups, function (group) {
            if (group.__uiChipsReady) return;
            group.__uiChipsReady = true;
            var chips = Array.prototype.slice.call(group.querySelectorAll('.ui-chip'));
            if (!chips.length) return;
            chips.forEach(function (chip) {
                chip.addEventListener('click', function () {
                    chips.forEach(function (x) {
                        var on = x === chip;
                        x.setAttribute('aria-pressed', on ? 'true' : 'false');
                        x.classList.toggle('is-active', on);
                    });
                    group.dispatchEvent(new CustomEvent('ui:chipchange', {
                        bubbles: true,
                        detail: { chip: chip }
                    }));
                });
            });
        });
    }

    /* ---------- Custom selects ---------- */
    function initSelects(root) {
        var selects = root.querySelectorAll('[data-ui-select]');
        Array.prototype.forEach.call(selects, function (select) {
            if (select.__uiSelectReady) return;
            select.__uiSelectReady = true;
            var trigger = select.querySelector('[data-ui-menu-trigger]');
            var list = select.querySelector('.ui-select__list');
            var valueEl = trigger ? trigger.querySelector('.ui-select__value') : null;
            var hidden = select.querySelector('input[type="hidden"]');
            var baseLabel = trigger ? controlLabel(trigger) : '';

            function optionValue(option) {
                return option.getAttribute('data-value') || (option.textContent || '').trim();
            }
            function optionLabel(option) {
                return option.getAttribute('data-label') || (option.textContent || '').trim();
            }
            function setSelected(option, emit) {
                if (!option) return;
                var value = optionValue(option);
                var label = optionLabel(option);
                var options = select.querySelectorAll('.ui-select__option');
                Array.prototype.forEach.call(options, function (item) {
                    item.setAttribute('aria-selected', item === option ? 'true' : 'false');
                });
                if (valueEl) valueEl.textContent = label;
                if (trigger) {
                    trigger.setAttribute('data-value', value);
                    trigger.setAttribute('aria-label', baseLabel ? baseLabel + '：' + label : label);
                }
                if (hidden) hidden.value = value;
                if (emit) {
                    if (hidden) hidden.dispatchEvent(new Event('change', { bubbles: true }));
                    select.dispatchEvent(new CustomEvent('ui:selectchange', {
                        bubbles: true,
                        detail: { value: value, label: label, option: option }
                    }));
                }
            }

            var selected = select.querySelector('.ui-select__option[aria-selected="true"]') ||
                select.querySelector('.ui-select__option');
            if (selected) setSelected(selected, false);

            if (list) {
                list.addEventListener('click', function (e) {
                    var option = e.target.closest('.ui-select__option');
                    if (!option || !select.contains(option) || option.disabled) return;
                    setSelected(option, true);
                });
            }
        });
    }

    /* ---------- Sheet picker ---------- */
    function sheetPicker(root, options) {
        if (!root) return null;
        if (root.__uiPicker) return root.__uiPicker;
        var trigger = root.querySelector('[data-ui-picker-trigger]');
        var sheet = root.querySelector('[data-ui-picker-sheet]');
        var panel = sheet ? sheet.querySelector('.ui-sheet__panel') : null;
        var list = root.querySelector('[data-ui-picker-list]');
        if (!trigger || !sheet || !list) return null;

        var config = options || {};
        var valueEl = trigger.querySelector('.ui-select__value');
        var countEl = root.querySelector('[data-ui-picker-count]');
        var placeholder = config.placeholder != null ? String(config.placeholder) : (valueEl ? (valueEl.textContent || '').trim() : '');
        var countUnit = config.countUnit != null ? String(config.countUnit) : '';
        var baseLabel = controlLabel(trigger);
        var items = [];
        var currentValue = null;
        var closing = false;
        var closeTimer = null;
        var bodyOverflowBefore = '';

        function normalize(option) {
            if (option == null) return null;
            if (typeof option === 'string' || typeof option === 'number') {
                return { value: String(option), label: String(option), meta: '', disabled: false };
            }
            if (option.value == null) return null;
            return {
                value: String(option.value),
                label: option.label != null ? String(option.label) : String(option.value),
                meta: option.meta != null ? String(option.meta) : '',
                disabled: !!option.disabled
            };
        }
        function find(value) {
            if (value == null) return null;
            var text = String(value);
            for (var i = 0; i < items.length; i++) if (items[i].value === text) return items[i];
            return null;
        }
        function updateLabel() {
            var option = find(currentValue);
            var text = option ? option.label : placeholder;
            if (valueEl) valueEl.textContent = text;
            if (trigger) {
                trigger.setAttribute('aria-label', option ? (baseLabel ? baseLabel + '：' + text : text) : (baseLabel || placeholder));
                trigger.setAttribute('data-value', option ? option.value : '');
            }
        }
        function optionButtons() {
            return Array.prototype.slice.call(list.querySelectorAll('.ui-sheet__option:not([disabled])'));
        }
        function updateSelection() {
            var all = list.querySelectorAll('.ui-sheet__option');
            Array.prototype.forEach.call(all, function (btn) {
                btn.setAttribute('aria-selected', btn.getAttribute('data-value') === currentValue ? 'true' : 'false');
            });
            updateLabel();
        }
        function render() {
            list.textContent = '';
            if (!items.length) {
                var empty = document.createElement('li');
                empty.className = 'ui-sheet__empty';
                empty.setAttribute('role', 'presentation');
                empty.textContent = '暂无可选项';
                list.appendChild(empty);
            } else {
                items.forEach(function (option) {
                    var li = document.createElement('li');
                    var btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'ui-sheet__option';
                    btn.setAttribute('role', 'option');
                    btn.setAttribute('data-value', option.value);
                    btn.setAttribute('aria-selected', option.value === currentValue ? 'true' : 'false');
                    if (option.disabled) btn.disabled = true;
                    var label = document.createElement('span');
                    label.className = 'ui-sheet__label';
                    label.textContent = option.label;
                    btn.appendChild(label);
                    if (option.meta) {
                        var meta = document.createElement('span');
                        meta.className = 'ui-sheet__meta';
                        meta.textContent = option.meta;
                        btn.appendChild(meta);
                    }
                    var check = document.createElement('span');
                    check.className = 'ui-sheet__check';
                    check.setAttribute('aria-hidden', 'true');
                    check.textContent = '✓';
                    btn.appendChild(check);
                    li.appendChild(btn);
                    list.appendChild(li);
                });
            }
            if (countEl) countEl.textContent = items.length + (countUnit ? ' ' + countUnit : '');
            updateLabel();
        }
        function focusOption() {
            var selected = list.querySelector('.ui-sheet__option[aria-selected="true"]:not([disabled])');
            var target = selected || optionButtons()[0] || null;
            if (target) {
                target.focus();
                if (target.scrollIntoView) target.scrollIntoView({ block: 'center' });
            } else if (panel) {
                panel.focus();
            }
        }
        function finishClose() {
            if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
            closing = false;
            sheet.hidden = true;
            sheet.classList.remove('is-open', 'is-closing');
            if (activeSheet && activeSheet.close === close) {
                activeSheet = null;
                document.body.style.overflow = bodyOverflowBefore;
            }
        }
        function close(immediate) {
            if (!sheet || sheet.hidden) return;
            if (closing) {
                if (immediate) finishClose();
                return;
            }
            trigger.setAttribute('aria-expanded', 'false');
            trigger.focus();
            if (immediate || prefersReducedMotion()) {
                finishClose();
                return;
            }
            closing = true;
            sheet.classList.add('is-closing');
            sheet.classList.remove('is-open');
            closeTimer = setTimeout(finishClose, 260);
        }
        function open() {
            if (!sheet || !trigger) return;
            if (!sheet.hidden) {
                if (closing) {
                    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
                    closing = false;
                    sheet.classList.remove('is-closing');
                    sheet.classList.add('is-open');
                    trigger.setAttribute('aria-expanded', 'true');
                    focusOption();
                }
                return;
            }
            if (activeSheet && activeSheet.close !== close) activeSheet.close(true);
            activeSheet = { panel: panel, close: close };
            trigger.setAttribute('aria-expanded', 'true');
            sheet.hidden = false;
            bodyOverflowBefore = document.body.style.overflow;
            document.body.style.overflow = 'hidden';
            void sheet.offsetWidth;
            sheet.classList.add('is-open');
            focusOption();
        }
        function selectOption(option, emit) {
            if (!option) return false;
            currentValue = option.value;
            updateSelection();
            if (emit && typeof config.onChange === 'function') config.onChange(option.value, option);
            return true;
        }
        var api = {
            element: root,
            getValue: function () { return currentValue; },
            setValue: function (value, emit) {
                var option = find(value);
                if (!option) {
                    currentValue = null;
                    updateSelection();
                    return false;
                }
                return selectOption(option, emit === true);
            },
            setOptions: function (next, selected) {
                items = [];
                (Array.isArray(next) ? next : []).forEach(function (option) {
                    var normalized = normalize(option);
                    if (normalized) items.push(normalized);
                });
                if (arguments.length > 1) currentValue = selected == null ? null : String(selected);
                if (currentValue != null && !find(currentValue)) currentValue = null;
                render();
                if (!sheet.hidden) focusOption();
                return api;
            },
            open: open,
            close: close
        };
        root.__uiPicker = api;

        trigger.addEventListener('click', function () {
            if (sheet.hidden || closing) open();
            else close();
        });
        trigger.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                open();
            }
        });
        sheet.addEventListener('click', function (e) {
            if (e.target.closest('[data-ui-picker-close]')) close();
        });
        list.addEventListener('click', function (e) {
            var btn = e.target.closest('.ui-sheet__option');
            if (!btn || !list.contains(btn) || btn.disabled) return;
            var option = find(btn.getAttribute('data-value'));
            if (!option) return;
            selectOption(option, true);
            if (config.closeOnSelect !== false) close();
        });
        list.addEventListener('keydown', function (e) {
            if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Home' && e.key !== 'End') return;
            var options = optionButtons();
            if (!options.length) return;
            var current = options.indexOf(document.activeElement);
            var next = current;
            if (e.key === 'ArrowDown') next = current < 0 ? 0 : (current + 1) % options.length;
            else if (e.key === 'ArrowUp') next = current < 0 ? options.length - 1 : (current - 1 + options.length) % options.length;
            else if (e.key === 'Home') next = 0;
            else if (e.key === 'End') next = options.length - 1;
            e.preventDefault();
            options[next].focus();
        });

        if ('value' in config) api.setOptions(config.options || [], config.value);
        else api.setOptions(config.options || []);
        trigger.setAttribute('aria-haspopup', 'dialog');
        trigger.setAttribute('aria-expanded', 'false');
        return api;
    }

    /* ---------- Menus ---------- */
    function closeMenu(menu, returnFocus) {
        var list = menu.querySelector('.ui-menu__list');
        var trigger = menu.querySelector('[data-ui-menu-trigger]');
        if (!list || list.hidden || menu.__uiMenuClosing) return;
        if (trigger) {
            trigger.setAttribute('aria-expanded', 'false');
            if (returnFocus) trigger.focus();
        }
        if (prefersReducedMotion()) {
            list.classList.remove('is-closing');
            list.hidden = true;
            menu.__uiMenuClosing = false;
            return;
        }
        if (menu.__uiMenuTimer) clearTimeout(menu.__uiMenuTimer);
        menu.__uiMenuClosing = true;
        list.classList.add('is-closing');
        menu.__uiMenuTimer = setTimeout(function () {
            list.classList.remove('is-closing');
            list.hidden = true;
            menu.__uiMenuClosing = false;
            menu.__uiMenuTimer = null;
        }, 180);
    }

    function openMenu(menu, focusFirst) {
        var list = menu.querySelector('.ui-menu__list');
        var trigger = menu.querySelector('[data-ui-menu-trigger]');
        if (!list || !trigger) return;
        if (menu.__uiMenuTimer) {
            clearTimeout(menu.__uiMenuTimer);
            menu.__uiMenuTimer = null;
        }
        menu.__uiMenuClosing = false;
        list.classList.remove('is-closing');
        Array.prototype.forEach.call(document.querySelectorAll('[data-ui-menu]'), function (other) {
            if (other !== menu) closeMenu(other, false);
        });
        list.hidden = false;
        positionMenu(menu);
        trigger.setAttribute('aria-expanded', 'true');
        if (focusFirst) {
            var target = list.querySelector('[role="option"][aria-selected="true"]:not([disabled])') ||
                list.querySelector('.ui-menu__item:not([disabled])');
            if (target) target.focus();
        }
    }


    function positionMenu(menu) {
        var trigger = menu.querySelector('[data-ui-menu-trigger]');
        var list = menu.querySelector('.ui-menu__list');
        if (!trigger || !list || list.hidden) return;
        var vw = document.documentElement.clientWidth || window.innerWidth;
        var vh = window.innerHeight || document.documentElement.clientHeight;
        var margin = 8;
        list.style.left = '0px';
        list.style.top = '0px';
        var trig = trigger.getBoundingClientRect();
        if (menu.hasAttribute('data-ui-select')) {
            list.style.minWidth = Math.max(160, Math.round(trig.width)) + 'px';
        }
        var rect = list.getBoundingClientRect();
        var left = trig.left;
        if (left + rect.width > vw - margin) left = trig.right - rect.width;
        left = Math.max(margin, Math.min(left, vw - margin - rect.width));
        var top = trig.bottom + 6;
        if (top + rect.height > vh - margin) top = trig.top - rect.height - 6;
        top = Math.max(margin, Math.min(top, vh - margin - rect.height));
        list.style.left = Math.round(left) + 'px';
        list.style.top = Math.round(top) + 'px';
    }

    function initMenus(root) {
        var menus = root.querySelectorAll('[data-ui-menu]');
        Array.prototype.forEach.call(menus, function (menu) {
            if (menu.__uiMenuReady) return;
            menu.__uiMenuReady = true;
            var trigger = menu.querySelector('[data-ui-menu-trigger]');
            var list = menu.querySelector('.ui-menu__list');
            if (!trigger || !list) return;
            var items = Array.prototype.slice.call(list.querySelectorAll('.ui-menu__item:not([disabled])'));

            trigger.setAttribute('aria-expanded', 'false');
            trigger.addEventListener('click', function () {
                if (list.hidden || menu.__uiMenuClosing) openMenu(menu, menu.hasAttribute('data-ui-select'));
                else closeMenu(menu, true);
            });
            trigger.addEventListener('keydown', function (e) {
                if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    openMenu(menu, true);
                } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    openMenu(menu, true);
                    if (items.length && !menu.hasAttribute('data-ui-select')) items[items.length - 1].focus();
                } else if (e.key === 'Escape') {
                    closeMenu(menu, true);
                }
            });

            items.forEach(function (item, index) {
                item.addEventListener('click', function () {
                    closeMenu(menu, true);
                });
                item.addEventListener('keydown', function (e) {
                    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
                        e.preventDefault();
                        var next = index;
                        if (e.key === 'ArrowDown') next = (index + 1) % items.length;
                        else if (e.key === 'ArrowUp') next = (index - 1 + items.length) % items.length;
                        else if (e.key === 'Home') next = 0;
                        else if (e.key === 'End') next = items.length - 1;
                        if (items[next]) items[next].focus();
                    } else if (e.key === 'Escape') {
                        closeMenu(menu, true);
                    } else if (e.key === 'Tab') {
                        closeMenu(menu, false);
                    }
                });
            });
        });
    }

    /* ---------- Modal ---------- */
    function focusableIn(rootEl) {
        return Array.prototype.filter.call(rootEl.querySelectorAll(FOCUSABLE), isVisible);
    }

    function openModal(modal) {
        if (!modal) return;
        if (activeModal && activeModal !== modal) finishCloseModal(activeModal);
        if (modal.__uiCloseTimer) {
            clearTimeout(modal.__uiCloseTimer);
            modal.__uiCloseTimer = null;
        }
        modal.__uiClosing = false;
        modal.classList.remove('is-closing');
        activeModal = modal;
        modalLastFocus = document.activeElement;
        bodyOverflowBeforeModal = document.body.style.overflow;
        modal.hidden = false;
        document.body.style.overflow = 'hidden';
        var panel = modal.querySelector('.ui-modal__panel');
        if (!panel) return;
        panel.scrollTop = 0;
        var focusables = focusableIn(panel);
        if (focusables.length) focusables[0].focus();
        else {
            panel.setAttribute('tabindex', '-1');
            panel.focus();
        }
    }

    function finishCloseModal(modal) {
        if (modal.__uiCloseTimer) {
            clearTimeout(modal.__uiCloseTimer);
            modal.__uiCloseTimer = null;
        }
        modal.classList.remove('is-closing');
        modal.__uiClosing = false;
        modal.hidden = true;
        if (modal === activeModal) {
            activeModal = null;
            document.body.style.overflow = bodyOverflowBeforeModal;
            if (modalLastFocus && typeof modalLastFocus.focus === 'function' && isVisible(modalLastFocus)) {
                modalLastFocus.focus();
            }
            modalLastFocus = null;
        }
    }

    function closeModal(modal) {
        if (!modal || modal.hidden) return;
        if (modal.classList.contains('is-closing')) return;
        if (prefersReducedMotion()) {
            finishCloseModal(modal);
            return;
        }
        modal.classList.add('is-closing');
        modal.__uiClosing = true;
        modal.__uiCloseTimer = setTimeout(function () {
            modal.__uiCloseTimer = null;
            finishCloseModal(modal);
        }, 180);
    }

    function trapModalTab(e) {
        if (!activeModal || e.key !== 'Tab') return;
        var panel = activeModal.querySelector('.ui-modal__panel');
        if (!panel) return;
        var focusables = focusableIn(panel);
        if (!focusables.length) {
            e.preventDefault();
            panel.focus();
            return;
        }
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) {
            e.preventDefault();
            last.focus();
        } else if (!e.shiftKey && (document.activeElement === last || !panel.contains(document.activeElement))) {
            e.preventDefault();
            first.focus();
        }
    }

    function trapFocusIn(container, e) {
        if (!container || e.key !== 'Tab') return;
        var focusables = focusableIn(container);
        if (!focusables.length) {
            e.preventDefault();
            container.focus();
            return;
        }
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey && (document.activeElement === first || !container.contains(document.activeElement))) {
            e.preventDefault();
            last.focus();
        } else if (!e.shiftKey && (document.activeElement === last || !container.contains(document.activeElement))) {
            e.preventDefault();
            first.focus();
        }
    }

    /* ---------- Toast ---------- */
    function toast(message, options) {
        options = options || {};
        var text = message == null ? '' : String(message);
        if (!text) return;
        var container = document.querySelector('.ui-toasts');
        if (!container) {
            container = document.createElement('div');
            container.className = 'ui-toasts';
            container.setAttribute('aria-live', 'polite');
            container.setAttribute('aria-atomic', 'false');
            document.body.appendChild(container);
        }
        var tone = options.tone || '';
        var el = document.createElement('div');
        el.className = 'ui-toast' + (tone === 'ok' || tone === 'warn' ? ' ui-toast--' + tone : '');
        el.setAttribute('role', 'status');
        var msg = document.createElement('span');
        msg.className = 'ui-toast__message';
        msg.textContent = text;
        var close = document.createElement('button');
        close.type = 'button';
        close.className = 'ui-toast__close';
        close.setAttribute('aria-label', '关闭提示');
        close.textContent = '×';
        el.appendChild(msg);
        el.appendChild(close);
        container.appendChild(el);

        var removed = false;
        function remove() {
            if (removed) return;
            removed = true;
            el.classList.remove('is-visible');
            setTimeout(function () {
                if (el.parentNode) el.parentNode.removeChild(el);
            }, 180);
        }
        close.addEventListener('click', remove);
        // 不依赖 rAF：后台标签页里 rAF 可能暂停，Toast 必须照样可见
        el.classList.add('is-visible');
        var duration = options.duration != null ? Number(options.duration) : 2600;
        if (Number.isNaN(duration)) duration = 2600;
        if (duration > 0) setTimeout(remove, duration);
    }

    /* ---------- 全局事件 ---------- */
    function installGlobals() {
        if (globalsInstalled) return;
        globalsInstalled = true;

        document.addEventListener('click', function (e) {
            var openTrigger = e.target.closest('[data-ui-modal-open]');
            if (openTrigger) {
                var id = openTrigger.getAttribute('data-ui-modal-open');
                var modal = id ? document.getElementById(id) : null;
                if (modal && modal.hasAttribute('data-ui-modal')) {
                    e.preventDefault();
                    Array.prototype.forEach.call(document.querySelectorAll('[data-ui-menu]'), function (menu) {
                        closeMenu(menu, false);
                    });
                    openModal(modal);
                    return;
                }
            }

            var closeTrigger = e.target.closest('[data-ui-modal-close]');
            if (closeTrigger) {
                var closing = closeTrigger.closest('.ui-modal');
                if (closing) closeModal(closing);
            }

            var toastTrigger = e.target.closest('[data-ui-toast]');
            if (toastTrigger) {
                toast(toastTrigger.getAttribute('data-ui-toast'), {
                    tone: toastTrigger.getAttribute('data-ui-toast-tone') || '',
                    duration: toastTrigger.getAttribute('data-ui-toast-duration')
                });
            }

            var copyTrigger = e.target.closest('[data-ui-copy]');
            if (copyTrigger) {
                var copyValue = copyTrigger.getAttribute('data-ui-copy') || '';
                var finishCopy = function () {
                    copyTrigger.classList.add('is-copied');
                    if (copyTrigger.hasAttribute('data-ui-copy-done')) {
                        if (!copyTrigger.__uiCopyLabel) copyTrigger.__uiCopyLabel = copyTrigger.textContent;
                        copyTrigger.textContent = copyTrigger.getAttribute('data-ui-copy-done');
                        clearTimeout(copyTrigger.__uiCopyTimer);
                        copyTrigger.__uiCopyTimer = setTimeout(function () {
                            copyTrigger.textContent = copyTrigger.__uiCopyLabel;
                            copyTrigger.classList.remove('is-copied');
                        }, 1600);
                    }
                    var copyToast = copyTrigger.getAttribute('data-ui-copy-toast');
                    if (copyToast) toast(copyToast, { tone: 'ok' });
                    copyTrigger.dispatchEvent(new CustomEvent('ui:copied', {
                        bubbles: true,
                        detail: { text: copyValue }
                    }));
                };
                var legacyCopy = function () {
                    try {
                        var ta = document.createElement('textarea');
                        ta.value = copyValue;
                        ta.setAttribute('readonly', '');
                        ta.style.position = 'fixed';
                        ta.style.opacity = '0';
                        document.body.appendChild(ta);
                        ta.select();
                        document.execCommand('copy');
                        document.body.removeChild(ta);
                    } catch (err) { }
                };
                e.preventDefault();
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(copyValue).then(finishCopy, function () {
                        legacyCopy();
                        finishCopy();
                    });
                } else {
                    legacyCopy();
                    finishCopy();
                }
                return;
            }

            Array.prototype.forEach.call(document.querySelectorAll('[data-ui-menu]'), function (menu) {
                if (!menu.contains(e.target)) closeMenu(menu, false);
            });
        });

        window.addEventListener('resize', function () {
            Array.prototype.forEach.call(document.querySelectorAll('[data-ui-menu]'), function (menu) {
                closeMenu(menu, false);
            });
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') {
                if (activeSheet) {
                    e.preventDefault();
                    activeSheet.close();
                    return;
                }
                Array.prototype.forEach.call(document.querySelectorAll('[data-ui-menu]'), function (menu) {
                    closeMenu(menu, false);
                });
                if (activeModal) closeModal(activeModal);
                return;
            }
            if (activeSheet) {
                trapFocusIn(activeSheet.panel, e);
                return;
            }
            trapModalTab(e);
        });
    }

    /* ---------- 图表（折线/面积 + 条形对比） ---------- */
    function escHtml(v) {
        return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function toneCls(prefix, tone) {
        return tone && tone !== 'accent' ? ' ' + prefix + '--' + tone : '';
    }

    function maxOfSeries(series) {
        var max = 0;
        (series || []).forEach(function (s) {
            (s.values || []).forEach(function (v) {
                if (typeof v === 'number' && isFinite(v) && v > max) max = v;
            });
        });
        return max || 1;
    }

    function renderLineChart(root, opts) {
        var x = Array.isArray(opts.x) ? opts.x.slice() : [];
        var series = Array.isArray(opts.series) ? opts.series : [];
        if (!x.length || !series.length) {
            root.innerHTML = '';
            return null;
        }

        var wide = !!(opts.wideSize && root.clientWidth >= (opts.wideAt || 800));
        var size = wide ? opts.wideSize : (opts.size || [360, 200]);
        var W = size[0], H = size[1];
        var L = 28, R = 36, T = 16, B = 28;
        var PW = W - L - R, PH = H - T - B, baseY = T + PH;
        var n = x.length;
        var numericX = x.every(function (v) { return typeof v === 'number' && isFinite(v); });
        var xMin = numericX ? x[0] : 0;
        var xMax = numericX ? x[n - 1] : n - 1;
        function xOf(i) { return L + (n > 1 ? (i / (n - 1)) * PW : PW / 2); }
        function xAt(v) {
            if (numericX) {
                var t = (Number(v) - xMin) / ((xMax - xMin) || 1);
                return L + Math.max(0, Math.min(1, t)) * PW;
            }
            var idx = x.indexOf(v);
            return xOf(idx < 0 ? 0 : idx);
        }

        var leftOpts = opts.left || {};
        var rightOpts = opts.right || {};
        var leftSeries = series.filter(function (s) { return (s.axis || 'left') !== 'right'; });
        var rightSeries = series.filter(function (s) { return s.axis === 'right'; });
        var leftMax = leftOpts.max != null ? leftOpts.max : maxOfSeries(leftSeries);
        var rightMax = rightOpts.max != null ? rightOpts.max : (rightSeries.length ? maxOfSeries(rightSeries) : 1);
        function yLeft(v) { return T + PH - (v / (leftMax || 1)) * PH; }
        function yRight(v) { return T + PH - (v / (rightMax || 1)) * PH; }

        var g = '';
        var leftTicks = leftOpts.ticks != null ? leftOpts.ticks : 4;
        for (var k = 0; k <= leftTicks; k++) {
            var val = (leftMax * k) / leftTicks;
            var y = yLeft(val);
            g += '<line class="ui-chart__grid" x1="' + L + '" y1="' + y.toFixed(1) + '" x2="' + (L + PW) + '" y2="' + y.toFixed(1) + '"/>';
            g += '<text class="ui-chart__axis" x="' + (L - 4) + '" y="' + (y + 3).toFixed(1) + '" text-anchor="end">' + Math.round(val) + '</text>';
        }
        if (rightSeries.length) {
            var rightTicks = rightOpts.ticks != null ? rightOpts.ticks : 2;
            for (var r = 0; r <= rightTicks; r++) {
                var rv = (rightMax * r) / rightTicks;
                g += '<text class="ui-chart__axis" x="' + (L + PW + 4) + '" y="' + (yRight(rv) + 3).toFixed(1) + '">' + Math.round(rv) + '</text>';
            }
        }

        var tickVals = [];
        if (Array.isArray(opts.ticks)) {
            tickVals = opts.ticks.slice();
        } else if (numericX) {
            var span = xMax - xMin;
            var step = opts.tickStep || (span > 70 ? 20 : span > 35 ? 10 : 5);
            var first = Math.ceil(xMin / step) * step;
            for (var v = first; v <= xMax + 1e-9; v += step) tickVals.push(v);
        } else if (n <= 8) {
            tickVals = x.slice();
        } else {
            var every = Math.ceil(n / 6);
            for (var ti = 0; ti < n; ti += every) tickVals.push(x[ti]);
        }
        tickVals.forEach(function (tv) {
            var px = xAt(tv);
            g += '<line class="ui-chart__grid" x1="' + px.toFixed(1) + '" y1="' + baseY + '" x2="' + px.toFixed(1) + '" y2="' + (baseY + 3) + '"/>';
            g += '<text class="ui-chart__axis" x="' + px.toFixed(1) + '" y="' + (baseY + 13).toFixed(1) + '" text-anchor="middle">' + escHtml(tv) + '</text>';
        });

        var marks = '';
        (opts.marks || []).forEach(function (mark) {
            if (mark == null || mark.at == null) return;
            var mx = xAt(mark.at);
            var tone = mark.tone || 'muted';
            var labelY = T + (mark.labelOffset != null ? mark.labelOffset : 9);
            marks += '<line class="ui-chart__mark' + toneCls('ui-chart__mark', tone) + '" x1="' + mx.toFixed(1) + '" y1="' + T + '" x2="' + mx.toFixed(1) + '" y2="' + baseY + '"/>';
            if (mark.label) {
                marks += '<text class="ui-chart__mark-label' + toneCls('ui-chart__mark-label', tone) + '" x="' + (mx + 3).toFixed(1) + '" y="' + labelY + '">' + escHtml(mark.label) + '</text>';
            }
        });

        var paths = '';
        var dots = '';
        series.forEach(function (s, si) {
            var isRight = s.axis === 'right';
            var yFn = isRight ? yRight : yLeft;
            var tone = s.tone || (si === 0 ? 'accent' : 'ok');
            var pts = (s.values || []).map(function (val, idx) { return [xOf(idx), yFn(val == null ? 0 : val)]; });
            var line = pts.map(function (pt, idx) { return (idx ? 'L' : 'M') + pt[0].toFixed(1) + ',' + pt[1].toFixed(1); }).join(' ');
            if (s.area) {
                var area = line + ' L' + xOf(n - 1).toFixed(1) + ',' + baseY + ' L' + xOf(0).toFixed(1) + ',' + baseY + ' Z';
                paths += '<path class="ui-chart__area' + toneCls('ui-chart__area', tone) + '" d="' + area + '"/>';
            }
            paths += '<path class="ui-chart__line' + toneCls('ui-chart__line', tone) + '" d="' + line + '"/>';
            dots += '<circle class="ui-chart__dot' + toneCls('ui-chart__dot', tone) + '" r="3.2" style="display:none"/>';
        });

        root.classList.add('ui-chart', 'ui-chart--line');
        root.innerHTML = '<svg class="ui-chart__svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + escHtml(opts.ariaLabel || '') + '">' +
            g + marks + paths +
            '<line class="ui-chart__guide" x1="0" y1="' + T + '" x2="0" y2="' + baseY + '" style="display:none"/>' +
            dots + '</svg>';

        var svg = root.querySelector('svg');
        var guide = root.querySelector('.ui-chart__guide');
        var dotEls = root.querySelectorAll('.ui-chart__dot');
        var tipEl = opts.tip ? (typeof opts.tip === 'string' ? document.querySelector(opts.tip) : opts.tip) : null;
        var idleText = opts.idleText != null ? String(opts.idleText) : '';
        if (tipEl && idleText) tipEl.textContent = idleText;

        function showAt(index) {
            var i = Math.max(0, Math.min(n - 1, index));
            var px = xOf(i);
            guide.setAttribute('x1', px.toFixed(1));
            guide.setAttribute('x2', px.toFixed(1));
            guide.style.display = '';
            var di = 0;
            series.forEach(function (s) {
                var dot = dotEls[di++];
                if (!dot) return;
                var yFn = s.axis === 'right' ? yRight : yLeft;
                var val = (s.values || [])[i];
                dot.setAttribute('cx', px.toFixed(1));
                dot.setAttribute('cy', yFn(val == null ? 0 : val).toFixed(1));
                dot.style.display = '';
            });
            if (tipEl) {
                if (typeof opts.describe === 'function') {
                    tipEl.textContent = opts.describe(i);
                } else {
                    tipEl.textContent = x[i] + ': ' + series.map(function (s) {
                        var v = (s.values || [])[i];
                        return (s.name ? s.name + ' ' : '') + (v == null ? '—' : v);
                    }).join(' · ');
                }
            }
            if (typeof opts.onInspect === 'function') opts.onInspect(i);
        }
        function hide() {
            guide.style.display = 'none';
            Array.prototype.forEach.call(dotEls, function (dot) { dot.style.display = 'none'; });
            if (tipEl && idleText) tipEl.textContent = idleText;
            if (typeof opts.onInspect === 'function') opts.onInspect(null);
        }
        function move(ev) {
            var rect = svg.getBoundingClientRect();
            if (!rect.width) return;
            var clientX = ev.touches && ev.touches.length ? ev.touches[0].clientX : ev.clientX;
            var xv = ((clientX - rect.left) / rect.width) * W;
            showAt(Math.round(((xv - L) / PW) * (n - 1)));
        }
        if (opts.interactive !== false) {
            svg.addEventListener('pointermove', move);
            svg.addEventListener('pointerdown', move);
            svg.addEventListener('pointerleave', hide);
            svg.addEventListener('pointercancel', hide);
        }
        hide();
        return root;
    }

    function renderBarChart(root, opts) {
        var items = Array.isArray(opts.items) ? opts.items : [];
        root.classList.add('ui-chart', 'ui-chart--bars');
        if (!items.length) {
            root.innerHTML = '';
            return null;
        }
        var columns = Math.max(1, Math.min(3, opts.columns || 1));
        var groups = [];
        if (columns > 1) {
            var per = Math.ceil(items.length / columns);
            for (var c = 0; c < columns; c++) {
                var part = items.slice(c * per, (c + 1) * per);
                if (part.length) groups.push(part);
            }
        } else {
            groups.push(items);
        }

        var legendHtml = '';
        if (Array.isArray(opts.legend) && opts.legend.length) {
            legendHtml = '<span class="ui-chart__legend">' + opts.legend.map(function (l) {
                var shape = l.shape === 'mark' ? ' ui-chart__key--mark' : (l.shape === 'bar' ? ' ui-chart__key--bar' : '');
                var tone = l.tone && l.tone !== 'accent' ? ' ui-chart__key--' + l.tone : '';
                return '<span><i class="ui-chart__key' + shape + tone + '"></i>' + escHtml(l.label) + '</span>';
            }).join('') + '</span>';
        }

        var html = '';
        if (opts.title || legendHtml) {
            html += '<div class="ui-chart__head">' +
                (opts.title ? '<b class="ui-chart__title">' + escHtml(opts.title) + '</b>' : '') + legendHtml + '</div>';
        }
        html += '<div class="ui-chart__cols' + (columns > 1 ? ' ui-chart__cols--' + columns : '') + '">' + groups.map(function (group) {
            return '<div class="ui-chart__col">' + group.map(function (it) {
                var rate = Math.max(0, Math.min(100, Number(it.value) || 0));
                var hasCmp = it.compare != null && it.compare !== '';
                var cmpRate = hasCmp ? Math.max(0, Math.min(100, Number(it.compare) || 0)) : null;
                var valText = it.valueText != null ? it.valueText : rate.toFixed(1);
                var cmpText = hasCmp ? (it.compareText != null ? it.compareText : cmpRate.toFixed(1)) : '—';
                var title = it.title || (it.label + '：' + valText + (hasCmp ? ' / ' + cmpText : ''));
                return '<div class="ui-chart__row" title="' + escHtml(title) + '">' +
                    '<span class="ui-chart__label">' + escHtml(it.label) + '</span>' +
                    '<span class="ui-chart__track" aria-hidden="true">' +
                    '<i class="ui-chart__fill" style="width:' + rate.toFixed(1) + '%"></i>' +
                    (hasCmp ? '<i class="ui-chart__bar-mark" style="left:' + cmpRate.toFixed(1) + '%"></i>' : '') +
                    '</span>' +
                    '<span class="ui-chart__num">' +
                    '<span class="ui-chart__val">' + (it.valuePrefix ? '<i>' + escHtml(it.valuePrefix) + '</i>' : '') + '<b>' + escHtml(valText) + '</b></span>' +
                    '<span class="ui-chart__cmp">' + (it.comparePrefix ? '<i>' + escHtml(it.comparePrefix) + '</i>' : '') + escHtml(cmpText) + '</span>' +
                    '</span></div>';
            }).join('') + '</div>';
        }).join('') + '</div>';
        if (opts.note) html += '<p class="ui-chart__note">' + escHtml(opts.note) + '</p>';
        root.innerHTML = html;
        return root;
    }

    function chart(root, options) {
        if (!root) return null;
        var opts = options || {};
        if (opts.type === 'bars') return renderBarChart(root, opts);
        return renderLineChart(root, opts);
    }

    UI.init = init;
    UI.toast = toast;
    UI.openModal = openModal;
    UI.closeModal = closeModal;
    UI.sheetPicker = sheetPicker;
    UI.chart = chart;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { init(); });
    } else {
        init();
    }
})(window);
