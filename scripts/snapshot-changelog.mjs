#!/usr/bin/env node
/**
 * 生成 data/changelog.json 快照。
 * 关于页优先走 GitHub API，拉不到时读这份快照，保证断网也能看到更新记录。
 * 用法：node scripts/snapshot-changelog.mjs [条数]
 */
import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const n = Number(process.argv[2]) || 30;

const out = execSync(
    `git -C "${root}" log -${n} --pretty=format:%h|%ad|%s --date=format:%Y-%m-%d`,
    { encoding: 'utf8' }
);

const commits = out.split('\n').filter(Boolean).map((line) => {
    const [id, date, msg] = line.split('|');
    return { id, date, msg };
});

writeFileSync(
    join(root, 'data/changelog.json'),
    JSON.stringify({ updated: commits[0]?.date || '', commits }, null, 2) + '\n',
    'utf8'
);

console.log(`已写入 ${commits.length} 条提交记录`);
