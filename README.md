# ZDYZ Unofficial

曾都一中（曾都区第一高级中学）的非官方学生站点。

- 线上：<https://hizdyz.github.io/>
- 纯静态：无构建、无后端、无账号，GitHub Pages 直接托管
- 维护者是学生，**与学校官方无关**；信息以学校正式通知为准
- 内容全部在 `data/*.json`，页面只负责渲染

做这个站的原因：住读生一周摸不到手机，老师发在群里的调课、放假、考试安排常常传不到；校园墙上的失物招领刷两天就沉了。把该留的信息整理到一页上，手机能开，教室大屏也能开。

---

## 0. 如果你是 AI 助手，先读这一节

这个仓库后续的主要工作是**录入和维护内容**，不是改代码。请按下面的边界工作。

> 另有一份精简版 [AGENTS.md](AGENTS.md)，给会优先读这个文件名的 AI 工具；两份内容一致，以本节为准。

### 你能改

- `data/*.json`：所有内容
- `assets/lost/`：失物图片
- 必要时 `README.md`

### 不要动（除非用户明确要求）

- `*.html` 的结构、`base.css`、`theme.css`、`board.css`：样式体系已经收敛，改之前先看「9. 样式与主题」
- `scripts/`、`.github/`：校验和 CI
- 不要引入依赖、不要加构建步骤、不要加后端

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

### 三条铁律

1. **不臆造内容**。用户没给的信息不要补，日期、班级、去向都不能猜。
2. **不写个人信息**。手机号、身份证号、露脸照片一律不要；联系方式只写班级或「送到某某处」。
3. **日期用 `MM-DD`**（如 `12-01`），`until` 用 `YYYY-MM-DD`。全站按东八区算，跨年自己核对年份。

---

## 1. 页面

| 文件 | 页面 | 数据来源 |
|---|---|---|
| `index.html` | 首页：状态卡 + 最新通知 + 杂谈 + 去看看 | `site.json`、`notices.json` |
| `notices.html` | 通知（可按年级筛、可展开、可复制永久链接） | `notices.json` |
| `timetable.html` | 课表（按班级，记住上次选择） | `schedule.json` |
| `materials.html` | 资料（按科目筛） | `materials.json` |
| `lost.html` | 失物招领（7 天自动隐藏，图片点开才加载） | `lost.json` |
| `search.html` | 全站搜索（通知/资料/失物/班级课表） | 上面四个文件 |
| `about.html` | 关于、成本、鸣谢、更新日志 | `site.json` + GitHub API |
| `cell-division.html` | 生物演示（有丝/减数分裂，独立页面） | 无 |
| `mascot.html` | 站长的 Live2D 小人（懒加载 7.4MB，默认不列入导航） | `assets/mascot/` |
| `poster.html` | 宣传长图（截图用，不在导航里） | `site.json` |
| `404.html` | 404 | 无 |

---

## 2. 目录结构

```
data/               ← 内容都在这，改内容不用碰代码
  site.json         站名、邮箱、放假、年级、网址
  notices.json      今日事项、通知、小道消息
  schedule.json     班级课表
  materials.json    资料
  lost.json         失物招领
  changelog.json    更新日志兜底快照（自动生成）

assets/lost/       失物图片

theme.css          设计变量（颜色/圆角/间距/字体）
base.css           公共组件（顶栏、卡片、列表、标签、导航）
board.css          大屏与平板断点
mail-guide.js      发邮件分步引导
page-nav.js        页面切换动画 + 主题记忆

scripts/           校验脚本（数据、样式归属、对比度、日志快照）
.github/workflows/ CI：推上去自动跑三个校验
```

---

## 3. 数据文件总览

| 文件 | 装什么 | 谁在用 |
|---|---|---|
| `site.json` | 站名、投稿邮箱、放假起止、各年级放假、网址 | 首页、关于页、宣传页 |
| `notices.json` | `news` 通知、`essays` 杂谈、`rumors` 小道消息 | 首页、通知页、搜索 |
| `schedule.json` | 天、节次、各班课表 | 课表页、搜索 |
| `materials.json` | 资料条目 | 资料页、搜索 |
| `lost.json` | 失物条目 + 一句同步说明 | 失物页、搜索 |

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
    "start": "2026-11-30T10:45:00+08:00",
    "return": "2026-12-02T12:30:00+08:00",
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
| `holiday.start` | `YYYY-MM-DDTHH:MM:SS+08:00`。**留空 = 首页显示「未得到放假通知」** |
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

**杂谈 `essays`**：首页单独一块，现在留空。

```json
"essays": [
  { "id": "e1", "tag": "杂谈", "title": "晚自习之后的那条路", "note": "随手写的" }
]
```

| 字段 | 规定 |
|---|---|
| `id` | 必填，`e` 开头 |
| `tag` | 选填，默认「杂谈」 |
| `title` | 必填，一句话 |
| `note` | 选填，副标题或署名 |

现在还**没有独立的杂谈页面**，所以首页那几行不可点击。等真写起来再决定要不要建页。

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
| `date` | 决定什么时候消失：**只显示 7 天内**，过期自动隐藏，不用手动删 |
| `imgs` | 数组，可多张；**不点开不加载**。图片放 `assets/lost/`，压到 200KB 内 |
| `contact` | 写可执行的（「送到高二(8)班」），不写手机号 |
| `note` | 进展补充，显示为橙色小字 |

---

## 5. 常见录入任务

### 5.1 加一条通知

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

### 5.2 通知改了时间（必须留痕）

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

### 5.3 作废一条通知

把这一条的 `status` 改成：

```text
"status": "revoked"
```

条目保留、加删除线、沉到列表底部，**不要删**——群里流转的旧截图可能还在。

### 5.4 让通知过期

加一个字段：

```text
"until": "2026-12-02"
```

过了这天自动打「已过期」灰标、降透明度、不进首页。

### 5.5 加高一/高二的单独放假

```json
{ "id": "g2", "name": "高二", "holiday": { "text": "12 月 26–28 日", "start": "2026-12-26" } }
```

### 5.6 改放假倒计时（全校）

改 `site.json` 的 `holiday.start` / `holiday.return`；放假结束、学生返校后，把 `start` 留空即可回到「未得到放假通知」。

### 5.7 加失物（带图）

1. 图片压到 200KB 内、宽度 1000px 足够，放到 `assets/lost/`（命名如 `1201-cup.jpg`）
2. 在 `lost.json` 的 `items` 里加：

```json
{ "kind": "寻找", "title": "黑色保温杯", "place": "图书馆三楼",
  "date": "12-01", "contact": "送到高二(7)班", "status": "进行中",
  "imgs": ["assets/lost/1201-cup.jpg"] }
```

露脸照片一律打码或只截物品。校验脚本会检查 `imgs` 指的图是否真的存在。

### 5.8 加资料

```json
{ "title": "高三化学实验题专项", "subject": "化学", "grade": "高三",
  "type": "讲义", "size": "PDF · 5.2MB", "date": "12-01", "url": "https://…" }
```

### 5.9 加一个班的课表

```json
{ "id": "g2-8", "grade": "高二", "name": "高二(8)班",
  "rows": [
    ["语文", "数学", "英语", "物理", "化学"],
    ["数学", "英语", "物理|生物", "化学", "语文"]
  ] }
```

`rows` 行数不能超过 `periods` 长度，每行必须正好 5 格。

---

### 三个年级共用一套状态机

没消息 → 距离放假 → 假期中 → 已返校（已上课 N 天）。年级之间唯一的差别是数据完整度——缺 `return` 就停在「距离放假」，不会自动升级。

## 5.10 假期信息录入标准

学校的时间安排经常是「先给个大概、之后再改」，所以这个站**不假装自己比实际更确定**。假期相关的录入按下面这套来。

### 三档可信度

| confidence | 什么情况 | 界面怎么表现 |
|---|---|---|
| `official` | 学校正式文件、公众号、校内通知 | 正常倒计时 |
| `verbal` | 班主任、年级组口头说、群里转的 | 标题带「预计」，副标题注明来源 |
| `guess` | 校园墙、同学之间传的、按往年推的 | **不进倒计时**，只留在「小道消息」 |

### 录什么

```json
"holiday": {
  "name": "月休",
  "start": "2026-11-30T10:45:00+08:00",
  "return": "2026-12-02T12:30:00+08:00",
  "confidence": "official",
  "source": "学校通知",
  "updated": "11-30"
}
```

- **没有确切消息就留空** `start`，别拿推算的时间填空
- `verbal` 必须写 `source`（校验脚本会拦）
- `guess` 别填 `start`（填了也不会用于倒计时）

### 四段界面状态

| 阶段 | 显示 |
|---|---|
| 没消息 | 「未得到放假通知」/「目前只有传闻」 |
| 放假前 | 预计距离放假 N 天 |
| 假期中 | 距离返校 N 天（不足一天才显示小时） |
| 返校后 | 已上课 N 天（不用手工维护） |

### 精度规则

- **超过一天只显示天数**，不显示「N 天 H 小时 M 分」——分钟级的精确是假象
- 不足一天才显示小时和分钟
- 所有时间后面默认跟一句「以学校正式通知为准」

### 变更流程

1. 时间一变，改 `holiday` 的 `start` / `return`
2. 同时更新 `holiday.updated`
3. 在 `notices.news` 里对应那条追加 `changes`，别悄悄改
4. 如果新的消息只是口头来的，把 `confidence` 降一档

### 高一 / 高二单独放假

```json
"grades": [
  { "id": "g1", "name": "高一",
    "holiday": { "start": "2026-12-12", "text": "12 月 12–13 日",
                 "confidence": "official", "updated": "11-30" } }
]
```

年级假期同样遵守：没确认就不写、口头要标 `verbal`。

## 5.11 录入工具

本机打开 `tools/entry.html`（可以直接双击，也可以起个静态服务），有五个表单：通知 / 失物 / 资料 / 假期 / 年级假期 / 杂谈。

填完会生成两样东西：

1. 一段**提交指令**——写着「把下面这个对象插入 data/notices.json 的 news 数组最前面」
2. 对应的 JSON

点「复制提交指令」，整段发给 AI 就能直接落库。工具会顺手做几项校验：日期格式、标签词表、手机号、口头通知必须写来源。

> 用 `file://` 打开时自动填 id 会失效（浏览器不允许读本地文件），起个静态服务就正常了。

## 6. 录入规范（硬规则，脚本会查）

- 只录能确认的；说不清的进 `rumors`，不进 `news`
- 日期统一 `MM-DD`；`until` 用 `YYYY-MM-DD`
- 联系方式只留班级或姓名，**不写手机号、身份证号**
- 图片 ≤200KB，露脸打码
- 不收录：成绩排名、对老师的点名评价、任何需要账号密码的内容
- 放假、调课、月考这类**默认只算某一届**，除非通知里明确说全校
- 没录的班级写 `rows: []`，不填假课表

## 7. 整理规范（排版与取舍）

### 更新频率

| 内容 | 多久看一次 |
|---|---|
| 通知 | 当天；超过半天再录就没意义 |
| 今日事项 | 每天早上，过期就删 |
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
- 标题不用感叹号、「紧急」「速看」；真的紧急放 `today`
- 提到老师只写职务/年级组，不写姓名

### 发布前五问

1. 来源写得出来吗？
2. 时间换算成具体日期了吗？
3. 范围（全校/某届）填了吗？
4. 有手机号、身份证号、露脸照片吗？
5. 是在陈述事实，还是在表达情绪？

---

## 8. 自动化与校验

| 机制 | 怎么自动实现 |
|---|---|
| 更新时间 | 卡片显示「更新 12-01」；没写 `updated` 就用 `date` |
| 变更记录 | `changes` 数组 + 自动版本号 |
| 来源等级 | `level` 0 本站 / 1 官方 / 2 老师 / 3 投稿；不写按 `source` 推断 |
| 过期提示 | `until` 过期打灰标、降透明度、排到同组末尾、不进首页 |
| 撤销状态 | `status: revoked` 打「已作废」、加删除线、沉底但不删 |
| 数据校验 | `scripts/validate-data.mjs`：日期格式、标签词表、status/kind 取值、手机号身份证、图片是否存在 |
| 样式归属 | `scripts/check-css.mjs`：页面不许重复定义 `base.css` 里的组件 |
| 对比度 | `scripts/check-contrast.mjs`：三套主题的文字/标签/控件边框对比度 |
| 更新日志 | 关于页优先调 GitHub API，失败退回 `data/changelog.json`（`scripts/snapshot-changelog.mjs` 刷新） |

三个脚本都接进了 CI：`.github/workflows/validate.yml`，每次 push 自动跑。**失败只挂红叉，不阻止部署**——纯静态站拦不住手滑，只能让错误看得见。

---

## 9. 样式与主题（只读说明）

| 文件 | 只放什么 | 不该出现 |
|---|---|---|
| `theme.css` | 颜色、圆角、间距、字体、阴影、动效曲线等变量 | 任何选择器 |
| `base.css` | 顶栏、卡片、列表、标签、按钮、导航、页面过渡 | 某页独有的布局 |
| `board.css` | `≥900px` 的尺寸与布局；`900–1199` 是平板收敛档 | 重新定义组件外观 |
| 页面 `<style>` | 该页真正独有的东西（课表表格、首页卡片、天气条） | 与 base.css 同名的组件选择器 |

`poster.html`、`cell-division.html` 豁免检查：它们自带一整套样式。

改配色前先跑 `node scripts/check-contrast.mjs`，别凭眼睛判断。历史教训：警告标签在浅色下只有 2.81:1，11px 字在教室里基本糊成一片。

深色模式由 `prefers-color-scheme` 自动切，每套主题各带一份深色值。

---

## 9.6 动效规范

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
| 小反馈（按钮、hover） | `ease` | 150–200ms |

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

## 9.7 冬季雪景

首页的季节特效用**分层视差**：背景 SVG、远景雪、内容、近景雪、超近景雪。

- 开关在**关于页 → 换个风格 → 雪景**，存在这台设备的 `localStorage`（`zdyz.fx`）
- 只在首页生效；开着时顶部会多一段留白（`fx-hero`），关掉后高度恢复
- `?fx=1` 临时开启、`?fx=0` 临时关闭；`?fxdebug=1` 显示 fps 与粒子数
- 调试页：`fx-lab.html`（同一套效果，独立、不带首页布局，改坏了不影响首页）

实现要点：

| 点 | 做法 |
|---|---|
| 山脊 | `index.html` 里的生成器按种子随机生成，平滑后用 `V1500H-60Z` 收底 |
| 雪花 | 前后两个 canvas；粒子按 `z` 分 far/mid/near/ultra，视差按屏幕坐标进出场 |
| 模糊 | 启动时把雪花预渲染成三档虚实贴图，运行时不调 `filter` |
| 视差 | 背景层用 `translate3d` 随 `scrollY` 移动；深度系数 0.02–0.24 |
| 性能 | DPR ≤ 2；切后台暂停；减少动态效果时不加载；画布高度只增不减 |

文件：`fx.css`、`fx.js`。

## 10. 强制桌面版

关于页「换个风格」里有个「桌面版」按钮，把 viewport 钉成 1280，浏览器就会按大屏布局渲染再整体缩放。手机上想看双栏或看小人时用得上。

- 状态存在 `localStorage` 的 `zdyz.forceDesktop`，全站生效
- 开启时会跳过 `phone-shell` 兜底，否则会被强制退回窄栏
- 关闭时恢复页面原本的 viewport 设置

## 10. Live2D 小人（mascot.html）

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
OSS_AK=<临时 AK> OSS_SK=<临时 SK> OSS_BUCKET=zdy-zmodel node scripts/upload-mascot.mjs
```

上传脚本会给每个文件加 `Cache-Control: immutable`，同一台设备只下载一次。上传完**立刻删掉临时 AccessKey**。

OSS 侧有两个坑，配置一次就好：

1. Bucket 必须关掉「阻止公共访问」，否则 ACL 是公共读也照样 403
2. 必须配 CORS（`*` + GET/HEAD），否则浏览器跨域拿不到模型

星芒特效没有实现——原版靠游戏自定义 shader 画出，标准运行时装不出来。

## 10. 余额展示（可选）

关于页会显示 DeepSeek 的**余额和消耗**，但**不是前端直接调 API**——那需要把 key 写进页面，谁都能拿走。实际做法：

1. 仓库 Settings → Secrets and variables → Actions → 新建 `DEEPSEEK_API_KEY`
2. `.github/workflows/balance.yml` 每 6 小时跑 `scripts/fetch-balance.mjs`，把结果写进 `data/balance.json`（含历史快照）并提交
3. 关于页读这个 JSON：余额直接取；**消耗**由历史快照的余额差推算（余额只降，涨了就是充值，跳过）

没配 secret 时工作流会跳过、页面不显示这一块，不会报错。

## 10. 部署

**方式一：网页改（推荐，日常录入用这个）**

1. 打开 <https://github.com/hizdyz/hizdyz.github.io>
2. 进 `data/`，点文件右上角铅笔
3. 改完点 `Commit changes`，一分钟内自动生效

**方式二：本地改**

```bash
git clone git@github.com:hizdyz/hizdyz.github.io.git
# 改文件
node scripts/validate-data.mjs
git commit -am "content: …"
git push origin main
```

JSON 少个逗号对应列表就空了。首页做了分文件容错（一个坏了不影响另一个）并给「重试」按钮，但别指望它兜底——提交前跑一遍校验。

---

## 11. 待办

- **大屏跨日重算**：`7 天窗口`和`已过期`只在加载时算一次，希沃屏常开不刷新会沿用前一天判断
- **录入辅助页**：填表生成合规 JSON 片段，等有第二个维护者再做
- **iPad 竖屏（768–899）**：仍是单列 560px，使用概率低，暂缓
- **把信息录入拆到独立仓库**（2026-12-14 定的方案，未开工）
  - 新建内容仓 `hizdyz/zdyz-content`，只放 `data/*.json`、`assets/lost/`、精简版录入手册，**不含任何 HTML/CSS/JS**
  - 给另一个 AI 的 deploy key **只授权到内容仓**；主仓不写
  - 主仓加 `sync-content.yml`：定时（30 分钟 / 1 小时）拉内容仓，复制 `data/`、合并 `site-holiday.json` 到 `site.json` 的 `holiday` 字段，跑 `validate-data` 后提交
  - 同步后主仓 `data/` 变成**被动镜像**，主 AI 不再手改，否则会被覆盖
  - 待定：内容仓命名、定时还是 `repository_dispatch`、失物图片是否一起同步
  - 内容仓的入口说明草稿已写好：`AGENTS-content.md`（拆分时复制成内容仓的 `AGENTS.md`）
  - 现状：目前仍用一把仓库级 deploy key，靠提示词约束

## 11.5 备查：Bing 每日壁纸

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

## 11.6 海报页的「光标重建」动画

`poster.html` 用 [swarm-rebuild](https://github.com/MaximeBoulle/Swarm-Rebuild)（MIT）把页面“重搭”一遍。

- 文件在 `assets/vendor/swarm-rebuild.js`，是 npm 包 `swarm-rebuild@0.2.4` 的 `dist/index.js` 原样拷过来的，**没有改动**
- 链接加 `?swarm=0` 关掉动画（截图用）；系统开了「减少动态效果」会自动跳过
- 速度在 `poster.html` 里调 `speed`，1 是原速

## 12. 已知问题

- GitHub Pages 在国内时快时慢，偶尔打不开，属于线路问题；备用托管（腾讯 EdgeOne Pages）在准备中
- 天气来自 Open-Meteo、更新日志来自 GitHub API，这两个请求会让对方看到访客 IP
- **海报页光标会周期性顿挫**（2026-12-08 确认）：是 swarm-rebuild 库自身的任务调度节奏，与页面滚动无关。改滚动参数无法消除
