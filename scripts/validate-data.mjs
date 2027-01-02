#!/usr/bin/env node
/**
 * 数据校验：把 README 里的整理规则变成能自动跑的检查。
 * 用法：node scripts/validate-data.mjs
 * 有 error 时退出码 1，GitHub Actions 会拦下。
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const warns = [];

const read = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const err = (msg) => errors.push(msg);
const warn = (msg) => warns.push(msg);

const MM_DD = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const YMD = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const ISO_CN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?\+08:00$/;
const PHONE = /\b1[3-9]\d{9}\b/;
const IDCARD = /\b\d{17}[\dXx]\b/;

const TAGS = ['校方', '教务', '德育', '校园', '校庆', '站点', '放假', '返校', '调课', '考试', '截止', '活动', '上线'];
const GRADES = ['全校', '高三', '高二', '高一', '高一高二'];
const LEVELS = [0, 1, 2, 3]; // 0 本站 / 1 官方 / 2 老师 / 3 投稿

/** 所有文本字段都不能出现手机号、身份证号 */
function privacyCheck(label, obj) {
  const walk = (v, path) => {
    if (typeof v === 'string') {
      if (PHONE.test(v)) err(`${label}${path} 出现手机号，联系方式只写班级或姓名`);
      if (IDCARD.test(v)) err(`${label}${path} 出现身份证号`);
    } else if (Array.isArray(v)) {
      v.forEach((x, i) => walk(x, `${path}[${i}]`));
    } else if (v && typeof v === 'object') {
      Object.entries(v).forEach(([k, x]) => walk(x, `${path}.${k}`));
    }
  };
  walk(obj, '');
}

/* ---------------- site.json ---------------- */
try {
  const site = read('data/site.json');
  const h = site.holiday || {};
  for (const k of ['start', 'return', 'termStart']) {
    if (h[k] && !ISO_CN.test(h[k])) err(`site.holiday.${k} 需要是 2026-11-30T10:45:00+08:00 这种格式`);
  }
  (site.grades || []).forEach((g, i) => {
    // 假期可信度：official（正式）/ verbal（口头）/ guess（传闻）
    const CONF = ['official', 'verbal', 'guess'];
    const CONF_ALL = ['official', 'verbal', 'guess'];
    if (h.confidence && !CONF_ALL.includes(h.confidence)) {
      err(`site.holiday.confidence 只能是 ${CONF_ALL.join(' / ')}`);
    }
    if (h.confidence === 'verbal' && !h.source) {
      err('口头通知（verbal）必须写 site.holiday.source，例如「班主任」「年级组」');
    }
    if (h.confidence === 'guess' && h.start) {
      warn('传闻（guess）不要写具体 start，界面不会用它倒计时');
    }

    if (g.holiday && g.holiday.confidence && !CONF.includes(g.holiday.confidence)) {
      err(`site.grades[${i}].holiday.confidence 只能是 ${CONF.join(' / ')}`);
    }
    if (g.holiday && g.holiday.start && !YMD.test(g.holiday.start)) {
      err(`site.grades[${i}].holiday.start 需要 YYYY-MM-DD`);
    }
  });
  if (!site.contact?.mail) err('site.contact.mail 不能为空');
} catch (e) {
  err(`data/site.json 解析失败：${e.message}`);
}

/* ---------------- notices.json ---------------- */
try {
  const d = read('data/notices.json');
  const ids = new Set();

  (d.news || []).forEach((n, i) => {
    const at = `notices.news[${i}]${n.id ? `(${n.id})` : ''}`;
    if (!n.id) err(`${at} 缺少 id`);
    else if (ids.has(n.id)) err(`${at} id 重复`);
    else ids.add(n.id);

    if (!n.title) err(`${at} 缺少 title`);
    if (!n.source) err(`${at} 缺少 source`);
    if (!n.summary) err(`${at} 缺少 summary`);

    if (!MM_DD.test(n.date || '')) err(`${at}.date 需要 MM-DD，现在是「${n.date}」`);
    if (n.updated && !MM_DD.test(n.updated)) err(`${at}.updated 需要 MM-DD`);
    if (n.until && !YMD.test(n.until)) err(`${at}.until 需要 YYYY-MM-DD`);

    if (TAGS.indexOf(n.tag) < 0) err(`${at}.tag「${n.tag}」不在词表里（见 README 标签词表）`);
    if (n.grade && GRADES.indexOf(n.grade) < 0) err(`${at}.grade「${n.grade}」不在 ${GRADES.join('/')} 里`);
    if (n.level !== undefined && LEVELS.indexOf(n.level) < 0) err(`${at}.level 只能是 0-3`);
    if (n.status && ['active', 'revoked'].indexOf(n.status) < 0) err(`${at}.status 只能是 active 或 revoked`);

    if (n.changes) {
      if (!Array.isArray(n.changes)) err(`${at}.changes 要是数组`);
      else {
        n.changes.forEach((c, j) => {
          if (!MM_DD.test(c.date || '')) err(`${at}.changes[${j}].date 需要 MM-DD`);
          if (!c.text) err(`${at}.changes[${j}].text 不能为空`);
        });
        if (!n.updated) err(`${at} 有变更记录就必须写 updated（页面靠它显示「更新 X」）`);
      }
    }

    if (/[！!]/.test(n.title)) warn(`${at}.title 用了感叹号，规范里不用`);
    if (/紧急|速看|必看/.test(n.title)) warn(`${at}.title 用了「紧急/速看」，真的紧急请放 today`);
  });

  (d.today || []).forEach((t, i) => {
    if (!t.tag) err(`notices.today[${i}] 缺少 tag`);
    if (!t.text) err(`notices.today[${i}] 缺少 text`);
  });

  (d.rumors || []).forEach((r, i) => {
    if (!r.src) err(`notices.rumors[${i}] 缺少 src（来源必须写）`);
    if (!MM_DD.test(r.date || '')) err(`notices.rumors[${i}].date 需要 MM-DD`);
  });

  privacyCheck('notices', d);
} catch (e) {
  err(`data/notices.json 解析失败：${e.message}`);
}

/* ---------------- lost.json ---------------- */
try {
  const d = read('data/lost.json');
  (d.items || []).forEach((it, i) => {
    const at = `lost.items[${i}]「${(it.title || '').slice(0, 12)}」`;
    if (['寻找', '拾到'].indexOf(it.kind) < 0) err(`${at}.kind 只能是 寻找 或 拾到`);
    if (!it.title) err(`${at} 缺少 title`);
    if (!MM_DD.test(it.date || '')) err(`${at}.date 需要 MM-DD`);
    if (!it.contact) err(`${at} 缺少 contact（写「送到高二(8)班」这种）`);
    if (['进行中', '已找回', '待认领', '已上交'].indexOf(it.status) < 0) {
      err(`${at}.status 只能是 进行中 / 已找回 / 待认领 / 已上交`);
    }
    (it.imgs || []).forEach((p) => {
      if (!existsSync(join(root, p))) err(`${at} 图片不存在：${p}`);
    });
  });
  privacyCheck('lost', d);
} catch (e) {
  err(`data/lost.json 解析失败：${e.message}`);
}

/* ---------------- schedule.json ---------------- */
try {
  const d = read('data/schedule.json');
  const days = (d.days || []).length;
  const periods = (d.periods || []).length;
  if (!days || !periods) err('schedule 缺少 days 或 periods');

  const ids = new Set();
  (d.classes || []).forEach((c, i) => {
    const at = `schedule.classes[${i}]${c.name ? `(${c.name})` : ''}`;
    if (!c.id) err(`${at} 缺少 id`);
    else if (ids.has(c.id)) err(`${at} id 重复`);
    else ids.add(c.id);

    if (!c.name) err(`${at} 缺少 name`);
    if (c.rows && c.rows.length > periods) err(`${at}.rows 行数超过 periods`);
    (c.rows || []).forEach((row, r) => {
      if (row.length !== days) err(`${at}.rows[${r}] 有 ${row.length} 格，应该是 ${days} 格`);
    });
  });
} catch (e) {
  err(`data/schedule.json 解析失败：${e.message}`);
}

/* ---------------- materials.json ---------------- */
try {
  const d = read('data/materials.json');
  (d.items || []).forEach((m, i) => {
    const at = `materials.items[${i}]`;
    ['title', 'subject', 'grade', 'type', 'size', 'date'].forEach((k) => {
      if (!m[k]) err(`${at} 缺少 ${k}`);
    });
    if (!MM_DD.test(m.date || '')) err(`${at}.date 需要 MM-DD`);
    if (!m.url) err(`${at} 缺少 url（没有就写 "#"）`);
  });
  privacyCheck('materials', d);
} catch (e) {
  err(`data/materials.json 解析失败：${e.message}`);
}

/* ---------------- tables.json ---------------- */
try {
  const d = read('data/tables.json');
  (d.items || []).forEach((t, i) => {
    const at = `tables.items[${i}]`;
    ['title', 'file', 'date'].forEach((k) => {
      if (!t[k]) err(`${at} 缺少 ${k}`);
    });
    if (!MM_DD.test(t.date || '')) err(`${at}.date 需要 MM-DD`);
    if (t.file && !/^https?:\/\//.test(t.file) && !existsSync(join(root, t.file))) {
      err(`${at}.file 找不到文件：${t.file}`);
    }
  });
  privacyCheck('tables', d);
} catch (e) {
  err(`data/tables.json 解析失败：${e.message}`);
}

/* ---------------- scores.json ---------------- */
/* 成绩数据在阿里云 OSS（scores/scores.json），仓库里不放；本地有这份文件就顺手校验 */
if (existsSync(join(root, 'data/scores.json'))) {
  try {
    const d = read('data/scores.json');
    if (!d.exam || !d.exam.name) err('scores.exam 缺少 name');
    if (!Array.isArray(d.students) || !d.students.length) err('scores.students 为空');
    (d.students || []).forEach((s, i) => {
      const at = `scores.students[${i}]`;
      if (!s.name) err(`${at} 缺少 name`);
      if (!s.no) err(`${at} 缺少 no（考号）`);
    });
    privacyCheck('scores', d);
  } catch (e) {
    err(`data/scores.json 解析失败：${e.message}`);
  }
} else {
  warn('仓库里没有 data/scores.json（成绩数据在 OSS），跳过成绩校验');
}

/* ---------------- scores-history（历史成绩，进主仓由 GitHub Pages 托管，不走 OSS） ---------------- */
/* data/scores-history/：index.json 列场次，<id>.json 是那场的成绩（结构同 scores.json） */
const HISTORY_DIR = 'data/scores-history';
const EXAM_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,48}$/;
if (existsSync(join(root, HISTORY_DIR))) {
  if (!existsSync(join(root, HISTORY_DIR, 'index.json'))) {
    err(`${HISTORY_DIR}/index.json 不存在（历史成绩目录必须有场次清单）`);
  } else {
    try {
      const idx = JSON.parse(readFileSync(join(root, HISTORY_DIR, 'index.json'), 'utf8'));
      const exams = Array.isArray(idx) ? idx : (idx && Array.isArray(idx.exams) ? idx.exams : null);
      if (!Array.isArray(exams) || !exams.length) {
        err(`${HISTORY_DIR}/index.json 需要非空的 exams 数组`);
      } else {
        const seen = new Set();
        exams.forEach((ex, i) => {
          const at = `${HISTORY_DIR}/index.exams[${i}]`;
          if (!ex || !ex.id) {
            err(`${at} 缺少 id`);
            return;
          }
          if (!EXAM_ID_RE.test(String(ex.id))) err(`${at}.id 只能用字母数字 . _ -，最长 49 位`);
          else if (seen.has(String(ex.id))) err(`${at}.id 重复：${ex.id}`);
          else seen.add(String(ex.id));
          if (!ex.name) err(`${at} 缺少 name`);
          if (ex.date != null && ex.date !== '' && !YMD.test(ex.date)) err(`${at}.date 需要 YYYY-MM-DD`);
          if (ex.updated != null && ex.updated !== '' && !YMD.test(ex.updated)) err(`${at}.updated 需要 YYYY-MM-DD`);

          if (EXAM_ID_RE.test(String(ex.id))) {
            const rel = `${HISTORY_DIR}/${ex.id}.json`;
            if (!existsSync(join(root, rel))) {
              err(`${rel} 不存在（清单里有这场考试）`);
            } else {
              try {
                const d = JSON.parse(readFileSync(join(root, rel), 'utf8'));
                if (!d.exam || !d.exam.name) err(`${rel} 缺少 exam.name`);
                if (!Array.isArray(d.students) || !d.students.length) err(`${rel} students 为空`);
                (d.students || []).forEach((s, j) => {
                  const p = `${rel}.students[${j}]`;
                  if (!s.name) err(`${p} 缺少 name`);
                  if (!s.no) err(`${p} 缺少 no（考号）`);
                });
                privacyCheck(rel, d);
              } catch (e) {
                err(`${rel} 解析失败：${e.message}`);
              }
            }
          }
        });
      }
    } catch (e) {
      err(`${HISTORY_DIR}/index.json 解析失败：${e.message}`);
    }
  }
} else {
  warn('仓库里没有 data/scores-history/（历史成绩随主仓走 GitHub Pages），跳过历史成绩校验');
}

/* ---------------- notice.json（首页全屏公告） ---------------- */
try {
  const d = read('data/notice.json');
  if (d.enabled) {
    ['id', 'title', 'body'].forEach((k) => { if (!d[k]) err(`notice.enabled 为 true 时缺少 ${k}`); });
  }
  if (d.date && !MM_DD.test(d.date)) err('notice.date 需要 MM-DD');
  if (d.until && !YMD.test(d.until)) err('notice.until 需要 YYYY-MM-DD');
  privacyCheck('notice', d);
} catch (e) {
  err(`data/notice.json 解析失败：${e.message}`);
}

/* ---------------- 主题 tag / 页面能力 ---------------- */
try {
  const THEME_ENUM = ['default', 'ink', 'snow', 'fireworks', 'sky'];
  const FX_TAGS = ['snow', 'fireworks', 'sky'];
  const navSrc = readFileSync(join(root, 'assets/js/page-nav.js'), 'utf8');
  const block = navSrc.match(/var THEME_TAGS = \{([\s\S]*?)\n\s*\};/);
  if (!block) {
    err('page-nav.js 里找不到 THEME_TAGS 定义');
  } else {
    const found = {};
    const re = /(\w+)\s*:\s*\[([^\]]*)\]/g;
    let m;
    while ((m = re.exec(block[1]))) {
      found[m[1]] = m[2].split(',').map((x) => x.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
    }
    THEME_ENUM.forEach((name) => {
      const list = found[name];
      if (!list) { err(`THEME_TAGS 缺少主题 ${name}`); return; }
      if (list[0] !== name) err(`THEME_TAGS.${name} 的第一项必须是主主题 ${name}`);
      if (list[list.length - 1] !== 'default') err(`THEME_TAGS.${name} 最后一项必须是回退项 default`);
      list.forEach((t) => { if (!THEME_ENUM.includes(t)) err(`THEME_TAGS.${name} 含有非法 tag：${t}`); });
      if (list.length !== new Set(list).size) err(`THEME_TAGS.${name} 有重复 tag`);
    });
    Object.keys(found).forEach((name) => { if (!THEME_ENUM.includes(name)) err(`THEME_TAGS 含有非法主题：${name}`); });
  }

  const htmlFiles = [];
  (function walk(dir) {
    readdirSync(dir, { withFileTypes: true }).forEach((d) => {
      if (d.name === '.git' || d.name === 'node_modules') return;
      const full = join(dir, d.name);
      if (d.isDirectory()) walk(full);
      else if (d.name.endsWith('.html')) htmlFiles.push(full);
    });
  })(root);

  htmlFiles.forEach((full) => {
    const rel = full.slice(root.length + 1);
    const html = readFileSync(full, 'utf8');
    const open = html.match(/<html\b[^>]*>/);
    const declared = open && open[0].match(/data-theme-tags="([^"]*)"/);
    const hasNav = /page-nav\.js/.test(html);
    if (!hasNav) return;
    if (!declared) { err(`${rel} 引入了 page-nav.js 但 <html> 没写 data-theme-tags`); return; }
    const tags = declared[1].trim().split(/\s+/).filter(Boolean);
    if (!tags.includes('default')) err(`${rel} 的 data-theme-tags 必须包含 default`);
    tags.forEach((t) => { if (!THEME_ENUM.includes(t)) err(`${rel} 的 data-theme-tags 含非法 tag：${t}`); });
    if (tags.length !== new Set(tags).size) err(`${rel} 的 data-theme-tags 有重复`);
    if (tags.some((t) => FX_TAGS.includes(t)) && !/fx\.css/.test(html)) {
      err(`${rel} 声明了雪景 / 烟花 / 天空 tag，但没有引入 fx.css`);
    }
  });
} catch (e) {
  err(`主题 tag 校验失败：${e.message}`);
}

/* ---------------- 输出 ---------------- */
warns.forEach((w) => console.log(`⚠️  ${w}`));
errors.forEach((e) => console.log(`❌ ${e}`));

if (errors.length) {
  console.log(`\n共 ${errors.length} 个错误，改完再提交。`);
  process.exit(1);
}
console.log(`✅ 数据检查通过${warns.length ? `（${warns.length} 条提醒）` : ''}`);
