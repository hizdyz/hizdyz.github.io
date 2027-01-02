# ZDYZ Unofficial

曾都一中（曾都区第一高级中学）的非官方学生站点。

- 线上：<https://hizdyz.github.io/>
- 纯静态：无构建、无后端、无账号，GitHub Pages 直接托管
- 维护者是学生，**与学校官方无关**；信息以学校正式通知为准
- 内容全部在 `data/*.json`，页面只负责渲染

做这个站的原因：住读生一周摸不到手机，老师发在群里的调课、放假、考试安排常常传不到；校园墙上的失物招领刷两天就沉了。把该留的信息整理到一页上，手机能开，教室大屏也能开。

---

## 文档地图

| 文件 | 写什么 | 谁看 |
|---|---|---|
| `README.md`（本文件） | 字段、录入任务、录入规范 | 录内容的人 / AI |
| [`AGENTS.md`](AGENTS.md) | 给 AI 的精简边界说明（与第 0 节一致） | AI |
| [`ui-kit/README.md`](ui-kit/README.md) | 设计规范库：设计原则、变量、组件用法与 API、文案 / 无障碍、页面约束 | 改页面的人 / AI |
| [`THEME.md`](THEME.md) | 换主题 / 主题色 / 超圆角 / 毛玻璃 | 改视觉的人 |
| [`docs/STYLE.md`](docs/STYLE.md) | 样式分层、动效、雪景 / 烟花 / 天空、桌面版 | 改页面的人 |
| [`docs/OPS.md`](docs/OPS.md) | 自动化、部署、余额、待办、已知问题 | 管运维的人 |
| [`docs/HANDOFF.md`](docs/HANDOFF.md) | 交接：现状、关键路径、待办 | 接手的人 |
| [`docs/GYRO.md`](docs/GYRO.md) | 陀螺仪回正方法：演示页四种回正公式与 White 临界阻尼弹簧参数 | 改 White / 体感的人 |

## 内容仓（内容录入入口）

普通内容已拆到独立仓库：<https://github.com/hizdyz/ZDYZ_unofficial_content>。

- 通知、失物、资料、课表、全校假期 → 在**内容仓**改；本仓对应文件是定时同步来的镜像，**不要直接改**
- 主仓仍管：页面/样式/脚本、成绩归档（`data/scores-history/`）、表格下载、首页全屏公告、年级单独假期、站点配置
- 主仓 `.github/workflows/sync-content.yml` 每 30 分钟拉一次内容仓，校验通过后提交
- 内容仓的字段说明和录入规范见它的 `README.md` / `AGENTS.md`

## 0. 如果你是 AI 助手，先读这一节
这个仓库后续的主要工作是**维护站点和站点级内容**；普通内容录入已移到内容仓。请按下面的边界工作。

> 另有一份精简版 [AGENTS.md](AGENTS.md)，给会优先读这个文件名的 AI 工具；两份内容一致，以本节为准。

### 你能改

- 内容录入不在本仓：通知/失物/资料/课表/全校假期去[内容仓](https://github.com/hizdyz/ZDYZ_unofficial_content)
- 主仓站点级内容：`data/site.json`（`holiday` 除外）、`data/notice.json`、`data/tables.json`、`assets/tables/`、`assets/mascot/`
- 设计规范库：`ui-kit/`（设计变量与 `ui-*` 组件：`ui-kit.css` 控件样式、`ui-kit.js` 交互；改前先读 [`ui-kit/README.md`](ui-kit/README.md)）
- 成绩：导入后归档到 `data/scores-history/`（见 5.11）
- 必要时 `README.md`、`docs/`；用户明确要求时才改 HTML/CSS/`scripts/`/`.github/`

### 不要动

- **内容仓同步镜像**：`data/notices.json`、`data/lost.json`、`data/materials.json`、`data/schedule.json`、`data/site.json` 的 `holiday`、`assets/lost/`
- `*.html` 的结构、`assets/css/*`、`assets/js/*` 与 `ui-kit/`：样式体系已经收敛，改之前先看 [`docs/STYLE.md`](docs/STYLE.md) 和 [`ui-kit/README.md`](ui-kit/README.md)（用户明确要求除外）
- `scripts/`、`.github/`：校验和 CI（用户明确要求除外）
- 不要引入依赖、不要加构建步骤、不要加后端

### 新增内容必须符合设计规范库

新页面、新板块、新卡片 / 按钮 / 表单等**任何新内容**，先读 [`ui-kit/README.md`](ui-kit/README.md) 的设计规范（原则、颜色 / 字体 / 间距 / 圆角 / 阴影 / 动效变量、文案与无障碍），公共控件一律用现成的 `ui-*` 组件，不要自己另造一套：

- **用组件**：按钮 `ui-btn`（变体 `ui-btn--primary/secondary/ghost/danger/link`，尺寸 `ui-btn--sm/lg`）、卡片 `ui-card`、信息盒子 `ui-entry`（无跳转 / 详情跳转 `→` / 链接跳转 `↗`）、可展开盒子 `ui-entry-fold`、图片画廊 `ui-gallery`、色点选择 `ui-swatches` / `ui-swatch`、标签 `ui-tag` / 状态徽标 `ui-badge`、胶囊 `ui-chip`、输入 `ui-input` / `ui-textarea` / `ui-select` / `ui-search`、弹层 `ui-modal` / `ui-sheet` / `ui-menu` / `ui-picker`、提示 `ui-callout`、表格 `ui-table`、标签页 `ui-tabs`、骨架 `ui-skeleton`、空态 `ui-empty`、分页 `ui-pagination` 等；完整清单和 API 看 [`ui-kit/README.md`](ui-kit/README.md)，可交互示例看 `ui-kit/ui.html`。旧类 `.card` / `.btn` / `.tag` / `.chip` / `.chips` / `.empty` / `.sk` 已删除，不要再用。
- **页面样式只管布局**：页面 `<style>` 只写该页独有的布局和业务样式，**不得覆写 `ui-kit` 组件的外观**（圆角、内边距、字号、颜色、边框等——例如给 `ui-btn` 加自定义胶囊圆角、改 padding）；要改或新增组件外观就改 `ui-kit/ui-kit.css`，并同步 `ui-kit/ui.html` 展示页与 `ui-kit/README.md` 的设计规范。
- **视觉值只用变量**：颜色、圆角、间距、字体、阴影、动效曲线全从 `assets/css/theme.css` 的变量取，不写死色值；文字强调用 `--accent-ink`、填充/图形用 `--accent`、淡底用 `--accent-soft`（见 `docs/STYLE.md` 第 1 节）。
- **图标与交互**：图标用带 `ui-icon` 类的内联 SVG；带状态的组件（Tabs、Modal、Select、Picker、Menu、Toast 等）直接用 `ui-kit.js` 已封装的初始化，不重复造交互；表单字段要有 `label` / `aria-label`。
- 新组件 / 新变体必须先用 `ui-` 前缀加进 `ui-kit`，并补 `ui-kit/ui.html` 与 `ui-kit/README.md`（规范 + 组件章节），不要只写在某个页面里。
- 文案、图标、无障碍与层级（z-index）同样按设计规范库来：标题写清「什么事 + 什么时候」、图标用 `ui-icon` 内联 SVG、不新建 z-index 数字。
- 改完照旧跑下面的校验（至少 `check-css.mjs` 与 `check-contrast.mjs`）。

### 主题 tag / 页面能力

> 把「哪些主题能在哪些页面上用」从隐式约定变成显式数据，由 `assets/js/page-nav.js` 的统一解析器在 `<head>` 早期决定；页面不支持的选项仍可选，只在主题页提示会临时回退。

- **主题侧声明有序 tag 列表**：第一项是主主题，后面的项是回退项，按顺序取第一个页面接受的。

| 主题 | tag 列表（按优先级） | 说明 |
|---|---|---|
| 默认 `default` | `default` | 通用 |
| 纸感 `ink` | `ink, default` | 通用，纯 token；与默认同等待遇，不标「通用」也不向用户解释 |
| 雪景 `snow` | `snow, default` | 仅带 `snow` 的页面（当前：首页、通知、关于、杂谈等） |
| 烟花 `fireworks` | `fireworks, default` | 仅带 `fireworks` 的页面；固定夜间 |
| 天空 `sky` | `sky, default` | 仅带 `sky` 的页面，且运行时支持 WebGL2；带毛玻璃 |

- **页面侧声明 data tag**（`<html data-theme-tags="…">`，引入 `page-nav.js` 的页面都要写）：列出该页接受的主题 tag，如首页 `default ink snow fireworks sky`，查分页 `default ink`（非通用页只列通用主题），文件名不带 `page-nav.js` 的独立页不参与主题。`default` 必须出现在每个页面的列表里。
- **解析**（`window.zdyzAppearance` 提供 `current() / resolve() / setStyle() / refresh()`）：读出页面 data tag → 拿用户当前选择的主题的 tag 列表按顺序逐个检查：先查列表第一项（主主题），页面不接受就继续查下一项，直到某个 tag 页面接受，就用它对应的主题；全部拒绝时兜底 `default`。例如查分页 data tag 为 `default ink`，用户选雪景：检查 `snow` 被拒绝 → 检查回退项 `default` 被接受 → 该页使用默认主题，雪景不生效、回退到默认，但**不覆盖用户保存在 `localStorage` 的全局主题选择**，回到支持的页面自动恢复。主题页里**所有主题都可选**，不置灰、不隐藏；当前页会回退的主题最多给一句提示（说明会临时回退为默认）。
- **其他约定**：tag 用固定枚举（不要自由字符串）；解析在 `<head>` 早期完成写入 `data-theme` / `data-fx-mode` / `data-dark` / `data-appearance` 防止闪烁；主题色覆盖不作用于天空 / 烟花（与纸感一样固定色板）；`webgl2` 与 `prefers-reduced-motion` 在解析器里运行时判断（不满足时按回退处理）；SPA 四页共用外壳（视图都支持全部主题），切页时调用 `zdyzAppearance.refresh()` 重算；`theme` / `zdyz.fx` / `zdyz.fx.mode` 已合并为 `zdyz.appearance`（JSON `{ style }`，首次读取自动迁移旧键，并继续镜像写旧键兼容旧缓存）；`scripts/validate-data.mjs` 已加校验：`THEME_TAGS` 枚举、主主题在首项、`default` 收尾、页面 `data-theme-tags` 合法且含 `default`、声明 fx tag 的页面必须引 `fx.css`。
- **已定**：
  - 默认与纸感都是通用主题，`plain` 页（查分、成绩、历史、试卷、表格等）的 data tag 允许全部通用主题（`default ink`）；纸感不需要在界面上标注或向用户解释「为什么通用 / 为什么不通用」。
  - 主题页全部主题可选，不置灰 / 不隐藏；页面不支持时最多提示会回退。
  - 分散的 `theme` / `zdyz.fx` / `zdyz.fx.mode` 存储键合并为 `zdyz.appearance`，**必须带旧键迁移**（首次读取时从旧键取值并写回，迁移成功后保留或清理旧键要兼容回退）。
  - **烟花主题的默认暗色**：选了烟花主题就固定夜间（深色 token + `color-scheme: dark`，不跟随系统亮暗模式）；即使页面不支持、主题回退成 `default`，也**仍然不跟随系统**、保持暗色，回退逻辑和存储迁移都不能把烟花的默认暗色弄丢（烟花主题的暗色是主题选择本身的属性，不是匹配到 `fireworks` tag 才有的）。
  - **天空主题的亮暗**：选了天空主题就按自己的日出日落计算切亮 / 暗（不跟随系统）；即使页面不支持、回退成 `default`，也继续按天空算出的昼夜选色（夜间强制暗色、白天强制亮色），页面里针对系统的深色样式也不能把天空白天带暗。主题解析会写 `data-appearance`（当前选择的风格）与 `data-dark="1"`（强制暗色：烟花、天空夜间），CSS 和页面局部样式按这两个属性走。

### 五分钟上手

1. 读「3. 数据文件总览」，知道哪个文件装什么
2. 读「4. 字段速查」，照着现有条目抄结构
3. 按「5. 常见录入任务」找到对应做法
4. 改完**必须**跑：

```bash
node scripts/validate-data.mjs    # 数据格式、标签词表、隐私检查
node scripts/check-css.mjs        # 只在动了 HTML/CSS 时需要
node scripts/check-contrast.mjs   # 只在动了颜色 token 时需要
```

第一条不过就不要提交。它会明确告诉你哪个文件第几条、哪一项不合格。

> 录普通内容请直接去[内容仓](https://github.com/hizdyz/ZDYZ_unofficial_content)，按它的 `README.md` / `AGENTS.md` 操作；本文件第 3–7 节保留作字段对照和主仓任务说明。

### 三条铁律

1. **不臆造内容**。用户没给的信息不要补，日期、班级、去向都不能猜。
2. **不写个人信息**。手机号、身份证号、露脸照片一律不要；联系方式只写班级或「送到某某处」。
3. **日期用 `MM-DD`**（如 `12-01`），`until` 用 `YYYY-MM-DD`。全站按东八区算，跨年自己核对年份。

---

## 1. 页面
| 文件 | 页面 | 数据来源 |
|---|---|---|
| `index.html` | 首页：状态卡 + 最新通知 + 杂谈 + 去看看（四个底栏页共用单页外壳，切底栏不刷新背景） | `site.json`、`notices.json` |
| `pages/notices.html` | 通知（可按年级筛、可展开、可复制永久链接） | `notices.json` |
| `pages/timetable.html` | 课表（按班级，记住上次选择；**暂隐藏**：底栏、首页瓦片与搜索入口已撤，仅直接访问 URL 可进） | `schedule.json` |
| `pages/materials.html` | 资料（按科目筛；单页壳视图，内容片段在 `views/materials.html`） | `materials.json` |
| `pages/tables.html` | 表格下载（成绩、名单、安排等大表格；入口默认不在资料页，直接访问 URL） | `tables.json` |
| `pages/scores.html` | 成绩查询（按姓名/考号查月考成绩；资料页顶部查分卡片暂注释，仅保留历史成绩入口；无 `?exam` 时打开最新归档场次，带 `?exam=<id>` 指定场次；不挂雪景/烟花） | `data/scores-history/`（GitHub Pages） |
| `pages/history.html` | 历史成绩（按考试场次列表，点进去到 `scores.html?exam=<id>`；入口在资料页顶部，查分卡片暂时注释） | `data/scores-history/index.json`（GitHub Pages） |
| `pages/exam-math-2026-12.html` | 高三 12 月月考数学试题（图片版，不挂雪景/烟花） | `assets/exams/` |
| `pages/lost.html` | 失物招领（默认只展示 7 天内，可点「查看历史记录」看全部；图片点开才加载；单页壳视图） | `lost.json` |
| `pages/search.html` | 全站搜索（通知/资料/失物；课表暂不参与；单页壳视图） | 通知 / 资料 / 失物三个文件 |
| `pages/about.html` | 关于、成本、鸣谢、更新日志、桌面版布局开关 | `site.json` + GitHub API |
| `pages/theme.html` | 外观与主题（背景即预览，标题下有一个 `ui-entry` 信息盒子样板；风格 / 主题色 / 雪量 / 天空的时间·天气·朝向·雨雪量在常驻底部弹层里，天空默认自动跟随时间与当地天气并显示日出日落；首页右上角与关于页有入口） | `localStorage` |
| `pages/essay.html` | 杂谈正文（首页杂谈卡片进入，`?id=<id>`） | `notices.json` 的 `essays` |
| `pages/scores-ai.html` | AI 赋分参考（12 月场次，不挂特效；仅直达，历史场次隐藏入口） | `data/scores-ai.json`（本地） |
| `pages/scores-ai-final.html` | AI 赋分最终 5% 档参考（12 月场次，不挂特效；仅直达） | `data/scores-ai.json`（本地） |
| `special/cell-division.html` | 生物演示（有丝/减数分裂，独立页面） | 无 |
| `special/mascot.html` | 站长的 Live2D 小人（懒加载 7.4MB，默认不列入导航） | `assets/mascot/` |
| `special/poster.html` | 宣传长图（截图用，不在导航里） | `site.json` |
| `special/fireworks.html` | 「夜空烟花 · 2027」纯享版（全屏独立页，点击夜空发射，可开声音；原首页页脚入口现改为 White，此页仅直达） | 无 |
| `special/moon.html` | 月相演示（独立页） | 无 |
| `special/gyro.html` | 陀螺仪回正演示（临时测试页：卡片倾斜跟随 + 拖动 + 停手指数回正，可调时间常数/停止阈值；独立页，不设入口） | 无 |
| `special/white.html` | White 故障信号（**入口在首页页脚「White」**；带加载进度条，直接嵌入官方 White Stream 引擎（`WHITE_SITE` 模式，默认渲染与 37 个预设表情，含手势/一次性表情），人物装在居中圆角盒子＋暗角里、只框头肩（下半身裁掉），底部为官方 SitePanel 的中文表情面板（平静/开朗/受惊/一下/强硬/低落）；默认跟随：**电脑用鼠标**（鼠标在页面任意位置移动，头和视线跟着转）、**手机用陀螺仪**（三轴统一偏移 + 自动回正：`off=log(qRef⁻¹·qFilt)` 同时驱动 pitch / yaw / roll，角速度按 100ms 窗口平均，超过停止阈值 15°/s 就跟手，限幅 ±28°，`qFilt` ≈45ms 低通抗抖；停手 60ms 后临界阻尼弹簧（ω=4/τ、τ=0.8s、ζ=1）把三轴一起拉回 0，约 2 秒内回到中心，当前手机姿态吸收为新中位；双击立即对中，无陀螺仪时手指拖动叠加偏移、松手同样回正；盒子陀螺仪暂时关闭 `BOX_GYRO=false`；头部输出喂官方 `mouse` 源并加 0.06s 前馈，roll 用官方 pinned 的 `ParamAngleZ`（限幅 ±16°）；首次可轻点授权体感）；点击画面 glitch 一下、← → 换表情、滚轮/双指缩放、双击复位；「开启摄像头」做**面部捕捉**：点击才懒加载约 13 MB MediaPipe 模型（wasm + face landmarker，jsDelivr 固定 commit 主源、失败回退同源）；旁边「手势」开关**可选**（默认关，需开摄像头）：打开后再懒加载 7.8 MB `hand_landmarker.task`，手在镜头前时 White 会跟着比划；都走浏览器本地推理，摄像头关闭后回到鼠标/体感跟随；摄像头行定高防布局跳动；引擎只做了几处兼容改动：模型路径可配（`window.WHITE_MP_BASE`）、mouse 源下预设表情完整叠加（嘴/眼睑/歪头/视线/眼形/泪/手，跟 expr 源一样的表情观感，头部朝向仍跟鼠标/陀螺仪）） | `special/white/`（`assets.js`、`white-stream.js`、`app/mediapipe/`；页面主走 jsDelivr（固定 commit），失败回退同源） |
| `special/poem-road-not-taken.html` | 诗歌页（课本排版） | 无 |
| `special/english-writing.html` | 英语写作语料学习平台（独立页） | 无 |
| `ui-kit/ui.html` | 站内设计规范库展示页（规范板块 + 组件 demo，开发对照用，不在导航） | `ui-kit/` |
| `tools/entry.html` | 内容录入小工具（不在导航） | 无 |
| `tools/fx-lab.html` / `tools/fx-lab-standalone.html` | 雪景调试实验室（不在导航） | 无 |
| `tools/radius-lab.html` | 超圆角调试页（不在导航；入口在设计规范库 04 间距与圆角） | `ui-kit/` |
| `404.html` | 404 | 无 |

**底栏单页外壳**：`index.html`、`pages/materials.html`、`pages/lost.html`、`pages/search.html` 是同一个外壳的四个入口，背景层（雪景 / 天空 / 烟花）与底栏常驻，切底栏只切换 `#viewRoot` 里的视图，不重新加载页面；视图内容片段在 `views/`，路由与前进来后由 `assets/js/app.js` 接管。其他页面仍是独立多页。

---

## 2. 目录结构
```
index.html         首页（GitHub Pages 入口，必须留在根目录）
404.html           404 页 + 旧地址跳转表（旧根目录链接自动跳到新位置）
pages/             站内页面
  notices.html        通知
  timetable.html      课表（暂隐藏，仅直接 URL 可进）
  materials.html      资料（单页外壳）
  lost.html           失物招领（单页外壳）
  tables.html         表格下载
  search.html         搜索（单页外壳）
  about.html          关于
  theme.html          外观与主题
  essay.html          杂谈
  history.html        历史成绩列表
  scores.html         成绩查询
  scores-ai.html      AI 赋分参考
  scores-ai-final.html  AI 赋分最终 5% 档
  exam-math-2026-12.html 12 月月考数学试题
special/           独立体验 / 演示页
  fireworks.html      「夜空烟花 · 2027」纯享版
  mascot.html         Live2D 小人
  moon.html           月相
  poster.html         宣传长图
  cell-division.html  生物演示
  english-writing.html 英语写作学习平台
  poem-road-not-taken.html 诗歌页
tools/             小工具与调试页
  entry.html          内容录入小工具
  fx-lab.html / fx-lab-standalone.html  雪景调试实验室
  radius-lab.html     超圆角调试页（调 superellipse 参数与保持 round 的组件）
ui-kit/            设计规范库（README.md 规范、ui-kit.css 控件、ui-kit.js 交互、ui.html 展示页）
views/             四个底栏页的内容片段（home / materials / lost / search），由 app.js 懒加载
  home.html         首页视图（含结构、页内样式与内联脚本）
  materials.html    资料视图
  lost.html         失物视图
  search.html       搜索视图

data/               ← 内容都在这，改内容不用碰代码
  site.json         站名、邮箱、全校假期、年级与年级假期、网址
  notices.json      通知、杂谈、小道消息
  schedule.json     班级课表（课表页隐藏期间仍保留，取消隐藏即可恢复）
  materials.json    资料
  tables.json       表格下载
  lost.json         失物招领
  notice.json       首页全屏公告
  scores-history/   历史成绩清单与每场 JSON（所有月考成绩都归档在这）
  scores-ai.json    12 月月考 AI 赋分参考数据（本地）
  changelog.json    更新日志兜底快照（自动生成）
  balance.json      余额快照（自动生成）
  views.json        访问统计（自动生成）

assets/
  css/              全站样式（设计变量、骨架、组件补丁、主题特效）
    theme.css         设计变量（颜色/圆角/间距/字体/动效）
    base.css          站点骨架（顶栏、页脚、底部导航、过渡）
    board.css         大屏与平板断点
    mail-guide.css    发邮件分步引导样式
    fx.css            雪景背景与毛玻璃白名单
    fireworks.css     夜空烟花背景层
    sky.css           天空主题背景容器
    spa.css           底栏单页外壳与视图切换动效
    poem.css          诗歌页排版
  js/               前端脚本
    page-nav.js       页面切换动画 + 主题/主题色/特效开关（非底栏页仍走整页切换）
    app.js            底栏单页外壳：路由 / 视图懒加载与保活 / 常驻背景
    mail-guide.js     发邮件分步引导
    mascot.js         Live2D 小人
    fx.js             雪景动效
    fx-auto.js        季节特效自动挂载（雪景 / 烟花 / 天空）
    fireworks.js      夜空烟花动效
    sky.js            天空主题（大气散射 / 云 / 星 / 雨雪 / 闪电）
  lost/             失物图片
  exams/            试卷图片（webp，单张 ≤200KB）
  tables/           可下载表格（xlsx / csv）
  mascot/           Live2D 模型与运行库
  vendor/           第三方脚本（海报动画等）
scripts/           校验脚本（数据、样式归属、对比度、日志快照）
docs/              运维与交接文档（OPS / HANDOFF）；THEME.md 放根目录
android/           Android WebView 壳（APK 构建）
.github/workflows/ CI：推上去自动跑三个校验
```

> 所有站内链接都用根绝对路径（`/pages/…`、`/assets/…`、`/data/…`）。旧的根目录页面地址（如 `/scores.html`）由 `404.html` 的跳转表自动跳到新地址，查询串和锚点会保留；新增页面放对应目录并登记跳转即可。

---

## 3. 数据文件总览
| 文件 | 装什么 | 谁在用 |
|---|---|---|
| `site.json` | 站名、投稿邮箱、放假起止、各年级放假、网址 | 首页、关于页、宣传页 |
| `notices.json` | `news` 通知、`essays` 杂谈、`rumors` 小道消息 | 首页、通知页、搜索 |
| `schedule.json` | 天、节次、各班课表 | 课表页（暂隐藏；搜索暂不收录） |
| `materials.json` | 资料条目 | 资料页、搜索 |
| `tables.json` | 表格下载条目 | 表格下载页 |
| `data/scores-history/` | 历史成绩清单 `index.json` 与每场 `<id>.json`（结构同原 `scores.json`）；**所有月考成绩都归档在这里，进主仓由 GitHub Pages 托管** | 成绩查询页（默认最新一场）、历史成绩页、`scores.html?exam=<id>` |
| `data/scores-ai.json` | 12 月月考 AI 赋分参考数据（原 OSS 文件，已并入仓库） | `scores-ai.html`、`scores-ai-final.html` |
| `notice.json` | 首页全屏公告 | 首页 |
| `lost.json` | 失物条目 + 一句同步说明 | 失物页、搜索 |
| `changelog.json` | 更新日志兜底快照（自动生成） | 关于页 |
| `balance.json` | 余额 / 消耗快照（自动生成，可无） | 关于页 |
| `views.json` | 访问统计（自动生成） | 关于页 |

> 通知、失物、资料、课表、`site.json` 的 `holiday` 在主仓是内容仓同步来的镜像；`notice.json`、`tables.json`、成绩、`site.json` 其他字段和年级假期仍在本仓维护。

所有文件都是「一个对象，里面装数组」，改动时**只增删数组元素**，不要改整体结构。

---

## 4. 字段速查
### 4.1 `site.json`

```json
{
  "site": { "name": "ZDYZ", "suffix": "Unofficial", "school": "曾都区第一高级中学" },
  "contact": { "mail": "suyulin1596@gmail.com" },
  "holiday": {
    "name": "月休",
    "start": "2027-01-01T00:00:00+08:00",
    "return": "2027-01-03T12:30:00+08:00",
    "termStart": "2026-09-01T08:00:00+08:00"
  },
  "grades": [
    { "id": "g1", "name": "高一", "holiday": { "text": "12 月 12–13 日", "start": "2026-12-12" } },
    { "id": "g3", "name": "高三", "default": true }
  ],
  "url": { "primary": "hizdyz.github.io", "backup": "", "repo": "https://github.com/hizdyz/hizdyz.github.io" }
}
```

| 字段 | 规则 |
|---|---|
| `holiday.start` | `YYYY-MM-DDTHH:MM:SS+08:00`（也可写纯日期 `YYYY-MM-DD`，按东八区 0 点算）。**留空 = 首页显示「未得到放假通知」** |
| `holiday.return` | 返校时间，同上格式；没确认就留空 |
| `holiday.confidence` | `official` / `verbal` / `guess`，见「假期信息录入标准」 |
| `holiday.source` | 消息来源，如「学校通知」「班主任」；`verbal` 必填 |
| `holiday.updated` | 最后确认日期 `MM-DD` |
| `grades[].holiday` | 某年级单独放假，字段与顶层 `holiday` 一致：`start` / `return` / `text` / `confidence` / `source` / `updated`。不写 `return` 就只能显示「距离放假」 |
| 时间显示 | 页面直接读字面时间，写 `10:45` 就显示 10:45，不随访客时区变 |

### 4.2 `notices.json` → `news`（通知）

```json
{
  "id": "n0",
  "tag": "校方",
  "title": "本次月休安排：11 月 30 日放假，12 月 2 日返校",
  "source": "学校",
  "date": "11-30",
  "grade": "高三",
  "level": 1,
  "updated": "12-01",
  "until": "2026-12-02",
  "status": "active",
  "changes": [{ "date": "12-01", "text": "返校时间从 12:00 改为 12:30" }],
  "summary": "一、……\n二、……",
  "link": "https://mp.weixin.qq.com/…"
}
```

| 字段 | 必填 | 规则 |
|---|---|---|
| `id` | ✅ | 全文件唯一，短横线小写，如 `n06` |
| `tag` | ✅ | **只能用词表里的**：校方 / 教务 / 德育 / 校园 / 校庆 / 站点 / 放假 / 返校 / 调课 / 考试 / 截止 / 活动 / 上线 |
| `title` | ✅ | 写清「什么事 + 什么时候」，别用《关于……的通知》这种空壳 |
| `source` | ✅ | 学校 / 教务处 / 年级组 / 墙墙 / 本站… |
| `date` | ✅ | `MM-DD` |
| `time` | ❌ | `HH:MM`。同一天里需要区分先后时用（如「今天 10:45 走」），有它时按日期+时刻倒序 |
| `grade` | ❌ | 不写 = 全校；可写 `高三`、`高一高二` |
| `level` | ❌ | 0 本站 / 1 官方 / 2 老师 / 3 投稿。不写就按 `source` 关键词推断 |
| `updated` | ❌ | 有 `changes` 时**必须写** |
| `until` | ❌ | `YYYY-MM-DD`，过期后自动打「已过期」并沉底、不进首页 |
| `status` | ❌ | `active`（默认）或 `revoked`；作废不删除 |
| `changes` | ❌ | 每次改时间/安排就追一条 `{date, text}`，版本号自动算 |
| `summary` | ✅ | 保留原文条目结构，用 `\n` 换行 |
| `link` | ❌ | 原文链接，展开后显示「查看原文」 |

### 4.3 `notices.json` → `essays` / `rumors`

> `today` 已彻底移除（2026-12-06）。时间敏感的事直接写进 `news`，用 `time` 字段标时刻。

**杂谈 `essays`**：首页单独一块；有 `body` 的进 `/pages/essay.html?id=<id>`，有 `url` 的直接跳转（如诗歌页），两者都没有就只展示不跳转。

```json
"essays": [
  { "id": "e3", "tag": "杂谈", "title": "一想到明年放假就给我气坏了", "note": "不知道能考多少个一本",
    "body": "一想到明年放假就给我气坏了，不知道能考多少个一本。" },
  { "id": "e2", "tag": "杂谈", "title": "未选择的路", "note": "弗罗斯特 · 顾子欣 译",
    "url": "/special/poem-road-not-taken.html" }
]
```

| 字段 | 规定 |
|---|---|
| `id` | 必填，`e` 开头 |
| `tag` | 选填，默认「杂谈」 |
| `title` | 必填，一句话 |
| `note` | 选填，副标题或署名 |
| `body` | 选填，正文（有它才能进 `pages/essay.html`） |
| `url` | 选填，站内根绝对路径或外链；优先于 `body` |

`url` 写站内路径时用根绝对路径（`/special/…`、`/pages/…`）。

**小道消息 `rumors`**：必须带 `src` 和 `date`，页面自动标「未经证实」。

### 4.4 `schedule.json`

```json
{
  "days": ["周一", "周二", "周三", "周四", "周五"],
  "periods": ["第1节", "第2节", "…"],
  "classes": [
    { "id": "g3-1", "grade": "高三", "name": "高三(1)班",
      "rows": [["语文", "数学|英语", "物理", "化学", "生物"]] }
  ]
}
```

- `rows` 是「节次 × 天」的二维数组，每行长度必须等于 `days` 长度
- 走班写 `"物理|化学"`，页面渲染成两个色块
- 没录的班 `rows: []`，显示「暂未得到信息」，**不要填假课表**

### 4.5 `materials.json`

```json
{ "items": [{ "title": "…", "subject": "数学", "grade": "高三", "type": "讲义",
              "size": "PDF · 3.2MB", "date": "11-26", "url": "https://…" }] }
```

`url` 没有就先写 `"#"`（页面上点了不会跳，显示为待补）。

### 4.6 `lost.json`

```json
{
  "note": "定期同步校园墙（墙墙）· 也接受邮件投稿",
  "items": [
    { "kind": "寻找", "title": "白色围脖", "place": "后山 · 挂在树上",
      "date": "11-29", "contact": "捡到请联系墙墙", "status": "进行中",
      "imgs": ["assets/lost/scarf-1.jpg"],
      "note": "原主已回武汉，回校再取" }
  ]
}
```

| 字段 | 规则 |
|---|---|
| `kind` | 只能是 `寻找` / `拾到` |
| `status` | `进行中` / `已找回` / `待认领` / `已上交` |
| `date` | 默认只显示 7 天内；更早的自动收进「查看历史记录」，不用手动删 |
| `imgs` | 数组，可多张；**不点开不加载**。图片放 `assets/lost/`，压到 200KB 内 |
| `contact` | 写可执行的（「送到高二(8)班」），不写手机号 |
| `note` | 进展补充，显示为橙色小字 |

---

## 5. 常见录入任务

> 标「内容仓」的任务去 <https://github.com/hizdyz/ZDYZ_unofficial_content> 操作，本仓对应文件是镜像，不要直接改；未标「内容仓」的（成绩、表格下载、首页公告、年级单独假期）仍在本仓做。字段格式两边一致。

### 5.1 加一条通知（内容仓）

在 `data/notices.json` 的 `news` 数组**开头**插入：

```json
{
  "id": "n07",
  "tag": "教务",
  "title": "期中考试成绩查询开放",
  "source": "教务处",
  "date": "12-01",
  "summary": "成绩已上传，可在班主任处查询。\n对成绩有疑问的，本周内找任课老师核对。"
}
```

### 5.2 通知改了时间（必须留痕，内容仓）

给这一条加上两个字段（其余字段不动）：

```json
{
  "updated": "12-02",
  "changes": [
    { "date": "12-01", "text": "返校时间从 12:00 改为 12:30" },
    { "date": "12-02", "text": "返校时间再改为 13:00" }
  ]
}
```

`changes` 会影响版本号（`v2`、`v3`）和「更新 12-02」的显示。

### 5.3 作废一条通知（内容仓）

把这一条的 `status` 改成：

```text
"status": "revoked"
```

条目保留、加删除线、沉到列表底部，**不要删**——群里流转的旧截图可能还在。

### 5.4 让通知过期（内容仓）

加一个字段：

```text
"until": "2026-12-02"
```

过了这天自动打「已过期」灰标、降透明度、不进首页。

### 5.5 加高一/高二的单独放假

```json
{ "id": "g2", "name": "高二", "holiday": { "text": "12 月 26–28 日", "start": "2026-12-26" } }
```

### 5.6 改放假倒计时（全校，内容仓）

在内容仓改 `data/site-holiday.json` 的 `holiday.start` / `holiday.return`，同时更新 `holiday.updated`；放假结束、学生返校后，把 `start` 留空即可回到「未得到放假通知」。本仓 `site.json` 的 `holiday` 会由同步覆盖，不要直接改。

### 5.7 加失物（带图，内容仓）

1. 图片压到 200KB 内、宽度 1000px 足够，放到 `assets/lost/`（命名如 `1201-cup.jpg`）
2. 在 `lost.json` 的 `items` 里加：

```json
{ "kind": "寻找", "title": "黑色保温杯", "place": "图书馆三楼",
  "date": "12-01", "contact": "送到高二(7)班", "status": "进行中",
  "imgs": ["assets/lost/1201-cup.jpg"] }
```

露脸照片一律打码或只截物品。校验脚本会检查 `imgs` 指的图是否真的存在。

### 5.8 加资料（内容仓）

```json
{ "title": "高三化学实验题专项", "subject": "化学", "grade": "高三",
  "type": "讲义", "size": "PDF · 5.2MB", "date": "12-01", "url": "https://…" }
```

### 5.9 加一个可下载的表格

把文件放进 `assets/tables/`（命名如 `2026-12-math.xlsx`），然后在 `data/tables.json` 的 `items` 里加一条：

```json
{
  "title": "高三 12 月月考成绩表",
  "category": "考试",
  "format": "xlsx",
  "size": "42KB",
  "date": "12-17",
  "desc": "按班级排序；有疑问找班主任核对",
  "file": "assets/tables/2026-12-g3-scores.xlsx"
}
```

| 字段 | 必填 | 说明 |
|---|---|---|
| `title` | ✅ | 表格名字，写清是什么表 |
| `file` | ✅ | 文件路径 `assets/tables/…` 或 https 链接；本地文件必须存在（脚本会查） |
| `date` | ✅ | `MM-DD` |
| `category` | ❌ | 小标签，如 考试 / 名单 / 安排 |
| `format` / `size` | ❌ | 显示用，如 `xlsx`、`42KB` |
| `desc` | ❌ | 一句说明 |

**注意**：表格是公开下载的，别放手机号、身份证号；成绩类表格先确认能不能公开。

### 5.10 加一个班的课表（内容仓）

```json
{ "id": "g2-8", "grade": "高二", "name": "高二(8)班",
  "rows": [
    ["语文", "数学", "英语", "物理", "化学"],
    ["数学", "英语", "物理|生物", "化学", "语文"]
  ] }
```

`rows` 行数不能超过 `periods` 长度，每行必须正好 5 格。

---

### 5.11 导入并归档一次月考成绩

成绩数据**统一归档到 `data/scores-history/`，随主仓进 GitHub Pages**，不再放阿里云 OSS（页面已停用 OSS 取数，旧 `scores/scores.json`、`scores/scores-ai.json` 可用 `scripts/delete-oss-scores.mjs` 从 OSS 删除）。成绩查询页无 `?exam` 时默认打开清单里最新一场；历史成绩页按场次列出全部归档。

试卷/成绩表是 xlsx（「打印到班」那种，含 总成绩 / 物理成绩分析 / 历史成绩分析 / 学科分析表 四个 sheet）。转换脚本只依赖 Python 标准库：

```bash
# 1. 转成历史成绩文件（文件名即场次 id）
python3 scripts/import-scores.py 成绩表.xlsx "2027 届高三 12 月月考" 2026-12-14 data/scores-history/2026-12.json
# 把这场加进 data/scores-history/index.json（放最前）
node scripts/validate-data.mjs

# 2. 提交即上线（GitHub Pages）
git add data/scores-history && git commit -m "data: 归档 12 月月考成绩" && git push
```

- `data/scores.json` 已不再作为线上数据源（仍留在 `.gitignore`，旧流程文件不误提交）；`validate-data.mjs` 不再要求它存在
- AI 赋分参考数据放 `data/scores-ai.json`（随主仓），页面只从同源读取；旧的 OSS 上传脚本保留但不再用于当前流程
- 需要清理旧 OSS 对象时，在有 AK/SK 的本机运行 `node scripts/delete-oss-scores.mjs`（自动读 `/root/projects/.deploy/oss.env`）

脚本会：

- 按考号把「物理/历史成绩分析」里的级位、班位、日语/赋分合并进「总成绩」
- 只保留有姓名和考号的记录（4 个只出现在总成绩里的缺考同学也保留，只是没有排名）
- 把「学科分析表」抽成 `analysis`（平均分/最高分/优秀率等）

成绩页 `scores.html` 从同源 `data/scores-history/<id>.json` 取数（默认最新一场），顶部三个视图：

- **查分**：按姓名或考号搜索；同名全部列出；下方可展开年级学科概况，以及「各科人数分布」折线图（一分一段，左轴每分人数、右轴累计，标平均分/及格线，可滑动读数）
- **按班级**：1–22 班切换，上方为各科均分对比图（班均 vs 年级均），下方是按班位排序的成绩表（原始分 + 化/生/政/地赋分列，横向滚动）
- **按组合**：物化生 / 政历地 / 物化地 / 物生地 / 物化政 / 物生政，按级位排序的成绩表

> 成绩数据是公开文件。发布前确认站长同意；不要额外加手机号、身份证号。

#### 历史成绩（往期月考）

资料页顶部「历史成绩」入口（查分卡片暂时注释，仅留历史成绩盒子）→ `history.html`（选哪一场考试）→ `scores.html?exam=<id>`（页面与成绩查询完全一致：查分 / 按班级 / 按组合 / 分数分布）。

**成绩统一挂在 GitHub Pages（随主仓提交），不走 OSS**。GitHub Pages 国内访问可能较慢，所以列表页与历史查分页加载超过 4 秒仍未返回时，会把提示改为「加载较慢…请稍候」。目录：

```text
data/scores-history/index.json       场次清单
data/scores-history/<id>.json        每场成绩，结构同 scores.json（exam / analysis / students）
```

- `index.json`：`{ "exams": [{ "id": "2026-2027-t1", "name": "2027 届高三 10 月月考", "date": "2026-10-15", "updated": "2026-10-17", "count": 36, "grade": "高三" }] }`；`id` 只能用字母数字 `.` `_` `-`，最长 49 位；列表按 `date` 倒序显示
- `<id>.json`：`exam.name` 必填（页面显示「历史成绩 · 场次名」）；`students` 每项至少有 `name`、`no`，其余字段与 `scores.json` 相同（分数、赋分、排名、选科）
- 两个页面都直接 fetch 同源 `data/scores-history/`；某场文件缺失或 `exam` 参数非法时，`scores.html?exam=<id>` 显示「暂时查不到」并可回列表或看最近一次
- 历史成绩进仓库后是公开文件（和 `scores.json` 一样），发布前需站长确认；不要加手机号、身份证号

从 xlsx 导入一场历史：

```bash
python3 scripts/import-scores.py 成绩表.xlsx "2027 届高三 10 月月考" 2026-10-15 data/scores-history/2026-2027-t1.json
# 把这场加进 data/scores-history/index.json，然后：
node scripts/validate-data.mjs
git add data/scores-history && git commit -m "data: 补充历史成绩" && git push
```

- `validate-data.mjs` 会校验 `data/scores-history/` 的清单、每场文件与隐私；目录不存在时跳过并提示
- 历史场次页隐藏「AI 赋分参考」入口（那是当前场次的参考），**历史成绩一律不使用 AI 赋分**，返回链接改为「← 历史成绩」，其余查分/图表/表格逻辑共用 `scores.html` 同一套脚本
- 已收录：`2026-12`（2027 届高三 12 月月考，1067 人；原 OSS `scores/scores.json`，已归档进仓库，含化/生/政/地赋分）、`2026-09`（2027 届高三 9 月月考，1091 人；来源「年级赋分总表」，含化/生/政/地赋分；级位按类别内赋分总分并列排名，班位按班内赋分总分排序，缺考科目不计分）、`2026-08`（2027 届高三 8 月月考，1073 人；来源「年级成绩分析表」，只有原始分、没有赋分，班均/概况按原始分显示）

### 5.12 首页全屏公告（重要通知弹窗）

`data/notice.json` 控制首页打开时盖住全屏的一条公告：

```json
{
  "enabled": true,
  "id": "f-2026-12-scores",
  "tag": "站点",
  "title": "12 月月考成绩可以查了",
  "date": "12-18",
  "until": "2026-12-25",
  "body": "第一段\n\n第二段",
  "link": "/pages/materials.html",
  "linkText": "去资料页 →"
}
```

| 字段 | 说明 |
|---|---|
| `enabled` | `false` 就不弹（调试时还能用 `?notice=1` 强制看） |
| `id` | 同一 id 只弹一次；换 id 才会再弹（记在 localStorage `zdyz.notice.seen`） |
| `title` / `body` | 必填；`body` 用空行分段 |
| `until` | `YYYY-MM-DD`，过了自动不弹 |
| `link` / `linkText` | 可选；有 link 时它是**主按钮**，`知道了` 变次按钮（引导用户先走这一步）；站内链接写根绝对路径，如 `/pages/materials.html` |

- 关闭方式：点「知道了」/ 右上角 ✕ / 点蒙层 / 按 Esc
- 焦点落在卡片本身，不自动聚焦按钮（否则会出现系统默认焦点环，深色下是黄色圈）
- 预览：`index.html?notice=1`；临时屏蔽：`?notice=0`
- 详情里的手机号、身份证号同样由校验脚本拦

### 5.13 假期信息录入标准

> 三个年级共用一套状态机：没消息 → 距离放假 → 假期中 → 已返校（已上课 N 天）。年级之间唯一的差别是数据完整度——缺 `return` 就停在「距离放假」，不会自动升级。

> 全校假期写内容仓 `data/site-holiday.json`（只有 `holiday` 一个对象）；年级单独放假仍在主仓 `site.json.grades`。下表两处都用。

学校的时间安排经常是「先给个大概、之后再改」，所以这个站**不假装自己比实际更确定**。假期相关的录入按下面这套来。

#### 三档可信度

| confidence | 什么情况 | 界面怎么表现 |
|---|---|---|
| `official` | 学校正式文件、公众号、校内通知 | 正常倒计时 |
| `verbal` | 班主任、年级组口头说、群里转的 | 标题带「预计」，副标题注明来源 |
| `guess` | 校园墙、同学之间传的、按往年推的 | **不进倒计时**，只留在「小道消息」 |

#### 录什么

```json
"holiday": {
  "name": "月休",
  "start": "2027-01-01T00:00:00+08:00",
  "return": "2027-01-03T12:30:00+08:00",
  "confidence": "official",
  "source": "学校通知",
  "updated": "12-28"
}
```

- **没有确切消息就留空** `start`，别拿推算的时间填空
- `verbal` 必须写 `source`（校验脚本会拦）
- `guess` 别填 `start`（填了也不会用于倒计时）

#### 四段界面状态

| 阶段 | 显示 |
|---|---|
| 没消息 | 「未得到放假通知」/「目前只有传闻」 |
| 放假前 | 预计距离放假 N 天 |
| 假期中 | 距离返校 N 天（不足一天才显示小时） |
| 返校后 | 已上课 N 天（不用手工维护） |

#### 精度规则

- **超过一天只显示天数**，不显示「N 天 H 小时 M 分」——分钟级的精确是假象
- 不足一天才显示小时和分钟
- 所有时间后面默认跟一句「以学校正式通知为准」

#### 变更流程

1. 时间一变，改 `holiday` 的 `start` / `return`
2. 同时更新 `holiday.updated`
3. 在 `notices.news` 里对应那条追加 `changes`，别悄悄改
4. 如果新的消息只是口头来的，把 `confidence` 降一档

#### 高一 / 高二单独放假

```json
"grades": [
  { "id": "g1", "name": "高一",
    "holiday": { "start": "2026-12-12", "text": "12 月 12–13 日",
                 "confidence": "official", "updated": "11-30" } }
]
```

年级假期同样遵守：没确认就不写、口头要标 `verbal`。

### 5.14 录入工具

本机打开 `tools/entry.html`（可以直接双击，也可以起个静态服务），有六个表单：通知 / 失物 / 资料 / 假期 / 年级假期 / 杂谈。

填完会生成两样东西：

1. 一段**提交指令**——写着「把下面这个对象插入 data/notices.json 的 news 数组最前面」
2. 对应的 JSON

点「复制提交指令」，整段发给 AI 就能直接落库。工具会顺手做几项校验：日期格式、标签词表、手机号、口头通知必须写来源。

> 通知 / 失物 / 资料 / 杂谈 / 全校假期的提交指令发给**内容仓 AI**；年级假期的指令仍对应主仓 `site.json`。工具还在主仓，读取的主仓 `data/` 是同步镜像，id 自动填充可能滞后最多一个同步周期。

> 用 `file://` 打开时自动填 id 会失效（浏览器不允许读本地文件），起个静态服务就正常了。

## 6. 录入规范（硬规则，脚本会查）
- 只录能确认的；说不清的进 `rumors`，不进 `news`
- 日期统一 `MM-DD`；`until` 用 `YYYY-MM-DD`
- 联系方式只留班级或姓名，**不写手机号、身份证号**
- 图片 ≤200KB，露脸打码
- 不收录：对老师的点名评价、任何需要账号密码的内容
- **成绩**：默认不收录；只有站长明确提供整份表格时才做成绩查询页（见 5.11）
- 放假、调课、月考这类**默认只算某一届**，除非通知里明确说全校
- 没录的班级写 `rows: []`，不填假课表
- **改数据前先 `git pull --rebase origin main`**，只改自己那一条；主仓的内容镜像文件不要手改；提交前看 `git diff --cached`，确认没删掉别人的条目

> 2026-12-15 事故：直接复制本地旧版 `notices.json` 提交，把另一人录的「高三月考安排」整条覆盖掉了，靠 git 历史才找回。之后再加了新条目，旧的被顶没。

## 7. 整理规范（排版与取舍）
### 更新频率

| 内容 | 多久看一次 |
|---|---|
| 通知 | 当天；超过半天再录就没意义 |
| 失物 | 跟着校园墙走，攒两三天一起录 |
| 课表 | 开学、调整时；临时调课进通知 |
| 资料 | 有就补，宁缺毋滥 |

### 去重与合并

- 同一件事只留一条，日期取最早；后续进展改原条，不新开
- 校园墙上同一件东西发了两三次的，按物品+地点判断后合并
- 同一件失物多张照片合并进 `imgs`

### 新建还是修改

- 同一通知有补充 → 改原条 + 追加 `changes`
- 不同的事（两次月考）→ 新建，标题带区分
- 撤回的通知 → `status: "revoked"`，不删除

### 排序与措辞

- 通知按日期倒序；首页只取最近 7 天、最多 3 条
- 失物按日期倒序，**拾到排在寻找前面**
- 不写「据说」「听说」；不评价学校管理
- 标题不用感叹号、「紧急」「速看」；真的紧急就写进标题并用 `time` 标时刻
- 提到老师只写职务/年级组，不写姓名

### 发布前五问

1. 来源写得出来吗？
2. 时间换算成具体日期了吗？
3. 范围（全校/某届）填了吗？
4. 有手机号、身份证号、露脸照片吗？
5. 是在陈述事实，还是在表达情绪？

---

