/**
 * Dados de mercado do domínio (equivalente à "Visão geral do domínio" do SEMrush).
 * - Grátis, sem chave: idade do domínio (RDAP) e primeiro registro no Arquivo da Internet.
 * - OPENPAGERANK_API_KEY (grátis): nota de autoridade 0–10.
 * - DATAFORSEO_LOGIN + DATAFORSEO_PASSWORD (pago por uso): tráfego orgânico/pago estimado, palavras-chave,
 *   distribuição de posições, concorrentes e backlinks.
 */

const BR = { location_code: 2076, language_code: "pt" };

export interface DomainBasics {
  domain: string;
  registeredAt: string | null;
  expiresAt: string | null;
  registrar: string | null;
  firstArchived: string | null;
  authority: { pageRank: number; globalRank: number | null } | null;
  configured: { openPageRank: boolean; dataForSeo: boolean };
}

export interface MarketData {
  organic: { traffic: number; keywords: number; trafficCost: number; positions: { label: string; count: number }[] } | null;
  paid: { traffic: number; keywords: number; trafficCost: number } | null;
  topKeywords: { keyword: string; volume: number; position: number; url: string; traffic: number; cpc: number | null; difficulty: number | null }[];
  competitors: { domain: string; commonKeywords: number; traffic: number; keywords: number }[];
  backlinks: { rank: number; backlinks: number; referringDomains: number; nofollowShare: number | null } | null;
  errors: string[];
}

export function rootDomain(input: string): string {
  let host = input.trim().toLowerCase();
  try {
    host = new URL(/^https?:\/\//.test(host) ? host : `https://${host}`).hostname;
  } catch {}
  host = host.replace(/^www\./, "");
  // Domínio registrável: empresa.com.br / empresa.co.uk (3 partes) ou empresa.com (2 partes)
  const parts = host.split(".");
  if (/^\d+$/.test(parts[parts.length - 1] ?? "")) return host; // IP
  const twoLevelSuffix =
    parts.length >= 3 &&
    parts[parts.length - 1].length === 2 &&
    /^(com|net|org|gov|edu|co|ac|art|blog|eco|eng|ind|inf|med|adv|arq|tur|app|dev|ong|psi)$/.test(parts[parts.length - 2]);
  return parts.slice(twoLevelSuffix ? -3 : -2).join(".");
}

async function getJson(url: string, init: RequestInit = {}, timeoutMs = 10000): Promise<unknown> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs), cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

let rdapBootstrap: Promise<Map<string, string>> | null = null;

/** Lista oficial da IANA: qual servidor RDAP atende cada extensão (.br → registro.br, .com → Verisign...) */
function rdapServers(): Promise<Map<string, string>> {
  rdapBootstrap ??= (getJson("https://data.iana.org/rdap/dns.json", {}, 8000) as Promise<{ services: [string[], string[]][] }>)
    .then((d) => {
      const map = new Map<string, string>();
      for (const [tlds, urls] of d.services) for (const t of tlds) map.set(t.toLowerCase(), urls.find((u) => u.startsWith("https")) ?? urls[0]);
      return map;
    })
    .catch(() => {
      rdapBootstrap = null;
      return new Map<string, string>();
    });
  return rdapBootstrap;
}

async function rdap(domain: string) {
  try {
    const tld = domain.split(".").pop() ?? "";
    const base = (await rdapServers()).get(tld) ?? "https://rdap.org/";
    const data = (await getJson(`${base.replace(/\/?$/, "/")}domain/${encodeURIComponent(domain)}`, {
      headers: { Accept: "application/rdap+json, application/json", "User-Agent": "Mozilla/5.0 (compatible; SistemaSEO/0.3)" },
    })) as {
      events?: { eventAction: string; eventDate: string }[];
      entities?: { roles?: string[]; vcardArray?: [string, [string, unknown, string, string][]] }[];
    };
    const ev = (a: string) => data.events?.find((e) => e.eventAction === a)?.eventDate ?? null;
    const reg = data.entities?.find((e) => e.roles?.includes("registrar"));
    const fn = reg?.vcardArray?.[1]?.find((v) => v[0] === "fn")?.[3] ?? null;
    return { registeredAt: ev("registration"), expiresAt: ev("expiration"), registrar: fn };
  } catch {
    return { registeredAt: null, expiresAt: null, registrar: null };
  }
}

async function wayback(domain: string): Promise<string | null> {
  try {
    // CDX devolve as capturas em ordem cronológica: a primeira linha após o cabeçalho é a mais antiga
    const data = (await getJson(`https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(domain)}&limit=1&fl=timestamp&output=json`, {}, 8000)) as string[][];
    const ts = data?.[1]?.[0];
    return ts ? `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}` : null;
  } catch {
    return null;
  }
}

async function openPageRank(domain: string): Promise<DomainBasics["authority"]> {
  const key = process.env.OPENPAGERANK_API_KEY;
  if (!key) return null;
  try {
    const data = (await getJson(`https://openpagerank.com/api/v1.0/getPageRank?domains[]=${encodeURIComponent(domain)}`, { headers: { "API-OPR": key } })) as {
      response?: { page_rank_decimal?: number; rank?: string | null; status_code?: number }[];
    };
    const r = data.response?.[0];
    if (!r || r.status_code !== 200) return null;
    return { pageRank: Number(r.page_rank_decimal ?? 0), globalRank: r.rank ? Number(r.rank) : null };
  } catch {
    return null;
  }
}

export async function getDomainBasics(input: string): Promise<DomainBasics> {
  const domain = rootDomain(input);
  const [whois, firstArchived, authority] = await Promise.all([rdap(domain), wayback(domain), openPageRank(domain)]);
  return {
    domain,
    ...whois,
    firstArchived,
    authority,
    configured: {
      openPageRank: !!process.env.OPENPAGERANK_API_KEY,
      dataForSeo: !!(process.env.DATAFORSEO_LOGIN && process.env.DATAFORSEO_PASSWORD),
    },
  };
}

// ---------- DataForSEO ----------

type DfsTask = { status_code: number; status_message: string; result?: Record<string, unknown>[] | null };

async function dfs(path: string, body: Record<string, unknown>): Promise<Record<string, unknown> | null> {
  const auth = Buffer.from(`${process.env.DATAFORSEO_LOGIN}:${process.env.DATAFORSEO_PASSWORD}`).toString("base64");
  const data = (await getJson(
    `https://api.dataforseo.com/v3/${path}`,
    { method: "POST", headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" }, body: JSON.stringify([body]) },
    30000,
  )) as { status_code: number; status_message: string; tasks?: DfsTask[] };
  const task = data.tasks?.[0];
  if (!task || task.status_code !== 20000) throw new Error(task?.status_message || data.status_message || "erro no DataForSEO");
  return task.result?.[0] ?? null;
}

const num = (v: unknown) => (typeof v === "number" && isFinite(v) ? v : 0);

export async function getMarketData(input: string): Promise<MarketData> {
  const domain = rootDomain(input);
  const errors: string[] = [];
  const safe = async <T,>(label: string, fn: () => Promise<T>): Promise<T | null> => {
    try {
      return await fn();
    } catch (e) {
      errors.push(`${label}: ${(e as Error).message}`);
      return null;
    }
  };

  const [overview, ranked, competitors, backlinks] = await Promise.all([
    safe("Visão geral", () => dfs("dataforseo_labs/google/domain_rank_overview/live", { target: domain, ...BR })),
    safe("Palavras-chave", () =>
      dfs("dataforseo_labs/google/ranked_keywords/live", { target: domain, ...BR, limit: 30, order_by: ["ranked_serp_element.serp_item.etv,desc"] }),
    ),
    safe("Concorrentes", () =>
      dfs("dataforseo_labs/google/competitors_domain/live", { target: domain, ...BR, limit: 8, exclude_top_domains: true }),
    ),
    safe("Backlinks", () => dfs("backlinks/summary/live", { target: domain, include_subdomains: true })),
  ]);

  type Metrics = Record<string, number>;
  const ovItem = (overview?.items as { metrics?: { organic?: Metrics; paid?: Metrics } }[] | undefined)?.[0]?.metrics;
  const o = ovItem?.organic;
  const p = ovItem?.paid;

  const rankedItems = (ranked?.items as Record<string, Record<string, Record<string, unknown>>>[] | undefined) ?? [];
  const compItems = (competitors?.items as Record<string, unknown>[] | undefined) ?? [];

  return {
    organic: o
      ? {
          traffic: Math.round(num(o.etv)),
          keywords: num(o.count),
          trafficCost: Math.round(num(o.estimated_paid_traffic_cost)),
          positions: [
            { label: "1", count: num(o.pos_1) },
            { label: "2–3", count: num(o.pos_2_3) },
            { label: "4–10", count: num(o.pos_4_10) },
            { label: "11–20", count: num(o.pos_11_20) },
            { label: "21–50", count: num(o.pos_21_30) + num(o.pos_31_40) + num(o.pos_41_50) },
            { label: "51–100", count: num(o.pos_51_60) + num(o.pos_61_70) + num(o.pos_71_80) + num(o.pos_81_90) + num(o.pos_91_100) },
          ],
        }
      : null,
    paid: p ? { traffic: Math.round(num(p.etv)), keywords: num(p.count), trafficCost: Math.round(num(p.estimated_paid_traffic_cost)) } : null,
    topKeywords: rankedItems.map((it) => {
      const kd = it.keyword_data ?? {};
      const info = (kd.keyword_info ?? {}) as Record<string, unknown>;
      const props = (kd.keyword_properties ?? {}) as Record<string, unknown>;
      const serp = ((it.ranked_serp_element ?? {}).serp_item ?? {}) as Record<string, unknown>;
      return {
        keyword: String(kd.keyword ?? ""),
        volume: num(info.search_volume),
        position: num(serp.rank_group),
        url: String(serp.url ?? ""),
        traffic: Math.round(num(serp.etv)),
        cpc: typeof info.cpc === "number" ? info.cpc : null,
        difficulty: typeof props.keyword_difficulty === "number" ? props.keyword_difficulty : null,
      };
    }),
    competitors: compItems
      .filter((c) => c.domain && c.domain !== domain)
      .map((c) => {
        const org = ((c.full_domain_metrics as Record<string, Metrics> | undefined)?.organic ?? {}) as Metrics;
        return { domain: String(c.domain), commonKeywords: num(c.intersections), traffic: Math.round(num(org.etv)), keywords: num(org.count) };
      }),
    backlinks: backlinks
      ? (() => {
          const attrs = (backlinks.referring_links_attributes ?? {}) as Record<string, number>;
          const total = num(backlinks.backlinks);
          return {
            rank: num(backlinks.rank),
            backlinks: total,
            referringDomains: num(backlinks.referring_domains),
            nofollowShare: total ? Math.round((num(attrs.nofollow) / total) * 100) : null,
          };
        })()
      : null,
    errors,
  };
}
