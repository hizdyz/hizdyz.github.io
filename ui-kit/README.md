# ZDYZ UI Kit

站内页面共用的一套零依赖组件库，**已合并为全站唯一的公共组件层**（2026-12-26 起）：

- `theme.css` 负责颜色、圆角、字体、阴影和动效变量；组件只消费这些变量。
- `base.css` 只保留站点外框（顶栏、页脚、底部导航、页面过渡）、列表/条目等结构。
- `ui-kit.css` 提供带 `.ui-` 前缀的全部公共控件（按钮、标签、胶囊、卡片、表单、标签页、弹层、表格、骨架、空状态等）。
- `ui-kit.js` 只处理需要状态的交互，不引入任何第三方库、不打包。
- 旧页面自带的 `.tag` / `.chip` / `.chips` / `.btn` / `.card` / `.empty` / `.sk` 已迁移到 `ui-*` 或 `ui-skeleton--row`，基样式已从 `base.css` 移除，页面不要再用旧类。

展示页：[`ui.html`](ui.html)。

## 快速开始

从站点根目录引用：

```html
<link rel="stylesheet" href="assets/css/theme.css">
<!-- 需要站点外框时再引 base.css；只做组件演示时可以不带 -->
<link rel="stylesheet" href="assets/css/base.css">
<link rel="stylesheet" href="ui-kit/ui-kit.css">
<script src="ui-kit/ui-kit.js" defer></script>
```

`ui-kit.js` 会在 DOM 就绪后自动初始化，页面不需要再写初始化代码。后加进来的组件区域可以手动调用：

```js
UI.init(document.querySelector('#my-panel'));
```

## 文件

| 文件 | 内容 |
|---|---|
| `ui-kit.css` | 全部组件样式，类名统一 `ui-` |
| `ui-kit.js` | Tabs、Modal、Toast、Menu、自定义 Select、Sheet Picker、Segmented、Chip 组等交互 |
| `README.md` | 本文件 |
| `ui.html` | 可交互展示页 |

CSS 里只允许使用 `theme.css` 的变量，不写死颜色、圆角和字体。`ui-kit.css` 额外声明了几个组件内部变量：`--ui-control-h`、`--ui-control-h-sm`、`--ui-control-h-lg`、`--ui-control-radius`、`--ui-focus-ring`、`--ui-pop-shadow`、`--ui-width-duration`，它们只是组件尺寸/焦点/阴影/宽动画时长的统一入口。

## 动效

全库统一使用 `theme.css` 根作用域里的四套曲线，不在组件里另写缓动：

| 变量 | 曲线 | 用途 |
|---|---|---|
| `--default-bezier-start` | `cubic-bezier(.5, 0, .25, 1)` | 进入、展开、hover / 选中 / 聚焦 |
| `--default-bezier-end` | `cubic-bezier(.5, 0, .5, 1)` | 离开、收起、回退 |
| `--default-bezier-ios-start` | `cubic-bezier(.25, 1, .25, 1)` | 大面积宽度增长（进度条等） |
| `--default-bezier-ios-end` | `cubic-bezier(.48, 1.23, .25, 1)` | 大面积宽度收缩 |

- 组件基础 transition 默认按“回退”用 `end`，交互态用 `start`；组件自身不用再写延迟或曲线。
- 时长沿用 `--dur-fast`（控件、Toast、弹层关闭）和 `--dur`（Modal、Tab、大块入场）；进度条宽度用 `--ui-width-duration`，当前 .5s。
- 按钮、输入、开关、勾选/单选、分段、分页、表格行、菜单项等都有短反馈；Modal、Menu、Sheet Picker、Toast、Tab 面板、折叠内容有进入动画，Modal / Menu / Sheet Picker 关闭会等动画结束再切 `hidden`。
- 骨架、spinner 的持续动画也走这四套曲线；`prefers-reduced-motion: reduce` 下全部关闭，Modal / Menu 直接切换。
- 进度条进入时用 `ios-start` 做 `scaleX` 入场；宽度增长用 `ios-start`，需要收缩时给外层 `ui-progress` 加 `is-shrinking` 后再改宽度，会切到 `ios-end`。
- 页面自己的 CSS 如果新增动效，也直接 `var(--default-bezier-start)` / `var(--default-bezier-end)`，不要写裸的 `ease` / `linear` / `cubic-bezier()`。

## 组件清单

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
- 搜索：`ui-search` 包裹一个 `.ui-icon` 和 `<input>`
- 帮助/错误：`ui-help`、`ui-error`
- 勾选/单选：`ui-check`、`ui-radio`，内部仍用原生 input（保留语义），但外观已改为主题化的自定义勾选/圆点
- 开关：`ui-switch`，结构是 `<input type="checkbox">` + `.ui-switch__track` + 文本
- 滑动条：`ui-slider` 直接加在 `<input type="range">` 上；JS 会自动写 `--p` 并更新轨道进度。可选 `data-ui-slider-output="输出元素 id"` 和 `data-ui-slider-suffix="%"`，分别绑定 `<output>` 和给数值加后缀
- 两列字段：`ui-form-grid`
- 操作区：`ui-form-actions`

输入框的校验态用 `aria-invalid="true"`，不靠额外的颜色 class。

滑动条：

```html
<div class="ui-cluster ui-cluster--between">
  <label class="ui-label" for="volume">音量</label>
  <output class="ui-note" id="volumeOut" for="volume">60%</output>
</div>
<input class="ui-slider" id="volume" type="range" min="0" max="100" value="60"
  data-ui-slider-output="volumeOut" data-ui-slider-suffix="%">
```

滑块的轨道已选段和圆点样式跟关于页的雪量滑块一致；圆点在深色下也是白色，所以不会和深色轨道糊在一起。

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
- 内部：`ui-stat__label`、`ui-stat__value`、`ui-stat__meta`、`ui-stat__delta`；涨跌可用 `ui-stat__delta--up` / `ui-stat__delta--down`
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
- `ui-skeleton`，尺寸变体 `ui-skeleton--text`、`ui-skeleton--title`、`ui-skeleton--card`、`ui-skeleton--circle`；列表行占位用 `ui-skeleton--row`、`ui-skeleton--row-tall`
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

## JavaScript API

```js
UI.init(root);              // 初始化 root 下列表/标签页/菜单等，可重复调用
UI.toast(message, options); // { tone: 'ok'|'warn', duration: 2600 }
UI.openModal(element);      // 打开某个 .ui-modal
UI.closeModal(element);     // 关闭某个 .ui-modal
UI.sheetPicker(root, config); // 初始化底部弹层选择器，返回 api（见“大列表选择器”）
UI.chart(el, options);      // 渲染折线/面积图（type:'line'）或条形对比图（type:'bars'）
```

自动初始化时机是 `DOMContentLoaded`；脚本放在 `defer` 或页面末尾都可以。若内容是由接口后插入的，插入后调用一次 `UI.init(容器)`。`UI.sheetPicker` 不走自动初始化，需要显式调用一次。

关闭 Modal / Menu 有 180ms 的退出动画，完成后才会设置 `hidden` 并恢复焦点/滚动锁；`prefers-reduced-motion: reduce` 下立即完成。

## 可访问性与行为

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

## 本站页面上的注意点

- 页面如果引了 `page-nav.js`，它会给所有 `<a href>` 挂页面过渡；**页内锚点导航不要用 `<a href="#...">`**，用按钮 + `scrollIntoView()`，或者在页面里自己拦截。展示页的目录就是这样做的。
- 公共控件一律用本库的 `.ui-*`；`base.css` 的旧组件类（`.card`、`.btn`、`.tag`、`.chip`、`.empty`、`.sk`）已删除，不要再新造同名类。
- 不要在页面 `<style>` 里重新定义 `ui-kit.css` 的组件；页面样式只写本页独有的布局。
- 新增组件先补展示页，再补本文件；新组件继续用 `ui-` 前缀。

## 已知边界

- 依赖 `hidden` 属性做 Tab / Modal / Menu 的显隐；不要用 `style="display:none"` 替代
- Menu、Modal、Sheet Picker 一次只维护一个活动实例（同一时间一个 Modal、一个 Menu、一个 Sheet Picker）
- Toast 的显示不依赖 `requestAnimationFrame`，后台标签页也能显示
- 没有构建步骤、没有自动打包、没有第三方图标字体；图表与成绩宽表已纳入本库（`ui-chart`、`ui-table--data`），课表网格、倒计时/天气、通知折叠卡、图片懒加载画廊、检索框、主题切换、首页全屏公告等仍是页内自建（`index.html`、`pages/notices.html`、`pages/lost.html`、`pages/about.html`），需要时再单独抽组件
- 自定义 Select 依赖脚本且必须同时带 `data-ui-menu`、`data-ui-select`、`data-ui-menu-trigger`；不支持无 JS 的原生表单回退
