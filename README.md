# 个人阅读与笔记主页

极简亮色纸感风的个人阅读与学习笔记主页，基于 **Astro + Tailwind CSS** 构建，所有笔记、待读清单与关注主页索引全部用本地纯标准 Markdown 管理。

## 目录结构（所有内容都在根目录 `content/` 下）

```text
content/
├── articles/      # 文章阅读（原文链接 + 感受最深 + 自己转述 + AI 陪读整理 + 摘抄眉批）
├── books/         # 书籍阅读（三句话读懂一本书 + 原文摘抄与批注）
├── podcasts/      # 播客笔记（节目/嘉宾/链接 + 核心总结与金句摘录）
├── to-read.md     # 🔖 待读清单（少而精的精选队列）
├── sources/       # 📡 重点关注主页索引（每个博客一个 .md，含定位介绍与抓取配置）
└── _templates/    # 标准 Markdown 模板
```

根目录下的 `AGENTS.md` 写明了 AI 协作规范——无论在哪个本地 AI 工具里打开这个目录，把链接丢给 AI 都能自动按约定维护待读清单、刷新关注源或陪读沉淀笔记。

---

## 日常使用指南

```bash
npm run dev                  # 本地热更新预览（http://localhost:4321）
npm run new article          # 一键新建文章笔记
npm run new book "书名"      # 一键新建书籍笔记
npm run new podcast          # 一键新建播客笔记
npm run sync                 # 刷新 content/sources/ 下所有关注主页的近期更新
npm run build                # 打包静态网页（用于部署到 Vercel / Cloudflare Pages）
```

如需修改左上角站名、你的署名、首页简介或联系方式，直接编辑 `src/site.config.ts`。
