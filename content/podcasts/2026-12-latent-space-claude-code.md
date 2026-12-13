---
title: "Claude Code: Anthropic's Agent in Your Terminal"
show: "Latent Space: The AI Engineer Podcast"
guest: "Boris Cherny & Cat Wu"
date: 2026-12-05
url: "https://www.latent.space/"
summary: "Claude Code 核心团队复盘终端编程 Agent 的极简架构哲学：放弃复杂的前置向量索引，信任模型直接用 grep/glob 等原始工具自主探索代码库。"
tags:
  - AI工程
  - Agent
  - Claude Code
draft: false
---

## 我整理的核心要点

1. **做减法的架构哲学**：很多团队一上来就为代码库搭复杂的 RAG 向量检索管道，但 Claude Code 反而选择直接给模型最基础的 `grep`、`glob` 和文件读取工具，结果既更简单又更准确。
2. **面向未来模型设计，而不是面向当下局限设计**：复杂胶水代码很快会被更强的下一代模型淘汰，保持极简核心循环（Loop + Tools）反而能第一时间吃满模型升级红利。
3. **贴近开发者真实工作流**：直接活在终端里，不强迫工程师切换 IDE 或改变原有 Git 习惯，这是极低摩擦采纳的关键。

## 金句摘录与思考

> 不要过度设计复杂的中间抽象，把干净、可靠的基础工具交给模型，让模型自己决定怎么检索和组合信息。

这其实也是做个人知识库和笔记主页的原则：**不要被复杂的数据库、插件和花哨特效绑架**，回归最干净的本地 Markdown 文件，才能坚持记十年。
