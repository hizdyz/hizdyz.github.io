# AGENTS.md

给 AI 助手的入口说明。完整说明在 [README.md](README.md)，这里只列边界和必须做的事。

## 这个仓库是什么

曾都一中的非官方学生站点，纯静态、无构建、无后端。**后续主要工作是录入内容，不是改代码。**

## 可以改

- `data/*.json` —— 所有内容都在这里
- `assets/lost/` —— 失物图片
- `assets/mascot/` —— Live2D 模型（换模型时目录名和 `site.json` 的 `mascot.model` 要一致）
- `README.md`

## 不要动（除非用户明确要求）

- `*.html` 的结构
- `base.css` / `theme.css` / `board.css`
- `scripts/`、`.github/`
- 不要引入依赖、不要加构建步骤、不要加后端

## 改完必须跑

```bash
node scripts/validate-data.mjs
```

不通过就不要提交。动了 HTML/CSS 再加跑 `node scripts/check-css.mjs`；动了颜色 token 加跑 `node scripts/check-contrast.mjs`。

## 改 data 前必须做的

1. 先 `git pull --rebase origin main`，**基于远端最新内容改**，不要用自己的旧副本覆盖
2. 提交前看一遍 `git diff --cached`：确认没有删掉别人的条目、没有回退别人改过的字段
3. 只改自己要动的那一条，别整份文件重新生成

> 2026-12-15 的教训：一次直接复制本地旧版 `notices.json` 提交，把另一个人录的「高三月考安排」整个覆盖掉了，后来靠 git 历史才恢复。

## 三条铁律

1. 不臆造内容：用户没给的信息不要补，日期、班级、去向都不能猜
2. 不写个人信息：手机号、身份证号、露脸照片；联系方式只写班级或「送到某处」
3. 日期用 `MM-DD`（如 `12-01`），`until` 用 `YYYY-MM-DD`

## 去哪查

- 字段含义、必填规则 → README「4. 字段速查」
- 具体怎么加一条通知/失物/课表 → README「5. 常见录入任务」
- 标签词表、隐私、措辞 → README「6. 录入规范」「7. 整理规范」
- 样式为什么不能动 → `docs/STYLE.md`
- 部署、自动化、待办 → `docs/OPS.md`
