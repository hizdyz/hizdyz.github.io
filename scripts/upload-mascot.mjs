#!/usr/bin/env node
/**
 * 把 assets/mascot/ 上传到阿里云 OSS。
 *
 * 用法：
 *   node scripts/upload-mascot.mjs
 *   （自动读本机 /root/projects/.deploy/oss.env；也可临时用 OSS_AK=... 覆盖）
 *
 * 环境变量：
 *   OSS_AK        AccessKey ID
 *   OSS_SK        AccessKey Secret
 *   OSS_BUCKET    Bucket 名，如 zdy-zmodel
 *   OSS_ENDPOINT  地域域名，默认 oss-cn-hangzhou.aliyuncs.com
 *
 * 上传时的规则：
 *   - 路径前缀 assets/mascot/，和站内路径一致
 *   - Cache-Control 设成一年 + immutable，同一台设备只下载一次
 *   - Content-Type 按扩展名给对（webp / json / js / moc3）
 *
 * 上传完记得把 AccessKey 删掉。
 */
import crypto from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadOssEnv } from './oss-env.mjs';

loadOssEnv();

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(root, 'assets/mascot');
const PREFIX = 'assets/mascot/';

const AK = process.env.OSS_AK;
const SK = process.env.OSS_SK;
const BUCKET = process.env.OSS_BUCKET;
const EP = process.env.OSS_ENDPOINT || 'oss-cn-hangzhou.aliyuncs.com';

if (!AK || !SK || !BUCKET) {
    console.error('缺参数：需要 OSS_AK / OSS_SK / OSS_BUCKET');
    process.exit(1);
}

const MIME = {
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.webp': 'image/webp',
    '.png': 'image/png',
    '.moc3': 'application/octet-stream',
};

function sign(method, key, contentType, date) {
    const sts = `${method}\n\n${contentType}\n${date}\n/${BUCKET}/${key}`;
    return crypto.createHmac('sha1', SK).update(sts).digest('base64');
}

function walk(dir, out = []) {
    for (const name of readdirSync(dir)) {
        const p = join(dir, name);
        if (statSync(p).isDirectory()) walk(p, out);
        else out.push(p);
    }
    return out;
}

const files = walk(SRC);
let ok = 0;
let bytes = 0;
const failed = [];

for (const file of files) {
    const rel = relative(SRC, file).split('\\').join('/');
    const key = PREFIX + rel;
    const body = readFileSync(file);
    const ext = file.slice(file.lastIndexOf('.'));
    const contentType = MIME[ext] || 'application/octet-stream';
    const date = new Date().toUTCString();

    const res = await fetch(`https://${BUCKET}.${EP}/${encodeURI(key)}`, {
        method: 'PUT',
        headers: {
            Date: date,
            'Content-Type': contentType,
            'Cache-Control': 'public, max-age=31536000, immutable',
            Authorization: `OSS ${AK}:${sign('PUT', key, contentType, date)}`,
        },
        body,
    });

    if (res.ok) {
        ok += 1;
        bytes += body.length;
    } else {
        failed.push(`${key} → ${res.status}`);
        console.error('失败', key, res.status, (await res.text()).slice(0, 200));
    }
}

console.log(`上传完成 ${ok}/${files.length}，共 ${(bytes / 1048576).toFixed(1)} MB`);
if (failed.length) {
    console.error('有文件失败：');
    failed.forEach((f) => console.error('  ' + f));
    process.exit(1);
}
console.log(`访问域名：https://${BUCKET}.${EP}/`);
