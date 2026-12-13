# AGENTS.md — 个人阅读与笔记主页 AI 协作约定

本仓库是一个基于 **Astro + Markdown** 的个人阅读与学习笔记主页。所有内容全部存放在根目录 `content/` 下。

当用户在本仓库中与任何 AI 助手协作时，请遵循以下 4 条工作流约定：

---

## 目录与内容映射

```text
content/
├── articles/      # 文章阅读笔记（每个文件一篇文章）
├── books/         # 书籍阅读笔记（每个文件一本书）
├── podcasts/      # 播客笔记（每个文件一期播客）
├── to-read.md     # 🔖 待读清单（少而精的精选队列）
├── sources/       # 📡 重点关注主页索引（每个关注博客/站点一个 .md）
└── _templates/    # 各类笔记标准模板
```

---

## 常见指令与执行规范

### 1. 用户发来链接/书名/播客，说「加到待读」
- 直接编辑 `content/to-read.md`，追加到对应分组（`## 待读文章` / `## 想读的书` / `## 待听播客`）。
- 若用户只发了 URL，先抓取或确认页面标题与来源，并用一句话写出“为什么值得读”的备注。
- 严格遵循单行标准格式：
  ```markdown
  - [ ] [标题](https://example.com) — 来源/作者 | #标签1 #标签2 | 一句话想读理由
  ```
- 若没有链接（如书籍），格式为：
  ```markdown
  - [ ] 《书名》 — 作者 | #标签1 #标签2 | 一句话想读理由
  ```

### 2. 用户说「陪我读这篇 / 整理成文章、书籍或播客笔记」
- **核心原则**：AI 负责帮用户拆解原文脉络、提炼框架与整理摘抄，但**「感受最深的内容」「自己的理解与转述」「三句话总结」必须先和用户确认，或基于用户口述的真实想法润色**，避免空洞套话。
- 新建文件位置与规范参考 `content/_templates/`：
  - 文章：`content/articles/YYYY-MM-slug.md`
    - Frontmatter：`title`（**保留原文标题，不要翻译或附加中文括号**）、`date`、`source`、`url`、`aiSummary`（AI 极简总结，1~2 句，首页、列表页与详情页顶部卡片共用这一段）、`tags`、`draft: false`
    - 推荐 3 分区正文结构：
      1. **顶部卡片**：由 Frontmatter `aiSummary` 渲染暖纸卡片总结
      2. **紧接其下的可展开脉络**：在 `.md` 末尾写 `## AI 陪读脉络整理`（全文框架表格、关键细节、延伸追问）——方便本地编辑时不碍事，网站构建时会自动将其折叠并置顶到 `AI 总结` 卡片下方，点击即可直接在纸面上完整展开
      3. **正文主体**：上半部分留给用户自由写自己的 Markdown 文字（可写段落或分点，不加刻板标题）；下半部分放用户提供的原文摘抄（`>` 引用），AI 先紧跟写 1~2 句简短解读，方便用户继续在正文中修改打磨
  - 书籍：`content/books/slug.md`
    - Frontmatter：`title`、`author`、`date`、`rating`（1~5）、`threeSentences`（3 条字符串数组）、`tags`、`draft: false`
  - 播客：`content/podcasts/YYYY-MM-slug.md`
    - Frontmatter：`title`、`show`、`guest`、`date`、`url`、`summary`、`tags`、`draft: false`
- 写入正式笔记后，如果该条目原本在 `content/to-read.md` 中，顺手将其从 `- [ ]` 改为 `- [x]`（或移入 `## 已读归档`）。

### 3. 用户说「刷一下关注源 / 看看大佬最近更新了啥」
- 运行 `npm run sync`（脚本读取 `content/sources/*.md`，刷新 `src/data/feed-updates.json`）。
- 向用户用中文简洁汇报近期新增或高价值的几篇文章（过滤明显无意义的公关/公告类杂音），并询问用户想把哪几篇加入 `content/to-read.md`。

### 4. 用户说「把这个博客/主页加入关注」
- 在 `content/sources/<slug>.md` 新建一个文件（参考 `content/_templates/source.md`）：
  - 填好 `name`、`category`、`siteUrl`、`feedUrl`、`feedType`（优先探测真实 RSS/Atom，支持 `rss` / `anthropic-rsc` / `html-links`）、`tagline`、`order`。
  - 正文用简洁中文讲清楚「这个主页是做什么的、适合关注什么」。
- 运行 `npm run sync` 验证是否能正常抓到近期文章列表。

---

## 验证命令

做完结构或数据修改后，运行以下命令确认无报错：
```bash
npm run build
```
