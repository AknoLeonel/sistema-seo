import * as cheerio from "cheerio";
import type { CheerioAPI } from "cheerio";
import tls from "node:tls";
import { BlockedHostError, errorMessage, fetchText, httpRequest, mapLimit } from "./http";
import { normalizeHost, visibleText, wordCount } from "./text";
import type {
  AiBotFetch,
  AnalysisContext,
  AnalysisMode,
  FeedInfo,
  LinkInfo,
  LinkStatus,
  NotFoundProbe,
  PageData,
  RedirectHop,
  SitemapInfo,
  SitemapUrl,
  TlsInfo,
  VariantCheck,
} from "./types";

const MAX_REDIRECTS = 10;
const MAX_CRAWL_PAGES = 15;
const MAX_LINK_CHECKS = 60;
const ASSET_RE = /\.(pdf|jpe?g|png|gif|webp|avif|svg|zip|rar|mp4|mp3|docx?|xlsx?|pptx?|css|js|ico|xml|txt)(\?|$)/i;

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
  if (!url.hostname.includes(".") || isPrivateHost(url.hostname)) {
    throw new FetchError("Endereços locais/privados não são permitidos.");
  }
  return url;
}

function isPrivateHost(host: string): boolean {
  const h = host.toLowerCase();
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".local") || h.endsWith(".internal")) return true;
  if (/^(127|10|0)\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(h)) return true;
  if (h.startsWith("[")) return true;
  return false;
}

// ---------- Parsing de páginas ----------

export function extractLinks($: CheerioAPI, pageUrl: string, siteHost: string): LinkInfo[] {
  const out: LinkInfo[] = [];
  $("a[href]").each((_, el) => {
    const raw = ($(el).attr("href") || "").trim();
    if (!raw || raw.startsWith("#") || /^(mailto|tel|javascript|whatsapp|sms|data):/i.test(raw)) return;
    let abs: URL;
    try {
      abs = new URL(raw, pageUrl);
    } catch {
      return;
    }
    if (!/^https?:$/.test(abs.protocol)) return;
    abs.hash = "";
    const anchor = ($(el).text() || $(el).attr("aria-label") || $(el).attr("title") || $(el).find("img").attr("alt") || "")
      .replace(/\s+/g, " ")
      .trim();
    out.push({
      href: abs.toString(),
      anchor,
      rel: ($(el).attr("rel") || "").toLowerCase(),
      internal: normalizeHost(abs.hostname) === normalizeHost(siteHost),
    });
  });
  return out;
}

export function parsePage(url: string, status: number, responseTimeMs: number, $: CheerioAPI, siteHost: string): PageData {
  const robots = ($('meta[name="robots"]').attr("content") || "").toLowerCase();
  const hasBreadcrumb =
    /BreadcrumbList/.test($('script[type="application/ld+json"]').text()) ||
    $('[itemtype*="BreadcrumbList"], nav[aria-label*="readcrumb" i], [class*="breadcrumb" i], [id*="breadcrumb" i]').length > 0;
  const hasPagination =
    $('link[rel="next"], link[rel="prev"], [class*="pagination" i], a[href*="/page/2"], a[href*="?page=2"], a[href*="&page=2"]').length > 0;
  return {
    url,
    status,
    responseTimeMs,
    title: $("head title").first().text().trim() || null,
    description: $('meta[name="description"]').attr("content")?.trim() || null,
    h1: $("h1")
      .map((_, el) => $(el).text().replace(/\s+/g, " ").trim())
      .get()
      .filter(Boolean),
    canonical: $('link[rel="canonical"]').attr("href") || null,
    noindex: robots.includes("noindex"),
    wordCount: wordCount(visibleText($)),
    lang: $("html").attr("lang") || null,
    hasBreadcrumb,
    hasPagination,
    imagesWithoutAlt: $("img").filter((_, el) => $(el).attr("alt") === undefined).length,
    links: extractLinks($, url, siteHost),
  };
}

// ---------- Coletas auxiliares ----------

function parseSitemapXml(xml: string): SitemapUrl[] {
  const out: SitemapUrl[] = [];
  const blocks = xml.match(/<(url|sitemap)>[\s\S]*?<\/\1>/gi) || [];
  for (const b of blocks) {
    const loc = b.match(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]]+?)\s*(?:\]\]>)?\s*<\/loc>/i)?.[1];
    if (!loc) continue;
    const lastmod = b.match(/<lastmod>\s*([^<]+?)\s*<\/lastmod>/i)?.[1];
    out.push({ loc: loc.replace(/&amp;/g, "&"), lastmod });
  }
  return out;
}

async function discoverSitemap(origin: string, robotsTxt: string | null, deadline = Infinity): Promise<SitemapInfo> {
  const candidates: string[] = [];
  if (robotsTxt) {
    for (const line of robotsTxt.split(/\r?\n/)) {
      const m = line.match(/^\s*sitemap\s*:\s*(\S+)/i);
      if (m) candidates.push(m[1]);
    }
  }
  candidates.push(`${origin}/sitemap.xml`, `${origin}/sitemap_index.xml`, `${origin}/wp-sitemap.xml`);

  for (const url of [...new Set(candidates)].slice(0, 5)) {
    if (Date.now() > deadline) break;
    const res = await fetchText(url, 8000);
    if (!res || res.status !== 200 || !/<(urlset|sitemapindex)/i.test(res.text)) continue;

    if (/<sitemapindex/i.test(res.text)) {
      const children = parseSitemapXml(res.text);
      const subs = await mapLimit(children.slice(0, 4), 4, (c) => fetchText(c.loc, 8000));
      const urls = subs.flatMap((s) => (s && s.status === 200 ? parseSitemapXml(s.text) : []));
      // estimativa: média das sub-sitemaps lidas × total de sub-sitemaps
      const read = subs.filter(Boolean).length || 1;
      const estimated = children.length > 4 ? Math.round((urls.length / read) * children.length) : urls.length;
      return { url, found: true, urlCount: estimated, urls: urls.slice(0, 1000) };
    }
    const urls = parseSitemapXml(res.text);
    return { url, found: true, urlCount: urls.length, urls: urls.slice(0, 1000) };
  }
  return { url: `${origin}/sitemap.xml`, found: false, urlCount: 0, urls: [] };
}

async function checkVariants(host: string, path: string): Promise<VariantCheck[]> {
  const base = normalizeHost(host);
  const tests = [`http://${base}${path}`, `http://www.${base}${path}`, `https://${base}${path}`, `https://www.${base}${path}`];
  return Promise.all(
    tests.map(async (tested) => {
      try {
        const res = await httpRequest(tested, { timeoutMs: 8000 });
        res.body?.cancel().catch(() => {});
        return { tested, finalUrl: res.url || tested, status: res.status };
      } catch (err) {
        return { tested, finalUrl: null, status: 0, error: errorMessage(err) };
      }
    }),
  );
}

async function probeNotFound(origin: string): Promise<NotFoundProbe | null> {
  const url = `${origin}/pagina-que-nao-existe-${Math.random().toString(36).slice(2, 10)}`;
  try {
    const res = await httpRequest(url, { timeoutMs: 8000 });
    const html = await res.text();
    const $ = cheerio.load(html);
    return {
      url,
      status: res.status,
      finalUrl: res.url || url,
      title: $("title").first().text().trim() || null,
      wordCount: wordCount(visibleText($)),
      linkCount: $("a[href]").length,
    };
  } catch {
    return null;
  }
}

function getTls(host: string): Promise<TlsInfo | null> {
  return new Promise((resolve) => {
    try {
      const socket = tls.connect({ host, port: 443, servername: host, timeout: 6000, rejectUnauthorized: false }, () => {
        const cert = socket.getPeerCertificate();
        socket.end();
        if (!cert || !cert.valid_to) return resolve(null);
        const validTo = new Date(cert.valid_to);
        const issuer = (cert.issuer?.O as string) || (cert.issuer?.CN as string) || "desconhecido";
        resolve({ validTo: validTo.toISOString(), daysLeft: Math.floor((validTo.getTime() - Date.now()) / 86400000), issuer });
      });
      socket.on("error", () => resolve(null));
      socket.on("timeout", () => {
        socket.destroy();
        resolve(null);
      });
    } catch {
      resolve(null);
    }
  });
}

async function readFeed($: CheerioAPI, base: string): Promise<FeedInfo | null> {
  const href = $('link[type="application/rss+xml"], link[type="application/atom+xml"]').first().attr("href");
  if (!href) return null;
  let url: string;
  try {
    url = new URL(href, base).toString();
  } catch {
    return null;
  }
  const res = await fetchText(url, 8000);
  if (!res || res.status !== 200) return { url, itemCount: 0, lastDate: null };
  const items = res.text.match(/<(item|entry)[\s>]/gi) || [];
  const dates = [...res.text.matchAll(/<(pubDate|updated|published)>([^<]+)</gi)]
    .map((m) => new Date(m[2]))
    .filter((d) => !isNaN(d.getTime()))
    .sort((a, b) => b.getTime() - a.getTime());
  return { url, itemCount: items.length, lastDate: dates[0]?.toISOString() ?? null };
}

async function checkLinks(pages: PageData[], crawled: Set<string>, deadline: number): Promise<LinkStatus[]> {
  const seen = new Map<string, { internal: boolean; foundOn: string }>();
  for (const p of pages) {
    for (const l of p.links) {
      if (seen.has(l.href) || crawled.has(l.href)) continue;
      seen.set(l.href, { internal: l.internal, foundOn: p.url });
    }
  }
  // prioriza links internos
  const list = [...seen.entries()].sort((a, b) => Number(b[1].internal) - Number(a[1].internal)).slice(0, MAX_LINK_CHECKS);
  const results = await mapLimit(list, 6, async ([url, info]): Promise<LinkStatus | null> => {
    if (Date.now() > deadline) return null; // sem tempo: não verifica o resto
    try {
      let res = await httpRequest(url, { method: "HEAD", timeoutMs: 7000 });
      if (res.status === 405 || res.status === 403 || res.status === 501) {
        res = await httpRequest(url, { timeoutMs: 7000 });
        res.body?.cancel().catch(() => {});
      }
      return { url, status: res.status, ...info };
    } catch (err) {
      return { url, status: 0, error: errorMessage(err), ...info };
    }
  });
  return results.filter((r): r is LinkStatus => r !== null);
}

/** User-agents oficiais dos robôs de IA */
const AI_BOT_UAS: [string, string][] = [
  ["GPTBot", "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)"],
  ["OAI-SearchBot", "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot)"],
  ["ClaudeBot", "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)"],
  ["PerplexityBot", "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)"],
];

async function testAiBots(url: string): Promise<AiBotFetch[]> {
  return Promise.all(
    AI_BOT_UAS.map(async ([bot, ua]) => {
      try {
        const res = await httpRequest(url, { timeoutMs: 10000, userAgent: ua });
        const html = await res.text();
        return { bot, status: res.status, wordCount: wordCount(visibleText(cheerio.load(html))) };
      } catch (err) {
        return { bot, status: 0, wordCount: 0, error: errorMessage(err) };
      }
    }),
  );
}

// ---------- Coleta principal ----------

export async function collect(input: string, mode: AnalysisMode = "full"): Promise<AnalysisContext> {
  const start = normalizeUrl(input);
  // Orçamento total: a Vercel encerra a função em 60s, então paramos de coletar antes disso
  const deadline = Date.now() + (mode === "lite" ? 25000 : 42000);
  let httpsError: string | null = null;
  const redirectChain: RedirectHop[] = [];
  let current = start.toString();
  let res: Response | null = null;
  const t0 = performance.now();

  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    try {
      res = await httpRequest(current, { redirect: "manual", timeoutMs: 15000 });
    } catch (err) {
      if (err instanceof BlockedHostError) throw new FetchError(err.message);
      if (i === 0 && current.startsWith("https://") && !/^https:\/\//i.test(input.trim())) {
        httpsError = errorMessage(err);
        current = current.replace(/^https:/, "http:");
        try {
          res = await httpRequest(current, { redirect: "manual", timeoutMs: 15000 });
        } catch {
          throw new FetchError(`Não foi possível acessar o site (${errorMessage(err)}).`);
        }
      } else {
        throw new FetchError(`Não foi possível acessar o site (${errorMessage(err)}).`);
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
  const $ = cheerio.load(html);
  const home = parsePage(finalUrl.toString(), res.status, responseTimeMs, $, finalUrl.hostname);

  const robotsPromise = fetchText(`${finalUrl.origin}/robots.txt`, 8000).then((r) =>
    r && r.status === 200 && !/<html/i.test(r.text.slice(0, 500)) ? r.text : null,
  );

  const llmsPromise = fetchText(`${finalUrl.origin}/llms.txt`, 6000).then((r) =>
    r && r.status === 200 && !/<html|<!doctype/i.test(r.text.slice(0, 500)) && r.text.trim().length > 20 ? r.text.slice(0, 20000) : null,
  );

  if (mode === "lite") {
    const [robotsTxt, llmsTxt] = await Promise.all([robotsPromise, llmsPromise]);
    const sitemap = await discoverSitemap(finalUrl.origin, robotsTxt, deadline);
    return {
      httpsError,
      llmsTxt,
      aiBotFetch: [],
      mode, inputUrl: input, finalUrl: finalUrl.toString(), url: finalUrl, status: res.status, headers, html, $,
      responseTimeMs, redirectChain, robotsTxt, sitemap, pages: [home], variants: [], notFound: null, tls: null, linkStatuses: [], feed: null,
    };
  }

  const [robotsTxt, variants, notFound, tlsInfo, feed, llmsTxt, aiBotFetch] = await Promise.all([
    robotsPromise,
    checkVariants(finalUrl.hostname, finalUrl.pathname),
    probeNotFound(finalUrl.origin),
    finalUrl.protocol === "https:" ? getTls(finalUrl.hostname) : Promise.resolve(null),
    readFeed($, finalUrl.toString()),
    llmsPromise,
    testAiBots(finalUrl.toString()),
  ]);
  const sitemap = await discoverSitemap(finalUrl.origin, robotsTxt, deadline);

  // ---- Rastreamento de páginas internas ----
  const homeKey = finalUrl.toString();
  const candidates: string[] = [];
  const add = (u: string) => {
    try {
      const x = new URL(u);
      x.hash = "";
      const s = x.toString();
      if (s === homeKey || ASSET_RE.test(x.pathname)) return;
      if (normalizeHost(x.hostname) !== normalizeHost(finalUrl.hostname)) return;
      if (!candidates.includes(s)) candidates.push(s);
    } catch {}
  };
  home.links.filter((l) => l.internal).forEach((l) => add(l.href));
  sitemap.urls.slice(0, 100).forEach((u) => add(u.loc));

  const toCrawl = candidates.slice(0, MAX_CRAWL_PAGES - 1);
  const crawled = await mapLimit(toCrawl, 4, async (url): Promise<PageData | null> => {
    if (Date.now() > deadline - 8000) return null; // reserva tempo para checar links
    const t = performance.now();
    try {
      const r = await httpRequest(url, { timeoutMs: Math.max(3000, Math.min(10000, deadline - Date.now())) });
      const ms = Math.round(performance.now() - t);
      const ct = r.headers.get("content-type") || "";
      if (!ct.includes("html")) {
        r.body?.cancel().catch(() => {});
        return null;
      }
      const body = await r.text();
      const page = parsePage(r.url || url, r.status, ms, cheerio.load(body), finalUrl.hostname);
      if ((r.headers.get("x-robots-tag") || "").toLowerCase().includes("noindex")) page.noindex = true;
      return page;
    } catch {
      return {
        url, status: 0, responseTimeMs: Math.round(performance.now() - t), title: null, description: null, h1: [], canonical: null,
        noindex: false, wordCount: 0, lang: null, hasBreadcrumb: false, hasPagination: false, imagesWithoutAlt: 0, links: [],
      };
    }
  });
  // Páginas que redirecionam para uma URL já vista (ex.: /inicio → /) entram só uma vez
  const seenUrls = new Set<string>();
  const pages = [home, ...crawled.filter((p): p is PageData => p !== null)].filter((p) => {
    const key = p.url.replace(/\/$/, "");
    if (seenUrls.has(key)) return false;
    seenUrls.add(key);
    return true;
  });
  const crawledSet = new Set(pages.map((p) => p.url).concat(toCrawl));
  const linkStatuses = await checkLinks(pages, crawledSet, deadline);

  return {
    httpsError,
    llmsTxt,
    aiBotFetch,
    mode, inputUrl: input, finalUrl: finalUrl.toString(), url: finalUrl, status: res.status, headers, html, $, responseTimeMs,
    redirectChain, robotsTxt, sitemap, pages, variants, notFound, tls: tlsInfo, linkStatuses, feed,
  };
}
