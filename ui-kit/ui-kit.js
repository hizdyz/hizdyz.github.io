/* ============================================================
   ZDYZ Unofficial · UI Kit 交互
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

    UI.init = init;
    UI.toast = toast;
    UI.openModal = openModal;
    UI.closeModal = closeModal;
    UI.sheetPicker = sheetPicker;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { init(); });
    } else {
        init();
    }
})(window);
