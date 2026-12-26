#!/usr/bin/env node
/**
 * 把 data/scores-history/ 里的历史成绩上传到阿里云 OSS（历史成绩页从这里取数）。
 *
 * 目录约定（本地目录已 gitignore）：
 *   data/scores-history/index.json       场次清单 { "exams": [{ "id", "name", "date", "updated", ... }] }
 *   data/scores-history/<id>.json        每场成绩，结构同 scores.json（exam / analysis / students）
 *
 * 上传位置：scores/history/index.json 与 scores/history/<id>.json
 * 用法：node scripts/upload-history.mjs
 * 环境变量：同 upload-scores.mjs（OSS_AK / OSS_SK，可选 OSS_BUCKET / OSS_ENDPOINT）
 */
import crypto from 'node:crypto';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadOssEnv } from './oss-env.mjs';

loadOssEnv();

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = join(root, 'data/scores-history');
const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,48}$/;

const AK = process.env.OSS_AK;
const SK = process.env.OSS_SK;
const BUCKET = process.env.OSS_BUCKET || 'zdy-zmodel';
const EP = process.env.OSS_ENDPOINT || 'oss-cn-hangzhou.aliyuncs.com';

if (!AK || !SK) {
    console.error('缺参数：需要 OSS_AK / OSS_SK（可选 OSS_BUCKET / OSS_ENDPOINT）');
    process.exit(1);
}

const indexPath = join(DIR, 'index.json');
if (!existsSync(indexPath)) {
    console.error(`读不到 ${indexPath}：先准备 data/scores-history/index.json`);
    process.exit(1);
}

let idx;
try {
    idx = JSON.parse(readFileSync(indexPath, 'utf8'));
} catch (e) {
    console.error('index.json 解析失败：' + e.message);
    process.exit(1);
}
const exams = Array.isArray(idx) ? idx : (idx && idx.exams);
if (!Array.isArray(exams) || !exams.length) {
    console.error('index.json 需要非空的 exams 数组');
    process.exit(1);
}

const names = ['index.json'];
for (const ex of exams) {
    if (!ex || !ID_RE.test(String(ex.id || ''))) {
        console.error(`exams 里有不合法的 id：${JSON.stringify(ex && ex.id)}（只能用字母数字 . _ -）`);
        process.exit(1);
    }
    names.push(`${ex.id}.json`);
}

const contentType = 'application/json; charset=utf-8';

async function put(name) {
    const file = join(DIR, name);
    if (!existsSync(file)) {
        console.error(`缺少 ${file}`);
        process.exit(1);
    }
    const body = readFileSync(file);
    const key = `scores/history/${name}`;
    const date = new Date().toUTCString();
    const sts = `PUT\n\n${contentType}\n${date}\n/${BUCKET}/${key}`;
    const sig = crypto.createHmac('sha1', SK).update(sts).digest('base64');
    const url = `https://${BUCKET}.${EP}/${key}`;
    const res = await fetch(url, {
        method: 'PUT',
        headers: {
            Date: date,
            'Content-Type': contentType,
            'Cache-Control': 'no-cache',
            Authorization: `OSS ${AK}:${sig}`,
        },
        body,
    });
    if (!res.ok) {
        console.error(`上传失败 ${name}`, res.status, (await res.text()).slice(0, 300));
        process.exit(1);
    }
    console.log(`已上传 ${name}（${(statSync(file).size / 1024).toFixed(0)} KB）→ ${url}`);
}

for (const name of names) await put(name);
console.log(`历史成绩索引：https://${BUCKET}.${EP}/scores/history/index.json`);
