/**
 * 读取本机 OSS 配置（AK/SK/Bucket/Endpoint）。
 * 优先级：已有环境变量 > OSS_ENV_FILE 指定的文件 > 常见默认位置。
 *
 * 默认位置：<仓库上级>/.deploy/oss.env（本项目即 /root/projects/.deploy/oss.env）
 * 这个文件不进仓库、权限 600；轮换 AK 只改它。
 */
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

export function loadOssEnv() {
    if (process.env.OSS_AK && process.env.OSS_SK) return;

    const candidates = [
        process.env.OSS_ENV_FILE,
        join(root, '..', '.deploy', 'oss.env'),
        join(root, '.oss.env'),
        join(process.env.HOME || '', '.config', 'zdyz', 'oss.env'),
    ].filter(Boolean);

    for (const p of candidates) {
        if (!existsSync(p)) continue;
        let text;
        try {
            text = readFileSync(p, 'utf8');
        } catch (e) {
            continue;
        }
        for (const raw of text.split('\n')) {
            const line = raw.trim();
            if (!line || line.startsWith('#')) continue;
            const m = line.match(/^([A-Z0-9_]+)\s*=\s*(.*)$/);
            if (!m) continue;
            let v = m[2].trim();
            if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
                v = v.slice(1, -1);
            }
            if (!process.env[m[1]]) process.env[m[1]] = v;
        }
        return;
    }
}
