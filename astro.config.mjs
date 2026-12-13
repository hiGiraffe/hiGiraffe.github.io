import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

function extractNodeText(node) {
  if (!node) return '';
  if (node.type === 'text') return node.value || '';
  if (Array.isArray(node.children)) {
    return node.children.map(extractNodeText).join('');
  }
  return '';
}

/**
 * 自动将 Markdown 中的 `## AI 陪读...` 章节折叠为原生 <details class="ai-companion">，
 * 并自动置顶到正文开头（紧接在「AI 总结」卡片下方）：
 * - .md 文件里可以照常把它放在最底部，写自己笔记时不碍事；
 * - 网页渲染时默认收成一行置顶在「AI 总结」下方，想看全文脉络时随手展开。
 */
function rehypeFoldAiCompanion() {
  return (tree) => {
    if (!Array.isArray(tree.children)) return;
    const nextChildren = [];
    const companionNodes = [];
    const children = tree.children;

    for (let i = 0; i < children.length; i++) {
      const node = children[i];
      const isAiHeading =
        node?.type === 'element' &&
        node.tagName === 'h2' &&
        /^AI\s*陪读/.test(extractNodeText(node).trim());

      if (!isAiHeading) {
        nextChildren.push(node);
        continue;
      }

      const headingText = extractNodeText(node).trim();
      const bodyNodes = [];
      let j = i + 1;
      while (j < children.length) {
        const sibling = children[j];
        if (sibling?.type === 'element' && sibling.tagName === 'h2') break;
        bodyNodes.push(sibling);
        j++;
      }

      companionNodes.push({
        type: 'element',
        tagName: 'details',
        properties: { className: ['ai-companion'] },
        children: [
          {
            type: 'element',
            tagName: 'summary',
            properties: {},
            children: [{ type: 'text', value: headingText }],
          },
          {
            type: 'element',
            tagName: 'div',
            properties: { className: ['ai-companion-body'] },
            children: bodyNodes,
          },
        ],
      });

      i = j - 1;
    }

    tree.children = [...companionNodes, ...nextChildren];
  };
}

export default defineConfig({
  site: 'https://higiraffe.github.io',
  vite: {
    plugins: [tailwindcss()],
  },
  markdown: {
    rehypePlugins: [rehypeFoldAiCompanion],
    shikiConfig: {
      theme: 'github-light',
    },
  },
});
