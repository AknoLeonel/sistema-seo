export const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 SistemaSEO/0.2";

export const BASE_HEADERS = {
  "User-Agent": USER_AGENT,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
  "Accept-Encoding": "gzip, deflate, br",
};

export async function httpRequest(
  url: string,
  opts: { redirect?: RequestRedirect; timeoutMs?: number; method?: string } = {},
) {
  return fetch(url, {
    method: opts.method ?? "GET",
    redirect: opts.redirect ?? "follow",
    headers: BASE_HEADERS,
    signal: AbortSignal.timeout(opts.timeoutMs ?? 12000),
    cache: "no-store",
  });
}

export async function fetchText(url: string, timeoutMs = 10000): Promise<{ status: number; text: string; finalUrl: string } | null> {
  try {
    const res = await httpRequest(url, { timeoutMs });
    return { status: res.status, text: await res.text(), finalUrl: res.url || url };
  } catch {
    return null;
  }
}

/** Executa fn em paralelo com no máximo `limit` simultâneos */
export async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T, i: number) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return out;
}

export function errorMessage(err: unknown): string {
  const e = err as Error & { cause?: { code?: string } };
  if (e?.name === "TimeoutError" || e?.name === "AbortError") return "tempo esgotado";
  return e?.cause?.code || e?.message || "erro";
}

/** Status que indicam bloqueio/limite do servidor (não dá para afirmar que o link está quebrado) */
export const UNVERIFIABLE_STATUS = new Set([401, 402, 403, 406, 429, 451, 999]);

export function isBrokenLink(l: { status: number; internal: boolean; error?: string }): boolean {
  if (UNVERIFIABLE_STATUS.has(l.status)) return false;
  const dns = l.status === 0 && /ENOTFOUND|EAI_AGAIN|ECONNREFUSED/.test(l.error || "");
  if (l.internal) return l.status === 404 || l.status === 410 || l.status >= 500 || dns;
  return l.status === 404 || l.status === 410 || dns;
}
