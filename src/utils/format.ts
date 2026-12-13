export function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}.${month}.${day}`;
}

export function extractDomain(url?: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

export function sortByDateDesc<T extends { data: { date: Date; draft?: boolean } }>(items: T[]): T[] {
  return items
    .filter((item) => !item.data.draft)
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export function collectTags<T extends { data: { tags: string[] } }>(items: T[]): string[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    for (const tag of item.data.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN'))
    .map(([tag]) => tag);
}

export function resolveArticleSummaries(data: {
  aiSummary?: string;
  myTake?: string;
  takeaway?: string;
}) {
  const aiSummary = data.aiSummary?.trim() || '';
  const myTake = data.myTake?.trim() || data.takeaway?.trim() || '';
  const preview = myTake || aiSummary;
  const previewKind: 'mine' | 'ai' | null = myTake ? 'mine' : aiSummary ? 'ai' : null;
  return { aiSummary, myTake, preview, previewKind };
}
