# 交接说明（2026-12-19）

新对话先读这份，再看 [README](../README.md) / [STYLE](STYLE.md) / [OPS](OPS.md)。

## 现状

- 线上：<https://hizdyz.github.io/>（`main` 分支根目录，纯静态无构建）
- 最近提交：`7fa7cae`（雪量滑块 iOS 风）；工作区干净
- 已上线内容：首页（倒计时/天气/通知/杂谈）、课表（按班级）、资料、失物、搜索、关于、404
- 特色页：
  - `scores.html` 成绩查询：查分 / 按班级 / 按组合 / 各科人数分布折线（一分一段）
  - `exam-math-2026-12.html` 高三 12 月月考数学试题（4 页图片，不挂雪景）
  - `tables.html` 表格下载（入口已从资料页撤掉，只有直链）
- 主题：默认 / 纸感 / 雪景（关于页三选一）；雪景全站生效（除海报/演示/月相/诗歌/试卷/fx-lab 等特殊页），卡片毛玻璃；系统深浅色跟随
- 首页全屏公告：`data/notice.json` 控制，当前开着一条「12 月月考成绩可以查了」，`until 2026-12-25`；同 id 只弹一次

## 数据与 OSS

- 普通内容：`data/*.json`，改动前先 `git pull --rebase origin main`
- **成绩数据不在仓库**：`data/scores.json` 已 gitignore，线上从
  `https://zdy-zmodel.oss-cn-hangzhou.aliyuncs.com/scores/scores.json` 拉取；页面先 OSS，本地兜底 `data/scores.json`
- 更新成绩（3 步）：
  1. `python3 scripts/import-scores.py 成绩表.xlsx "2027 届高三 X 月月考" 2027-0X-XX`
  2. `node scripts/validate-data.mjs`
  3. `node scripts/upload-scores.mjs`（自动读本机 `/root/projects/.deploy/oss.env`）
- Bucket `zdy-zmodel`（杭州），公共读 + CORS `*` / GET·HEAD 已配好
- **AK/SK 存在本机 `/root/projects/.deploy/oss.env`**（600 权限，不进仓库、不在预览目录里）；上传脚本 `scripts/oss-env.mjs` 自动加载，换 AK 只改这个文件；临时可用 `OSS_AK=… OSS_SK=…` 覆盖
- 这个 AK 曾在旧对话里出现过，想更稳妥可以到阿里云轮换后只改 `oss.env`

## 本地预览 / 发布

- 静态起服务即可（例如 `python3 -m http.server 8000`）；成绩页直连 OSS，没有本地 JSON 也能看
- 推送：仓库有持久稀疏克隆 `/root/projects/.push`，用 `/root/projects/.deploy/ssh_cmd.sh` 的部署 key；推送前先 `git pull --rebase`，新增目录要 `git add --sparse`
- 线上生效约 30–60 秒；CSS/JS 版本号在 `?v=` 里，改了要一起 bump
- 校验：`node scripts/validate-data.mjs`、`node scripts/check-css.mjs`；动了颜色 token 跑 `check-contrast.mjs`
- APK：`android/` WebView 壳 + `.github/workflows/apk.yml`，Actions 里手动跑「构建 APK」下载 artifact；内容实时跟随线上网页

## 已知 / 待办

- 首页全屏公告 `notice.json` 到期或不想弹时改 `enabled:false` / 换 `id`
- `data/scores.json` 旧副本仍在 git 历史里（数据不保密，暂未处理）
- 大屏 ≥1600 与笔记本共用一套字号；平板档 900–1199 与桌面档可合并（暂未做）
- 手机 WebView 毛玻璃性能已通过去阴影/去每秒重绘/减 blur 解决；如再卡优先查卡片阴影与定时器
- 几张对照截图在 `_shots/`（不进仓库）

## 沟通约定

- 回复用中文、简短、直接给结论；不确定/理解错时先问一句再改
- 不臆造内容（日期、安排、姓名不能编）；不写手机号/身份证号
