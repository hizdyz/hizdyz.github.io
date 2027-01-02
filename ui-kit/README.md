# ZDYZ 设计规范库

站点的设计规范与组件实现都放在这里，是**全站唯一的设计来源**（2026-12-28 由「UI 组件库」升级；组件层自 2026-12-26 合并后覆盖全站）：

- **设计规范**：设计原则、设计变量（颜色 / 字体 / 间距 / 圆角 / 阴影 / 动效）、主题与特效、布局、图标、文案、无障碍
- **组件实现**：`ui-kit.css` 提供带 `.ui-` 前缀的全部公共控件；`ui-kit.js` 只处理需要状态的交互；零依赖、无构建
- `assets/css/theme.css` 是变量的唯一来源，组件和页面只消费这些变量
- `assets/css/base.css` 只保留站点外框（顶栏、页脚、底部导航、页面过渡）与通用列表容器
- 旧页面自带的 `.tag` / `.chip` / `.chips` / `.btn` / `.card` / `.empty` / `.sk` 已迁移到 `ui-*` 或 `ui-skeleton--row`，基样式已从 `base.css` 移除，页面不要再用旧类
- 可交互展示页：[`ui.html`](ui.html)

**文档地图**

| 想知道 | 看这里 |
|---|---|
| 设计原则、变量、组件用法、页面约束 | 本文件 |
| 可交互对照、所有 token 与组件 demo | [`ui.html`](ui.html) |
| 换主题 / 主题色 / 超圆角 / 毛玻璃 | [`THEME.md`](../THEME.md) |
| 动效、季节特效（雪景 / 烟花 / 天空）、桌面版 | [`docs/STYLE.md`](../docs/STYLE.md) |
| 内容数据字段与录入 | [`README.md`](../README.md) |
| 自动化、部署、待办 | [`docs/OPS.md`](../docs/OPS.md) |
| 交接：现状与关键路径 | [`docs/HANDOFF.md`](../docs/HANDOFF.md) |

## 快速开始

从站点根目录引用：

```html
<link rel="stylesheet" href="/assets/css/theme.css">
<!-- 需要站点外框时再引 base.css；只做组件演示时可以不带 -->
<link rel="stylesheet" href="/assets/css/base.css">
<link rel="stylesheet" href="/ui-kit/ui-kit.css">
<script src="/ui-kit/ui-kit.js" defer></script>
```

`ui-kit.js` 会在 DOM 就绪后自动初始化，页面不需要再写初始化代码。后加进来的组件区域可以手动调用：

```js
UI.init(document.querySelector('#my-panel'));
```

## 1. 设计原则

| 原则 | 意思 |
|---|---|
| **克制** | 一屏一个重点；层级靠留白、字重、明度拉开，不靠颜色堆叠。装饰性元素能不画就不画。 |
| **一致** | 颜色、圆角、间距、字体、阴影、动效只取 `theme.css` 的变量；控件一律用现成的 `ui-*` 组件，不自造。 |
| **可读优先** | 正文 14px / 行高 1.7，对比度 ≥ 4.5:1；成绩、试卷这类读表页面挂在优先降级名单里（不加特效）。 |
| **主题友好** | 页面不写死颜色和圆角，自动继承默认 / 纸感 / 深色 / 6 个主题色；雪景、烟花、天空走同一套毛玻璃变量。 |
| **可降级** | 动效尊重 `prefers-reduced-motion`；脚本失败内容照常显示；不引入第三方库、不加构建步骤。 |

## 2. 设计变量（Design Tokens）

所有变量定义在 `assets/css/theme.css` 的 `:root`（深色在 `@media (prefers-color-scheme: dark)`，纸感在 `html[data-theme="ink"]`，烟花在 `html[data-fx="on"][data-fx-mode="fireworks"]`）。**页面和组件里不写死值**。

### 2.1 颜色

| 组 | 变量 | 默认浅色 | 用途与规则 |
|---|---|---|---|
| 表面 | `--bg` | `#f7f7f4` | 页面底色 |
| | `--bg-soft` | `#efefea` | 嵌套区块、代码底、输入底 |
| | `--card` | `#ffffff` | 卡片、弹层、控件底 |
| | `--card-soft` | `#f4f4f0` | 卡片内嵌块、次级表面、hover 底 |
| | `--tabbar-bg` | `rgba(247, 247, 244, .86)` | 底部导航、磨砂条 |
| 文字 | `--ink` | `#14161a` | 主文字、标题 |
| | `--ink-soft` | `#2c3038` | 次级正文、长文 |
| | `--muted` | `#6b7280` | 说明、辅助信息、占位符 |
| 边框 | `--line` | `rgba(20, 22, 26, .09)` | 装饰性分隔、卡片描边 |
| | `--line-strong` | `rgba(20, 22, 26, .18)` | hover、强调边框 |
| | `--line-control` | `rgba(20, 22, 26, .5)` | 可交互控件边界（≥ 3:1） |
| 主题色 | `--accent` | `#0090fe` | 填充、图形、边框、图表线（取样色） |
| | `--accent-ink` | `#0a69d2` | **文字强调**（浅色为同色系加深版） |
| | `--accent-soft` | `rgba(0, 144, 254, .12)` | 淡底标签、选中底、聚焦环 |
| 状态 | `--warn` / `--warn-soft` | `#a34a08` / `rgba(163, 74, 8, .12)` | 提醒、待处理、寻找 |
| | `--ok` / `--ok-soft` | `#146c34` / `rgba(20, 108, 52, .12)` | 成功、已找回、拾到 |

- **文字一律用 `color: var(--accent-ink)`**，填充 / 图形 / 边框用 `var(--accent)`，淡底用 `var(--accent-soft)`；取样亮色在白底只有 1.7–3.7:1，不能直接当正文。
- 对比度红线：正文 / 标签文字 ≥ **4.5:1**，可交互控件边界 ≥ **3:1**。改配色后跑 `node scripts/check-contrast.mjs`，别凭眼睛判断。
- 深色模式由 `prefers-color-scheme` 自动切，不要在页面里写死 `#fff` / `#000`。
- `--palette-blue` / `--palette-cyan` / `--palette-green` / `--palette-orange` / `--palette-purple` / `--palette-pink` 是 6 个主题色的取样值（只给色点和 `--accent` 取色用），完整取值与选择器见第 4 节与 [`THEME.md`](../THEME.md)。

### 2.2 字体

| 变量 | 值 / 用途 |
|---|---|
| `--font-sans` | 系统无衬线栈（`-apple-system`, `PingFang SC`, `Noto Sans SC`, `Microsoft YaHei`…），默认正文与控件 |
| `--font-serif` | 宋体系；只在纸感主题作为标题与长文 |
| `--font-mono` | 等宽：代码、token 名、学号类数字 |
| `--font-display` | 标题字体，默认 = `--font-sans`；纸感切到 `--font-serif` |
| `--font-reading` | 长文阅读字体，默认 = `--font-sans`；纸感切到 `--font-serif` |

**字号阶梯**（全部取变量，别再发明中间值）：

| 变量 | 值 | 用在哪 |
|---|---|---|
| `--fs-h1` | `clamp(26px, 7.2vw, 34px)` | 页面主标题 `.page-title h1` |
| `--fs-h2` | `12px` | 区块小标题 / 眉题（小号大写间距感） |
| `--fs-title` | `14.5px` | 条目标题、卡片标题 |
| `--fs-body` | `14px` | 正文 |
| `--fs-meta` | `11.5px` | 辅助信息、日期、来源 |
| `--fs-tiny` | `11px` | 最小注释，别用在要读的内容上 |
| `--lh-tight` | `1.2`（纸感 1.3） | 大数字、标题 |
| `--lh-body` | `1.7` | 正文、长文 |

### 2.3 间距

| 变量 | 值 | 变量 | 值 |
|---|---|---|---|
| `--sp-1` | 6px | `--sp-4` | 18px |
| `--sp-2` | 10px | `--sp-5` | 24px |
| `--sp-3` | 14px | `--sp-6` | 32px |

- `--page-x`（18px）：页面左右留白，所有页面统一
- `--max-w`（560px）：手机单栏内容宽；桌面由 `board.css` 放宽
- 间距优先用这 6 档；容器内边距、卡片间距、控件间距都从这里选，不临时写 `padding: 13px` 这种。

### 2.4 圆角与超圆角

| 变量 | 值 | 用在哪 |
|---|---|---|
| `--radius-xs` | 6px | 小按钮、标签、小方块 |
| `--radius-sm` | 10px | 控件默认圆角（`--ui-control-radius`） |
| `--radius` | 14px | 中等卡片、区块 |
| `--radius-lg` | 18px | 卡片、demo 容器 |
| `--radius-xl` | 22px | 大卡片、全屏公告 |
| `--radius-pill` | 999px | 胶囊、chips、圆角按钮 |
| `--border-w` | 1px | 统一描边宽 |

- **超圆角**：`@supports (corner-shape: superellipse(1.2))` 成立时（Chrome / Edge 139+）全站 `*`、`*::before`、`*::after` 统一 `corner-shape: superellipse(1.2)`，所有 `border-radius` 自动从正圆弧变成超椭圆；不支持的浏览器整块忽略、回退普通圆角。
- **正圆与胶囊**（`border-radius: 50%` 的主题色点、单选圆点、开关钮、滑块拇指、spinner、圆点，以及 `ui-switch__track` 这种窄胶囊）在自己的规则里写 `corner-shape: round;`，否则会被拉成超椭圆：正圆会变形，开关轨道会变得略方、和圆形滑块不协调。
- 新增圆角时优先用变量，不要在页面里直接写数值。
- 调参对照：`tools/radius-lab.html`（超圆角调试页）可实时改 `superellipse(n)` 和哪些组件保持 `round`，并生成可复制的 CSS。

### 2.5 阴影与模糊

| 变量 | 用途 |
|---|---|
| `--shadow-1` | 卡片、浮起块的默认阴影 |
| `--shadow-2` | 弹层、下拉菜单、Toast 的悬浮阴影（`--ui-pop-shadow`） |
| `--blur` / `--blur-strong` | 顶栏 / 底部导航磨砂模糊（18px / 20px） |
| `--fx-blur` / `--fx-blur-lg` | 雪景 / 烟花 / 天空毛玻璃模糊（默认 8px / 14px；烟花 6px / 10px；天空 10px / 16px） |

### 2.6 层级（z-index）

| 层 | 值 | 说明 |
|---|---|---|
| 背景特效层 | `0` | `.fx` / `.fw` / `.sky`（雪景、烟花、天空） |
| 内容 | `1` | `.wrap` 相对定位，位于背景之上 |
| 底部导航 | `40` | `.tabbar`；首页近景雪是 `44` |
| 下拉菜单 | `70` | `.ui-menu__list`（fixed 定位） |
| 底部弹层 | `230` | `.ui-sheet`（picker） |
| Modal | `250` | `.ui-modal` |
| Toast | `320` | `.ui-toasts` |

不要另起一套数字；新浮层按上表插空或往后排，并在本表登记。

### 2.7 动效变量

`--ease-out` `--ease-soft` 用于页面过渡；四套页面 / 交互曲线与三套物理反馈根曲线（`--ease-press` / `--ease-spring` / `--ease-spring-soft`）见第 3 节；时长 `--dur-fast` .18s、`--dur` .26s、`--dur-press` .1s、`--dur-spring` .34s、进度条 `--ui-width-duration` .5s。

### 2.8 装饰层

| 变量 | 默认 | 用途 |
|---|---|---|
| `--deco-image` | `none` | 铺满全屏的背景纹理（纸感主题用点阵），可以是渐变或图片 URL |
| `--deco-size` | `cover` | 纹理尺寸 |
| `--deco-opacity` | `1` | 纹理透明度 |
| `--hero-mark-radius` | `9px` | 顶栏左上角 Z 标圆角 |
| `--hero-mark-bg` / `--hero-mark-fg` | `var(--ink)` / `var(--bg)` | Z 标底色与字色 |

### 2.9 交互状态约定

每个可交互控件至少有下面几个状态，颜色与动效都从 token 取：

| 状态 | 约定 |
|---|---|
| 默认 | 文字 `--ink` / `--muted`，控件边界 `--line-control`（≥ 3:1） |
| hover | 边框 `--line-strong` 或 `--muted`；强调色元素可用 `--accent-ink`；过渡 `--dur-fast` + `start` 曲线 |
| active / 按下 | 物理反馈轻微缩放（`--ui-press-scale*`）或背景 `--bg-soft`；表格行 hover 用 `--accent-soft` |
| focus-visible | `outline: 2px solid var(--accent)`、`outline-offset: 2px`；输入类用 `border-color: var(--accent)` + `box-shadow: var(--ui-focus-ring)`；鼠标点击不显示焦点框 |
| disabled | 原生 `disabled` 或 `aria-disabled="true"`，透明度约 0.55、`cursor: not-allowed` |
| invalid | `aria-invalid="true"`（或外层 `ui-field--invalid`），边框 `--warn`，错误说明 `ui-error` |
| loading | 按钮内 `ui-btn__spinner` 并禁用；列表用 `ui-skeleton` / `ui-skeleton-stack`；局部加载用 `ui-loading` |
| empty / error | `ui-empty` 的标题 + 一句下一步；加载失败与空数据文案分开写 |

## 3. 动效规范


全库统一使用 `theme.css` 根作用域里的四套曲线，不在组件里另写缓动：

| 变量 | 曲线 | 用途 |
|---|---|---|
| `--default-bezier-start` | `cubic-bezier(.5, 0, .25, 1)` | 进入、展开、hover / 选中 / 聚焦 |
| `--default-bezier-end` | `cubic-bezier(.5, 0, .5, 1)` | 离开、收起、回退 |
| `--default-bezier-ios-start` | `cubic-bezier(.25, 1, .25, 1)` | 大面积宽度增长（进度条等） |
| `--default-bezier-ios-end` | `cubic-bezier(.48, 1.23, .25, 1)` | 大面积宽度收缩 |

- 物理反馈另用三套根曲线（同样写在 `theme.css` 的 `:root`）：

| 变量 | 曲线 | 用途 |
|---|---|---|
| `--ease-press` | `cubic-bezier(.3, .72, .3, 1)` | 按下压实（短促，不回弹） |
| `--ease-spring` | `cubic-bezier(.34, 1.56, .64, 1)` | 松手回弹 / 勾选、开关滑块、图标（轻微过冲） |
| `--ease-spring-soft` | `cubic-bezier(.25, 1.25, .45, 1)` | 卡片、信息盒子、触控行等大块表面的轻回弹 |

- 组件基础 transition 默认按“回退”用 `end`，交互态用 `start`；`transform` 的物理反馈例外：按下走 `--dur-press` + `--ease-press`，松手走 `--dur-spring` + `--ease-spring*`；组件自身不用再写延迟或曲线。
- 物理反馈只动 `transform`：按钮、图标按钮、标签、色点、卡片、信息盒子、折叠头、图片按钮、选择器、标签页、分段、菜单项、分页、底部选项、折叠箭头、开关、勾选 / 单选、滑块都自带按下压实与回弹；力度由 `--ui-press-scale`（.96）/ `--ui-press-scale-sm`（.93）/ `--ui-press-scale-soft`（.992）统一控制。自定义可点元素加 `.ui-pressable` 即可复用同一套（不要再写裸缓动）；`prefers-reduced-motion` 下过渡关闭且 active 的 `transform` 归零。
- 时长沿用 `--dur-fast`（控件、Toast、弹层关闭）和 `--dur`（Modal、Tab、大块入场）；进度条宽度用 `--ui-width-duration`，当前 .5s。
- 按钮、输入、开关、勾选/单选、分段、分页、表格行、菜单项等都有短反馈；Modal、Menu、Sheet Picker、Toast、Tab 面板、折叠内容有进入动画，Modal / Menu / Sheet Picker 关闭会等动画结束再切 `hidden`。
- 骨架、spinner 的持续动画也走这四套曲线；`prefers-reduced-motion: reduce` 下全部关闭，Modal / Menu 直接切换。
- 进度条进入时用 `ios-start` 做 `scaleX` 入场；宽度增长用 `ios-start`，需要收缩时给外层 `ui-progress` 加 `is-shrinking` 后再改宽度，会切到 `ios-end`。
- 页面自己的 CSS 如果新增动效，也直接 `var(--default-bezier-start)` / `var(--default-bezier-end)`，不要写裸的 `ease` / `linear` / `cubic-bezier()`。

## 4. 主题、主题色与特效

- **主题**（`html[data-theme]`）：默认（`:root`）、`ink` 纸感；深色由 `prefers-color-scheme: dark` 自动切，每套主题各带一份深色值。
- **主题色**（仅默认主题，`html[data-accent]`）：蓝（默认）/ 青 / 绿 / 橙 / 紫 / 玫红，从 macOS Accent 色板取样：

| data-accent | 名称 | 取样色（色点 / `--accent` / 深色 `--accent-ink`） | 浅色 `--accent-ink` |
|---|---|---|---|
| 不写 / `blue` | 蓝（默认） | `#0090fe` | `#0a69d2` |
| `cyan` | 青 | `#34d3fb` | `#0b7286` |
| `green` | 绿 | `#31d059` | `#157a36` |
| `orange` | 橙 | `#ff912d` | `#ad4c0a` |
| `purple` | 紫 | `#d832ee` | `#7c3fd6` |
| `pink` | 玫红 | `#ff345b` | `#c51b56` |

  纸感固定橙棕强调；雪景、烟花、天空保持默认蓝（`html[data-accent="…"]:not([data-theme="ink"]):not([data-fx="on"])`）。
- **季节特效**（`html[data-fx="on"][data-fx-mode]`）：外观与主题页（`pages/theme.html`）五选一——默认 / 纸感 / 雪景 / 烟花 / 天空。雪景分层视差；烟花全屏 fixed、无滚动视差、点击夜空发射，**默认夜间模式**（深色 token + `color-scheme: dark`，不跟系统浅色）；天空是 WebGL 大气散射 + 云 / 星 / 太阳炫光 / 雨雪 / 闪电，亮暗按当地日出日落切（白天浅色玻璃、夜晚深色玻璃，不跟系统），设置存 `zdyz.sky`，时间与天气共用一个默认开启的「自动」开关（跟随当前时间、日出日落按当地经纬度 / 时区计算、自动获取当地天气切换对应天气），主题页面板也可手动调时间 / 天气 / 朝向 / 雨雪量，时间滑块下方显示今日日出 / 日落；12-31 与 1-1 未选过风格时默认烟花。禁用页与雪景一致（成绩、AI 赋分、历史成绩、试卷、海报、月相、诗歌、演示页等）。
- **主题能力标签**：主题带有序 tag 列表（主主题在前，回退项在后），页面用 `data-theme-tags` 声明接受的 tag。解析器按当前主题的 tag 列表顺序逐项检查，取第一个页面接受的 tag 对应主题；例如雪景列表为 `snow, default`，在只声明 `default ink` 的查分页先查 `snow` 被拒、再查 `default` 被接受，于是回退到默认主题（不覆盖用户全局选择）。默认、纸感为通用（纸感与默认同等待遇，不做「通用」标注），列表均可带 `default` 兜底；雪景 `snow, default`；烟花 `fireworks, default` 且固定夜间；天空 `sky, default` 且需 WebGL2、带毛玻璃。主题页全部可选（不置灰 / 不隐藏），最多提示当前页会回退；存储键合并为 `zdyz.appearance` 并带旧键迁移；选烟花主题即固定默认暗色，不跟随系统亮暗，哪怕页面不支持、回退到 `default` 也仍保持暗色；天空主题同理，按自身日出日落切亮暗，回退到 `default` 也不跟系统。解析器写 `data-appearance` / `data-dark` 供 CSS 与页面局部样式判断。实现见主仓 [`README.md`](../README.md)「主题 tag / 页面能力」。页面用 `<html data-theme-tags="…">` 声明接受的主题 tag，`page-nav.js` 在首屏解析并写入 `data-theme` / `data-fx` / `data-fx-mode` / `data-dark`；存储统一为 `zdyz.appearance`（自动迁移旧键）。
- **毛玻璃**：`html[data-fx="on"]` 时盒子类表面统一加 `backdrop-filter`（模糊走 `--fx-blur`）；烟花模式强制深色玻璃并调模糊度（6/10）；天空模式按日出日落切亮暗（白天浅色玻璃、夜晚中性深灰玻璃，10/16，`--fx-sat: 1`，不带偏蓝遮罩）。白名单在 `theme.css`，新盒子要往里加。
- 更细的取值、选择器与新增步骤见 [`THEME.md`](../THEME.md) 与 [`docs/STYLE.md`](../docs/STYLE.md) 第 3、5.7、5.8 节。

## 5. 布局与响应式

- **页面骨架**（挂 `base.css`）：`<header>` 顶栏（品牌 + 返回）→ `.page-title` → 内容 → `<footer>` → `nav.tabbar`（`pages/` 页面）。四个底栏页（首页 / 资料 / 失物 / 搜索）共用单页外壳，底栏只在外壳里写一次（4 项，课表暂隐藏），视图片段在 `views/`；首页 `index.html` 另有倒计时 / 搜索等自有模块。常用外框类：

| 结构 | 类 / 元素 | 说明 |
|---|---|---|
| 容器 | `.wrap` | 最大宽 `--max-w`、居中；页面左右留白由 `body` 的 `--page-x` 统一给 |
| 顶栏 | `header`、`.brand`、`.mark`、`.back` | 左品牌（Z 标 + ZDYZ Unofficial），右返回或次级链接 |
| 页面标题 | `.page-title`（`h1` + `p`） | 每页一处 `h1`，副标题一句话 |
| 区块头 | `.sec-head`（`h2` + `.hint`） | 小号标题，右侧放数量或入口 |
| 列表 | `.list`（`ul`） | 配合 `ui-entry` / `ui-card` 使用，项间距 8px |
| 底部导航 | `nav.tabbar` | 固定底部（z-index 40），带 `data-page` 的站内页面使用；四个底栏页的底栏在单页外壳里常驻，视图片段里不再写 |
| 页脚 | `footer`、`.foot-link`、`.foot-dot` | 关于 / 投稿等文字链接与免责声明；独立按钮入口放按钮 |
- **容器**：主内容包在 `.wrap`（左右留白 `--page-x`，最大宽 `--max-w`）；桌面由 `board.css` 接管宽度与多列布局。
- **断点**：

| 宽度 | 规则 |
|---|---|
| 默认（手机） | 单列，`--page-x` 18px，触控优先 |
| `≥ 640px` | 两列网格开始出现（`.ui-guide-cols`、资料页双列等） |
| `≥ 900px` | 桌面版（`board.css`）；出现侧栏、多列、更宽内容；`900–1199px` 是平板收敛档 |
| `≥ 1600px` | 大屏上限，不再继续拉宽 |

- 横向溢出交给 `ui-table-wrap` 滚动；不要给 `body` 加横向滚动。
- 页面 `<style>` 只写**这一页独有的布局**（比如课表网格、成绩页布局、展示页的 `.ui-guide-*`）；不要重定义 `base.css` / `ui-kit.css` 已有的类。
- 常用工具：`ui-stack`（纵向等距）、`ui-cluster`（横向换行）、`ui-cluster--between`（两端）、`ui-divider`、`ui-form-grid`、`ui-toolbar`。

## 6. 内容与文案

- **标题**写清「什么事 + 什么时候」：「月休：1 月 1 日早上放假（不上早自习），1 月 3 日中午返校」；不要「关于……的通知」这种空壳，不用感叹号，不写「紧急 / 速看」（真的紧急就写进标题、用 `time` 标时刻，或发首页全屏公告）。
- **按钮**动词开头、2–6 个字：「查询」「保存」「查看历史记录」「去查分」；一屏最多一个主按钮，危险操作使用 `ui-btn--danger`。
- **空状态**告诉用户下一步怎么办：「最近 7 天没有新记录，可点上方查看历史记录」。
- **标签 / 状态**用名词短语：「寻找」「拾到」「待认领」「官方」「学校」。
- **日期时间**：站内 `MM-DD` 或 `M 月 D 日`（跨年才写年份）；时刻用 24 小时制；`until` 用 `YYYY-MM-DD`。
- **中文排版**：中文与英文 / 数字之间加半角空格（「8 月」「9 月」「GitHub Pages」）；全角标点；省略号用「……」；站内称呼统一用「你」，不用「您」。
- **不在页面上暴露**真实姓名、电话、QQ 等个人信息（`validate-data.mjs` 有隐私检查）。

## 7. 图标与媒体

- 一律**内联 SVG**，不用图标字体、不引外部雪碧图；类名 `ui-icon`（18×18，`stroke="currentColor"`，`fill="none"`，`stroke-width` 1.7–1.8，`stroke-linecap` / `stroke-linejoin` 用 `round`）。
- 颜色跟随文字色 `currentColor`，不单独写彩色图标；需要强调时给容器或图标写 `color: var(--accent-ink)`。
- 装饰性图标加 `aria-hidden="true"`；图标按钮必须带 `aria-label`（用 `ui-icon-btn`，`×` 关闭按钮也一样）。
- 图标尺寸别乱改：默认 18px；按钮内沿用 `ui-icon`；业务图形（如状态圆点）用 `ui-dot` / 圆角元素，不硬塞进 SVG。

### 图片与媒体

- 图片资源放 `assets/` 对应子目录（失物 `assets/lost/`、试卷 `assets/exams/`、表格 `assets/tables/`、模型 `assets/mascot/`）；内容 JSON 里写站内相对路径（`assets/lost/…`），页面渲染时统一补 `/`。
- 试卷图片用 **webp**，单张 ≤ 200KB；投稿 / 失物照片转 jpg（质量约 85），单图尽量 ≤ 200KB。
- 列表里的图片默认不加载：点开才创建 `img`（走 `ui-gallery`）；必须直接放的 `<img>` 加 `loading="lazy"`。
- 所有 `<img>` 要写 `alt`（装饰图省略 `alt=""`）；容器 `border-radius: var(--radius-sm)` + `overflow: hidden`，`object-fit: cover`，多图 `aspect-ratio: 4 / 3` 两列网格。
- 不内联大图 base64；图标一律 `ui-icon` 内联 SVG，不用图片当图标。

## 8. 组件

组件总览（类名统一 `ui-` 前缀；详细结构与 API 见各小节）：

| 类 | 作用 | 类 | 作用 |
|---|---|---|---|
| `ui-btn` | 按钮（primary / secondary / ghost / danger / link） | `ui-tabs` | 标签页 |
| `ui-icon-btn` | 图标按钮 | `ui-segmented` | 分段控制 |
| `ui-tag` / `ui-badge` | 标签 / 状态徽标 | `ui-menu` | 菜单 / 自定义下拉 |
| `ui-chip` / `ui-chips` | 过滤胶囊 / 胶囊组 | `ui-picker` / `ui-sheet` | 大列表底部选择器 |
| `ui-card` | 卡片 | `ui-table` / `ui-table--data` | 表格 / 数据宽表 |
| `ui-callout` | 提示条 | `ui-stats` / `ui-stat` | 指标卡 |
| `ui-field` / `ui-input` / `ui-textarea` | 表单字段与输入 | `ui-progress` | 进度条 |
| `ui-select` | 自定义选择器 | `ui-accordion` | 折叠面板 |
| `ui-search` | 搜索框 | `ui-modal` | 弹层 |
| `ui-check` / `ui-radio` / `ui-switch` / `ui-slider` | 选择控件 | `ui-toast` | 轻提示 |
| `ui-empty` / `ui-skeleton` / `ui-spinner` | 空态 / 骨架 / 加载 | `ui-pagination` | 分页 |
| `ui-entry` | 信息盒子（无跳转 / 详情 → / 链接 ↗） | `ui-icon` | 18px 内联 SVG 图标 |
| `ui-entry-fold` | 可展开信息盒子（通知折叠卡的简化版） | `ui-gallery` | 图片画廊（点开才加载） |
| `ui-swatches` / `ui-swatch` | 色点单选组 / 单个色点 | | |
| `ui-chart` | 折线 / 条形图表 | `ui-toolbar` | 工具栏 |

使用规则：能用现成组件就不自造；一个交互只出现一个主按钮；表单字段必须带 label；弹层 / 菜单 / Toast 一次只维护一个实例；组件外观改动一律回 `ui-kit.css`，不在页面覆写。


### 按钮

```html
<button class="ui-btn ui-btn--primary" type="button">主要操作</button>
<button class="ui-btn ui-btn--secondary" type="button">次要操作</button>
<button class="ui-btn ui-btn--ghost" type="button">幽灵按钮</button>
<button class="ui-btn ui-btn--danger" type="button">危险操作</button>
<button class="ui-btn ui-btn--link" type="button">文字按钮</button>
```

- 尺寸：`ui-btn--sm`、`ui-btn--lg`
- 整行：`ui-btn--block`
- 按钮组：外层 `ui-btn-group`（横排、gap 6px、可换行），用于一组并列的小操作
- 禁用：原生 `disabled` 或 `aria-disabled="true"`
- 加载：按钮内放 `<span class="ui-btn__spinner" aria-hidden="true"></span>`，并禁用按钮
- 图标按钮：`ui-icon-btn`，可加 `ui-icon-btn--ghost`、`ui-icon-btn--sm`；图标用带 `ui-icon` 的内联 SVG

### 标签 / 状态 / 胶囊

- 标签：`ui-tag`，变体 `ui-tag--neutral`、`ui-tag--outline`、`ui-tag--ok`、`ui-tag--warn`
- 状态徽标：`ui-badge`，变体 `ui-badge--ok`、`ui-badge--warn`、`ui-badge--accent`；内部可放 `<i class="ui-dot ui-dot--ok"></i>`
- 过滤胶囊：`ui-chip`，选中态用 `aria-pressed="true"` 或 `.is-active`
- 胶囊组：外层 `ui-chips`，加 `data-ui-chip-group`，子按钮加 `data-ui-chip`，点击会自动切单选并派发 `ui:chipchange`

### 卡片 / 提示

```html
<div class="ui-card">
  <div class="ui-card__header">
    <div>
      <h3 class="ui-card__title">标题</h3>
      <p class="ui-card__subtitle">副标题</p>
    </div>
    <span class="ui-tag">标签</span>
  </div>
  <div class="ui-card__body">内容</div>
  <div class="ui-card__footer">
    <button class="ui-btn ui-btn--ghost" type="button">取消</button>
    <button class="ui-btn ui-btn--primary" type="button">保存</button>
  </div>
</div>
```

- `ui-card--flat` 去掉阴影，`ui-card--interactive` 给整卡入口加 hover 反馈
- 提示条：`ui-callout`，变体 `ui-callout--info`、`ui-callout--ok`、`ui-callout--warn`；标题 `.ui-callout__title`，正文 `.ui-callout__body`

### 信息盒子（`ui-entry`）

列表里的每一条信息——通知、杂谈、资料、历史成绩、表格下载——都用同一个盒子。三种形态只在「有没有箭头、箭头在哪」上不同：

```html
<!-- 无跳转：只有标题和副标题（可加元信息），没有箭头 -->
<div class="ui-entry">
  <span class="ui-entry__body">
    <span class="ui-entry__title">倒计时 · 距 2027 年还有 34 天</span>
    <span class="ui-entry__sub">12 月 31 日 20:00 放假；返校安排留意通知</span>
  </span>
</div>

<!-- 详情跳转：整条是链接，箭头在右侧垂直居中（→） -->
<a class="ui-entry ui-entry--link" href="/pages/history.html">
  <span class="ui-tag">杂谈</span> <!-- 可选：前置标签 -->
  <span class="ui-entry__body">
    <span class="ui-entry__title">2026 年 9 月 · 高三 9 月月考</span>
    <span class="ui-entry__sub">赋分成绩 · 1091 人</span>
  </span>
  <span class="ui-entry__arrow" aria-hidden="true">→</span>
</a>

<!-- 链接跳转：右上角 ↗（站外 / 新窗口） -->
<a class="ui-entry ui-entry--link ui-entry--ext" href="https://example.com" target="_blank" rel="noopener">
  <span class="ui-entry__body">
    <span class="ui-entry__title">2027 届高三 12 月月考数学试题</span>
    <span class="ui-entry__meta">
      <span class="ui-tag">数学</span>
      <span class="ui-tag ui-tag--outline">高三</span>
      <span>试卷</span>
      <span>12-19</span>
    </span>
  </span>
  <span class="ui-entry__ext" aria-hidden="true">↗</span>
</a>
```

- **壳**：`ui-entry` 是卡片式信息行（圆角 `--radius`、底色 `--card`、边框 `--line`、内边距 13px 15px、内容垂直居中）。多条竖排用 `ui-stack ui-stack--sm`（或 `ui-stack`）。
- **内部**：`ui-entry__body` 占满中间；`ui-entry__title`（`--fs-title`）、`ui-entry__sub`（副标题 / 说明）、`ui-entry__meta`（标签、日期、科类等横排小字）；可选前置 `ui-tag` 或图标。
- **无跳转**：只放标题和副标题（可带元信息），不要箭头，整块不是链接。适合倒计时、说明、无详情页的状态信息。
- **详情跳转**：`a.ui-entry.ui-entry--link` + 右侧 `ui-entry__arrow`（`→`，垂直居中，hover 右移 3px 并变 `--accent-ink`）。适合首页杂谈、历史成绩列表这类进站内详情或列表的条目。
- **链接跳转**：`a.ui-entry.ui-entry--link.ui-entry--ext` + 右上 `ui-entry__ext`（`↗`，绝对定位在右上角）；打开站外资源或新窗口时带 `target="_blank" rel="noopener"`，适合资料、表格下载。
- **弱化**：已找回 / 已过期等条目加 `ui-entry--dim`（半透明）；长内容 / 带图条目用 `ui-entry--top`（顶部对齐）；右侧次要短标记用 `ui-entry__end`。
- **可展开盒子**（通知折叠卡）：通知列表、需要展开看摘要的条目用 `ui-entry-fold`：

```html
<div class="ui-entry-fold" data-ui-fold>
  <button class="ui-entry ui-entry-fold__head" type="button" aria-expanded="false">
    <span class="ui-tag">放假</span>
    <span class="ui-entry__body">
      <span class="ui-entry__title">月休：1 月 1 日早上放假（不上早自习），1 月 3 日中午返校</span>
      <span class="ui-entry__sub">学校 · 12-28</span>
    </span>
    <svg class="ui-entry__chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
  </button>
  <div class="ui-entry-fold__panel">
    <p class="ui-entry-fold__body">根据学校工作安排，本次月休安排如下：……</p>
    <a class="ui-entry-fold__link" href="/pages/notices.html">去通知页看全文 →</a>
  </div>
</div>
```

  `data-ui-fold` 由 `UI.init` 自动接管：点击头部切换 `is-open`、`aria-expanded`，面板用 `max-height` 动画（减少动效时直接开合）；`ui-entry-fold__link` 是面板里的原文链接，不参与开合。动态插入的折叠盒请在插入后调用一次 `UI.init(容器)`。
- **图片画廊**：条目里带投稿图片时用 `ui-gallery`（`data-ui-gallery` + `data-ui-gallery-imgs` 放图片路径数组，`UI.init` 负责绑定）：

```html
<div class="ui-gallery" data-ui-gallery data-ui-gallery-imgs='["assets/lost/a.jpg","assets/lost/b.jpg"]'>
  <button class="ui-gallery__btn" type="button" aria-expanded="false">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="8.5" cy="10" r="1.6"/><path d="m4.5 17 4.8-4.4 3.4 3 2.6-2.2L19.5 17"/></svg>
    <span data-ui-gallery-label>查看图片 · 2 张</span>
  </button>
  <div class="ui-gallery__box" hidden></div>
</div>
```

  点开才创建 `img`（默认一张都不下载，`loading="lazy"`）；加载中 `.ui-gallery__item.is-loading` 显示扫光 + 中央小圆环，加载完淡入并轻微回正，失败加 `.is-error` 显示「图片加载失败」；单张自动加 `ui-gallery__box--single` 铺满一行；每张图是打开原图的新窗口链接。
- 原 `.item`（历史 / 资料 / 搜索 / 失物）与首页 `.row` 已全部迁移到 `ui-entry` / `ui-entry-fold`，`base.css` 不再保留条目样式。


### 色点选择（`ui-swatches` / `ui-swatch`）

一组单选色点，用于主题色、标签颜色等需要「点一个色块」的场景：

```html
<div class="ui-swatches" data-ui-swatches role="radiogroup" aria-labelledby="my-color-label">
  <button class="ui-swatch" type="button" role="radio" aria-checked="true" tabindex="0"
    data-value="blue" aria-label="蓝色" title="蓝色" style="--sw: var(--palette-blue)"></button>
  <button class="ui-swatch" type="button" role="radio" aria-checked="false" tabindex="-1"
    data-value="cyan" aria-label="青色" title="青色" style="--sw: var(--palette-cyan)"></button>
</div>
```

- 容器 `ui-swatches` + `data-ui-swatches`，`role="radiogroup"`；列数默认 6 等分（`--ui-swatch-cols` 可改），每个色点 `ui-swatch` + `role="radio"` + `aria-checked` + `aria-label`（色名）
- 颜色由 `style="--sw: …"` 提供；颜色点 26px 正圆（`corner-shape: round`），选中显示 45% 透明外环；hover / active 缩放，键盘聚焦 `:focus-visible` 用 `--accent`
- 交互由 `UI.init` 接管：点击或 `←/→/↑/↓/Home/End` 切换，自动同步 `aria-checked` / `tabindex`，并在组上派发 `ui:swatchchange`（`detail: { value, label, index, swatch }`）
- 页面使用时：初始 `aria-checked` 由页面按当前值写好（或 `UI.init` 自动选第一个），监听事件保存并应用；`disabled` 的色点会被跳过

### 表单

- 字段壳：`ui-field`，统一放 label、控件、帮助/错误信息
- 标签：`ui-label`，可选提示 `.ui-label__hint`
- 输入：`ui-input`、`ui-textarea`
- 选择器：自定义 `.ui-menu.ui-select`，**不再使用原生 `<select>`**，所以不会出现系统原生选择器；结构如下。

```html
<label class="ui-label" for="category">分类</label>
<div class="ui-menu ui-select" data-ui-menu data-ui-select>
  <button class="ui-select__trigger" id="category" type="button" role="combobox"
    data-ui-menu-trigger aria-haspopup="listbox" aria-expanded="false"
    aria-controls="category-list">
    <span class="ui-select__value">考试</span>
    <svg class="ui-icon ui-select__chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
  </button>
  <div class="ui-menu__list ui-select__list" id="category-list" role="listbox"
    aria-label="分类" hidden>
    <button class="ui-menu__item ui-select__option" type="button" role="option"
      aria-selected="true" data-value="考试">考试</button>
    <button class="ui-menu__item ui-select__option" type="button" role="option"
      aria-selected="false" data-value="通知">通知</button>
    <button class="ui-menu__item ui-select__option" type="button" role="option"
      aria-selected="false" data-value="资料">资料</button>
  </div>
  <!-- 需要原生表单提交时放这个；值由 JS 同步 -->
  <input type="hidden" name="category" value="考试">
</div>
```

- 必须同时带 `data-ui-menu` 和 `data-ui-select`；复用菜单的定位、键盘、开合动画和退出动画
- `data-ui-menu-trigger` 触发；`.ui-select__value` 显示当前值；选项用 `role="option"` 和 `aria-selected`
- 选中时 JS 会更新 `aria-selected`、触发按钮文字、隐藏 input 的 value，并派发 hidden input 的 `change` 事件和包裹元素的 `ui:selectchange` 事件（`detail.value` / `detail.label`）
- 需要 label 时，`<label for>` 指向触发按钮的 id；选项显示文字取 `data-label`（没有则取 `textContent`）
- 触发按钮的辅助名称会自动带上当前值（例如“分类：考试”）：先读关联的 `<label for>`，没有则读 trigger 自己的 `aria-label`（字段名写在这两处之一即可，不要再把值写死进 `aria-label`）
- 校验态写触发按钮的 `aria-invalid="true"`
- 搜索：`ui-search` 包裹一个 `.ui-icon` 和 `<input>`；主入口（搜索页）用 `ui-search--lg`（48px 高、15px 字、20px 图标），清空按钮等附加控件直接放里面
- 帮助/错误：`ui-help`、`ui-error`
- 勾选/单选：`ui-check`、`ui-radio`，内部仍用原生 input（保留语义），但外观已改为主题化的自定义勾选/圆点
- 开关：`ui-switch`，结构是 `<input type="checkbox">` + `.ui-switch__track` + 文本
- 滑动条：`ui-slider` 直接加在 `<input type="range">` 上；JS 会自动写 `--p` 并更新轨道进度。可选 `data-ui-slider-output="输出元素 id"` 和 `data-ui-slider-suffix="%"`，分别绑定 `<output>` 和给数值加后缀
- 两列字段：`ui-form-grid`
- 操作区：`ui-form-actions`

输入框的校验态用 `aria-invalid="true"`（或外层 `ui-field--invalid`，自定义 Select 的触发按钮同样适用），不靠额外的颜色 class。

滑动条：

```html
<div class="ui-cluster ui-cluster--between">
  <label class="ui-label" for="volume">音量</label>
  <output class="ui-note" id="volumeOut" for="volume">60%</output>
</div>
<input class="ui-slider" id="volume" type="range" min="0" max="100" value="60"
  data-ui-slider-output="volumeOut" data-ui-slider-suffix="%">
```

滑块的轨道已选段和圆点样式跟外观与主题页的雪量滑块一致；圆点在深色下也是白色，所以不会和深色轨道糊在一起。

### 大列表选择器（底部弹层）

选项多到 20+ 时不要用窄下拉，用 `ui-picker` 打开的底部弹层；它和 `ui-select` 共用输入框式触发按钮，也使用同一套四套曲线。课表页的班级选择器已经用它（年级 chips 仍由页面自己保留）。

```html
<div class="ui-picker" id="class-picker" data-ui-picker>
  <button class="ui-select__trigger" type="button" data-ui-picker-trigger
    aria-haspopup="dialog" aria-expanded="false" aria-controls="class-picker-sheet"
    aria-label="选择班级">
    <span class="ui-select__value">选择班级</span>
    <svg class="ui-icon ui-select__chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
  </button>
  <div class="ui-sheet" id="class-picker-sheet" data-ui-picker-sheet hidden>
    <div class="ui-sheet__mask" data-ui-picker-close></div>
    <div class="ui-sheet__panel" role="dialog" aria-modal="true"
      aria-labelledby="class-picker-title" tabindex="-1">
      <div class="ui-sheet__head">
        <b id="class-picker-title">选择班级</b>
        <span class="ui-sheet__count" data-ui-picker-count></span>
      </div>
      <ul class="ui-sheet__list" role="listbox" aria-label="班级" data-ui-picker-list></ul>
    </div>
  </div>
</div>
```

```js
const picker = UI.sheetPicker(document.getElementById('class-picker'), {
  placeholder: '选择班级',
  countUnit: '个班',
  options: [
    { value: 'g3-1', label: '高三(1)班' },
    { value: 'g3-11', label: '高三(11)班', meta: '未录入', disabled: false }
  ],
  value: 'g3-1',
  onChange(value, option) { /* 选中回调 */ }
});

picker.setOptions(nextOptions, nextValue); // 动态换一组选项
picker.setValue('g3-2');
picker.getValue();
picker.open();
picker.close();
```

- 必须提供 `data-ui-picker`、`data-ui-picker-trigger`、`data-ui-picker-sheet`、`data-ui-picker-list` 这四层；选项由 JS 生成，不要自己往 list 里塞 HTML
- `options`：`{ value, label, meta, disabled }`；`meta` 显示在右侧（如“未录入”），`disabled` 选项不可点；`countUnit` 是右侧计数单位
- 组件负责：渲染选项、当前选中态、触发按钮文字、计数、`aria-expanded` / `aria-selected`、焦点陷阱、Esc / 点遮罩关闭、锁滚动、关闭后焦点回到触发按钮
- 触发按钮的辅助名称同样带当前值；字段名来自关联的 `<label for>` 或 trigger 的 `aria-label`
- 弹层打开/关闭用 260ms；四套曲线按“进入用 start、关闭用 end”，`prefers-reduced-motion` 下立即开关
- 默认选中后关闭；需要保持打开时传 `closeOnSelect: false`，自己处理后续动作
- `onChange` 只在用户选中时触发；`setOptions` / `setValue` 不会回调
- 适合 20+ 选项；少于 10 个仍优先用 `ui-select` 下拉

### 标签页 / 分段 / 过滤胶囊

标签页只需要结构，行为由脚本自动接管：

```html
<div class="ui-tabs" data-ui-tabs>
  <div class="ui-tabs__list" role="tablist" aria-label="示例">
    <button class="ui-tab" type="button" role="tab"
      id="t1" aria-selected="true" aria-controls="p1" tabindex="0">概览</button>
    <button class="ui-tab" type="button" role="tab"
      id="t2" aria-selected="false" aria-controls="p2" tabindex="-1">明细</button>
  </div>
  <div class="ui-tabs__panels">
    <section class="ui-tab-panel" id="p1" role="tabpanel" aria-labelledby="t1" tabindex="0">…</section>
    <section class="ui-tab-panel" id="p2" role="tabpanel" aria-labelledby="t2" tabindex="0" hidden>…</section>
  </div>
</div>
```

- 左右方向键、Home、End 切换
- 触发 `ui:tabchange`，`event.detail` 里有 `{ tab, panel }`
- 分段按钮：外层 `ui-segmented` + `data-ui-segmented`，子按钮 `ui-segmented__item` + `aria-pressed`；触发 `ui:segmentchange`
- 过滤胶囊：外层 `ui-chips` + `data-ui-chip-group`，子按钮 `ui-chip` + `data-ui-chip`；触发 `ui:chipchange`

### 工具栏

`ui-toolbar` 是自动换行的横排容器，可放 `ui-search`、自定义 `ui-select`、按钮；`ui-toolbar__group` 用来成组，`ui-toolbar__spacer` 用来把右侧动作推开。

### 表格

```html
<div class="ui-table-wrap ui-table-wrap--scroll">
  <table class="ui-table">
    …
  </table>
</div>
```

- `ui-table-wrap` 提供圆角边框与横向滚动；加 `ui-table-wrap--scroll` 限制高度并让表头固定
- 数字列加 `ui-num` 右对齐
- `ui-table--compact` 紧凑行
- 说明文字用 `ui-table__note`

### 数据表格（宽表）

宽表（成绩表这类列多、要横向滑动的表）再加两个类即可，首列姓名会固定在左侧：

```html
<div class="ui-table-wrap ui-table-wrap--data">
  <table class="ui-table ui-table--data">
    <thead>
      <tr>
        <th class="ui-table__cell--name">姓名</th>
        <th>语文</th>
        <th class="ui-table__cell--sep">物理</th>
        <th class="ui-table__cell--scaled">化学赋分</th>
        <th class="ui-table__cell--sep ui-table__cell--strong">总分</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td class="ui-table__cell--name">示例同学</td>
        <td>102</td>
        <td class="ui-table__cell--sep">76</td>
        <td class="ui-table__cell--scaled">88</td>
        <td class="ui-table__cell--sep ui-table__cell--strong">512</td>
      </tr>
    </tbody>
  </table>
</div>
```

- 表头粘顶、隔行底色、整行 hover、居中数字、`white-space: nowrap`
- 单元格修饰：`ui-table__cell--name`（首列固定、加粗、左对齐）、`ui-table__cell--sep`（分组左侧分隔线）、`ui-table__cell--rank`（名次弱化）、`ui-table__cell--scaled`（赋分强调色）、`ui-table__cell--strong`（总分加粗）、`ui-table__cell--num` / `--text`（右 / 左对齐）
- 缺失值占位用 `<span class="ui-table__na">—</span>`
- 概览类窄表用 `ui-table--compact` 即可，不需要 `--data`

### 指标 / 进度

- `ui-stats` 自动排成指标卡网格，子项 `ui-stat`
- 内部：`ui-stat__label`、`ui-stat__value`、`ui-stat__meta`、`ui-stat__delta`；涨跌用 `ui-stat__delta--up` / `ui-stat__delta--down`（`--ok` / `--warn` 是等价别名）
- 进度：`ui-progress` + 子元素 `ui-progress__bar`，宽度写在行内 `style="width:72%"`；颜色变体 `ui-progress--ok`、`ui-progress--warn`；宽度变化会走 iOS 曲线，收缩时给外层加 `is-shrinking`

### 弹层

```html
<button class="ui-btn ui-btn--primary" type="button"
  data-ui-modal-open="my-modal" aria-haspopup="dialog">打开</button>

<div class="ui-modal" id="my-modal" data-ui-modal hidden>
  <div class="ui-modal__backdrop" data-ui-modal-close></div>
  <div class="ui-modal__panel" role="dialog" aria-modal="true"
       aria-labelledby="my-modal-title" tabindex="-1">
    <div class="ui-modal__header">
      <h2 class="ui-modal__title" id="my-modal-title">标题</h2>
      <button class="ui-icon-btn ui-icon-btn--ghost" type="button"
        aria-label="关闭" data-ui-modal-close>×</button>
    </div>
    <div class="ui-modal__body">…</div>
    <div class="ui-modal__footer">
      <button class="ui-btn ui-btn--ghost" type="button" data-ui-modal-close>取消</button>
      <button class="ui-btn ui-btn--primary" type="button" data-ui-modal-close>保存</button>
    </div>
  </div>
</div>
```

- 点遮罩、点 `data-ui-modal-close`、按 Esc 关闭；关闭时先播 `default-bezier-end` 退出动画（180ms），再设 `hidden` 并恢复焦点/滚动
- 打开时锁滚动、焦点进弹层、Tab 在弹层内循环；关闭后焦点回到触发按钮
- 用一个 `hidden` 属性控制显隐，不要自己加 `display:none`
- `UI.openModal(element)` / `UI.closeModal(element)` 也可以手动调用

### Toast

最简单的写法是给触发器加属性：

```html
<button type="button" data-ui-toast="已保存" data-ui-toast-tone="ok">保存</button>
<button type="button" data-ui-toast="请先检查表单" data-ui-toast-tone="warn">检查</button>
<button type="button" data-ui-toast="普通提示">提示</button>
```

- `data-ui-toast`：提示文案
- `data-ui-toast-tone`：`ok` / `warn`（不写为默认深色底）
- `data-ui-toast-duration`：毫秒；默认 2600，写 `0` 不自动关闭

也可以用 JS：

```js
UI.toast('已保存', { tone: 'ok', duration: 4000 });
```

Toast 容器会自动创建在 `body` 尾部；提示本身不带按钮（关闭按钮除外）。

### 折叠面板

原生的 `<details class="ui-accordion__item">`，外层 `ui-accordion`，`summary` 用 `.ui-accordion__summary`，内容用 `.ui-accordion__content`。不需要脚本；浏览器支持时可以在 `details` 上加 `name` 做单选展开。

### 空状态 / 骨架 / 加载

- `ui-empty`，内部 `ui-empty__title`、`ui-empty__text`
- `ui-skeleton`，尺寸变体 `ui-skeleton--text`、`ui-skeleton--title`、`ui-skeleton--card`、`ui-skeleton--circle`；列表行占位用 `ui-skeleton--row`、`ui-skeleton--row-tall`；多行骨架竖排用 `ui-skeleton-stack`（间距 9px）
- `ui-spinner`，可用 `ui-loading` 包裹文字；块级居中加 `ui-loading--block`

### 图表（`UI.chart`）

零依赖，两种模式都只消费 `theme.css` 变量；宽度变化后重新调用一次即可重绘。

**折线 / 面积图**（双轴、标线、滑动读数）：

```html
<div id="score-chart"></div>
<div class="ui-chart__tip" id="score-tip">在图上滑动查看每个分数档。</div>
```

```js
UI.chart(document.getElementById('score-chart'), {
  type: 'line',
  ariaLabel: '语文 分数分布折线图',
  x: [60, 61, 62, /* … */ 150],            // 横轴均匀点（数字或字符串）
  series: [
    { values: counts, axis: 'left', tone: 'accent', area: true },
    { values: cum, axis: 'right', tone: 'ok' }
  ],
  left: { max: maxCount, ticks: 4 },
  right: { max: total, ticks: 2 },
  marks: [
    { at: avg, label: '均 105.1', tone: 'muted' },
    { at: 90, label: '及格 90', tone: 'warn', labelOffset: 20 }
  ],
  size: [360, 200],          // 窄容器坐标系
  wideSize: [800, 220],      // 容器宽度 ≥ wideAt 时换成更扁的坐标系
  wideAt: 800,
  tip: document.getElementById('score-tip'),
  idleText: '在图上滑动查看每个分数档。',
  describe: (i) => `${x[i]} 分档：${counts[i]} 人`
});
```

- `series`：`{ values, axis: 'left'|'right', tone: 'accent'|'ok'|'warn'|'muted', area?, name? }`；`tone` 决定线/点/面积颜色，`ok` `warn` `muted` 为虚线
- `left` / `right` 支持 `{ max, ticks }`；不给 `max` 自动取该轴系列最大值
- 标线 `marks`：`{ at, label, tone, labelOffset }`；`at` 按横轴数值定位
- 指针在图上移动 / 按下会显示竖线、各系列圆点，并把 `describe(i)` 文案写进 `tip`；`pointerleave` 恢复 `idleText`；传 `interactive: false` 关闭交互
- 图例可自写：`<div class="ui-chart__legend"><span><i class="ui-chart__key"></i>每分人数</span><span><i class="ui-chart__key ui-chart__key--ok"></i>累计</span></div>`；`--ok` / `--warn` 为虚线，`--bar` / `--mark` 给条形图用

**条形对比图**（左右两组、条形 + 对比竖线 + 双行数字）：

```js
UI.chart(el, {
  type: 'bars',
  title: '各科均分对比',
  legend: [{ shape: 'bar', label: '班级得分率' }, { shape: 'mark', label: '年级得分率' }],
  columns: 2,
  items: [{
    label: '语文', value: 86, compare: 79,
    valueText: '129', compareText: '118',
    valuePrefix: '班', comparePrefix: '年',
    title: '语文：班均 129，年级 118'
  }],
  note: '条形按各科满分折算；数字为原始均分。'
});
```

- `value` / `compare` 是 0–100 的宽度百分比，`valueText` / `compareText` 是右侧显示的数字
- `columns: 2` 时自动把条目对半分两栏（≥900px 并排，窄屏上下排）；`compare` 为 `null` 时只画条形，右侧显示 `—`
- 外层自动加 `ui-chart ui-chart--bars`，自带卡片边框与内边距

### 分页

`ui-pagination` 外层，子按钮 `ui-pagination__btn`，当前页用 `aria-current="page"`，禁用用原生 `disabled`；省略号用 `ui-pagination__ellipsis`。

### 菜单

```html
<div class="ui-menu" data-ui-menu>
  <button class="ui-btn ui-btn--secondary" type="button"
    data-ui-menu-trigger aria-haspopup="menu" aria-expanded="false">更多操作</button>
  <div class="ui-menu__list" role="menu" hidden>
    <button class="ui-menu__item" type="button" role="menuitem"
      data-ui-toast="已复制链接">复制链接</button>
    <div class="ui-menu__separator" role="separator"></div>
    <button class="ui-menu__item ui-menu__item--danger" type="button" role="menuitem">删除</button>
  </div>
</div>
```

- 点触发按钮开关，点外部或 Esc 关闭；关闭时先播退出动画（180ms）再隐藏
- 方向键、Home、End 在菜单项之间移动
- 菜单按视口自动定位：默认贴触发器左边，右边放不下会翻到左边，底部放不下会翻到上方；不需要手动写 left/right
- 自定义选择器复用同一套菜单弹层，选项当菜单项处理，支持方向键、Home/End、Esc、Tab

### 其他工具类

| 类 | 作用 |
|---|---|
| `ui-stack` | 纵向 flex，子项等距 |
| `ui-cluster` | 横向可换行 flex |
| `ui-cluster--between` | 两端对齐 |
| `ui-stack--sm` / `ui-stack--lg` | 调间距 |
| `ui-divider` | 横分隔线 |
| `ui-note` | 小号辅助文字 |
| `ui-muted` | 次要文字色 |
| `ui-eyebrow` | 小号全大写眉题 |
| `ui-icon` | 18px 线性 SVG 图标 |
| `ui-sr-only` | 仅屏幕阅读器可见 |

## 9. JavaScript API


```js
UI.init(root);              // 初始化 root 下 Tabs / 菜单 / 色点选择 / 折叠盒 / 画廊等，可重复调用
UI.toast(message, options); // { tone: 'ok'|'warn', duration: 2600 }
UI.openModal(element);      // 打开某个 .ui-modal
UI.closeModal(element);     // 关闭某个 .ui-modal
UI.sheetPicker(root, config); // 初始化底部弹层选择器，返回 api（见“大列表选择器”）
UI.chart(el, options);      // 渲染折线/面积图（type:'line'）或条形对比图（type:'bars'）
```

自动初始化时机是 `DOMContentLoaded`；脚本放在 `defer` 或页面末尾都可以。若内容是由接口后插入的，插入后调用一次 `UI.init(容器)`（`[data-ui-fold]`、`[data-ui-gallery]` 同样由它接管）。`UI.sheetPicker` 不走自动初始化，需要显式调用一次。

关闭 Modal / Menu 有 180ms 的退出动画，完成后才会设置 `hidden` 并恢复焦点/滚动锁；`prefers-reduced-motion: reduce` 下立即完成。

**声明式复制**：任意元素加 `data-ui-copy="要复制的文本"`，点击即写入剪贴板（`navigator.clipboard`，失败退回 `execCommand`）；可选 `data-ui-copy-done="已复制"` 临时替换按钮文字 1.6s 并加 `.is-copied` 类，`data-ui-copy-toast="已复制"` 顺手弹 Toast；完成后派发 `ui:copied`（`detail.text`）。

## 10. 可访问性


- 所有可交互控件原生可聚焦；按钮使用 `type="button"`，表单字段必须有对应的 `label`/`aria-label`
- Tabs 使用 `role="tablist"` / `tab` / `tabpanel`，并维护 `aria-selected`、`tabindex`
- Modal 使用 `role="dialog"`、`aria-modal`、`aria-labelledby`，焦点进弹层并循环，关闭后恢复焦点
- Toast 通过 `role="status"` 与 `aria-live="polite"` 播报
- Menu 使用 `role="menu"` / `menuitem`，支持方向键
- Sheet Picker 使用 `role="dialog"` 内含 `role="listbox"` / `option`；打开后焦点进入选中项，Tab 被锁在弹层里，关闭后恢复触发按钮
- 自定义 Select 使用 `role="combobox"` + `role="listbox"` / `option`，维护 `aria-expanded` / `aria-selected`；键盘焦点进入选中项
- 常规入场/收起用 `opacity`、`transform`；进度条宽度变化用 iOS 曲线；所有动效尊重 `prefers-reduced-motion`
- 表单校验使用 `aria-invalid`；交互控件边框使用 `--line-control`（≥3:1），焦点使用 `--accent`
- 勾选/单选仍是原生 input，支持键盘、读屏和表单提交；自定义的只是视觉层

## 11. 文件与工程约束

### 文件

| 文件 | 内容 |
|---|---|
| `ui-kit.css` | 全部组件样式，类名统一 `ui-` |
| `ui-kit.js` | Tabs、Modal、Toast、Menu、自定义 Select、Sheet Picker、Segmented、Chip 组等交互 |
| `README.md` | 本文件：设计规范 + 组件用法 |
| `ui.html` | 可交互展示页（规范与组件 demo） |

CSS 里只允许使用 `theme.css` 的变量，不写死颜色、圆角和字体。`ui-kit.css` 额外声明了几个组件内部变量：`--ui-control-h`（40px）、`--ui-control-h-sm`（32px）、`--ui-control-h-lg`（46px）、`--ui-control-radius`（`var(--radius-sm)`）、`--ui-focus-ring`、`--ui-pop-shadow`、`--ui-width-duration`（.5s）、`--ui-press-scale`（.96）、`--ui-press-scale-sm`（.93）、`--ui-press-scale-soft`（.992），它们只是组件尺寸 / 焦点 / 阴影 / 宽动画时长 / 按压力度的统一入口。

### 页面上的注意点


- 页面如果引了 `page-nav.js`，它会给所有 `<a href>` 挂页面过渡；**页内锚点导航不要用 `<a href="#...">`**，用按钮 + `scrollIntoView()`，或者在页面里自己拦截。展示页的目录就是这样做的。
- 公共控件一律用本库的 `.ui-*`；`base.css` 的旧组件类（`.card`、`.btn`、`.tag`、`.chip`、`.empty`、`.sk`）已删除，不要再新造同名类。
- 不要在页面 `<style>` 里重新定义 `ui-kit.css` 的组件；页面样式只写本页独有的布局。
- 新增组件先补展示页，再补本文件；新组件继续用 `ui-` 前缀。

### 性能与资源约定

- 纯静态、零构建、零第三方运行时；脚本只有 `ui-kit.js`、`page-nav.js`、`mail-guide.js`、`fx.js`、`fx-auto.js`、`fireworks.js` 等原生 JS。
- 字体只用系统栈，不加载 Web 字体；图标用内联 SVG，不用图标字体。
- 图片按上一节「图片与媒体」控制体积并懒加载；成绩这类批量数据按场次分文件，不把所有历史塞进一个 JSON。
- 特效按需：只有引用 `fx.css` 的页面才挂雪景 / 烟花 / 天空；烟花与天空的样式由对应脚本判定模式后再注入。
- 改 CSS / JS 后按页面内 `?v=` 规则 bump 版本号（改动哪个 bump 哪个），避免用户拿到旧缓存。

### 新增组件 / 改造组件流程

1. 先在本文件第 2 节找现成 token，别新增额外颜色 / 圆角；确实缺变量就加在 `theme.css`，并同步 `THEME.md`。
2. 在 `ui-kit.css` 用 `ui-` 前缀写组件样式；需要交互就加进 `ui-kit.js`（保持零依赖、`UI.init` 自动初始化）。
3. 在 `ui-kit/ui.html` 加可交互示例（新板块 + 侧栏目录）；组件展示页的 `ui-guide-*` 样式只放展示布局。
4. 同步本文件（规范 + 组件章节 + 已知边界）；改了 CSS / JS 记得按规范 bump 页面里的 `?v=` 版本号。
5. `node scripts/check-css.mjs`、`node scripts/check-contrast.mjs`、`node scripts/validate-data.mjs` 全过再提交。

## 12. 页面模式（页内实现，暂未抽组件）

页面级组合模式，视觉仍遵守本规范；体量或复用度还不够抽成通用组件，先在页面里维护：

| 模式 | 位置 | 说明 |
|---|---|---|
| 课表网格 | `pages/timetable.html` | 班级用 `ui-picker`，年级用 `ui-chips`；网格以 `--line` 分隔，首列节次固定在左 |
| 倒计时 / 天气条 | `index.html` | 大数字用 `--font-display` + `--lh-tight`；天气失败只留一句提示，不占满误差框 |
| 通知列表（完整版） | `pages/notices.html` | 比 `ui-entry-fold` 多出版本号、变更记录、复制链接、过期 / 作废态；结构仍是卡片 + 头部按钮 |
| 首页检索入口 | `index.html` | 是跳转链接不是输入框；搜索页内部用 `ui-search` |
| 外观与主题页 | `pages/theme.html` | 背景即预览，标题下放一个带示例文字的 `ui-entry` 信息盒子样板；调控项放进常驻 `.ui-sheet` 底部面板（无遮罩 / 无触发按钮 / 无关闭按钮，容器 `pointer-events:none` 只让面板可点），视觉是 `ui-segmented`（五选一）+ `ui-swatch`（主题色）+ `ui-slider`（雪量）+ 天空专属的时间滑块（下方显示今日日出 / 日落与白天时长）/ 时间与天气共用的单个 `自动` 开关 / 当地天气状态 / 天气·朝向·雨雪量 `ui-chip`；无底部导航；页面只负责读写 localStorage 与 `data-theme` / `data-fx` / `data-sky`，天空状态通过 `zdyz:sky` 事件与 `window.zdyzSky` 同步；入口在首页右上角与关于页 |
| 桌面版布局开关 | `pages/about.html` | 关于页「布局」卡片：`ui-switch` + `window.zdyzLayout`，只在窄屏（物理屏宽 <600）显示，桌面宽度下整张卡片隐藏 |
| 首页全屏公告卡 | `index.html` + `data/notice.json` | 单条公告、只弹一次（`zdyz.notice.seen`）；烟花模式下强制深色卡 |
| 试卷图片页 | `pages/exam-math-2026-12.html` | 阅读优先，不挂特效、不引 `ui-kit.js` |
| 特别入口卡 | `pages/materials.html` | `.score-entry` / `.history-entry`：渐变底 + 光晕 + 图标 + 文案 + 按钮；查分盒子暂时注释，只显示单列 `.history-entry`；主题覆盖较多，体量大且只此一页，保留页内实现 |
| 首页入口瓦片 | `index.html` | `.grid` / `.tile`：图标 + 文字的快捷入口网格，首页专用 |
| 余额 / 仓库 / 依赖 / 日志 | `pages/about.html` | 数据展示块，结构各异，未抽象 |
| 小道消息折叠条 | `index.html` | `.rumor-btn` + `.rumor-list`：带计数的 warn 色折叠条，体量小且只此一处 |

## 13. 已知边界


- 依赖 `hidden` 属性做 Tab / Modal / Menu 的显隐；不要用 `style="display:none"` 替代
- Menu、Modal、Sheet Picker 一次只维护一个活动实例（同一时间一个 Modal、一个 Menu、一个 Sheet Picker）
- Toast 的显示不依赖 `requestAnimationFrame`，后台标签页也能显示
- 没有构建步骤、没有自动打包、没有第三方图标字体；图表与成绩宽表已纳入本库（`ui-chart`、`ui-table--data`），信息盒子 / 折叠盒 / 图片画廊已有标准实现（`ui-entry`、`ui-entry-fold`、`ui-gallery`）；仍为页内实现的模式见第 12 节，后续按需再抽组件
- 通知列表完整版（`pages/notices.html`）、首页全屏公告卡、资料页特别入口卡体量较大或页面专属，暂保留页内实现，没有强行套用通用组件；其余小项（搜索框、开关、滑块、表格条目、复制按钮）已改用组件 / 公共能力
- 自定义 Select 依赖脚本且必须同时带 `data-ui-menu`、`data-ui-select`、`data-ui-menu-trigger`；不支持无 JS 的原生表单回退

## 14. 变更记录

| 日期 | 变化 |
|---|---|
| 2026-12-26 | 旧公共类 `.card/.btn/.tag/.chip/.empty/.sk` 合并进 `ui-kit`；`base.css` 只留骨架 |
| 2026-12-28 | 由「UI 组件库」升级为「设计规范库」：补原则、变量、主题特效、布局、文案、图标、媒体、无障碍、页面模式、性能约定与新增流程；`ui.html` 改为规范展示页 |
| 2026-12-28 | 新增 `ui-entry`（无跳转 / 详情 → / 链接 ↗）并迁移历史 / 资料 / 搜索 / 失物 / 首页杂谈；新增 `ui-entry-fold`（首页通知折叠卡）与 `ui-gallery`（失物图片画廊）；移除 `base.css` 的 `.item` 与首页 `.row` |
| 2026-12-28 | 关于页主题色选择器抽为 `ui-swatch` / `ui-swatches`（role=radiogroup + 键盘切换 + `ui:swatchchange`），`.theme-color-opt` 移除 |
| 2026-12-29 | 关于页风格四选一改用 `ui-segmented`、雪量滑块改用 `ui-slider`、桌面版开关改用 `ui-switch`；搜索页搜索框改用 `ui-search ui-search--lg`；表格下载条目改用 `ui-entry` + `ui-btn`；新增 `data-ui-copy` 声明式复制并用于通知页 |
| 2026-12-29 | 全局超圆角由 `superellipse(1.4)` 调为 `superellipse(1.2)`（正圆与开关轨道仍保持 `round`）；新增 `tools/radius-lab.html` 调参页；烟花主题默认夜间模式（`color-scheme: dark` + 页面级深色覆盖补烟花选择器） |
| 2026-12-29 | 风格 / 主题色 / 雪量 / 桌面版从关于页拆出为独立的外观与主题页 `pages/theme.html`，首页右上角加图标入口，关于页保留跳转入口；随后主题页改底部弹层调控 + 空 `ui-entry` 样板，桌面版开关移回关于页「布局」卡片 |
| 2026-12-29 | 新增第 5 种风格「天空」：WebGL 大气散射天空背景（`sky.js` / `sky.css`，`zdyz.sky` 存时间 / 天气 / 朝向 / 雨雪量），主题页常驻面板加天空调控组；烟花与天空共用夜间深色毛玻璃，天空模糊 10/16 |
| 2026-12-30 | 天空默认自动跟随当前时间（按当地经纬度 / 时区算日出日落，昼夜长短随日期变化）、自动获取当地天气切换对应天气；时间与天气的自动合并为一个「自动」开关，日出 / 日落 / 白天时长显示在时间滑块下方；天空毛玻璃改中性深灰且不额外加饱和，去掉偏蓝遮罩 |
| 2026-12-30 | 课表暂隐藏（底栏 / 首页瓦片 / 搜索入口撤掉，文件保留）；首页 / 资料 / 失物 / 搜索四个底栏页改成单页外壳（常驻背景与底栏，视图片段在 `views/`，`app.js` 路由与保活，`spa.css` 内容入场） |
| 2026-12-31 | 天空主题亮暗改为按当地日出日落自动切换（`data-sky-day`，不跟系统；烟花仍默认夜间）；资料页历史成绩盒子 `.history-entry` 加入毛玻璃白名单 |
| 2026-12-30 | 图片画廊加入加载动画：`ui-gallery__item.is-loading` 扫光 + 小圆环，加载完成淡入回正，失败显示占位文字 |
| 2027-01-02 | 新增物理反馈：根曲线 `--ease-press` / `--ease-spring` / `--ease-spring-soft` 与时长 `--dur-press` / `--dur-spring`，组件按下压实、松手轻微回弹（力度 `--ui-press-scale*`），新增通用 `.ui-pressable`；减少动效下关闭 |
