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
 * 自动将 Markdown 末尾的 `## AI 陪读...` 章节折叠为原生 <details class="ai-companion">，
 * 保持 .md 文件 100% 纯净，同时避免文章详情页显得臃肿。
 */
function rehypeFoldAiCompanion() {
  return (tree) => {
    if (!Array.isArray(tree.children)) return;
    const nextChildren = [];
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

      nextChildren.push({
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

    tree.children = nextChildren;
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
