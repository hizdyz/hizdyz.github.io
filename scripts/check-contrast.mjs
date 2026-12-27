#!/usr/bin/env node
/**
 * 对比度检查：把「颜色能不能看清」变成可复跑的检查。
 * 只读 theme.css 里的 token，不碰页面。
 * 用法：node scripts/check-contrast.mjs
 *
 * 阈值：
 *   正文/标签文字  4.5:1（WCAG AA 普通文本）
 *   大字号（≥24px） 3:1
 *   交互控件边界   3:1（WCAG 1.4.11）
 */
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const css = readFileSync(join(root, 'assets', 'css', 'theme.css'), 'utf8');

/* ---------- 解析 ---------- */
function blockAt(text, marker, from = 0) {
    const i = text.indexOf(marker, from);
    if (i < 0) return '';
    const open = text.indexOf('{', i);
    let depth = 0;
    for (let k = open; k < text.length; k++) {
        if (text[k] === '{') depth++;
        else if (text[k] === '}') {
            depth--;
            if (depth === 0) return text.slice(open + 1, k);
        }
    }
    return '';
}

const vars = (t) => Object.fromEntries([...t.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));

const darkStart = css.indexOf('@media (prefers-color-scheme: dark)');
const lightRoot = vars(blockAt(css, ':root {'));
const darkRoot = vars(blockAt(css.slice(darkStart), ':root {'));
const themes = [
    { name: '默认浅色', t: lightRoot },
    { name: '纸感', t: vars(blockAt(css, 'html[data-theme="ink"] {')) },
    { name: '深色', t: darkRoot }
];

/* 可选主题色（html[data-accent]）：浅色 / 深色各验文字强调色（--accent-ink）与淡底标签。
   浅色下 --accent 是取样亮色，只用于填充/图形，不直接做文字；文字一律用 --accent-ink。 */
const ACCENTS = [
    { key: 'cyan', label: '青' },
    { key: 'green', label: '绿' },
    { key: 'orange', label: '橙' },
    { key: 'purple', label: '紫' },
    { key: 'pink', label: '玫红' }
];
const accentBlock = (text, key) => vars(blockAt(text, `html[data-accent="${key}"]:not([data-theme="ink"]):not([data-fx="on"]) {`));
const accentThemes = ACCENTS.flatMap(({ key, label }) => [
    { name: `浅色·${label}`, t: { ...lightRoot, ...accentBlock(css, key) } },
    { name: `深色·${label}`, t: { ...darkRoot, ...accentBlock(css, key), ...accentBlock(css.slice(darkStart), key) } }
]);

/* ---------- 颜色工具 ---------- */
function resolveVar(theme, value, depth = 0) {
    const m = /^var\((--[\w-]+)\)$/.exec(String(value || '').trim());
    if (!m || depth > 6) return value;
    return resolveVar(theme, theme[m[1]], depth + 1);
}
const hex = (v) => {
    const m = /^#([0-9a-f]{6})$/i.exec(v || '');
    return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : null;
};
const rgba = (v) => {
    const m = /^rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)$/.exec(v || '');
    return m ? [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]] : null;
};
const over = (fg, bg) => [0, 1, 2].map((i) => Math.round(fg[i] * fg[3] + bg[i] * (1 - fg[3])));
const lum = (rgb) => {
    const f = (c) => {
        const s = c / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
};
const ratio = (a, b) => {
    const [hi, lo] = lum(a) > lum(b) ? [lum(a), lum(b)] : [lum(b), lum(a)];
    return (hi + 0.05) / (lo + 0.05);
};

/* ---------- 检查 ---------- */
const fails = [];

function check(theme, label, fgVar, bgVar, need) {
    const t = theme.t;
    const card = hex(t['--card']);
    const bg = bgVar === 'card' ? card : hex(t[bgVar]);
    if (!card || !bg) {
        fails.push(`${theme.name} · ${label}：找不到 --card 或 ${bgVar}`);
        return;
    }

    let fg = hex(resolveVar(t, t[fgVar]));
    if (!fg) {
        const r = rgba(resolveVar(t, t[fgVar]));
        if (!r) {
            fails.push(`${theme.name} · ${label}：${fgVar} 不是可解析的颜色`);
            return;
        }
        fg = over(r, bg);
    }

    const r = ratio(fg, bg);
    const ok = r >= need;
    console.log(`${ok ? '✅' : '❌'} ${theme.name.padEnd(6)} ${label.padEnd(18)} ${r.toFixed(2)}:1  (需 ${need})`);
    if (!ok) fails.push(`${theme.name} · ${label}：${r.toFixed(2)}:1，低于 ${need}`);
}

/** 标签文字压在自己的淡底上（淡底要先和卡片合成） */
function checkOnSoft(theme, label, fgVar, softVar, need) {
    const t = theme.t;
    const card = hex(t['--card']);
    const fg = hex(resolveVar(t, t[fgVar]));
    const soft = rgba(resolveVar(t, t[softVar]));
    if (!card || !fg || !soft) {
        fails.push(`${theme.name} · ${label}：--${fgVar.replace('--', '')} 或 ${softVar} 不可解析`);
        return;
    }
    const bg = over(soft, card);
    const r = ratio(fg, bg);
    const ok = r >= need;
    console.log(`${ok ? '✅' : '❌'} ${theme.name.padEnd(6)} ${label.padEnd(18)} ${r.toFixed(2)}:1  (需 ${need})`);
    if (!ok) fails.push(`${theme.name} · ${label}：${r.toFixed(2)}:1，低于 ${need}`);
}

for (const theme of themes) {
    check(theme, '正文 ink', '--ink', 'card', 4.5);
    check(theme, '次要 muted', '--muted', 'card', 4.5);
    check(theme, '文字 accent-ink', '--accent-ink', 'card', 4.5);
    check(theme, '警告 warn', '--warn', 'card', 4.5);
    check(theme, '成功 ok', '--ok', 'card', 4.5);
    checkOnSoft(theme, '标签·主色', '--accent-ink', '--accent-soft', 4.5);
    checkOnSoft(theme, '标签·警告', '--warn', '--warn-soft', 4.5);
    checkOnSoft(theme, '标签·成功', '--ok', '--ok-soft', 4.5);
    check(theme, '控件边框', '--line-control', 'card', 3);
    check(theme, '深色卡片层次', '--card', '--bg', 1.0);
    console.log('');
}

for (const theme of accentThemes) {
    check(theme, '文字 accent-ink', '--accent-ink', 'card', 4.5);
    checkOnSoft(theme, '标签·主色', '--accent-ink', '--accent-soft', 4.5);
    console.log('');
}

if (fails.length) {
    console.log(`❌ ${fails.length} 项不达标：`);
    fails.forEach((f) => console.log('   ' + f));
    process.exit(1);
}
console.log('✅ 对比度检查通过');
