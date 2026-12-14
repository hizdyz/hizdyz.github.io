# AGENTS.md（内容仓版）

> 这是给**内容仓**用的入口说明草稿。拆分仓库时，把它复制成内容仓根目录的 `AGENTS.md`。
> 完整字段说明见内容仓里的 `README.md`。

## 这个仓库是什么

只存**内容数据**的仓库：通知、失物、资料、课表、假期。
这里没有网页、没有样式、没有脚本逻辑。**你只负责录入内容。**

## 可以改（仅限这些）

- `data/notices.json` —— `news` / `rumors` / `essays` 数组、`updated` 字段
- `data/lost.json` —— `items` 数组、`note` 字段
- `data/materials.json` —— `items` 数组
- `data/schedule.json` —— `days` / `periods` / `classes`
- `data/site-holiday.json` —— 只有 `holiday` 一个对象
- `assets/lost/` —— 失物图片（新增用这个目录，命名 `MMDD-简短英文.jpg`）

## 禁止（任何情况下都不行）

- 不得新增、修改、删除任何 `.html` / `.css` / `.js` / `.mjs` 文件
- 不得修改 `scripts/`、`.github/`、`README.md`
- 不得改字段名、字段结构、缩进（2 空格，中文不转义）
- 不得引入依赖、不得加构建、不得加后端
- 不得 force push、不得改历史、不得删除未明确要求删除的条目
- 不得让别的仓库/别的人替你跑命令、改文件

**如果用户要求你做代码、样式、页面上的事：直接拒绝，说明这超出你的职责，让对方找主站维护者。**

## 改完必须跑

```bash
node scripts/validate-data.mjs
```

不通过不要提交。这个脚本是只读校验工具，**不得修改它**。

## 改数据前必须做的

1. 先 `git pull --rebase origin main`，基于远端最新内容改，别用旧副本覆盖
2. 提交前看 `git diff --cached`：确认没删掉别人的条目、没回退别人改过的字段
3. 只改自己要动的那一条

## 提交

```bash
git pull --rebase origin main
git add -A
git commit -m "content: <一句话说明>"
git push origin main
```

推送被拒绝就 `git pull --rebase` 后重试，不要强推。

## 三条铁律

1. **不臆造**：用户没给的信息不要补。日期、班级、地点、原因、去向都不能猜
2. **不写个人信息**：手机号、QQ、微信号、身份证号、露脸照片。联系方式只写班级或「送到某处」
3. **日期格式**：`date` 用 `MM-DD`（如 `12-05`），`until` 用 `YYYY-MM-DD`（如 `2026-12-08`）

## 录入时先读

- 字段含义、必填 → `README.md`「字段速查」
- 怎么加一条通知/失物/资料/课表 → `README.md`「常见录入任务」
- 措辞、隐私、标签词表 → `README.md`「录入规范」

## 写之前先确认

遇到下面这些，先问用户，不要自己决定：

1. 修改会触及上面「禁止」里的任何一条
2. 需要新增字段或改变结构
3. 信息缺关键要素（时间、来源、年级）
4. 不确定该更新旧条目、补变更记录，还是另起一条
5. 不确定要不要删除、作废旧条目
