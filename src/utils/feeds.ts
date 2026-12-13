import fs from 'node:fs';
import path from 'node:path';

export interface FeedEntry {
  title: string;
  url: string;
  date: string | null;
  summary: string;
  isNew: boolean;
}

export interface FeedStore {
  syncedAt: string | null;
  statuses: Record<string, { status: string; count: number; error?: string }>;
  bySlug: Record<string, FeedEntry[]>;
}

export function loadFeedStore(): FeedStore {
  const feedPath = path.resolve(process.cwd(), 'src/data/feed-updates.json');
  if (!fs.existsSync(feedPath)) {
    return { syncedAt: null, statuses: {}, bySlug: {} };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(feedPath, 'utf8'));
    return {
      syncedAt: parsed.syncedAt ?? null,
      statuses: parsed.statuses ?? {},
      bySlug: parsed.bySlug ?? {},
    };
  } catch {
    return { syncedAt: null, statuses: {}, bySlug: {} };
  }
}

export function hasRecentFeedUpdates(): boolean {
  const store = loadFeedStore();
  return Object.values(store.bySlug).some((list) => list.some((item) => item.isNew));
}
