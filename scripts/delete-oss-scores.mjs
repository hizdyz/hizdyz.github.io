#!/usr/bin/env node
/**
 * 从阿里云 OSS 下架已归档的成绩文件：scores/scores.json 与 scores/scores-ai.json。
 * 成绩现已归档到 data/scores-history/（随主仓走 GitHub Pages），线上页面不再从 OSS 取数。
 *
 * 用法（自动读本机 /root/projects/.deploy/oss.env，也可用 OSS_AK / OSS_SK 覆盖）：
 *   node scripts/delete-oss-scores.mjs
 */
import crypto from 'node:crypto';
import { loadOssEnv } from './oss-env.mjs';

loadOssEnv();

const AK = process.env.OSS_AK;
const SK = process.env.OSS_SK;
const BUCKET = process.env.OSS_BUCKET || 'zdy-zmodel';
const EP = process.env.OSS_ENDPOINT || 'oss-cn-hangzhou.aliyuncs.com';
const KEYS = ['scores/scores.json', 'scores/scores-ai.json'];

if (!AK || !SK) {
    console.error('缺参数：需要 OSS_AK / OSS_SK（本机 .deploy/oss.env 或环境变量）');
    process.exit(1);
}

let failed = false;
for (const key of KEYS) {
    const date = new Date().toUTCString();
    const sig = crypto.createHmac('sha1', SK)
        .update(`DELETE\n\n\n${date}\n/${BUCKET}/${key}`)
        .digest('base64');
    const url = `https://${BUCKET}.${EP}/${key}`;
    const res = await fetch(url, {
        method: 'DELETE',
        headers: { Date: date, Authorization: `OSS ${AK}:${sig}` },
    });
    if (res.ok || res.status === 204 || res.status === 404) {
        console.log(`已下架（${res.status === 404 ? '本来就不存在' : res.status}）：${url}`);
    } else {
        failed = true;
        console.error(`下架失败 ${res.status}：${url}`, (await res.text()).slice(0, 200));
    }
}
if (failed) process.exit(1);
