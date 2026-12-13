import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const articles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './content/articles' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    url: z.string().url().optional(),
    source: z.string().optional(),
    aiSummary: z.string().optional(),
    myTake: z.string().optional(),
    takeaway: z.string().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

const books = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './content/books' }),
  schema: z.object({
    title: z.string(),
    author: z.string(),
    date: z.coerce.date(),
    threeSentences: z.array(z.string()).min(1),
    rating: z.number().min(1).max(5).optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

const podcasts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './content/podcasts' }),
  schema: z.object({
    title: z.string(),
    show: z.string(),
    guest: z.string().optional(),
    date: z.coerce.date(),
    url: z.string().url().optional(),
    summary: z.string(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

const sources = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './content/sources' }),
  schema: z.object({
    name: z.string(),
    category: z.string().default('关注主页'),
    siteUrl: z.string().url(),
    feedUrl: z.string().url(),
    feedType: z.enum(['rss', 'anthropic-rsc', 'html-links']).default('rss'),
    tagline: z.string(),
    linkPattern: z.string().optional(),
    filterCategory: z.string().optional(),
    filterArticleType: z.string().optional(),
    order: z.number().default(99),
  }),
});

export const collections = { articles, books, podcasts, sources };
