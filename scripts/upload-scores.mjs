#!/usr/bin/env node
/**
 * 把 data/scores.json 上传到阿里云 OSS（成绩查询页从这里取数据）。
 *
 * 用法：
 *   node scripts/upload-scores.mjs
 *   （自动读本机 /root/projects/.deploy/oss.env；也可临时用 OSS_AK=... 覆盖）
 *
 * 环境变量：
 *   OSS_AK        AccessKey ID
 *   OSS_SK        AccessKey Secret
 *   OSS_BUCKET    Bucket 名，默认 zdy-zmodel
 *   OSS_ENDPOINT  地域域名，默认 oss-cn-hangzhou.aliyuncs.com
 *
 * 上传位置：scores/scores.json
 *   - Cache-Control: no-cache（每次取最新；页面本身也用 no-store 拉）
 *   - 需要 Bucket 公共读 + CORS（* + GET/HEAD），站点早就配过
 */
import crypto from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadOssEnv } from './oss-env.mjs';

loadOssEnv();

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILE = join(root, 'data/scores.json');
const KEY = 'scores/scores.json';

const AK = process.env.OSS_AK;
const SK = process.env.OSS_SK;
const BUCKET = process.env.OSS_BUCKET || 'zdy-zmodel';
const EP = process.env.OSS_ENDPOINT || 'oss-cn-hangzhou.aliyuncs.com';

if (!AK || !SK) {
    console.error('缺参数：需要 OSS_AK / OSS_SK（可选 OSS_BUCKET / OSS_ENDPOINT）');
    process.exit(1);
}

let body;
try {
    body = readFileSync(FILE);
} catch (e) {
    console.error(`读不到 ${FILE}：先跑 python3 scripts/import-scores.py 生成`);
    process.exit(1);
}

const contentType = 'application/json; charset=utf-8';
const date = new Date().toUTCString();
const sts = `PUT\n\n${contentType}\n${date}\n/${BUCKET}/${KEY}`;
const sig = crypto.createHmac('sha1', SK).update(sts).digest('base64');

const url = `https://${BUCKET}.${EP}/${KEY}`;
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
    console.error('上传失败', res.status, (await res.text()).slice(0, 300));
    process.exit(1);
}

console.log(`已上传 ${FILE}（${(statSync(FILE).size / 1024).toFixed(0)} KB）→ ${url}`);
console.log(`页面取数地址：${url}`);
