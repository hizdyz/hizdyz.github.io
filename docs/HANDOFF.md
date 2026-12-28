# 交接说明（2026-12-19）

新对话先读这份，再看 [README](../README.md) / [STYLE](STYLE.md) / [OPS](OPS.md)。

## 现状

- 线上：<https://hizdyz.github.io/>（`main` 分支根目录，纯静态无构建）
- 最近提交：内容仓拆分与同步（2026-12-19，`git log -1` 可看）；工作区干净
- 已上线内容：首页（倒计时/天气/通知/杂谈）、课表（按班级）、资料、失物、搜索、关于、404
- 特色页：
  - `scores.html` 成绩查询：查分 / 按班级（各科均分对比图 + 成绩表）/ 按组合 / 各科人数分布折线（一分一段）；`?exam=<id>` 复用为历史场次查分
  - `history.html` 历史成绩：资料页查分卡右侧入口（桌面并排 2:1、手机叠放）→ 选场次 → `scores.html?exam=<id>`
  - `exam-math-2026-12.html` 高三 12 月月考数学试题（4 页图片，不挂雪景）
  - `tables.html` 表格下载（入口已从资料页撤掉，只有直链）
  - `fireworks.html` 「夜空烟花 · 2027」纯享版（独立全屏页，首页页脚「烟花纯享版」入口；不挂主题）
- 目录（2026-12-28 整理）：根目录只留 `index.html`、`404.html`（含旧地址跳转表）和文档；站内页面在 `pages/`（notices/timetable/materials/lost/tables/search/about/essay/history/scores/scores-ai/scores-ai-final/exam-math-2026-12），独立页在 `special/`（fireworks/mascot/moon/poster/cell-division/english-writing/poem-road-not-taken），工具与调试页在 `tools/`（entry、fx-lab*、radius-lab 超圆角调试），设计规范库在 `ui-kit/`（`README.md` 规范、`ui-kit.css` / `ui-kit.js` 组件、`ui.html` 展示页）；站内链接统一根绝对路径（`/pages/…`、`/assets/…`、`/data/…`）；样式 `assets/css/`，前端脚本 `assets/js/`，资源 `assets/lost|exams|tables|mascot|vendor/`；文档 `docs/`，校验与运维脚本 `scripts/`，APK 壳 `android/`
- 设计规范库（2026-12-28）：`ui-kit/` 由「UI 组件库」升级为「设计规范库」——`README.md` 补齐设计原则、设计变量（颜色 / 字体 / 间距 / 圆角 / 阴影 / 层级 / 动效）、主题特效、布局、文案、图标、无障碍与新增组件流程；`ui.html` 同步改成规范展示页（01–09 规范板块 + 10–23 组件 demo，含 13 信息盒子）；补 `ui-entry` 信息盒子（无跳转 / 详情跳转 → / 链接跳转 ↗，接入毛玻璃白名单与纸感字距）和表格规范（基础 / 紧凑 / 宽表 + 规则）；规范补装饰层 token、交互状态约定、站点外框结构表，展示页补按钮组 / 统计涨跌 / 骨架栈示例；目录名与 `ui-*` 类名前缀保留不变
- 条目迁移与新增组件（2026-12-28）：历史 / 资料 / 搜索 / 失物 / 首页杂谈与今日条目全部改 `ui-entry`（`base.css` 不再留 `.item`，首页不再用 `.row`）；首页通知折叠卡改 `ui-entry-fold`（`data-ui-fold`，`UI.init` 接管开合）；失物图片画廊抽为 `ui-gallery`（`data-ui-gallery-imgs`，`UI.init` 绑定，点开才加载）；`index.html` 与 `pages/lost.html` 引入 `ui-kit.js`；规范补媒体、性能约定、页面模式与变更记录
- 色点选择组件（2026-12-28）：新增 `ui-swatches` / `ui-swatch`（role=radiogroup、方向键/Home/End、`ui:swatchchange`），关于页主题色 6 个色点迁移（移除 `.theme-color-opt`，about 引入 `ui-kit.js`）；`ui.html` 表单板块补示例，README 补组件说明
- 小项替换（2026-12-29）：关于页风格四选一 → `ui-segmented`、雪量 → `ui-slider`、桌面版开关 → `ui-switch`；搜索页 → `ui-search--lg`（新增变体）；表格下载 → `ui-entry` + `ui-btn`；通知复制 → 全局 `data-ui-copy`；保留页内的仅剩课表网格、倒计时/天气、通知完整版、资料入口卡、全屏公告、首页入口瓦片、余额/日志等
- 组件层：`ui-kit/` 已合并为全站唯一公共组件层（`ui-kit.css` + 按需 `ui-kit.js`），`base.css` 只留骨架；旧 `.card/.btn/.tag/.chip/.empty/.sk` 已迁移并从 base.css 删除；CSS/JS 版本号：`theme` 为 `20261228b`，`page-nav` 为 `20261227a`，`base` 为 `20261228a`、`board` 为 `20261228b`，`mail-guide.css` 为 `20261227a`（js 仍 `b`），`ui-kit.css` 为 `20261228e`（`ui-kit.js` 为 `20261228d`），`fx.css` 为 `20261228a`，`fx.js` / `fireworks.css` 为 `20261227a`，`fx-auto.js` 为 `20261228a`，`fireworks.js` 为 `20261228b`，（改动哪个 bump 哪个）；仅默认主题支持 6 个主题色（从 macOS Accent 色板截图取样：蓝/青/绿/橙/紫/玫红，默认蓝；`--accent` 填充/图形在浅深色都用取样亮色与色点一致，文字统一 `--accent-ink`（浅色同色系加深版、深色取样值）；`data-accent`，关于页 `#accentBox`，标签独占一行、色点换行，选中为 45% 透明色环；存 `zdyz.accent`），纸感固定橙棕强调、雪景保持默认蓝（新蓝）
- 超圆角：`theme.css` 里 `@supports (corner-shape: superellipse(1.2)) { *, *::before, *::after { corner-shape: superellipse(1.2) } }`，全站圆角（四套主题）变超椭圆（1.4 比 squircle 柔和）；正圆元素各自写 `corner-shape: round` 保持正圆；旧内核自动回退普通圆角
- 主题：默认 / 纸感 / 雪景 / 烟花（关于页四选一，烟花默认夜间模式：深色 token + `color-scheme: dark`）；雪景、烟花全站生效（除海报/演示/月相/诗歌/试卷/成绩查询/成绩 AI/history/fx-lab 等特殊页，两主题禁用页一致），卡片毛玻璃；雪景跟随系统深浅，**烟花强制深色玻璃**（夜空背景，模糊度比雪景低 6px/10px）且不随滚动、无视差；**12-31 和 1-1 没选过风格时默认开烟花**（存储键 `zdyz.fx` + `zdyz.fx.mode`，首屏判定在 `page-nav.js` 的 `readFx()`）
- 首页全屏公告：`data/notice.json` 控制，当前开着一条「8 月、9 月历史成绩可以查了」（`f-2026-12-history`，`until 2027-01-02`，链接 `history.html`）；同 id 只弹一次

## 内容仓

- 普通内容（通知、失物、资料、课表、全校假期）已拆到 <https://github.com/hizdyz/ZDYZ_unofficial_content>（公开仓库）
- 内容仓只放 `data/notices.json`、`data/lost.json`、`data/materials.json`、`data/schedule.json`、`data/site-holiday.json`、`assets/lost/` 及自己的 README/AGENTS/校验脚本；没有页面/样式/脚本逻辑
- 主仓对应文件是同步镜像，**不要手改**：`data/notices.json`、`data/lost.json`、`data/materials.json`、`data/schedule.json`、`data/site.json` 的 `holiday`、`assets/lost/`
- 主仓仍管：`data/site.json` 其他字段（含年级单独假期）、`data/notice.json`、`data/tables.json`、成绩（OSS）
- 内容仓写权限 deploy key：本机 `/root/projects/.deploy/zdyz_content`（600），公钥在内容仓 Settings → Deploy keys；封装脚本 `ssh_content.sh`。这把 key 碰不到主仓
- 主仓 `.github/workflows/sync-content.yml` 每 30 分钟拉内容仓，校验通过才提交；同步延迟最多约 30 分钟，急用可在主仓 Actions 手动跑「同步内容仓」

## 数据与 OSS

- 内容仓改完先校验 `node scripts/validate-data.mjs`，再提交；字段和规范见内容仓的 `README.md` / `AGENTS.md`
- **成绩数据不在仓库**：`data/scores.json` 已 gitignore，线上从
  `https://zdy-zmodel.oss-cn-hangzhou.aliyuncs.com/scores/scores.json` 拉取；页面先 OSS，本地兜底 `data/scores.json`
- **历史成绩**（`data/scores-history/`，随主仓走 GitHub Pages，**不走 OSS**，省下行流量）：`index.json` 场次清单 + `<id>.json` 每场成绩（结构同 `scores.json`）；页面 `history.html` → `scores.html?exam=<id>`；加载超过 4 秒会提示「加载较慢」（GitHub Pages 国内可能慢）；改动进仓库即可，无需传 OSS
- 更新成绩（3 步）：
  1. `python3 scripts/import-scores.py 成绩表.xlsx "2027 届高三 X 月月考" 2027-0X-XX`
  2. `node scripts/validate-data.mjs`
  3. `node scripts/upload-scores.mjs`（自动读本机 `/root/projects/.deploy/oss.env`）
- Bucket `zdy-zmodel`（杭州），公共读 + CORS `*` / GET·HEAD 已配好
- **AK/SK 存在本机 `/root/projects/.deploy/oss.env`**（600 权限，不进仓库、不在预览目录里）；上传脚本 `scripts/oss-env.mjs` 自动加载，换 AK 只改这个文件；临时可用 `OSS_AK=… OSS_SK=…` 覆盖
- 这个 AK 曾在旧对话里出现过，想更稳妥可以到阿里云轮换后只改 `oss.env`

## 本地预览 / 发布

- 静态起服务即可（例如 `python3 -m http.server 8000`）；成绩页直连 OSS，没有本地 JSON 也能看
- 主仓推送：仓库有持久稀疏克隆 `/root/projects/.push`，用 `/root/projects/.deploy/ssh_cmd.sh` 的部署 key；推送前先 `git pull --rebase`，新增目录要 `git add --sparse`
- 内容仓本地克隆在 `/root/projects/zdyz-content`，用 `/root/projects/.deploy/ssh_content.sh`；`git pull --rebase origin main` 后改，推送后等同步
- 线上生效约 30–60 秒；CSS/JS 版本号在 `?v=` 里，改了要一起 bump
- 校验：`node scripts/validate-data.mjs`、`node scripts/check-css.mjs`；动了颜色 token 跑 `check-contrast.mjs`
- APK：`android/` WebView 壳 + `.github/workflows/apk.yml`，Actions 里手动跑「构建 APK」下载 artifact；内容实时跟随线上网页

## 已知 / 待办

- 首页全屏公告 `notice.json` 到期或不想弹时改 `enabled:false` / 换 `id`
- 内容仓改动最长约 30 分钟同步到主站；急用手动触发主仓「同步内容仓」
- 内容仓只同步通知/失物/资料/课表/全校假期；表格下载、首页公告、成绩、年级单独假期仍在主仓
- `data/scores.json` 旧副本仍在 git 历史里（数据不保密，暂未处理）
- 历史成绩已收录 `data/scores-history/`：`2026-08`（8 月月考，1073 人，原始分/无赋分）、`2026-09`（9 月月考，1091 人，含赋分）；历史场次不使用 AI 赋分（AI 入口隐藏）。新历史场次按 README 5.12 准备 `index.json` 与 `<id>.json` 并提交（GitHub Pages 托管，不走 OSS）；加载超 4 秒提示慢加载
- 大屏 ≥1600 与笔记本共用一套字号；平板档 900–1199 与桌面档可合并（暂未做）
- 手机 WebView 毛玻璃性能已通过去阴影/去每秒重绘/减 blur 解决；如再卡优先查卡片阴影与定时器
- 几张对照截图在 `_shots/`（不进仓库）

## 沟通约定

- 回复用中文、简短、直接给结论；不确定/理解错时先问一句再改
- 不臆造内容（日期、安排、姓名不能编）；不写手机号/身份证号
