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
- `data/scores.json` —— 当前成绩，本地生成后上传 OSS（不进仓库）
- `data/scores-history/` —— 历史成绩清单与每场 JSON（进仓库，GitHub Pages 托管，不走 OSS；格式见 README 5.12）
- `ui-kit/` —— 公共组件库（`ui-kit.css` 控件、`ui-kit.js` 交互；改前先读 `ui-kit/README.md`）
- `assets/mascot/` —— Live2D 模型（换模型时目录名和 `site.json` 的 `mascot.model` 要一致）
- 用户明确要求时：`README.md`、`docs/`、`scripts/`、`.github/`、HTML/CSS

## 不要直接改

- **内容仓的同步镜像**：`data/notices.json`、`data/lost.json`、`data/materials.json`、`data/schedule.json`、`data/site.json` 的 `holiday`、`assets/lost/`。只能去内容仓改；在主仓手改会被同步覆盖

## 不要动（除非用户明确要求）

- `*.html` 的结构、`theme.css` / `base.css` / `board.css` 与 `ui-kit/`（公共控件统一在 ui-kit，base.css 只留外框与列表）
- `scripts/`、`.github/`（同步脚本和内容校对属于运维，非用户明确要求不要碰）
- 不要引入依赖、不要加构建步骤、不要加后端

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
- 公共组件用法、API、改动边界 → [ui-kit/README.md](ui-kit/README.md)
- 成绩导入 → README「5.12」；表格下载 → README「5.8.1」；首页公告 → README「5.13」
- 样式为什么不能动 → `docs/STYLE.md`
- 部署、自动化、待办 → `docs/OPS.md`
