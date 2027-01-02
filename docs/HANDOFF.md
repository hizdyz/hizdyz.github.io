# 交接说明（2026-12-29）

新对话先读这份，再看 [README](../README.md) / [设计规范库](../ui-kit/README.md) / [STYLE](STYLE.md) / [OPS](OPS.md)。

## 现状

- 线上：<https://hizdyz.github.io/>（`main` 分支根目录，纯静态无构建）
- 2026-12-29 收尾状态：仓库目录已整理（HTML 在 `pages|special|tools|ui-kit`、样式 `assets/css/`、脚本 `assets/js/`、站内链接统一根绝对路径）；设计规范库 + 组件迁移完成；超圆角调为 `superellipse(1.2)`；烟花主题默认夜间模式；首页倒计时已同步到 1 月 1 日月休（`data/site-holiday.json`：`2027-01-01T00:00` 放假、`2027-01-03T12:30` 返校）
- 已上线内容：首页（倒计时 / 天气 / 通知 / 杂谈 / 入口，右上角有外观与主题入口）、通知、资料、失物、搜索、关于（含桌面版布局开关）、外观与主题页、杂谈页、404；**课表暂隐藏**（`pages/timetable.html` 保留，仅直接 URL 可进，底栏 / 首页瓦片 / 搜索入口已撤）
- 特色页：
  - `scores.html` 成绩查询：查分 / 按班级（各科均分对比图 + 成绩表）/ 按组合 / 各科人数分布折线；`?exam=<id>` 复用为历史场次查分
  - `history.html` 历史成绩：资料页顶部入口（查分卡片暂时注释，仅保留历史成绩盒子，单列）→ 选场次 → `scores.html?exam=<id>`；`scores-ai.html` / `scores-ai-final.html` 是当前场次的 AI 赋分参考
  - `exam-math-2026-12.html` 高三 12 月月考数学试题（4 页图片，不挂特效）
  - `tables.html` 表格下载（入口已从资料页撤掉，只有直链）
  - `essay.html` 杂谈正文（`?id=<id>`）；`special/fireworks.html`「夜空烟花 · 2027」纯享版（不挂主题，仅直达）；`special/white.html` White 故障信号（首页页脚「White」入口）
- 目录：根目录只留 `index.html`、`404.html`（含旧地址跳转表）和文档；页面在 `pages/`、独立页在 `special/`、小工具与调试页在 `tools/`（`entry`、`fx-lab*`、`radius-lab` 超圆角调试）、设计规范库在 `ui-kit/`（`README.md` 规范、`ui-kit.css` / `ui-kit.js` 组件、`ui.html` 展示页）；文档在根目录（`README.md`、`AGENTS.md`、`THEME.md`）与 `docs/`
- 单页外壳（2026-12-30）：`index.html`、`pages/materials.html`、`pages/lost.html`、`pages/search.html` 共用同一个外壳（背景层与底栏常驻，视图片段在 `views/`，`assets/js/app.js` 管路由 / 懒加载 / 保活 / 样式切换，`assets/css/spa.css` 管入场动效）；其他页面保持独立多页；`fx.js` 已排除天空模式。
- 组件层（2026-12-28/29）：`ui-kit/` 是全站唯一公共组件层（`ui-kit.css` + 按需 `ui-kit.js`），`base.css` 只留外框；旧 `.card/.btn/.tag/.chip/.empty/.sk` 已删除；新增并迁移了 `ui-entry`（无跳转 / 详情 → / 链接 ↗）、`ui-entry-fold`（首页通知折叠卡）、`ui-gallery`（失物图片画廊）、`ui-swatches` / `ui-swatch`（关于页主题色）、`data-ui-copy`（声明式复制）、`ui-search--lg`；关于页风格四选一改 `ui-segmented`、雪量 `ui-slider`、桌面版 `ui-switch`；仍为页内实现的模式见 `ui-kit/README.md` 第 12 节
- 超圆角：`theme.css` 里 `@supports (corner-shape: superellipse(1.2)) { *, *::before, *::after { corner-shape: superellipse(1.2) } }`；正圆元素（`border-radius: 50%` 色点、单选、开关钮、滑块拇指、圆点等）与开关轨道 `.ui-switch__track` 各自写 `corner-shape: round`；不支持的浏览器回退普通圆角；调参用 `tools/radius-lab.html`
- 主题：默认 / 纸感 / 雪景 / 烟花 / 天空（外观与主题页 `pages/theme.html` 五选一，互斥；页面以背景作预览、标题下有带示例文字的 `ui-entry` 信息盒子样板，调控项在常驻底部 `.ui-sheet` 面板里，无底栏 / 无触发按钮；入口在首页右上角与关于页）。天空是 2026-12-29 上线的 WebGL 大气散射背景（`assets/js/sky.js` / `sky.css`），设置存 `zdyz.sky`，面板里可调时间 / 天气 / 朝向 / 雨雪量，时间与天气共用一个默认开启的「自动」开关（跟随当前时间、日出日落按当地经纬度 / 时区计算、自动获取当地天气切换对应天气），时间滑块下方显示今日日出 / 日落与白天时长；亮暗按日出日落自动切（白天浅色玻璃、夜晚中性深灰，不跟系统；烟花仍默认夜间），模糊 10px / 16px；资料页历史成绩盒子 `.history-entry` 已加入毛玻璃白名单。雪景、烟花全站生效（海报 / 演示 / 月相 / 诗歌 / 试卷 / 成绩查询 / 成绩 AI / history / 部分工具页除外，禁用页两主题一致）；雪景跟随系统深浅，烟花**默认夜间模式**（`html[data-fx="on"][data-fx-mode="fireworks"]` 覆盖深色 token + `color-scheme: dark`，页面级深色覆盖补烟花选择器），毛玻璃模糊降到 6px / 桌面 10px；**12-31 和 1-1 没选过风格时默认烟花**（存储键 `zdyz.fx` + `zdyz.fx.mode` + `zdyz.fx.level`，首屏判定在 `page-nav.js` 的 `readFx()`）
- 主题色：仅默认主题支持 6 个（`zdyz.accent`，蓝/青/绿/橙/紫/玫红）；`--accent` 填充图形用取样色，文字统一 `--accent-ink`；纸感固定橙棕，雪景 / 烟花保持默认蓝
- 首页全屏公告：`data/notice.json` 控制，当前开着 `f-2026-12-history`（「8 月、9 月历史成绩可以查了」，`until 2027-01-02`，链接 `/pages/history.html`）；同 id 只弹一次
- CSS/JS 版本号以各页面 `<link>` / `<script>` 里的 `?v=` 为准，改哪个 bump 哪个

## 内容仓

- 普通内容（通知、失物、资料、课表、全校假期）已拆到 <https://github.com/hizdyz/ZDYZ_unofficial_content>（公开仓库）
- 内容仓只放 `data/notices.json`、`data/lost.json`、`data/materials.json`、`data/schedule.json`、`data/site-holiday.json`、`assets/lost/` 及自己的 README / AGENTS / 校验脚本；没有页面 / 样式 / 脚本逻辑
- 主仓对应文件是同步镜像，**不要手改**：`data/notices.json`、`data/lost.json`、`data/materials.json`、`data/schedule.json`、`data/site.json` 的 `holiday`、`assets/lost/`
- 主仓仍管：`data/site.json` 其他字段（含年级单独假期）、`data/notice.json`、`data/tables.json`、成绩归档（`data/scores-history/`）、`data/scores-ai.json`
- 内容仓写权限 deploy key：本机 `/root/projects/.deploy/zdyz_content`（600），公钥在内容仓 Settings → Deploy keys；封装脚本 `ssh_content.sh`。这把 key 碰不到主仓
- 主仓 `.github/workflows/sync-content.yml` 每 30 分钟拉内容仓，校验通过才提交；同步延迟最多约 30 分钟，急用可在主仓 Actions 手动跑「同步内容仓」

## 数据与 OSS

- 内容仓改完先校验 `node scripts/validate-data.mjs`，再提交；字段和规范见内容仓的 `README.md` / `AGENTS.md`
- **成绩统一归档到 `data/scores-history/`**（随主仓走 GitHub Pages，**不走 OSS**）：`index.json` 场次清单 + `<id>.json` 每场成绩（结构同原 `scores.json`）；页面 `scores.html` 无 `?exam` 时默认最新一场，`?exam=<id>` 指定场次；加载超过 4 秒提示「加载较慢」；改动进仓库即可，无需传 OSS
- **AI 赋分参考数据** `data/scores-ai.json` 已并入仓库，`scores-ai.html` / `scores-ai-final.html` 只读同源文件
- 更新成绩（3 步）：
  1. `python3 scripts/import-scores.py 成绩表.xlsx "2027 届高三 X 月月考" 2027-0X-XX data/scores-history/<id>.json`
  2. 把场次加进 `data/scores-history/index.json`，`node scripts/validate-data.mjs`
  3. `git add data/scores-history && git commit && git push`
- 页面已停用 OSS 成绩取数；旧的 OSS 对象（`scores/scores.json`、`scores/scores-ai.json`）需在有 AK/SK 的本机跑 `node scripts/delete-oss-scores.mjs` 下架
- Bucket `zdy-zmodel`（杭州）仍用于像素/吉祥物等资源；**AK/SK 存在本机 `/root/projects/.deploy/oss.env`**（600，不进仓库）

## 本地预览 / 发布

- 静态起服务即可（例如 `python3 -m http.server 8000`）；成绩页读同源 `data/scores-history/`，本地直接可看
- 主仓推送：仓库有持久稀疏克隆 `/root/projects/.push`，用 `/root/projects/.deploy/ssh_cmd.sh` 的部署 key；推送前先 `git pull --rebase`，新增目录要 `git add --sparse`
- 内容仓本地克隆在 `/root/projects/zdyz-content`，用 `/root/projects/.deploy/ssh_content.sh`；`git pull --rebase origin main` 后改，推送后等同步
- 线上生效约 30–60 秒；CSS/JS 版本号在 `?v=` 里，改了要一起 bump
- 校验：`node scripts/validate-data.mjs`、`node scripts/check-css.mjs`；动了颜色 token 跑 `check-contrast.mjs`
- APK：`android/` WebView 壳 + `.github/workflows/apk.yml`，Actions 里手动跑「构建 APK」下载 artifact；内容实时跟随线上网页

## 已知 / 待办

- 首页全屏公告 `notice.json` 到期或不想弹时改 `enabled:false` / 换 `id`；当前公告 2027-01-02 到期
- 内容仓改动最长约 30 分钟同步到主站；急用手动触发主仓「同步内容仓」
- 内容仓只同步通知 / 失物 / 资料 / 课表 / 全校假期；表格下载、首页公告、成绩、年级单独假期仍在主仓
- `data/scores.json` 旧副本仍在 git 历史里（数据不保密，暂未处理）
- 历史成绩已收录 `data/scores-history/`：`2026-08`（8 月月考，1073 人，原始分/无赋分）、`2026-09`（9 月月考，1091 人，含赋分）；历史场次不使用 AI 赋分（AI 入口隐藏）。新场次按 README 5.11 准备 `index.json` 与 `<id>.json` 并提交（GitHub Pages 托管）
- 大屏 ≥1600 与笔记本共用一套字号；平板档 900–1199 与桌面档可合并（暂未做）
- 手机 WebView 毛玻璃性能已通过去阴影 / 去每秒重绘 / 减 blur 解决；如再卡优先查卡片阴影与定时器
- 几张对照截图在 `_shots/`（不进仓库）

## 沟通约定

- 回复用中文、简短、直接给结论；不确定 / 理解错时先问一句再改
- 不臆造内容（日期、安排、姓名不能编）；不写手机号 / 身份证号
