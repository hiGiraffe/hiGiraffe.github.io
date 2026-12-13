import fs from 'node:fs';
import path from 'node:path';

export interface ToReadItem {
  done: boolean;
  title: string;
  url?: string;
  source?: string;
  tags: string[];
  note?: string;
  section: string;
}

export interface ToReadSection {
  name: string;
  items: ToReadItem[];
}

export function loadToReadList(): { sections: ToReadSection[]; pendingCount: number; doneCount: number } {
  const filePath = path.resolve(process.cwd(), 'content/to-read.md');
  if (!fs.existsSync(filePath)) {
    return { sections: [], pendingCount: 0, doneCount: 0 };
  }

  const raw = fs.readFileSync(filePath, 'utf8');
  const sections: ToReadSection[] = [];
  let currentSection: ToReadSection | null = null;
  let pendingCount = 0;
  let doneCount = 0;

  for (const rawLine of raw.split('\n')) {
    const line = rawLine.trim();
    if (line.startsWith('## ')) {
      currentSection = { name: line.slice(3).trim(), items: [] };
      sections.push(currentSection);
      continue;
    }

    const itemMatch = line.match(/^- \[([ xX])\]\s+(.+)$/);
    if (!itemMatch) continue;

    if (!currentSection) {
      currentSection = { name: '待读', items: [] };
      sections.push(currentSection);
    }

    const done = itemMatch[1].toLowerCase() === 'x';
    const body = itemMatch[2].trim();

    // Split optional pipe-separated segments: `Title — Source | #tag1 #tag2 | Note`
    const parts = body.split('|').map((p) => p.trim()).filter(Boolean);
    const head = parts[0] ?? body;

    let title = head;
    let url: string | undefined;
    let source: string | undefined;

    const dashIdx = head.indexOf(' — ');
    const titlePart = dashIdx !== -1 ? head.slice(0, dashIdx).trim() : head;
    if (dashIdx !== -1) {
      source = head.slice(dashIdx + 3).trim();
    }

    const linkMatch = titlePart.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      title = linkMatch[1].trim();
      url = linkMatch[2].trim();
    } else {
      title = titlePart;
    }

    const tags: string[] = [];
    const notes: string[] = [];

    for (const part of parts.slice(1)) {
      const tokens = part.split(/\s+/);
      const allTags = tokens.length > 0 && tokens.every((t) => t.startsWith('#'));
      if (allTags) {
        for (const t of tokens) {
          tags.push(t.slice(1));
        }
      } else {
        // Also extract inline #tags if mixed
        const cleaned = part
          .replace(/#([^\s#]+)/g, (_, tag) => {
            tags.push(tag);
            return '';
          })
          .trim();
        if (cleaned) notes.push(cleaned);
      }
    }

    if (done) doneCount += 1;
    else pendingCount += 1;

    currentSection.items.push({
      done,
      title,
      url,
      source,
      tags,
      note: notes.join(' · ') || undefined,
      section: currentSection.name,
    });
  }

  return {
    sections: sections.filter((s) => s.items.length > 0),
    pendingCount,
    doneCount,
  };
}
