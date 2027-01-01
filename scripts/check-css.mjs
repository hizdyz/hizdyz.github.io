#!/usr/bin/env node
/**
 * 样式归属检查：页面内联样式不允许再定义 base.css 里已有的组件选择器。
 * 规则：theme.css 只放 token，base.css 放公共组件，页面只放独有样式。
 * 用法：node scripts/check-css.mjs
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function selectors(css) {
    const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const out = new Set();
    // 跳过 @keyframes 内部
    const noKeyframes = clean.replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
    for (const m of noKeyframes.matchAll(/([^{}]+)\{/g)) {
        const sel = m[1].trim();
        if (!sel || sel.startsWith('@')) continue;
        sel.split(',').forEach((part) => {
            const p = part.trim();
            if (!p || /^\d+%$/.test(p) || p === 'from' || p === 'to') return;
            out.add(p.replace(/\s+/g, ' '));
        });
    }
    return out;
}

const base = selectors(readFileSync(join(root, 'assets', 'css', 'base.css'), 'utf8'));
const kit = new Set([...selectors(readFileSync(join(root, 'ui-kit', 'ui-kit.css'), 'utf8'))].filter((s) => s.includes('.ui-')));
const problems = [];

/* 这些页面故意自带一套样式，不参与归属检查：
   poster.html   截图用海报
   cell-division.html  独立的 Canvas 演示，不跟随站点主题
   poem-*.html         诗歌页，课本排版，样式在 poem.css
   fx-lab.html         雪景实验室，独立样式，不跟主题
   fireworks.html      「夜空烟花 · 2027」纯享版，独立样式，不跟主题
   white.html          White 故障信号隐藏页（WebGL 特效页），独立样式，不跟主题
   gyro.html           陀螺仪回正演示（临时测试页），独立样式，不跟主题
   entry.html          录入工具（tools/），独立页面 */
const STANDALONE = new Set(['poster.html', 'cell-division.html', 'english-writing.html', 'mascot.html', 'poem-road-not-taken.html', 'moon.html', 'fx-lab.html', 'fireworks.html', 'white.html', 'gyro.html', 'entry.html']);

/* 页面分布在根目录与 pages / special / tools / ui-kit 下 */
const SCAN_DIRS = [root, join(root, 'pages'), join(root, 'special'), join(root, 'tools'), join(root, 'ui-kit')];
for (const dir of SCAN_DIRS) {
    if (!existsSync(dir)) continue;
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.html'))) {
        if (STANDALONE.has(file)) continue;
        const abs = join(dir, file);
        const rel = relative(root, abs).split('\\').join('/');
        const html = readFileSync(abs, 'utf8');
        const m = html.match(/<style>([\s\S]*?)<\/style>/);
        if (!m) continue;
        const page = selectors(m[1]);
        const dup = [...page].filter((sel) => base.has(sel));
        const dupKit = [...page].filter((sel) => kit.has(sel));
        if (dup.length) problems.push({ file: rel, kind: 'base.css', dup });
        if (dupKit.length) problems.push({ file: rel, kind: 'ui-kit.css', dup: dupKit });
    }
}

if (problems.length) {
    for (const { file, kind, dup } of problems) {
        console.log(`❌ ${file} 重复定义了 ${kind} 里的选择器：`);
        dup.forEach((d) => console.log(`    ${d}`));
    }
    console.log('\n公共组件样式请放 ui-kit/ui-kit.css，页面只保留自己的布局。');
    process.exit(1);
}

console.log('✅ 样式归属检查通过：页面没有重复定义公共组件');
