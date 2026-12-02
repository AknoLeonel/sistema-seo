import type { Report } from "./seo/types";

export interface HistoryEntry {
  host: string;
  url: string;
  date: string;
  score: number;
  summary: Report["summary"];
  categories: { id: string; title: string; score: number }[];
}

const KEY = "sistema-seo:history";

export function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function loadHistory(): HistoryEntry[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveToHistory(r: Report) {
  try {
    const list = loadHistory();
    list.unshift({
      host: hostOf(r.finalUrl),
      url: r.finalUrl,
      date: r.analyzedAt,
      score: r.score,
      summary: r.summary,
      categories: r.categories.map((c) => ({ id: c.id, title: c.title, score: c.score })),
    });
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 300)));
  } catch {}
}

export function clearHistory(host?: string) {
  try {
    const list = host ? loadHistory().filter((h) => h.host !== host) : [];
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {}
}
