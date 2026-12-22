# AGENTS.md — 小马的数字花园

## 项目定位

现代东方极简主义个人网站：像一本持续修订的思想出版物，不是作品集、不是 SaaS 落地页。内容围绕交易/宏观研究、AI 工具、长期主义与自我操作系统。

## 怎么跑

纯静态，零依赖。直接双击任意 HTML 即可（file:// 下 localStorage 与云端同步均可用）。
字体走 Google Fonts CDN，断网时自动回退宋体/雅黑，不影响功能。

线上：https://evanyfm.github.io/digital-garden/
更新流程：改文件 → `git add <本次相关文件>` → `git commit -m "说明"` → `git push` → 约 1 分钟自动部署（GitHub Pages，main 分支根路径）。

**铁律：GitHub 优先**。用户会直接在 GitHub 网页端改代码，远端经常领先本地。
修改前先检查 `git status --short`，保留未提交及未跟踪文件；在干净工作树执行 `git fetch origin` 与 `git pull --rebase origin main`。禁止自动 reset --hard 或清理用户文件。以最新远端为基线，只暂存本次相关修改。
（2026-09-01 教训：一次失败的 rebase 曾损坏本地 .git，靠远端重建恢复——远端即真相。）

## 技术栈与结构

- HTML + 内联 CSS/JS，无构建步骤。共享层：`garden-data.js`（数据）、`base.css`（色彩 tokens/页头导航/太极钮，全站引入）、`base.js`（日夜切换 + 入场动效，`body data-rv` 可扩展观察选择器）、`bgm.js`（背景音乐）
- index/jing/write 另有内联页头样式覆盖 base.css——改全站页头/太极时这三页需手动同步
- 语法守门：`node scripts/syntax-check.js`（推送后 CI 自动跑，见 .github/workflows/check.yml）
- 全文检索：notes.html 检索框；索引 `search-index.json` 由 `node scripts/build-search-index.js` 从 article.html 的 ARTICLES 生成（确定性输出）。**改了 article.html 文章必须重跑索引**，否则 CI 新鲜度检查会挂红；用户文章不入索引（运行时从 user-articles.json 实时并入）；file:// 下自动退化为标题检索+本地草稿全文
- 仓库：`EvanYFM/digital-garden`（公开，站点）、`EvanYFM/digital-garden-data`（私有，此刻/随记数据）
- 设计系统权威文档：`DESIGN.md`；对外说明：`README.md`
- 项目记忆：`.workbuddy/memory/` 按日期追加

## 约定

- **首页 Hero 字体**：`index.html` 的 h1 与 `.statement` 用自托管 `fonts/zhuque-hero.woff2`（朱雀仿宋 v0.212，OFL，pyftsubset 子集，现 27 字形，只含 Hero 实际汉字，无拉丁）；改 Hero 中文文案必须用 `pyftsubset <源ttf> --text-file=… --flavor=woff2` 重打子集，否则缺字会回退 Noto Serif 导致同句混排；许可文本 `fonts/Zhuque-OFL.txt`
- **设计红线**：禁圆角卡片、禁阴影、禁渐变装饰；几何只用圆环/圆点/细线；朱砂色仅作印章式点缀（全站不超过七处）；东方元素隐喻化，不做显性太极与水墨装饰
- **文章路由**：`article.html#u<时间戳>` 锚点优先（静态 `a0`~`a7` 已于 2026-12-10 按小马要求删除），`?id=` 为后备（锚点在 file:// 与静态服务下都可靠）；分节链接为 `?id=u…` + `#sN`，目录点击只改 hash，不丢文章身份
- **文章数据**：全部为用户文章，正文在 `user-articles.json`，经写作台 `write.html` 发布；`article.html` 的 `ARTICLES`/`ORDER` 自 2026-12-10 起为空，**新增文章不要写进这里**
- **数据同步**：本地 localStorage 优先，无 Token 时纯本地不报错；`now.json`（按日期）/ `fragments.json`（按时间戳）
- **私密边界**：此刻页有 6 位密码门（前端锁，可被绕过）；真正的安全由私有仓库 + Token 保证；复盘页「每日此刻」区块仅在有 Token 的设备显示
- **BGM**：全站（含观 jing.html）统一引 `bgm.js`，同一首 `assets/bgm.mp3`、同一播放状态；进站静音、点 ♪ 才播、站内换页接续；不设任何页面专属音乐或独立控件
- **观页语录**：`jing.html` 的 `QUOTES` 现 87 条，70 条带篇章解读链接。左上角「典籍汇总」指向 `classics/index.html`。有对应解读的 `lk` 使用 `?view=interpretation#篇章序号`。增删语录后同步中文计数注释（`scripts/syntax-check.js` 会校验）。新增五套清言与心学内容为已完成选段，书目和阅读页均须注明范围。
- **典籍工具链**：`classics/library-index.js` 由 `scripts/build-classics.mjs` 生成，索引的是 `classics/*.html` 的原文/解读段落；重建需要 `playwright-core`（真实浏览器），**仅本地手动、不进 CI**，缺依赖时脚本会打印安装指令。`scripts/syntax-check.js` 已加入无依赖的等价守门：索引键必须与典籍页一一对应，增删页面后忘了重建会挂红。`scripts/test-classics.mjs` 同为本地手动测试。
- **分享方式（2026-12-15 定）**：文章只提供「导出 PDF」——走 `window.print()`，版式由 `@media print` 承担（纸白/墨色、A4、`beforeprint` 注入页眉标题）。入口两处：桌面 `readctl` 的 `#pdfBtn`（打印机图标）、本人文章篇末操作条 `#pdfArt`（手机端）。不做长截图（需引入依赖且 fixed/边注会失真）、不做单文件 HTML 导出、不生成分享链接。
- 中文内容一律 UTF-8；改完用 `node -e` 或浏览器核对脚本语法

## 当前状态与下一步

v1 已上线（2026-08-24），数据层与私密锁已生效（2026-08-27 / 08-30）。
待办：Token 需用户手动创建并在各设备粘贴一次（`.tmp-data` 等会话残留已于 2026-08-30 清理完毕）。
已具备全文检索与随记升格；后续可选双链。安全与同步回归：`node --test scripts/security-sync.test.js`。
部署检查与权限待办见 `docs/operations.md`。
