#!/usr/bin/env node
/**
 * 把内容仓（hizdyz/ZDYZ_unofficial_content）的内容同步进主仓。
 * 只同步内容文件：notices / lost / materials / schedule / site-holiday + assets/lost。
 * 用法：node scripts/sync-content.mjs <内容仓目录>
 * 不做删除：内容仓删掉的失物图片会在主仓留成孤儿文件，不影响页面。
 */
import {
    readFileSync, writeFileSync, existsSync, readdirSync, copyFileSync, mkdirSync,
} from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const content = process.argv[2];

if (!content) {
    console.error('用法：node scripts/sync-content.mjs <内容仓目录>');
    process.exit(1);
}
if (!existsSync(content)) {
    console.error(`内容仓目录不存在：${content}`);
    process.exit(1);
}

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const changed = [];

function fail(msg) {
    console.error(`❌ ${msg}`);
    process.exit(1);
}

function readContentJson(rel) {
    const p = join(content, rel);
    if (!existsSync(p)) fail(`内容仓缺少 ${rel}`);
    try {
        return readJson(p);
    } catch (e) {
        fail(`内容仓 ${rel} 解析失败：${e.message}`);
    }
}

/* ---------------- data/*.json ---------------- */
for (const f of ['notices.json', 'lost.json', 'materials.json', 'schedule.json']) {
    const rel = `data/${f}`;
    readContentJson(rel);
    const src = join(content, rel);
    const dst = join(root, rel);
    const before = existsSync(dst) ? readFileSync(dst) : null;
    const after = readFileSync(src);
    if (!before || !before.equals(after)) {
        writeFileSync(dst, after);
        changed.push(rel);
    }
}

/* ---------------- site-holiday.json → site.json.holiday ---------------- */
const holidayDoc = readContentJson('data/site-holiday.json');
if (!holidayDoc.holiday || typeof holidayDoc.holiday !== 'object' || Array.isArray(holidayDoc.holiday)) {
    fail('data/site-holiday.json 需要是 { "holiday": { ... } }');
}

const sitePath = join(root, 'data/site.json');
if (!existsSync(sitePath)) fail('主仓缺少 data/site.json');
let site;
try {
    site = readJson(sitePath);
} catch (e) {
    fail(`data/site.json 解析失败：${e.message}`);
}
const beforeSite = readFileSync(sitePath, 'utf8');
site.holiday = holidayDoc.holiday;
const afterSite = JSON.stringify(site, null, 2) + '\n';
if (beforeSite !== afterSite) {
    writeFileSync(sitePath, afterSite);
    changed.push('data/site.json（holiday）');
}

/* ---------------- assets/lost ---------------- */
const srcDir = join(content, 'assets/lost');
const dstDir = join(root, 'assets/lost');
if (!existsSync(srcDir)) fail('内容仓缺少 assets/lost/');
mkdirSync(dstDir, { recursive: true });

for (const entry of readdirSync(srcDir, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const src = join(srcDir, entry.name);
    const dst = join(dstDir, entry.name);
    const before = existsSync(dst) ? readFileSync(dst) : null;
    const after = readFileSync(src);
    if (!before || !before.equals(after)) {
        copyFileSync(src, dst);
        changed.push(`assets/lost/${entry.name}`);
    }
}

if (changed.length) {
    console.log('已同步：');
    changed.forEach((x) => console.log(`  ${x}`));
} else {
    console.log('内容仓与主仓一致，无需改动');
}
