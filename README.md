# 小马的数字花园

线上：[evanyfm.github.io/digital-garden](https://evanyfm.github.io/digital-garden/)

[![数字花园 · 观看演示](assets/demo/cover.webp)](assets/demo/demo.mp4)

[▶ 观看演示 · 00:30 · MP4](assets/demo/demo.mp4)　检索「古典音乐」，打开文章，再切到夜间模式浏览研究与典籍。

现代东方极简主义个人网站——克制、留白、长期主义。

像一本持续修订的个人思想出版物：思考 / 研究 / 项目 / 复盘 / 关于 / 观。

## 页面结构

| 页面 | 内容 |
|---|---|
| `index.html` | 首页：封面 + 精选思考 + 关注方向 |
| `notes.html` | 思考：文章索引（无序号 · 时间流 · 排序切换 · 每 10 篇分页；含用户文章）+ 随记（稳定锚点 `#f时间戳`；被移植后显示「已长成」回链，登记于 `FRAG_GROWN`） |
| `write.html` | 写作台（私密工具页）：Markdown 编辑 + 预览 + 修订计数；草稿存本机并同步私库 `articles.json`，「发布」把已发布文章提交到公开仓库 `user-articles.json`（Pages 约 1 分钟全站可见） |
| `md.js` | 迷你 Markdown 渲染器（先转义再加工，零依赖）：标题/引用/列表/代码块/粗斜体/链接/分隔线 |
| `article.html` | 文章详情（用户文章 `#u<时间戳>`；用户文章走 Markdown 分支，H2 自动生成左侧目录；文章数据加 `seeds` 字段可在篇末渲染「种子」区块，链回孕育它的随记） |
| `research.html` | 研究：四条准则 + AI / 投资 / 交易哲学 / 个人认知体系（七层剖面 + 学科 × 层点阵） |
| `projects.html` | 项目：观澜（六变量宏观研究）/ 投研全景（期货 + A股轮动 + 美股美债） |
| `review.html` | 复盘：循环示意 + 决策与交易（链接至期货工作站）+ 每日此刻索引（私密区块，仅本人设备可见）+ 复盘记录（无序号 · 时间流 · 排序 · 分页） |
| `about.html` | 关于：一份持续修订的个人操作系统 |
| `jing.html` | 观：体验区，静止时字才会来，有链接的语录打开对应篇章解读 |
| `classics/index.html` | 典籍汇总：按类浏览17部中国典籍和2部西方经典专题选读（詹姆斯《心理学原理》第四章节选、亚里士多德《尼各马可伦理学》第七卷第三章节选），支持原文、注解、解读检索，问题对读、续读和收藏批注。《传习录》含三卷342条及4篇序跋，另保留首条夹注。《菜根谭》《围炉夜话》《幽梦影》均提供全文解读和夹注选读入口 |
| `now.html` | 此刻：每日记录（状态三联 + 今日唯一重点 + 生活/投资/思考随感，旧版问题字段仅历史数据可见），跨设备同步 + 密码锁（私密页） |
| `garden-data.js` | 共享数据层：本地优先 + 私有仓库同步（pull/sync/合并，409 重试） |

项目规则与交接入口见 `AGENTS.md`，设计系统见 `DESIGN.md`。

### 文章生长管线（2026-09 打通）

随记（notes.html 种下）→ 写作台（write.html 写成文章，修订留痕）→ 发布（公开仓库 `user-articles.json`，全站可见）→ 常青。用户文章 id 形如 `u<毫秒时间戳>`，草稿私有（仅私库与本机），发布内容才进公开仓库。文章页对本人设备显示「编辑/删除/写作台」操作条；删除采用墓碑（tombstone `{deleted:true}`）随合并传播，渲染层一律跳过；删除已发布文章会同步推新 user-articles.json 撤下公开版。

## 日常更新

```
改文件 → git add <本次相关文件> → git commit -m "说明" → git push
```

推送后约一分钟，GitHub Pages 自动更新线上版本。

## 数据同步（跨设备记录）

「此刻」与「随记」支持跨设备同步，架构：**本地优先 + GitHub 私有仓库**。

- 数据仓库：`digital-garden-data`（私有），含 `now.json`（每日此刻）与 `fragments.json`（随记）
- `garden-data.js` 为共享数据层：拉取/推送/合并（409 冲突自动重试）
- Token 为 GitHub fine-grained PAT，只授权 digital-garden-data 与 digital-garden 两个仓库的 Contents 读写；仅存在各设备浏览器 localStorage，不进入网站代码
- 无 Token 时一切退化为纯本地，不报错

### 开启同步（每台设备一次）

1. GitHub → Settings → Developer settings → Fine-grained tokens → Generate
2. Repository access：`digital-garden-data` 与 `digital-garden`；Permissions：Contents → Read and write
3. 打开线上「此刻」页 → 底部「同步 · SYNC」→ 粘贴 Token → 保存

## 私密锁（分享给朋友时）

- 「此刻」页受 6 位密码保护；未解锁时整页为锁屏，看不到任何界面
- 复盘页「每日此刻」区块默认隐藏，仅在已设置同步 Token 的设备上出现
- 记录本体在私有仓库，无 Token 匿名访问返回 404

安全边界说清楚：前端密码锁**可被懂技术者绕过**（查看源码），但绕过后只能看到一个空表单——真正的数据安全由私有仓库 + Token 保证，密码只是门面，不要把它用在其他重要场合。

## 本地版与线上版

- 本地版与线上版完全同源；本地直接双击 HTML 也可用（file:// 下同步同样有效）
- 私密记录永远只存在于私有数据仓库，公网不可见

## 设计原则速记

- 70% 东方留白 / 虚实 / 呼吸 + 30% 现代主义网格秩序
- 禁圆角卡片、禁阴影；几何只用圆环、圆点、细线
- 太极元素只存在于一枚 24px 日夜切换按钮的微交互里
- 朱砂色作印章式点缀，全站不超过七处

## 发布与恢复约定

“重发已发布内容”只恢复既有发布快照，不发布草稿或新的草稿修订。删除采用墓碑，远端文章按ID合并。此刻记录按版本合并，冲突副本显示在页面并随JSON备份导出。

运行与权限配置见 [operations](docs/operations.md)。同一 github.io 域名下的项目共享浏览器存储安全边界；前端密码锁不提供加密。

## 典籍阅读

从 `classics/index.html` 进入。选取同一段内的文字再点「收藏 / 批注」，或轻点段落后收藏整段。阅读记录和批注保存在当前浏览器的本站存储中，不上传、不同步。清除站点数据会同时清除记录。请通过 HTTP 服务访问，直接双击本地文件时浏览器可能隔离各页存储。

读本与索引共用 `classics/passages.js`。更改典籍正文、标注或结构后，在站点根目录用 Node、Playwright Core 和 Chrome 运行以下命令。设置 `CHROME_PATH` 为 Chrome 可执行文件路径。若 Playwright Core 安装在仓库外，可在脚本名后传入其 index.mjs 文件 URL。

```sh
node scripts/build-classics.mjs
node scripts/build-classics.mjs --check
node scripts/test-classics.mjs
node scripts/syntax-check.js
```

索引只含公开读本，首次检索或对读时加载。定位使用章节或条目锚点与段落序号，修改段落顺序后应复核旧链接和收藏。问题选句在 `classics/library.js` 的 subjects 中维护。
