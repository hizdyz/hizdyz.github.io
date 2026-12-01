#!/usr/bin/env node
/**
 * 抓一次 DeepSeek 余额，写成 data/balance.json。
 * 只在 GitHub Actions 里跑——key 来自仓库 secret，绝不进前端。
 * 用法：DEEPSEEK_API_KEY=sk-xxx node scripts/fetch-balance.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const key = process.env.DEEPSEEK_API_KEY;

if (!key) {
    console.log('没有配置 DEEPSEEK_API_KEY，跳过（在仓库 Settings → Secrets 里加）。');
    process.exit(0);
}

const res = await fetch('https://api.deepseek.com/user/balance', {
    headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' }
});

if (!res.ok) {
    console.error(`DeepSeek API 返回 ${res.status}，余额没抓到。`);
    process.exit(1);
}

const data = await res.json();
const info = (data.balance_infos || [])[0] || {};
const num = (v) => Math.round(Number(v || 0) * 100) / 100;

const total = num(info.total_balance);
const now = new Date().toISOString();

/* 保留历史快照，页面用它算「花了多少」：余额只降不升，涨了就是充值 */
let history = [];
try {
    const old = JSON.parse(readFileSync(join(root, 'data/balance.json'), 'utf8'));
    if (Array.isArray(old.history)) history = old.history;
} catch (e) { }

history.push({ t: now, total });
if (history.length > 120) history = history.slice(-120);   // 最多留 120 个点

const snapshot = {
    updated: now,
    available: Boolean(data.is_available),
    currency: info.currency || 'CNY',
    total,
    toppedUp: num(info.topped_up_balance),
    granted: num(info.granted_balance),
    history
};

writeFileSync(join(root, 'data/balance.json'), JSON.stringify(snapshot, null, 2) + '\n', 'utf8');
console.log(`余额 ${snapshot.currency} ${total}，历史 ${history.length} 个点`);
