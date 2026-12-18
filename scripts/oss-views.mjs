#!/usr/bin/env node
/**
 * 统计某一天的访问量：数 OSS 访问日志里 1×1 像素被请求了多少次。
 *
 * 用法：
 *   node scripts/oss-views.mjs [YYYY-MM-DD]   （自动读本机 .deploy/oss.env；Actions 里用 Secrets）
 *
 * 不传日期就统计昨天（以北京时间算）。
 *
 * 原理：首页每次加载都会拉一次 /assets/px/index.gif?t=随机数，
 * 这个请求不带缓存，所以「一条日志 ≈ 一次打开页面」。
 * 日志是每小时批量写入 logs/ 目录的，所以当天数据要等到第二天才完整。
 */
import crypto from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadOssEnv } from './oss-env.mjs';

loadOssEnv();

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const AK = process.env.OSS_AK;
const SK = process.env.OSS_SK;
const BUCKET = process.env.OSS_BUCKET || 'zdy-zmodel';
const EP = process.env.OSS_ENDPOINT || 'oss-cn-hangzhou.aliyuncs.com';
const PIXEL = 'assets/px/';

if (!AK || !SK) {
    console.error('缺参数：需要 OSS_AK / OSS_SK');
    process.exit(1);
}

/** 北京时间下的「昨天」 */
function defaultDate() {
    const now = new Date(Date.now() + 8 * 3600 * 1000 - 86400000);
    return now.toISOString().slice(0, 10);
}

const date = process.argv[2] || defaultDate();

async function ossGet(key, query) {
    const date_ = new Date().toUTCString();
    // 普通查询参数（prefix / max-keys）不参与签名，只有 ?acl 这类子资源才要
    const resource = `/${BUCKET}/${key}`;
    const sig = crypto.createHmac('sha1', SK).update(`GET\n\n\n${date_}\n${resource}`).digest('base64');
    const url = `https://${BUCKET}.${EP}/${key}${query ? '?' + query : ''}`;
    const r = await fetch(url, { headers: { Date: date_, Authorization: `OSS ${AK}:${sig}` } });
    if (!r.ok) throw new Error(`${r.status} ${key}`);
    return r.text();
}

/* 日志是扁平命名，而且前面带桶名：logs/zdy-zmodel2026-12-05-00-00-00-xxxx
   所以先按 logs/ 列出来，再挑包含当天日期的 */
let keys = [];
let marker = '';
for (let page = 0; page < 20; page += 1) {
    const q = `prefix=logs/&max-keys=1000${marker ? '&marker=' + encodeURIComponent(marker) : ''}`;
    const xml = await ossGet('', q);
    const batch = [...xml.matchAll(/<Key>([^<]+)<\/Key>/g)].map((m) => m[1]);
    keys = keys.concat(batch.filter((k) => k.includes(date)));
    const next = (xml.match(/<NextMarker>([^<]+)<\/NextMarker>/) || [])[1];
    if (!/<IsTruncated>true/.test(xml) || !next) break;
    marker = next;
}

if (!keys.length) {
    console.log(`logs/${date}* 下还没有日志（日志每小时生成一次，昨天之后才完整）`);
    process.exit(0);
}

let views = 0;
let allRequests = 0;
let lines = 0;

for (const key of keys) {
    const text = await ossGet(key);
    for (const line of text.split('\n')) {
        if (!line.trim()) continue;
        lines += 1;
        allRequests += 1;
        if (line.includes(PIXEL)) views += 1;
    }
}

/* 写进 data/views.json，保留最近 30 天 */
const outPath = join(root, 'data/views.json');
let hist = [];
try { hist = JSON.parse(readFileSync(outPath, 'utf8')); } catch (e) { }
if (!Array.isArray(hist)) hist = [];

const rec = { date, views, requests: allRequests };
const idx = hist.findIndex((x) => x && x.date === date);
if (idx >= 0) hist[idx] = rec;
else hist.push(rec);
hist = hist.sort((a, b) => (a.date < b.date ? -1 : 1)).slice(-30);

writeFileSync(outPath, JSON.stringify(hist, null, 1) + '\n', 'utf8');

console.log(JSON.stringify(rec, null, 2));
console.log('已写入 data/views.json，共 ' + hist.length + ' 天记录');
