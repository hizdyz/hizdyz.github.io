# 视觉风格怎么改

> 文件位置：`assets/css/theme.css`（2026-12-28 整理后样式、脚本分别归入 `assets/css/`、`assets/js/`；页面在 `pages/`、`special/`、`tools/`、`ui-kit/`，根目录只留 `index.html` 与 `404.html`）。设计变量、组件、文案与无障碍的完整规范见 [设计规范库 README](ui-kit/README.md)。

站点的样式分成三层，改风格只需要动第一层。

## 三层结构

| 文件 | 管什么 | 改动频率 |
|---|---|---|
| `theme.css` | 颜色、圆角、间距、字体、阴影、动效曲线、装饰层 | 换风格时改这里 |
| `base.css` | 顶栏、页脚、底部导航、页面过渡、通用列表容器等骨架 | 基本不用动 |
| `ui-kit/ui-kit.css` | 全部公共控件（按钮、标签、卡片、表单、弹层等） | 加组件时改 |
| 各页面 `<style>` | 只放这个页面独有的布局（比如课表的表格、成绩图表） | 加页面时写 |

页面里**不写死颜色和圆角**，一律用 `var(--xxx)`。这样换主题时全站一起变。

## 换一套风格

1. 在 `theme.css` 里复制一段 `[data-theme="ink"]`，改个名字
2. 改里面的变量值
3. 给 `<html>` 加属性：`<html lang="zh-CN" data-theme="你的主题名">`

不加属性就走 `:root` 那套默认主题。深色模式由 `prefers-color-scheme` 自动切换，每个主题都各自写了一份深色值。

## 主要变量

**颜色**
- `--bg` / `--bg-soft`：页面底色
- `--card` / `--card-soft`：卡片
- `--ink` / `--ink-soft` / `--muted`：文字三级
- `--line` / `--line-strong`：描边
- `--accent`：主色（填充 / 图形，取样色）；`--accent-ink`：主色文字（浅色为同色系加深版）；`--accent-soft`：主色淡底
- `--warn` / `--ok` 及各自的 `-soft`：状态色

**形状**
- `--radius-xs` ~ `--radius-xl`：圆角梯度
- 超圆角：`@supports (corner-shape: superellipse(1.2))` 成立时（Chrome / Edge 139+）对 `*`、`*::before`、`*::after` 开 `corner-shape: superellipse(1.2)`（比 `squircle`=`superellipse(2)` 更柔和；该属性不继承，所以用通配选择器），全站带 `border-radius` 的元素都变超椭圆；正圆元素（`border-radius: 50%`：主题色点、单选、开关钮、滑块拇指、圆点等）在同一条规则里写 `corner-shape: round` 保持正圆；开关轨道这种胶囊形也写 `corner-shape: round`（否则会被超圆角拉得略方，和圆形滑块不协调）；不支持的浏览器忽略整块，回退普通圆角
- `--radius-pill`：胶囊
- `--border-w`：描边粗细

**间距**
- `--sp-1` ~ `--sp-6`：间距梯度
- `--page-x`：页面左右留白
- `--max-w`：内容最大宽度

**文字**
- `--font-sans` / `--font-display` / `--font-mono`
- `--fs-h1` / `--fs-h2` / `--fs-title` / `--fs-body` / `--fs-meta` / `--fs-tiny`
- `--lh-tight` / `--lh-body`

**动效**
- `--ease-out` / `--ease-soft`：页面过渡
- `--default-bezier-start` / `--default-bezier-end` / `--default-bezier-ios-start` / `--default-bezier-ios-end`：组件统一四套曲线（见设计规范库第 3 节）
- `--dur-fast` / `--dur`

**装饰层**
- `--deco-image`：铺满全屏的背景纹理（`none` 表示不铺），可以是渐变也可以是图片 URL
- `--deco-size` / `--deco-opacity`：纹理的尺寸和透明度
- `--hero-mark-radius` / `--hero-mark-bg` / `--hero-mark-fg`：左上角 Z 标

## 想做更重的风格化

几个现成的着力点：

1. **背景纹理**：改 `--deco-image`，比如加一层水彩纸纹或网格
2. **卡片质感**：`--card` 换成半透明 + `--shadow-1` 加重，或在 `ui-kit.css` 里给 `.ui-card` 加 `backdrop-filter`
3. **标题字体**：`--font-display` 换成衬线体，页面标题会自动跟着变
4. **圆角风格**：整体调小就是硬朗，调大就是柔和

如果要做「一页一个风格」这种更强的设计，就在那个页面的 `<style>` 里覆盖变量即可，作用域只在自己身上。

## 现有的几套

| data-theme | 风格 |
|---|---|
| 不写（`:root`） | 默认：中性灰底、常规圆角 |
| `ink` | 纸感：微暖底、橙棕标签、圆角收紧、点阵纹理 |

雪景 / 夜空烟花 / 天空不属于 `data-theme`，而是特效层：`html[data-fx="on"]` + `html[data-fx-mode="snow|fireworks|sky"]`。外观与主题页（`pages/theme.html`，入口在首页右上角与关于页）把默认 / 纸感 / 雪景 / 烟花 / 天空做五选一（互斥，存 `theme` / `zdyz.fx` / `zdyz.fx.mode`，全站生效）。烟花**默认夜间**：`theme.css` 在 `html[data-fx="on"][data-fx-mode="fireworks"]` 里覆盖整套深色 token 并写 `color-scheme: dark`，不跟系统浅色；天空按当地日出日落切亮暗（`html[data-sky-day="1"]` 白天浅色玻璃、其余夜晚中性深灰，不跟系统）；雪景跟随系统深浅。天空的时间 / 天气 / 朝向 / 雨雪量 / 共用自动开关存 `zdyz.sky`（`auto` 默认 true，同时控制时间与天气自动），当地天气缓存存 `zdyz.sky.wx`；默认自动跟随当前时间（日出日落按当地经纬度与时区计算，昼夜长短随日期变化）和当地天气，盒子在天空下白天用浅色玻璃、夜晚用中性深灰毛玻璃，均不额外加饱和。细节见 [`docs/STYLE.md`](docs/STYLE.md) 第 3、5.7 节。

注意主题选择器写的是 `html[data-theme="xxx"]`，不是 `[data-theme="xxx"]`——否则页面里任何带同名属性的元素都会被套上主题变量。

## 主题色（仅默认主题）

只在默认主题下可换 6 个主题色；纸感（`data-theme="ink"`）不参与，固定橙棕强调（浅色 `#9a4a18` / 深色 `#e8a26a`）；雪景、烟花、天空（`data-fx="on"`）也不参与，保持默认蓝。写在 `html[data-accent="…"]:not([data-theme="ink"]):not([data-fx="on"])`，调色板是 `--palette-*`，选中的 `--accent` / `--accent-soft` 随浅色 / 深色各一套：

从 macOS Accent 色板截图直接取样的 6 个色（`--palette-*`，蓝为默认）。`--accent` 用在填充 / 图形（进度条、开关、勾选、图表线、色块、边框），浅色 / 深色都直接用取样值，和色点所见一致；**文字强调一律写 `color: var(--accent-ink)`**（浅色用同色系加深版，深色直接用取样值），保证文字和淡底标签过 4.5:1（取样亮色在白底只有 1.7–3.7:1，不能直接当正文强调）：

| data-accent | 名称 | 取样色（色点 / `--accent` / 深色 `--accent-ink`） | 浅色 `--accent-ink` |
|---|---|---|---|
| 不写 / `blue` | 蓝（默认，Blue） | `#0090fe` | `#0a69d2` |
| `cyan` | 青（Cyan） | `#34d3fb` | `#0b7286` |
| `green` | 绿（Green） | `#31d059` | `#157a36` |
| `orange` | 橙（Orange） | `#ff912d` | `#ad4c0a` |
| `purple` | 紫（Purple） | `#d832ee` | `#7c3fd6` |
| `pink` | 玫红（Pink） | `#ff345b` | `#c51b56` |

浅色 `--accent-soft` 用取样色的 rgba（约 12–14%），深色按对比度微调；纸感两个值都是橙棕。

- 外观与主题页的主题色区域用 `ui-swatches` / `ui-swatch` 色点组件（role=radiogroup，6 个正圆色点，选中 45% 透明外环，色名只给读屏，支持方向键切换），只在默认主题下显示；纸感 / 雪景 / 烟花下隐藏并保持默认强调色；选择存 `localStorage` 的 `zdyz.accent`，`page-nav.js` 首屏前套用
- `?accent=purple` 可临时预览；`check-contrast.mjs` 会验证每个主题（默认 / 纸感 / 深色及 5 个非默认色 × 浅深）的 `--accent-ink` 与淡底标签 ≥4.5:1
- 新增色：在 `:root` 加 `--palette-xxx`，浅色 / 深色各补一段 `html[data-accent="xxx"]:not([data-theme="ink"]):not([data-fx="on"])`（浅色 `--accent` / `--accent-soft` / `--accent-ink` 加深版；深色 `--accent` / `--accent-ink` 取样值、`--accent-soft`），再在 `pages/theme.html` 的 `#accentBox` 加一个 `ui-swatch` 按钮（并同步关于页入口和 `ui-kit/ui.html` 的颜色示例）
