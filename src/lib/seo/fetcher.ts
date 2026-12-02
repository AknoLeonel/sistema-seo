import * as cheerio from "cheerio";
import type { AnalysisContext, RedirectHop, SitemapInfo } from "./types";

const USER_AGENT =
  "Mozilla/5.0 (compatible; SistemaSEO/0.1; +https://github.com/) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36";
const TIMEOUT_MS = 15000;
const MAX_REDIRECTS = 10;

export class FetchError extends Error {}

/** Aceita "empresa.com.br", "www.empresa.com", "https://empresa.com/pagina" */
export function normalizeUrl(input: string): URL {
  let value = input.trim();
  if (!value) throw new FetchError("Informe um domínio ou URL.");
  if (!/^https?:\/\//i.test(value)) value = `https://${value}`;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new FetchError("URL inválida.");
  }
  if (isPrivateHost(url.hostname)) {
    throw new FetchError("Endereços locais/privados não são permitidos.");
  }
  return url;
}

function isPrivateHost(host: string): boolean {
  const h = host.toLowerCase();
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local")) return true;
  if (/^127\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(h)) return true;
  if (h === "0.0.0.0" || h === "[::1]") return true;
  return false;
}

async function request(url: string, redirect: RequestRedirect = "manual") {
  return fetch(url, {
    redirect,
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
      "Accept-Encoding": "gzip, deflate, br",
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
}

async function fetchText(url: string): Promise<{ status: number; text: string } | null> {
  try {
    const res = await request(url, "follow");
    return { status: res.status, text: await res.text() };
  } catch {
    return null;
  }
}

async function discoverSitemap(origin: string, robotsTxt: string | null): Promise<SitemapInfo> {
  const candidates: string[] = [];
  if (robotsTxt) {
    for (const line of robotsTxt.split(/\r?\n/)) {
      const m = line.match(/^\s*sitemap\s*:\s*(\S+)/i);
      if (m) candidates.push(m[1]);
    }
  }
  candidates.push(`${origin}/sitemap.xml`, `${origin}/sitemap_index.xml`);

  for (const url of [...new Set(candidates)]) {
    const res = await fetchText(url);
    if (res && res.status === 200 && /<(urlset|sitemapindex)/i.test(res.text)) {
      const urlCount = (res.text.match(/<loc>/gi) || []).length;
      return { url, found: true, urlCount };
    }
  }
  return { url: `${origin}/sitemap.xml`, found: false, urlCount: 0 };
}

/** Baixa a página (seguindo redirecionamentos manualmente), robots.txt e sitemap */
export async function collect(input: string): Promise<AnalysisContext> {
  const start = normalizeUrl(input);
  const redirectChain: RedirectHop[] = [];
  let current = start.toString();
  let res: Response | null = null;
  const t0 = performance.now();

  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    try {
      res = await request(current);
    } catch (err) {
      // Se https falhar na primeira tentativa, tenta http
      if (i === 0 && current.startsWith("https://") && !/^https:\/\//i.test(input.trim())) {
        current = current.replace(/^https:/, "http:");
        try {
          res = await request(current);
        } catch {
          throw new FetchError(`Não foi possível acessar o site (${(err as Error).message}).`);
        }
      } else {
        throw new FetchError(`Não foi possível acessar o site (${(err as Error).message}).`);
      }
    }
    const location = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && location) {
      redirectChain.push({ url: current, status: res.status });
      current = new URL(location, current).toString();
      continue;
    }
    break;
  }
  if (!res) throw new FetchError("Sem resposta do servidor.");
  const responseTimeMs = Math.round(performance.now() - t0);

  const html = await res.text();
  const headers: Record<string, string> = {};
  res.headers.forEach((v, k) => (headers[k.toLowerCase()] = v));

  const finalUrl = new URL(current);
  const robots = await fetchText(`${finalUrl.origin}/robots.txt`);
  const robotsTxt =
    robots && robots.status === 200 && !/<html/i.test(robots.text.slice(0, 500)) ? robots.text : null;
  const sitemap = await discoverSitemap(finalUrl.origin, robotsTxt);

  return {
    inputUrl: input,
    finalUrl: finalUrl.toString(),
    url: finalUrl,
    status: res.status,
    headers,
    html,
    $: cheerio.load(html),
    responseTimeMs,
    redirectChain,
    robotsTxt,
    sitemap,
  };
}
