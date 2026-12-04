import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 SistemaSEO/0.2";

export const BASE_HEADERS = {
  "User-Agent": USER_AGENT,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
  "Accept-Encoding": "gzip, deflate, br",
};

// ---------- Proteção SSRF: só acessa hosts públicos ----------

export class BlockedHostError extends Error {}

const dnsCache = new Map<string, Promise<boolean>>();

function isPrivateIp(ip: string): boolean {
  if (isIP(ip) === 4) {
    const [a, b] = ip.split(".").map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
  }
  const v = ip.toLowerCase();
  if (v.startsWith("::ffff:")) return isPrivateIp(v.slice(7));
  return v === "::" || v === "::1" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80");
}

/** Resolve o DNS do host e recusa endereços locais/privados (inclusive via redirecionamento) */
export async function isPublicHost(host: string): Promise<boolean> {
  const h = host.replace(/^\[|\]$/g, "").toLowerCase();
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal")) return false;
  if (isIP(h)) return !isPrivateIp(h);
  let p = dnsCache.get(h);
  if (!p) {
    p = lookup(h, { all: true })
      .then((addrs) => addrs.length > 0 && addrs.every((a) => !isPrivateIp(a.address)))
      .catch(() => true); // DNS falhou: deixa o fetch reportar o erro normalmente
    dnsCache.set(h, p);
  }
  return p;
}

async function assertPublic(url: string) {
  const u = new URL(url);
  if (!/^https?:$/.test(u.protocol) || !(await isPublicHost(u.hostname))) {
    throw new BlockedHostError(`Endereço bloqueado por segurança: ${u.hostname}`);
  }
}

/**
 * fetch com proteção SSRF. Redirecionamentos são seguidos manualmente (cada destino é validado).
 * `res.url` passa a conter a URL final.
 */
export async function httpRequest(
  url: string,
  opts: { redirect?: RequestRedirect; timeoutMs?: number; method?: string; userAgent?: string } = {},
): Promise<Response> {
  const signal = AbortSignal.timeout(opts.timeoutMs ?? 12000);
  let current = url;
  for (let hop = 0; hop <= 8; hop++) {
    await assertPublic(current);
    const headers = opts.userAgent ? { ...BASE_HEADERS, "User-Agent": opts.userAgent } : BASE_HEADERS;
    const res = await fetch(current, { method: opts.method ?? "GET", redirect: "manual", headers, signal, cache: "no-store" });
    const location = res.headers.get("location");
    if (opts.redirect !== "manual" && res.status >= 300 && res.status < 400 && location) {
      res.body?.cancel().catch(() => {});
      current = new URL(location, current).toString();
      continue;
    }
    Object.defineProperty(res, "url", { value: current });
    return res;
  }
  throw new Error("redirecionamentos demais");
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
