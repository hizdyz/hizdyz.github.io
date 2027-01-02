# AGENTS.md

给 AI 助手的入口说明。完整说明在 [README.md](README.md)，这里只列边界和必须做的事。

## 这个仓库是什么

曾都一中的非官方学生站点，纯静态、无构建、无后端。**普通内容录入已拆到独立内容仓**：

- 内容仓：<https://github.com/hizdyz/ZDYZ_unofficial_content>（通知、失物、资料、课表、全校假期）
- 主仓（本仓）：页面、样式、脚本、站点配置、成绩、表格下载、首页全屏公告

**用户让录通知/失物/资料/课表/全校假期时，去内容仓改，不要在本仓改对应文件**；本仓的对应文件是定时同步来的镜像，手改会被覆盖。

## 可以改

主仓负责的站点级内容：

- `data/site.json` 除 `holiday` 外的字段（站名、邮箱、年级、网址、mascot）
- `data/notice.json` —— 首页全屏公告
- `data/tables.json`、`assets/tables/` —— 表格下载
- `data/scores-history/` —— 所有月考成绩的场次清单与每场 JSON（进仓库，GitHub Pages 托管，不走 OSS；格式见 README 5.11）
- `data/scores-ai.json` —— 12 月月考 AI 赋分参考数据（本地）
- `ui-kit/` —— 设计规范库（README.md 规范、`ui-kit.css` 控件、`ui-kit.js` 交互；改前先读 `ui-kit/README.md`）
- `assets/mascot/` —— Live2D 模型（换模型时目录名和 `site.json` 的 `mascot.model` 要一致）
- 用户明确要求时：`README.md`、`docs/`、`scripts/`、`.github/`、HTML/CSS

## 不要直接改

- **内容仓的同步镜像**：`data/notices.json`、`data/lost.json`、`data/materials.json`、`data/schedule.json`、`data/site.json` 的 `holiday`、`assets/lost/`。只能去内容仓改；在主仓手改会被同步覆盖

## 不要动（除非用户明确要求）

- 页面（`pages/`、`special/`、`tools/`、`ui-kit/ui.html`、根目录 `index.html`/`404.html`）的结构、`assets/css/*`、`assets/js/*` 与 `ui-kit/`（公共控件统一在 `ui-kit/ui-kit.css` + `ui-kit/ui-kit.js`；`base.css` 只留外框与底部导航）；站内链接用根绝对路径
- 四个底栏页（首页 / 资料 / 失物 / 搜索）共用单页外壳（`index.html` 与 `pages/materials.html`、`lost.html`、`search.html` 同内容）：内容片段在 `views/*.html`，路由 / 标题 / 视图加载在 `assets/js/app.js`，视图动画在 `assets/css/spa.css`；不要在这四个外壳里加回 `tabbar` / `fx-auto.js`，也不要在 `views/` 里写共享脚本标签。课表页 `pages/timetable.html` 暂隐藏但保留文件
- `scripts/`、`.github/`（同步脚本和内容校对属于运维，非用户明确要求不要碰）
- 不要引入依赖、不要加构建步骤、不要加后端

## 新增内容必须符合设计规范库

新页面 / 新板块 / 新控件先读 `ui-kit/README.md`（设计规范库：原则、颜色 / 字体 / 间距 / 圆角 / 阴影 / 动效变量、文案与无障碍），公共控件一律用 `ui-*` 组件（按钮 `ui-btn`、卡片 `ui-card`、信息盒子 `ui-entry` / 折叠盒 `ui-entry-fold` / 图片画廊 `ui-gallery` / 色点选择 `ui-swatch`、标签 `ui-tag`、输入 `ui-input` / `ui-search`、弹层、表格、骨架、空态等，清单见 README，示例见 `ui-kit/ui.html`）：

- 页面 `<style>` 只写本页独有的布局/业务样式，**不得覆写 `ui-kit` 组件外观**（圆角、内边距、字号、颜色等）
- 颜色、圆角、间距、字体、阴影、动效曲线只用 `assets/css/theme.css` 变量，不写死色值；文字强调 `--accent-ink`、填充/图形 `--accent`、淡底 `--accent-soft`
- 图标用 `ui-icon` 内联 SVG；带状态的组件用 `ui-kit.js` 的既有初始化；旧类 `.card/.btn/.tag/.chip/.chips/.empty/.sk` 不要再用
- 要新组件或组件变体：先进 `ui-kit`（`ui-` 前缀），并同步 `ui-kit/ui.html` 与 `ui-kit/README.md`（规范 + 组件章节）；不要只在页面里自造
- 文案、图标、层级（z-index）按设计规范库：标题写清「什么事 + 什么时候」、图标用 `ui-icon` 内联 SVG、不新建 z-index 数字

## 改完必须跑

```bash
node scripts/validate-data.mjs
```

不通过就不要提交。动了 HTML/CSS 再加跑 `node scripts/check-css.mjs`；动了颜色 token 加跑 `node scripts/check-contrast.mjs`。

内容仓的改动由它的 `scripts/validate-data.mjs` 校验，主仓同步时还会再跑一遍主仓校验。

## 改数据前必须做的

1. 先 `git pull --rebase origin main`，**基于远端最新内容改**，不要用自己的旧副本覆盖
2. 提交前看一遍 `git diff --cached`：确认没有删掉别人的条目、没有回退别人改过的字段
3. 只改自己要动的那一条，别整份文件重新生成

> 2026-12-15 的教训：一次直接复制本地旧版 `notices.json` 提交，把另一个人录的「高三月考安排」整个覆盖掉了，后来靠 git 历史才恢复。

## 三条铁律

1. 不臆造内容：用户没给的信息不要补，日期、班级、去向都不能猜
2. 不写个人信息：手机号、身份证号、露脸照片；联系方式只写班级或「送到某处」
3. 日期用 `MM-DD`（如 `12-01`），`until` 用 `YYYY-MM-DD`

## 去哪查

- 内容录入（通知/失物/资料/课表/假期）→ 内容仓的 `README.md`、`AGENTS.md`
- 主仓字段含义、必填规则 → [README.md](README.md)「4. 字段速查」
- 设计规范库（原则、变量、组件用法、API、改动边界）→ [ui-kit/README.md](ui-kit/README.md)
- 成绩导入 → README「5.11」；表格下载 → README「5.9」；课表 → README「5.10」；首页公告 → README「5.12」；假期标准 → README「5.13」
- 主题 / 主题色 / 超圆角 / 毛玻璃 → [`THEME.md`](THEME.md)
- 样式、动效、特效、桌面版 → [`docs/STYLE.md`](docs/STYLE.md)
- 部署、自动化、待办 → [`docs/OPS.md`](docs/OPS.md)
- 交接（现状与关键路径）→ [`docs/HANDOFF.md`](docs/HANDOFF.md)
