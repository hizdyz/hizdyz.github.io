# 样式 · 动效 · 特效

> 改样式、动效、特效、桌面版之前读这一份；设计原则、设计变量、组件清单、文案 / 无障碍规范在 [设计规范库 README](../ui-kit/README.md)。
> 录内容看 [README](../README.md)，部署运维看 [OPS](OPS.md)。

## 1. 样式与主题（只读说明）
| 文件 | 只放什么 | 不该出现 |
|---|---|---|
| `assets/css/theme.css` | 设计变量 + 主题 / 主题色 / 特效覆盖（`:root`、`[data-theme]`、`[data-accent]`、`[data-fx]`、超圆角） | 组件和页面布局（除毛玻璃白名单） |
| `assets/css/base.css` | 站点外框与结构：顶栏、页脚、底部导航、页面过渡、通用列表容器 | 按钮/标签/胶囊/卡片/空态/骨架等控件 |
| `ui-kit/ui-kit.css` | 全部公共控件：按钮、标签、胶囊、卡片、表单、标签页、弹层、提示、表格、骨架、空态 | 页面布局与站点外框 |
| `assets/css/board.css` | `≥900px` 的尺寸与布局；`900–1199` 是平板收敛档 | 重新定义组件外观 |
| 页面 `<style>` | 该页真正独有的东西（课表表格、成绩图表、首页卡片、天气条） | 与 base.css / ui-kit.css 同名的组件选择器 |
| `views/*.html` | 四个底栏页（首页 / 资料 / 失物 / 搜索）的内容片段：该视图自己的 `<style>` + 内容 + 内联脚本，由 `app.js` 按需挂载 | 共享外框、底栏、背景层（这些都在外壳 `index.html` 里） |
| `assets/css/spa.css` | 底栏单页外壳的视图容器与内容切换入场动效 | 页面内布局 |

> 2026-12-26 合并：旧公共类 `.card` / `.btn` / `.tag` / `.chip` / `.chips` / `.empty` / `.sk` 已迁到 `ui-kit`（`-.sk` → `ui-skeleton--row`），并从 `base.css` 删除；新代码不要再用旧类名。

**任何新页面 / 新板块的公共控件都必须用设计规范库 `ui-kit` 的 `ui-*` 组件**（不要自造按钮、卡片、标签、输入框）；页面 `<style>` 不得覆写组件外观（圆角、内边距、字号、颜色等），要改就改 `ui-kit/ui-kit.css` 并同步 `ui-kit/ui.html` 与 `ui-kit/README.md`。详见 [设计规范库 README](../ui-kit/README.md)（变量、组件、文案 / 无障碍、页面注意点）与主仓 README「新增内容必须符合设计规范库」。

`special/poster.html`、`special/cell-division.html` 等独立页（`special/` 下自带整套样式的页面）豁免检查。

### 底栏单页外壳（SPA Shell）

`index.html`、`pages/materials.html`、`pages/lost.html`、`pages/search.html` 现在是同一个外壳的四个入口：

- **常驻层**：全屏背景（雪景 `.fx` 与前后雪画布、天空 `.sky`、烟花 `.fw`，脚本只启动一次）、`nav.tabbar`（4 项：首页 / 资料 / 失物 / 搜索）以及全局主题 / 特效状态。切底栏只换中间内容，背景和底栏不重建、不闪烁。
- **视图**：内容片段放 `views/home.html`、`views/materials.html`、`views/lost.html`、`views/search.html`，外壳的 `assets/js/app.js` 首次访问时 `fetch`，把片段里的 `<style>` 收进 `#view-style`、内容塞进 `.view`，再执行片段里的内联脚本。
- **保活**：离开某个视图时把 `.view` 节点从文档里摘下来（不是销毁），保留 DOM、事件、数据与滚动位置；回到时重新挂上。因为同一时间文档里只有一个视图，各页里同名的 id（如 `#count`）不会互相冲突。
- **样式隔离**：当前视图的 `<style>` 放到 `#view-style`，切换时整体替换，避免多个页面同名类（`.note` / `.count` 等）互相覆盖。
- **路由**：沿用原地址 `/index.html`（含 `/`）、`/pages/materials.html`、`/pages/lost.html`、`/pages/search.html`，用 History API 拦截底栏与指向这四个页面的链接，`popstate` 处理前进后退；直接打开 / 刷新任意地址也能进对应视图。`app.js` 同步 `body[data-page]`、标题和描述。内容切换用 180–220ms 的淡入 / 横移入场（`.view.is-enter`），`prefers-reduced-motion` 下关闭。
- **页面脚本**：片段里的内联脚本保持原写法（IIFE），视图首次挂载时重新插入 `<script>` 执行；`ui-kit.js`、`mail-guide.js`、`fireworks.js`、`sky.js`、`fx.js` 统一由外壳加载一次。外壳页面不再引入 `fx-auto.js`。
- **非底栏页**：通知、关于、成绩、外观与主题等页面仍是独立多页，保留 `page-nav.js` 的整页过渡；`page-nav.js` 的 `ORDER` 已改为四个底栏页。`fx.js` 在天空模式下不再启动（`.fx` 隐藏）。
- **课表暂隐藏**：`pages/timetable.html` 文件保留、直接 URL 仍可访问，但底栏、首页瓦片和搜索结果中已移除入口，也不在单页外壳的四个视图里；`schedule.json` 仍保留。

> 外壳、视图里不再重复写 `tabbar`；`views/*.html` 里也不要放共享 CSS / 公共脚本标签，脚本由外壳统一加载。

改配色前先跑 `node scripts/check-contrast.mjs`，别凭眼睛判断。历史教训：警告标签在浅色下只有 2.81:1，11px 字在教室里基本糊成一片。

深色模式由 `prefers-color-scheme` 自动切，每套主题各带一份深色值。

**主题色**：仅默认主题下可选 6 个主题色——`html[data-accent="blue|cyan|green|orange|purple|pink"]`。调色板写在 `:root` 的 `--palette-*`；填充 / 图形用 `--accent`（浅深色都用取样值，和色点一致），**文字一律用 `var(--accent-ink)`**（浅色为同色系加深版，深色同取样值），淡底用 `--accent-soft`，由 `html[data-accent="…"]:not([data-theme="ink"]):not([data-fx="on"])` 覆盖；纸感（`data-theme="ink"`）不参与，固定橙棕强调（浅色 `#9a4a18` / 深色 `#e8a26a`）；雪景 / 烟花（`data-fx="on"`）也不参与，保持默认蓝。选择存 `localStorage` 的 `zdyz.accent`，由 `page-nav.js` 首屏前套用；`?accent=purple` 可临时预览。`check-contrast.mjs` 会一并验 5 个非默认色的浅色 / 深色 `--accent-ink` 与淡底标签。

---

## 2. 动效规范
目标：**简单，但不敷衍；能做就做对，做不对就别做。**

### 只动这几个属性

`opacity`、`transform`、`filter`。它们在合成层上跑，不触发重排。
别动 `width`、`height`、`top/left`、`box-shadow` 这类要重新布局或重绘的属性。

### 缓动不要用 linear

固定几档，全站统一：

| 用途 | 曲线 | 时长 |
|---|---|---|
| 进场 / 渐显 | `cubic-bezier(.22,.61,.36,1)` | 300–900ms |
| 位移 / 划走 | `cubic-bezier(.36,.1,.25,1)` | 300–450ms |
| 小反馈（按钮、hover） | `var(--default-bezier-start)` / `end` | 180ms |
| 按下 / 回弹（ui-kit 物理反馈） | `var(--ease-press)` / `var(--ease-spring)` | 100ms / 340ms |

`linear` 只适合匀速循环的东西（进度条、呼吸灯），不适合内容出场。

### 错峰，不要齐步走

一组元素一起出现时，给每条 40–70ms 的延迟：

```js
el.style.setProperty('--i', i);              // JS 只写编号
animation-delay: calc(var(--i) * 55ms + 180ms);   // 延迟交给 CSS
```

错峰让画面有先后，但总时长别超过 1.2 秒——再长就是在耽误人。

### 必须有兜底

1. `@media (prefers-reduced-motion: reduce)` 时全部关掉
2. 动画只是增强：脚本没跑、`filter` 不支持，内容照常显示
3. 动画期间不能挡住交互（按钮点了要有反应）

### 高级感从哪来

- **少**：一个效果只说明一件事，不叠三层
- **慢收尾**：起步快、结束慢，不要“咣”地停住
- **别做循环**：除了一直存在的背景动效，不要无休止地重播
- **和内容有关**：模糊渐显适合诗，不适合课表

参考实现：`poem.css` 里的 `line-in` 和 `page-in`。

## 3. 季节特效：雪景 / 夜空烟花

首页等页面的季节特效用全屏背景层：雪景是**六层分层视差**（背景 SVG → 远雪 / 中雪 → 内容 → 近雪 / 超近雪，后四档共用前后两张 canvas）；夜空烟花是夜空、烟花、城市天际线加三级泛光；天空是 WebGL 大气散射天空 + 云、星、太阳炫光、雨 / 雪、闪电。烟花与天空都**全屏 fixed、不做视差、不随滚动变化**。

- 风格五选一：**外观与主题页（`pages/theme.html`，首页右上角 / 关于页入口）→ 默认 / 纸感 / 雪景 / 烟花 / 天空**，互斥
  - 雪景：`zdyz.fx=on` + `zdyz.fx.mode=snow`（旧数据没写 mode 也按雪景），主题为默认
  - 烟花：`zdyz.fx=on` + `zdyz.fx.mode=fireworks`，主题为默认，**默认夜间模式**（内容层强制深色、`color-scheme: dark`，不跟系统浅色）；**12-31 和 1-1（东八区）没选过时默认开启**（不写存储，1-2 自动回到默认；显式选过默认 / 纸感 / 雪景就不再默认）
  - 天空：`zdyz.fx=on` + `zdyz.fx.mode=sky`，主题为默认，**亮暗按当地日出日落自动切换**（`html[data-sky-day="1"]` 白天浅色玻璃 + 深字，其余夜晚中性深灰玻璃 + 浅字；`sky.js` 计算、`page-nav.js` 首屏先写；不跟系统 `prefers-color-scheme`），毛玻璃不额外加饱和（避免偏蓝遮罩）；时间 / 天气 / 朝向 / 雨雪量存 `zdyz.sky`（`{time,weather,yaw,level,auto}`），主题页底部弹层实时调（不用刷新）；**时间与天气共用一个「自动」开关**（`auto`，默认开启）：开启时跟随当前时间（日出 / 日落按曾都一中经纬度 31.7195, 113.3443 与本地时区用太阳赤纬 / 时差公式实时计算，昼夜长短随日期变化）并自动获取当地天气（和风 `now` 优先，失败退回 Open-Meteo `current`，30 分钟缓存 `zdyz.sky.wx`，按 WMO / 和风图标映射到 9 种天空天气）；手动拖动时间或点天气会关闭这个自动开关，主题页再点「自动」同时恢复两者
  - 纸感：`theme=ink` + `zdyz.fx=off`
- 雪量：`zdyz.fx.level`（1 小雪 / 2 中雪 / 3 大雪 / 4 暴雪），影响粒子数、速度、风、背景滤镜、雾气；`?fxlevel=4` 可临时覆盖；雪量滑块只在选中「雪景」时显示，拖动 / 点刻度会实时调用 `window.zdyzFx.setLevel()` 重建粒子并更新背景滤镜，不用刷新
- 全站生效（除特殊页）：首页、通知、资料、失物、搜索、关于、杂谈、404 都挂（课表页保留但已隐藏），**禁用页两主题一致**；四个底栏页共用单页外壳，背景只在外壳启动一次，切底栏不重建
  - 独立页只引 `fx.css` + `fx-auto.js`；`fx-auto.js` 读 `window.zdyzFxNow` 后分支：雪景注入背景 SVG/画布并加载 `fx.js`，烟花动态加载 `fireworks.css` + `fireworks.js`；四个底栏页的外壳则常驻背景层，直接引入 `fireworks.js` / `sky.js` / `fx.js` 各一次
  - 首页 HTML 自带雪景背景，脚本末尾同时引入 `fireworks.js` 与 `fx.js`，各自按模式决定跑不跑
  - 例外：`special/poster.html`、`special/cell-division.html`、`special/english-writing.html`、`special/mascot.html`、`special/moon.html`、`special/poem-road-not-taken.html`、`pages/exam-*.html`（试卷页，阅读优先）、`pages/scores.html`、`pages/scores-ai.html`、`pages/scores-ai-final.html`、`pages/history.html`（读表优先）、`tools/fx-lab*`、`tools/entry.html`、`tools/radius-lab.html`、`ui-kit/ui.html`、`special/fireworks.html`
- `?fx=1` 临时开雪景、`?fx=0` 临时关闭、`?fx=fireworks` / `?fxmode=fireworks` 临时开烟花、`?fx=sky` / `?fxmode=sky` 临时开天空；`?fxdebug=1` 显示 fps 与粒子数
- 状态判定统一在 `page-nav.js` 的 `readFx()`（暴露 `window.zdyzFxRead` / `window.zdyzFxNow`），首屏就把 `data-fx`、`data-fx-mode` 写到 `<html>`，避免毛玻璃闪一下；只在引入 `fx.css` 的页面生效，禁用页不会被套上玻璃
- 调试页：`tools/fx-lab.html`（同一套雪景效果，独立、不带首页布局，改坏了不影响首页）

实现要点：

| 点 | 做法 |
|---|---|
| 山脊 | `index.html` 里的生成器按种子随机生成，平滑后用 `V1500H-60Z` 收底 |
| 雪花 | 前后两个 canvas；粒子按 `z` 分 far/mid/near/ultra，视差按屏幕坐标进出场 |
| 模糊 | 启动时把雪花预渲染成三档虚实贴图，运行时不调 `filter` |
| 雪景视差 | 背景层用 `translate3d` 随 `scrollY` 移动；深度系数 0.02–0.16；雪花视差 `-scrollY * z * 0.25`（限幅 ±H/2） |
| 烟花画面 | 星 / 烟雾 / 烟花 / 城市天际线四层 canvas + 三级缩小泛光；去掉原实验页的文案和声音；保留点击 / 触碰夜空发射（`pointerdown`，passive，不拦点击） |
| 烟花性能 | DPR ≤ 2；切后台暂停；`prefers-reduced-motion: reduce` 不启动；窗口 resize 防抖重算；**不监听 scroll** |
| 天空画面 | 程序化 WebGL：大气散射（Rayleigh / Mie + 10 步透射积分）画天空底色（128×384 纹理，只在时间 / 天气变时重算），第二层着色器叠云、星星、太阳与镜头炫光、闪电；雨 / 雪沿用原雪景的六层顺序——天空背景（z0）→ 远 / 中雨雪（back canvas，内容后）→ 内容 → 近 / 超近雨雪（front canvas，`z-index:44` 内容前），四档深度共用预模糊贴图（`rain` / `snow`） |
| 天空太阳 | 按当天日期算太阳赤纬与均时差，太阳时角用 `(time - 当地太阳正午) / 4`（含经度与时区修正），太阳高度角与算出的日出 / 日落一致；跨日自动重算；`auto` 开启时每 3 秒把 `time` 追到当前真实时间并每分钟广播 `zdyz:sky` |
| 天空天气 | `auto` 开启时读取 `zdyz.sky.wx` 缓存并立即生效，过期（30 分钟）后后台请求和风 `now` / Open-Meteo `current`，映射为晴 / 雨后 / 雾霾 / 雾 / 阴 / 雨 / 雷暴 / 雪 / 沙尘；切后台恢复与每 15 分钟自动复查 |
| 天空性能 | 画布宽上限 900px、DPR ≤ 2；切后台暂停；`prefers-reduced-motion: reduce` 不启动；`webglcontextlost/restored` 恢复重跑；**不监听 scroll**；不移植原实验页的 HDR 与播放 |
| 天空状态 | `zdyz.sky`：`time`（0–1439 分钟）、`weather`（晴 / 雨后 / 雾霾 / 雾 / 阴 / 雨 / 雷暴 / 雪 / 沙尘）、`yaw`（朝向太阳 .1 / 斜向 .6 / 侧面 1.57 / 背向 3.14）、`level`（1–4）、`auto`（默认 true，同时控制时间自动与天气自动）；主题页通过 `window.zdyzSky` 的 `setTime` / `setAuto` / `setWeather` / `setYaw` / `setLevel` 实时更新（旧 `setAutoTime` / `setAutoWeather` 保留为别名，都会切同一个 `auto`），脚本状态变化时派发 `zdyz:sky` 让面板同步 |
| 天空雨雪 | 雪：四档深度 100 / 52 / 18 / 6 颗（随雪量倍率缩放），近处大而虚、远处小而实，略带下落拉长；雨：四档 320 / 170 / 56 / 10 条（速度 300–1120 px/s，近层更快），雨丝长度随速度与尺寸拉长、近处更粗更亮、按风向倾斜；各层风摆 / 倾角 / 阵风扰动分别用小振幅长周期到强风斜落递进，昼夜保留最低亮度；窄屏按 `fit = 0.45 + 0.55 × min(1, 宽度 / 900)` 缩小雪片直径、雨丝粗细与长度（手机约 0.7，≥900px 为 1）。近 / 超近档画在 `front`（z44）盖在内容上，主题页 `.ui-sheet`（z230）仍在雨雪之上 |

文件：样式在 `assets/css/`（`fx.css`、`fireworks.css`、`sky.css`），脚本在 `assets/js/`（`fx.js`、`fireworks.js`、`sky.js`、`fx-auto.js`）。

另有独立页 `special/fireworks.html`（完整纯享版：保留「2027 · 新年快乐」文案、底部提示、右上声音按钮、左上回到首页，以及原版的点击发射与 WebAudio 音效；不加载 `theme.css` / `page-nav.js`，不参与季节主题），原首页页脚入口现改为 White，此页仅直达。

## 4. 海报页的「光标重建」动画
`special/poster.html` 用 [swarm-rebuild](https://github.com/MaximeBoulle/Swarm-Rebuild)（MIT）把页面“重搭”一遍。

- 文件在 `assets/vendor/swarm-rebuild.js`，是 npm 包 `swarm-rebuild@0.2.4` 的 `dist/index.js` 原样拷过来的，**没有改动**
- 链接加 `?swarm=0` 关掉动画（截图用）；系统开了「减少动态效果」会自动跳过
- 速度在 `special/poster.html` 里调 `speed`，1 是原速

## 5. Live2D 小人（special/mascot.html）
关于页和 404 页有入口，导航里不放。页面自己控制加载：手机端先问一句，大屏直接加载。

| 项 | 说明 |
|---|---|
| `assets/mascot/vendor/` | Cubism Core + Pixi 6.5.10 + pixi-live2d-display 0.4.0，共 771KB |
| `assets/mascot/520101/` | 当前在用的模型（Anjo Nala）8.1MB；换模型改 `site.json` 的 `mascot.model`，目录名要一致 |
| `assets/mascot/314701/` | 之前那个，留着备用 |
| `mascot.js` | 加载器，暴露 `mascot.mount(el, {model})` |
| `data/site.json` 的 `mascot` | `enabled` / `model` / `credit`，关掉改 false |

**占位图元处理**：这批模型里混着名为 `bone` / `bone2…` 的纯白四边形（游戏侧挂特效的定位点），直接渲染就是白方块。`mascot.js` 在加入舞台前按名单隐藏，规则是「名字匹配 `/^bone\d*$/i`」优先，再用「4 顶点 + 纯白不透明 + 无遮罩 + UV 很小」兜底；任何被别的图元当遮罩源的一律不隐藏。

**更新模型**：模型同时存在仓库（兜底）和阿里云 OSS（主用，快）。改了模型要两边都更新：

```bash
node scripts/upload-mascot.mjs
```

上传脚本会给每个文件加 `Cache-Control: immutable`，同一台设备只下载一次。AK/SK 在 `/root/projects/.deploy/oss.env`（不在仓库里，600 权限），脚本自动读取；也可以临时用 `OSS_AK=… OSS_SK=…` 覆盖。

OSS 侧有两个坑，配置一次就好：

1. Bucket 必须关掉「阻止公共访问」，否则 ACL 是公共读也照样 403
2. 必须配 CORS（`*` + GET/HEAD），否则浏览器跨域拿不到模型

星芒特效没有实现——原版靠游戏自定义 shader 画出，标准运行时装不出来。

## 5.5 显示选项的分组

外观与主题页（`pages/theme.html`）以整页背景作预览，标题下面放一个带示例文字的 `ui-entry` 当样板展示盒子质感；调控项放在常驻底部弹层（`.ui-sheet` 面板常显、无遮罩、无触发按钮、无关闭按钮，容器不吃点击，顶部标题和链接可正常点；**桌面端 ≥900px 改为右侧 360px 浮动卡片**，垂直居中、全圆角带阴影；`.wrap` 右侧留 408px 内边距作栏位（样板最多 640px），正文与「回首页」都收在左侧，不会与面板重叠），里面分成两组，别混在一起：

| 组 | 选项 | 性质 |
|---|---|---|
| 风格 `#styleRow` | 默认 / 纸感 / 雪景 / 烟花 / 天空 | **五选一**，互斥；雪景 / 烟花 / 天空 = 默认主题 + 对应特效，纸感 = 纸感主题 + 无特效；烟花 12-31、1-1 未选择时默认开启 |
| 主题色 `#accentBox` | `ui-swatches` + 6 个 `ui-swatch` 色点：蓝 / 青 / 绿 / 橙 / 紫 / 玫红，标签「主题色」 | **六选一**（role=radiogroup，方向键可切），选中色点带外圈色环（无文字/对勾，色名放 `ui-sr-only`）；只在默认主题显示；纸感 / 雪景 / 烟花下隐藏（纸感保持橙棕，雪景 / 烟花保持默认蓝）；存 `zdyz.accent` |
| 天空 `#skyRow` | 时间（`ui-slider` + 一个 `自动` 开关，滑块下方显示今日日出 / 日落 / 白天时长）、天气（`当地 N° 天气` + 9 个 `ui-chip`）、朝向 4 个 `ui-chip`、雨雪量 4 个 `ui-chip`（仅雨 / 雷暴 / 雪显示） | 仅天空模式显示；**时间与天气共用同一个「自动」开关**，默认开启（时间跟随当前时间、天气跟随当地实况）；拖动时间滑块或点天气会关闭它，再点「自动」同时恢复时间与天气自动；改完实时生效并存 `zdyz.sky`；用的是常驻弹层面板，不刷新页面 |
| 布局 `#layoutRow`（关于页） | 桌面版 | `ui-switch` 开关，独立放在关于页「布局」卡片里；只在窄屏（<900px）显示，桌面宽度下整张卡片隐藏 |

## 5.7 雪景 / 烟花 / 天空的毛玻璃

`html[data-fx="on"]` 时（雪景、烟花、天空共用同一套白名单，玻璃规则在 `assets/css/theme.css`）：

- 所有用 `--card` / `--card-soft` / `--bg-soft` / `--tabbar-bg` 做背景的盒子（卡片、行、条目、通知、搜索框、表格、标签等）统一加 `backdrop-filter: blur(var(--fx-blur, 8px)) saturate(var(--fx-sat, 1.4))`，≥900px 用 `blur(var(--fx-blur-lg, 14px)) saturate(var(--fx-sat-lg, 1.5))`；规则是一个 `:is(...)` 列表，漏了就往里加
- 同时把 `--card` 等变量改成半透明值（雪景浅色 `rgba(255,255,255,.5)`、深色 `rgba(16,22,31,.55)`），否则 blur 看不到背景
- 烟花（`html[data-fx="on"][data-fx-mode="fireworks"]`）：夜空是深色，**内容层强制用深色毛玻璃那套变量**（同雪景深色玻璃的值，并覆盖 `--bg/--ink/--muted/--accent/--warn/--ok` 等深色 token），不跟系统浅色；同时写 `color-scheme: dark`，滚动条 / 原生表单控件也走夜间；页面级的深色覆盖（如资料页 `.score-entry` 深蓝渐变卡）也要额外补 `html[data-fx="on"][data-fx-mode="fireworks"]` 选择器，不能只写在 `@media (prefers-color-scheme: dark)` 里；同时 `--fx-blur: 6px; --fx-blur-lg: 10px`，**模糊度比雪景低**，让烟花的光能透出来
- 天空（`html[data-fx="on"][data-fx-mode="sky"]`）：亮暗不跟系统，按当地日出日落切两套 token——`data-sky-day="1"` 白天用浅色玻璃（`--card: rgba(255,255,255,.58)`、深字、`color-scheme: light`），其余（夜晚）用中性深灰玻璃（`rgba(20,20,22,…)`、`--bg: #101012`、`color-scheme: dark`）；毛玻璃饱和拉回 `--fx-sat: 1` / `--fx-sat-lg: 1`，去掉偏蓝遮罩；模糊度 `--fx-blur: 10px` / `--fx-blur-lg: 16px`；`data-sky-day` 由 `sky.js` 按当前显示时间（自动 = 真实当前时间，手动 = 存的时间）与当日日出日落算并切换，`page-nav.js` 首屏先算一次防闪，主题页拖时间滑块实时切换；页面级深色覆盖（如资料页 `.score-entry`）只对「烟花 / 天空夜晚」生效：`:is([data-fx-mode="fireworks"], [data-fx-mode="sky"]:not([data-sky-day="1"]))`，`@media (prefers-color-scheme: dark)` 里的同类覆盖也要排除天空白天
- 烟花 / 天空模式在 `fx.css`（与 `sky.css`）里会隐藏雪景的 `.fx` / `.fx-snow`；首页全屏公告 `.fs-card` 烟花始终深色，天空夜晚深色、白天浅色（免浅底配浅字）
- 按钮、输入框、标签不变，只改“盒子”

## 5.8 纸感主题的衬线字体

`html[data-theme="ink"]` 下：

- `--font-display` / `--font-reading` 都指向 `--font-serif`（宋体系）
- 标题（`.page-title h1`、`.sec-head h2`、`.ui-card h2`、`.ui-card__title`、`.ui-entry__title`、`.notice-head .title`）、长文（`.notice-body p`、`.essay .body`）、倒计时数字改用衬线
- UI 控件（按钮、chip、标签、导航、meta）仍是无衬线
- 宋体字距比黑体紧，所以标题的 `letter-spacing` 单独放到了 0 / `.03em`，行高 `--lh-tight` 也调到 1.3
- 调试：`?theme=ink` 可临时看纸感

## 6. 强制桌面版
关于页有「布局」卡片，里面的「桌面版」开关（`ui-switch`）把 viewport 钉成 1280，浏览器就会按大屏布局渲染再整体缩放。手机上想看双栏或看小人时用得上。

- 状态存在 `localStorage` 的 `zdyz.forceDesktop`，全站生效
- 开启时会跳过 `phone-shell` 兜底，否则会被强制退回窄栏
- 关闭时恢复页面原本的 viewport 设置

