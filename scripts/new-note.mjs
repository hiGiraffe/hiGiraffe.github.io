#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const TYPE_MAP = {
  article: { dir: 'articles', label: '文章阅读' },
  articles: { dir: 'articles', label: '文章阅读' },
  book: { dir: 'books', label: '书籍阅读' },
  books: { dir: 'books', label: '书籍阅读' },
  podcast: { dir: 'podcasts', label: '播客笔记' },
  podcasts: { dir: 'podcasts', label: '播客笔记' },
};

function todayString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function slugify(raw, fallbackPrefix) {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/['"`]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || `${fallbackPrefix}-${Date.now()}`;
}

function escapeYaml(str) {
  return String(str ?? '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function buildContent(kind, meta) {
  const date = todayString();
  if (kind === 'articles') {
    return `---
title: "${escapeYaml(meta.title)}"
date: ${date}
source: "${escapeYaml(meta.source)}"
url: "${escapeYaml(meta.url)}"
takeaway: "写下读完并和 AI 讨论后，你感受最深的一段内容。"
tags:
  - 阅读
draft: false
---

## 我自己的理解与转述

用自己的话把核心观点讲一遍，写清对你当下的启发。

## AI 陪读脉络整理

1. **核心论点一**：……
2. **核心论点二**：……

## 原文摘抄与眉批

> 把触动你的原文放进引用块里。

紧跟在下面写下你的感想、联想或反驳。

## 延伸问题 / 待追问

- 还有哪些值得继续深挖的问题？
`;
  }

  if (kind === 'books') {
    return `---
title: "${escapeYaml(meta.title)}"
author: "${escapeYaml(meta.author || '作者名')}"
date: ${date}
rating: 5
threeSentences:
  - "第一句话：概括全书最核心的底层命题。"
  - "第二句话：概括作者提出的关键机制或方法。"
  - "第三句话：落回对你最有启发的一条行动原则。"
tags:
  - 读书
draft: false
---

## 摘抄与批注

> 原文摘抄放在这里。

紧跟在原文下面写下你的个人心得或生活案例。
`;
  }

  return `---
title: "${escapeYaml(meta.title)}"
show: "${escapeYaml(meta.show || '播客节目名')}"
guest: "${escapeYaml(meta.guest)}"
date: ${date}
url: "${escapeYaml(meta.url)}"
summary: "一句话总结这期播客最值得记住的观点。"
tags:
  - 播客
draft: false
---

## 核心要点整理

1. 要点一
2. 要点二
3. 要点三

## 金句摘录与思考

> [00:00] 嘉宾原话摘录。

你的延伸思考或批注。
`;
}

async function main() {
  const [, , rawType, ...restArgs] = process.argv;
  const argTitle = restArgs.join(' ').trim();

  let typeKey = rawType?.toLowerCase();
  const rl = readline.createInterface({ input, output });

  try {
    if (!typeKey || !TYPE_MAP[typeKey]) {
      console.log('请选择新建笔记类型：article（文章） / book（书籍） / podcast（播客）');
      const answer = (await rl.question('类型 (article/book/podcast): ')).trim().toLowerCase();
      typeKey = answer;
    }

    const config = TYPE_MAP[typeKey];
    if (!config) {
      console.error('无效的类型，请使用: npm run new article | book | podcast');
      process.exitCode = 1;
      return;
    }

    const title = argTitle || (await rl.question(`请输入${config.label}标题: `)).trim();
    if (!title) {
      console.error('标题不能为空。');
      process.exitCode = 1;
      return;
    }

    const meta = { title, source: '', url: '', author: '', show: '', guest: '' };

    if (!argTitle) {
      if (config.dir === 'articles') {
        meta.source = (await rl.question('来源/作者（可直接回车跳过）: ')).trim();
        meta.url = (await rl.question('原文链接（可直接回车跳过）: ')).trim();
      } else if (config.dir === 'books') {
        meta.author = (await rl.question('作者（可直接回车跳过）: ')).trim();
      } else if (config.dir === 'podcasts') {
        meta.show = (await rl.question('播客节目名（可直接回车跳过）: ')).trim();
        meta.guest = (await rl.question('嘉宾（可直接回车跳过）: ')).trim();
        meta.url = (await rl.question('原节目链接（可直接回车跳过）: ')).trim();
      }
    }

    const datePrefix = todayString().slice(0, 7);
    const slug = slugify(title, config.dir.slice(0, -1));
    const filename = config.dir === 'books' ? `${slug}.md` : `${datePrefix}-${slug}.md`;
    const targetDir = path.resolve(process.cwd(), 'content', config.dir);
    const targetPath = path.join(targetDir, filename);

    fs.mkdirSync(targetDir, { recursive: true });

    if (fs.existsSync(targetPath)) {
      console.error(`文件已存在：${path.relative(process.cwd(), targetPath)}`);
      process.exitCode = 1;
      return;
    }

    let content = buildContent(config.dir, meta);
    // 如果用户跳过了 url，移除空的 url 字段避免 zod url 校验报错
    if (!meta.url) {
      content = content.replace(/^url: ""\n/m, '');
    }
    if (!meta.source) {
      content = content.replace(/^source: ""\n/m, '');
    }
    if (!meta.guest) {
      content = content.replace(/^guest: ""\n/m, '');
    }

    fs.writeFileSync(targetPath, content, 'utf8');
    console.log(`\n✅ 已创建${config.label}：${path.relative(process.cwd(), targetPath)}`);
    console.log('现在可以直接用你喜欢的 Markdown 编辑器打开填写内容。');
  } finally {
    rl.close();
  }
}

main();
