#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const SOURCES_DIR = path.resolve(process.cwd(), 'content/sources');
const OUTPUT_PATH = path.resolve(process.cwd(), 'src/data/feed-updates.json');
const MAX_ITEMS_PER_SOURCE = 8;
const RECENT_DAYS = 14;

function decodeHtmlEntities(str = '') {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;|&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseFrontmatter(markdown) {
  const match = markdown.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return {};
  const result = {};
  for (const rawLine of match[1].split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).trim();
    const val = line.slice(colonIdx + 1).trim().replace(/^["']|["']$/g, '');
    result[key] = val;
  }
  return result;
}

function loadSources() {
  if (!fs.existsSync(SOURCES_DIR)) return [];
  const files = fs.readdirSync(SOURCES_DIR).filter((f) => f.endsWith('.md'));
  const sources = files.map((file) => {
    const slug = file.replace(/\.md$/, '');
    const raw = fs.readFileSync(path.join(SOURCES_DIR, file), 'utf8');
    const meta = parseFrontmatter(raw);
    return {
      slug,
      name: meta.name || slug,
      category: meta.category || '关注主页',
      siteUrl: meta.siteUrl || meta.feedUrl,
      feedUrl: meta.feedUrl || meta.siteUrl,
      feedType: meta.feedType || 'rss',
      linkPattern: meta.linkPattern,
      filterCategory: meta.filterCategory,
      filterArticleType: meta.filterArticleType,
      order: Number(meta.order || 99),
    };
  });
  return sources.sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}

function normalizeDate(raw) {
  if (!raw) return null;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10);
}

function extractTag(block, tagName) {
  const re = new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const m = block.match(re);
  return m ? decodeHtmlEntities(m[1]) : '';
}

function parseRssOrAtom(xml) {
  const items = [];
  const isAtom = /<feed[\s>]/i.test(xml) && /<entry[\s>]/i.test(xml);

  if (isAtom) {
    const entries = [...xml.matchAll(/<entry[\s>]([\s\S]*?)<\/entry>/gi)];
    for (const [, block] of entries) {
      let title = extractTag(block, 'title');
      const linkMatch =
        block.match(/<link[^>]+rel=["']alternate["'][^>]+href=["']([^"']+)["']/i) ||
        block.match(/<link[^>]+href=["']([^"']+)["']/i);
      const url = linkMatch ? linkMatch[1].trim() : '';
      const dateRaw = extractTag(block, 'published') || extractTag(block, 'updated');
      const date = normalizeDate(dateRaw);
      const summary = (extractTag(block, 'summary') || extractTag(block, 'content')).slice(0, 140);
      if (title === '-' && summary) title = summary.slice(0, 68);
      if (title && url) {
        items.push({ title, url, date, summary });
      }
      if (items.length >= MAX_ITEMS_PER_SOURCE) break;
    }
  } else {
    const entries = [...xml.matchAll(/<item[\s>]([\s\S]*?)<\/item>/gi)];
    for (const [, block] of entries) {
      const title = extractTag(block, 'title');
      const url = extractTag(block, 'link') || extractTag(block, 'guid');
      const dateRaw = extractTag(block, 'pubDate') || extractTag(block, 'dc:date');
      const date = normalizeDate(dateRaw);
      const summary = extractTag(block, 'description').slice(0, 140);
      if (title && url && url.startsWith('http')) {
        items.push({ title, url, date, summary });
      }
      if (items.length >= MAX_ITEMS_PER_SOURCE) break;
    }
  }
  return items;
}

function parseAnthropicRsc(html, source) {
  const items = [];
  const seen = new Set();
  const re = /\\"_type\\":\\"article\\",\\"title\\":\\"([^\\"]+)\\",\\"slug\\":\{\\"current\\":\\"([^\\"]+)\\"\}(?:,\\"articleType\\":\\"([^\\"]*)\\")?(?:,\\"publishedOn\\":\\"(\d{4}-\d{2}-\d{2})[^\\"]*\\")?(?:,\\"category\\":\\"([^\\"]*)\\")?/g;

  for (const m of html.matchAll(re)) {
    const title = m[1].replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
    const slug = m[2];
    const articleType = m[3] || '';
    const date = m[4] || null;
    const category = m[5] || '';

    if (source.filterCategory && category.toLowerCase() !== source.filterCategory.toLowerCase()) {
      continue;
    }
    if (source.filterArticleType && articleType.toLowerCase() !== source.filterArticleType.toLowerCase()) {
      continue;
    }
    if (seen.has(slug)) continue;
    seen.add(slug);

    const pathPrefix =
      category.toLowerCase() === 'engineering'
        ? '/engineering/'
        : articleType === 'news'
          ? '/news/'
          : '/research/';
    const url = `https://www.anthropic.com${pathPrefix}${slug}`;
    items.push({ title, url, date, summary: '' });
  }

  return items
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    .slice(0, MAX_ITEMS_PER_SOURCE);
}

function parseHtmlLinks(html, source) {
  const pattern = source.linkPattern ? new RegExp(source.linkPattern) : null;
  const items = [];
  const seen = new Set();
  const re = /<a[^>]+href="([^"#?]+)"[^>]*>([\s\S]*?)<\/a>/gi;

  for (const m of html.matchAll(re)) {
    const href = m[1].trim();
    if (pattern && !pattern.test(href)) continue;
    if (seen.has(href)) continue;

    const rawText = decodeHtmlEntities(m[2]);
    if (!rawText || rawText.length < 4) continue;
    seen.add(href);

    let date = null;
    let title = rawText;
    let summary = '';
    const dateMatch = rawText.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
    if (dateMatch) {
      date = dateMatch[1];
      const idx = rawText.indexOf(date);
      title = rawText.slice(0, idx).trim();
      summary = rawText.slice(idx + date.length).trim().slice(0, 140);
    }

    if (!title) title = rawText.slice(0, 100);
    const url = new URL(href, source.siteUrl || source.feedUrl).href;
    items.push({ title, url, date, summary });
    if (items.length >= MAX_ITEMS_PER_SOURCE) break;
  }

  return items;
}

async function fetchSource(source) {
  const res = await fetch(source.feedUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; PersonalReadingRadar/1.0)',
      Accept: 'application/atom+xml, application/rss+xml, application/xml, text/html;q=0.9',
    },
    signal: AbortSignal.timeout(12000),
  });

  if (!res.ok) throw new Error(`HTTP ${res.status}`);

  const text = await res.text();
  if (source.feedType === 'rss') return parseRssOrAtom(text);
  if (source.feedType === 'anthropic-rsc') return parseAnthropicRsc(text, source);
  return parseHtmlLinks(text, source);
}

async function main() {
  const sources = loadSources();

  let previousUrls = new Set();
  if (fs.existsSync(OUTPUT_PATH)) {
    try {
      const prev = JSON.parse(fs.readFileSync(OUTPUT_PATH, 'utf8'));
      const prevBySlug = prev.bySlug || {};
      for (const list of Object.values(prevBySlug)) {
        for (const item of list) previousUrls.add(item.url);
      }
      for (const item of prev.items || []) previousUrls.add(item.url);
    } catch {
      previousUrls = new Set();
    }
  }

  const now = new Date();
  const recentCutoff = new Date(now.getTime() - RECENT_DAYS * 86400 * 1000).toISOString().slice(0, 10);

  const bySlug = {};
  const statuses = {};
  const newlyDiscovered = [];

  await Promise.all(
    sources.map(async (source) => {
      try {
        const fetched = await fetchSource(source);
        const enriched = fetched.map((item) => {
          const isNewDiscovery = previousUrls.size > 0 && !previousUrls.has(item.url);
          const isRecent = Boolean(item.date && item.date >= recentCutoff);
          const entry = {
            title: item.title,
            url: item.url,
            date: item.date,
            summary: item.summary || '',
            isNew: isNewDiscovery || isRecent,
          };
          if (isNewDiscovery) newlyDiscovered.push({ source: source.name, ...entry });
          return entry;
        });

        bySlug[source.slug] = enriched;
        statuses[source.slug] = { status: 'ok', count: enriched.length };
      } catch (err) {
        bySlug[source.slug] = [];
        statuses[source.slug] = { status: 'error', error: err.message, count: 0 };
      }
    }),
  );

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(
    OUTPUT_PATH,
    JSON.stringify(
      {
        syncedAt: now.toISOString(),
        statuses,
        bySlug,
      },
      null,
      2,
    ) + '\n',
    'utf8',
  );

  console.log(`\n📡 关注源同步完成（${now.toLocaleString('zh-CN')}）`);
  for (const s of sources) {
    const st = statuses[s.slug];
    const icon = st.status === 'ok' ? '✓' : '✗';
    console.log(`  ${icon} ${s.name.padEnd(22)} ${st.status === 'ok' ? `${st.count} 条` : `失败: ${st.error}`}`);
  }
  if (newlyDiscovered.length > 0) {
    console.log(`\n🆕 相比上次新增 ${newlyDiscovered.length} 篇更新：`);
    for (const item of newlyDiscovered) {
      console.log(`  - [${item.source}] ${item.title} (${item.url})`);
    }
  }
}

main();
