# 运维 · 自动化 · 待办

> 部署、脚本、自动化、待办与已知问题。
> 录内容看 [README](../README.md)，改样式看 [STYLE](STYLE.md)。

## 1. 自动化与校验
| 机制 | 怎么自动实现 |
|---|---|
| 更新时间 | 卡片显示「更新 12-01」；没写 `updated` 就用 `date` |
| 变更记录 | `changes` 数组 + 自动版本号 |
| 来源等级 | `level` 0 本站 / 1 官方 / 2 老师 / 3 投稿；不写按 `source` 推断 |
| 过期提示 | `until` 过期打灰标、降透明度、排到同组末尾、不进首页 |
| 撤销状态 | `status: revoked` 打「已作废」、加删除线、沉底但不删 |
| 数据校验 | `scripts/validate-data.mjs`：日期格式、标签词表、status/kind 取值、手机号身份证、图片是否存在；本地有 `data/scores.json` / `data/scores-history/` 时顺带校验成绩与历史场次清单 |
| 样式归属 | `scripts/check-css.mjs`：页面不许重复定义 `base.css` 或 `ui-kit.css` 里的组件 |
| 对比度 | `scripts/check-contrast.mjs`：默认 / 纸感 / 深色与 5 个非默认主题色（浅深）的文字、标签、控件边框对比度 |
| 更新日志 | 关于页优先调 GitHub API，失败退回 `data/changelog.json`（`scripts/snapshot-changelog.mjs` 刷新） |
| 内容同步 | `.github/workflows/sync-content.yml`：每 30 分钟拉内容仓，先跑内容仓校验，再同步，最后跑主仓校验，通过才提交 |

三个脚本都接进了 CI：`.github/workflows/validate.yml`，每次 push 自动跑。**失败只挂红叉，不阻止部署**——纯静态站拦不住手滑，只能让错误看得见。内容仓有自己的一份 `validate.yml`，push 时跑内容校验。

**底栏单页外壳（2026-12-30）**：`index.html` / `pages/materials.html` / `pages/lost.html` / `pages/search.html` 四页是同一外壳，视图内容在 `views/*.html`，路由与保活在 `assets/js/app.js`，样式在 `assets/css/spa.css`；改这四页内容要改 `views/` 对应片段，改路由 / 标题 / 缓存策略改 `app.js`；课表 `pages/timetable.html` 暂隐藏但保留文件与 `schedule.json`。

**设计规范库（2026-12-28 由组件库升级）**：`ui-kit/` 是全站唯一设计来源与公共组件层（`README.md` 规范 + `ui-kit.css` + `ui-kit.js` + `ui.html` 展示页）；`base.css` 只保留外框与过渡。旧 `.card/.btn/.tag/.chip/.empty/.sk` 已删除；页面按 `theme.css` → `base.css` → `ui-kit.css` 引入，用到组件交互（picker / tabs / modal / toast / fold / gallery / swatch 等）的页面再引 `ui-kit.js`（当前：首页、通知、失物、关于、外观与主题、课表、成绩、设计规范库展示页、超圆角调试页）。

**成绩数据**：当前成绩放 OSS `scores/scores.json`（`upload-scores.mjs`）；历史成绩随主仓放 `data/scores-history/index.json` + `<id>.json`（GitHub Pages，**不走 OSS**，省下行流量；校验脚本一并检查）。`scores.html` 无参数查当前场次，`?exam=<id>` 复用同一页面查历史场次；历史数据加载超过 4 秒提示「加载较慢」。

---

## 2. 余额展示（可选）
关于页会显示 DeepSeek 的**余额和消耗**，但**不是前端直接调 API**——那需要把 key 写进页面，谁都能拿走。实际做法：

1. 仓库 Settings → Secrets and variables → Actions → 新建 `DEEPSEEK_API_KEY`
2. `.github/workflows/balance.yml` 每 6 小时跑 `scripts/fetch-balance.mjs`，把结果写进 `data/balance.json`（含历史快照）并提交
3. 关于页读这个 JSON：余额直接取；**消耗**由历史快照的余额差推算（余额只降，涨了就是充值，跳过）

没配 secret 时工作流会跳过、页面不显示这一块，不会报错。

## 3. 部署
**普通内容 → 内容仓（推荐，日常录入用这个）**

1. 打开 <https://github.com/hizdyz/ZDYZ_unofficial_content>
2. 进 `data/`，点文件右上角铅笔
3. 改完点 `Commit changes`，主仓最多 30 分钟自动同步；急用去主仓 Actions 手动跑「同步内容仓」

本地改内容仓：

```bash
git clone git@github.com:hizdyz/ZDYZ_unofficial_content.git
# 用内容仓的 deploy key（见第 4 节）；改文件
node scripts/validate-data.mjs
git commit -am "content: …"
git push origin main
```

**站点级改动 → 主仓（公告/表格/成绩/页面/样式）**

1. 网页改：在 <https://github.com/hizdyz/hizdyz.github.io> 对应文件点铅笔提交；一分钟左右生效
2. 本地改：

```bash
git clone git@github.com:hizdyz/hizdyz.github.io.git
# 改文件
node scripts/validate-data.mjs
git commit -am "content: …"
git push origin main
```

JSON 少个逗号对应列表就空了。首页做了分文件容错（一个坏了不影响另一个）并给「重试」按钮，但别指望它兜底——提交前跑一遍校验。

---

## 4. 内容仓（2026-12-19 已拆）

- 仓库：<https://github.com/hizdyz/ZDYZ_unofficial_content>（公开）
- 放什么：`data/notices.json`、`data/lost.json`、`data/materials.json`、`data/schedule.json`、`data/site-holiday.json`、`assets/lost/`，以及它自己的 `README.md` / `AGENTS.md` / `scripts/validate-data.mjs`
- 不放：任何 HTML/CSS/JS/页面、成绩、表格下载、首页全屏公告、年级单独假期
- 权限：
  - 内容录入 AI 用内容仓的**写权限 deploy key**：本机 `/root/projects/.deploy/zdyz_content`（600），公钥加在内容仓 Settings → Deploy keys（Allow write access）；这把 key 碰不到主仓
  - 主仓同步这个公开仓走 HTTPS，**不需要第二个 secret**
  - 换 key：内容仓删旧 key → 生成新 key → 加新公钥 → 换本机 `.deploy/zdyz_content`；`ssh_content.sh` 不用改
- 同步：
  - `sync-content.yml` 每 30 分钟跑一次，也支持手动 `workflow_dispatch`
  - 拉内容仓 → 跑内容仓 `validate-data.mjs` → `scripts/sync-content.mjs`（复制 4 个数据文件、把 `site-holiday.json` 的 `holiday` 合并到主仓 `site.json.holiday`、复制 `assets/lost/`）→ 跑主仓 `validate-data.mjs` → 有变化才提交
  - 只复制不删除：内容仓删掉的失物图片会在主仓留成孤儿文件
- 主仓镜像：`data/notices.json`、`data/lost.json`、`data/materials.json`、`data/schedule.json`、`data/site.json` 的 `holiday`、`assets/lost/`。这些文件**不要在主仓手改**
- 录入字段与规范见内容仓的 `README.md` / `AGENTS.md`；主仓旧的 `AGENTS-content.md` 已删除

## 4.1 其他待办

- **大屏跨日重算**：`7 天窗口`和`已过期`只在加载时算一次，希沃屏常开不刷新会沿用前一天判断
- **iPad 竖屏（768–899）**：仍是单列 560px，使用概率低，暂缓
- **设计规范库覆盖（2026-12-29 更新）**：`ui-kit/` 含 `ui-chart` / `ui-table--data`、`ui-entry`（历史 / 资料 / 搜索 / 失物 / 首页杂谈及旧 `.item` / `.row` 已全部迁移）、`ui-entry-fold`（首页通知折叠卡）、`ui-gallery`（失物）、`ui-swatches` / `ui-swatch`（关于页主题色）；外观与主题页与关于页入口重构、搜索页搜索框、表格下载条目、通知复制链接已改用现有组件与 `data-ui-copy`；另增 `tools/radius-lab.html` 超圆角调试页（调 `superellipse(n)` 与 round 例外，生成可复制 CSS，生产值现为 1.2）；仍为页内实现的模式（课表网格、倒计时 / 天气、通知完整版、首页入口、资料页入口卡、首页全屏公告、入口瓦片、余额 / 日志等）见 `ui-kit/README.md` 第 12 节
- **天空主题 · 已上线（2026-12-29，12-30 更新自动昼夜与天气）**：由「天空」单文件实验页搬成第 5 种风格「天空」（`assets/js/sky.js` / `assets/css/sky.css`），背景全屏 fixed、无滚动视差，WebGL 大气散射 + 云 / 星 / 太阳炫光 / 雨雪 / 闪电；亮暗按当地日出日落自动切（白天浅色玻璃 + 深字、夜晚中性深灰玻璃 + 浅字，10px / 16px，不额外加饱和去偏蓝遮罩，不跟系统亮暗）；设置存 `zdyz.sky`，默认自动跟随当前时间（日出 / 日落按当地经纬度、时区实时计算，昼夜长短随日期变化）、自动获取当地天气（和风优先，Open-Meteo 兜底，30 分钟缓存 `zdyz.sky.wx`）切换对应天气；主题页面板可手动改时间 / 天气 / 朝向 / 雨雪量，时间和天气合并为一个「自动」开关，滑块下方常显今日日出 / 日落；禁用页与烟花一致；未移植原页的 HDR、播放与点击隐藏面板。详见 `docs/STYLE.md` 第 3 节。
- **跨年烟花（2027）· 已上线**：单文件「夜空烟花 · 2027」实验页已搬成季节主题「烟花」（`fireworks.js` / `fireworks.css`），去掉文案和声音，保留点击 / 触碰夜空发射。外观与主题页五选一里的「烟花」；全屏 fixed、无滚动视差；**默认夜间模式**（深色 token + `color-scheme: dark`，不跟系统浅色；资料页查分卡等页面级深色覆盖也补了烟花选择器）；与雪景共用毛玻璃白名单（模糊度降到 6px / 桌面 10px，内容层强制深色玻璃）；禁用页与雪景一致；**12-31 和 1-1 没选过时默认开启**；`prefers-reduced-motion: reduce` 不启动、切后台暂停。完整版另存为独立页 `fireworks.html`（纯享版，保留文案 / 声音 / 点击发射，原首页页脚入口现改为 White，此页仅直达）。详见 `docs/STYLE.md` 第 3 节。

## 5. 备查：Bing 每日壁纸
先记着，暂时没用。

```text
接口  https://www.bing.com/HPImageArchive.aspx?format=js&idx=0&n=8&mkt=zh-CN
图片  https://www.bing.com + images[].urlbase + _UHD.jpg        （约 3840×2160）
      https://www.bing.com + images[].urlbase + _1920x1080.jpg  （1080p）
```

- 免密钥；`idx` 0=今天，最多到 7；`n` 最多 8
- 返回里有 `title` 和 `copyright`，用的话一起显示
- **CORS**：浏览器直接 fetch 这个 JSON 会被拦；图片可以用 `<img src>` 直接显示
- 要用就每天 Actions 拉一次存成 `data/bing.json`，页面读本地，别每次打开都请求微软
- 版权：当背景没问题，别印到海报上或商用

## 5.5 事故记录

- **2026-12-15 数据被覆盖**：改 `data/notices.json` 时没先拉远端，直接提交本地旧版，覆盖了另一人录的「高三月考安排」（n10）。从 git 历史恢复，并补了「先 pull、看 diff」的规则（见 AGENTS.md、README 第 6 节）。以后改 data 的硬性步骤都在那边。

## 6. 已知问题
- 内容仓改动最长约 30 分钟同步到主站；急用可在主仓 Actions 手动跑「同步内容仓」
- GitHub Pages 在国内时快时慢，偶尔打不开，属于线路问题；备用托管（腾讯 EdgeOne Pages）在准备中
- 天气来自 Open-Meteo、更新日志来自 GitHub API，这两个请求会让对方看到访客 IP
- **海报页光标会周期性顿挫**（2026-12-08 确认）：是 swarm-rebuild 库自身的任务调度节奏，与页面滚动无关。改滚动参数无法消除

