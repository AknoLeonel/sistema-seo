import type { CheerioAPI } from "cheerio";
import type { DetectedTool } from "./types";


/** Cidade/região da empresa: endereço do schema; senão o padrão "Cidade - UF" no texto */
export function detectCity($: CheerioAPI, text: string): { city: string; uf: string | null; source: "schema" | "texto" } | null {
  let found: { city: string; uf: string | null; source: "schema" | "texto" } | null = null;
  const walk = (n: unknown): void => {
    if (found || !n || typeof n !== "object") return;
    if (Array.isArray(n)) return n.forEach(walk);
    const o = n as Record<string, unknown>;
    if (typeof o.addressLocality === "string" && o.addressLocality.trim()) {
      found = { city: o.addressLocality.trim(), uf: typeof o.addressRegion === "string" ? o.addressRegion.trim() : null, source: "schema" };
      return;
    }
    Object.values(o).forEach(walk);
  };
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      walk(JSON.parse($(el).text()));
    } catch {}
  });
  if (found) return found;
  const m = text.match(new RegExp(`([A-ZÀ-Ú][a-zà-ú]+(?:\\s(?:de|do|da|dos|das)?\\s?[A-ZÀ-Ú][a-zà-ú]+){0,3})\\s*[-/–,]\\s*(${UF})\\b`));
  return m ? { city: m[1], uf: m[2], source: "texto" } : null;
}

interface Rule {
  name: string;
  category: DetectedTool["category"];
  test: RegExp;
  id?: RegExp;
}

const RULES: Rule[] = [
  { name: "Google Analytics 4", category: "analytics", test: /gtag\/js\?id=G-|['"]G-[A-Z0-9]{6,}['"]/, id: /(G-[A-Z0-9]{6,})/ },
  { name: "Universal Analytics (desativado)", category: "analytics", test: /UA-\d{4,}-\d+|google-analytics\.com\/analytics\.js/, id: /(UA-\d{4,}-\d+)/ },
  { name: "Google Tag Manager", category: "tag-manager", test: /googletagmanager\.com\/gtm\.js|GTM-[A-Z0-9]{4,}/, id: /(GTM-[A-Z0-9]{4,})/ },
  { name: "Google Ads", category: "ads", test: /['"]AW-\d{6,}|googleadservices\.com\/pagead\/conversion/, id: /(AW-\d{6,})/ },
  { name: "Meta Pixel (Facebook/Instagram)", category: "ads", test: /connect\.facebook\.net\/[^"']*\/fbevents\.js|fbq\(\s*['"]init/, id: /fbq\(\s*['"]init['"]\s*,\s*['"](\d+)/ },
  { name: "TikTok Pixel", category: "ads", test: /analytics\.tiktok\.com|ttq\.load/ },
  { name: "LinkedIn Insight Tag", category: "ads", test: /snap\.licdn\.com|_linkedin_partner_id/ },
  { name: "Pinterest Tag", category: "ads", test: /s\.pinimg\.com\/ct\/core\.js|pintrk\(/ },
  { name: "Microsoft/Bing Ads (UET)", category: "ads", test: /bat\.bing\.com\/bat\.js/ },
  { name: "Microsoft Clarity", category: "ux", test: /clarity\.ms\/tag/ },
  { name: "Hotjar", category: "ux", test: /static\.hotjar\.com|hjSiteSettings/ },
  { name: "RD Station", category: "crm", test: /rdstation|d335luupugsy2\.cloudfront\.net/i },
  { name: "HubSpot", category: "crm", test: /js\.hs-scripts\.com|js\.hsforms\.net/ },
  { name: "Tawk.to", category: "chat", test: /embed\.tawk\.to/ },
  { name: "JivoChat", category: "chat", test: /code\.jivosite\.com|jivo/i },
  { name: "Zendesk Chat", category: "chat", test: /static\.zdassets\.com/ },
  { name: "Botão de WhatsApp (plugin)", category: "chat", test: /joinchat|wa\.me\/|api\.whatsapp\.com\/send|whatsapp-button|click-to-chat/i },
  { name: "Banner de cookies (LGPD)", category: "privacidade", test: /cookiebot|onetrust|cookieyes|complianz|cookie-notice|cookie-law-info|adopt\.?app|cookieconsent|cookie-consent|cookie-banner|lgpd-cookie|consent-banner/i },
  { name: "WordPress", category: "cms", test: /wp-content\/|wp-includes\/|<meta name="generator" content="WordPress/i },
  { name: "Wix", category: "cms", test: /static\.wixstatic\.com|wix\.com Website Builder/i },
  { name: "Shopify", category: "cms", test: /cdn\.shopify\.com/ },
  { name: "Nuvemshop", category: "cms", test: /nuvemshop|lojavirtualnuvem|d26lpennugtm8s\.cloudfront\.net/i },
  { name: "VTEX", category: "cms", test: /vtexassets|vteximg|\.vtex\.com/i },
  { name: "Loja Integrada", category: "cms", test: /lojaintegrada/i },
  { name: "Tray", category: "cms", test: /tray\.com\.br|traycdn/i },
  { name: "Webflow", category: "cms", test: /webflow\.(js|com)/i },
  { name: "Squarespace", category: "cms", test: /squarespace/i },
  { name: "Next.js", category: "cms", test: /\/_next\/static|__NEXT_DATA__/ },
  { name: "Elementor", category: "cms", test: /elementor/i },
  { name: "Yoast SEO", category: "seo-plugin", test: /yoast/i },
  { name: "Rank Math", category: "seo-plugin", test: /rank-math|rankmath/i },
  { name: "All in One SEO", category: "seo-plugin", test: /aioseo|all in one seo/i },
];

export function detectTools(html: string, $: CheerioAPI): DetectedTool[] {
  const found: DetectedTool[] = [];
  for (const r of RULES) {
    if (!r.test.test(html)) continue;
    const id = r.id ? html.match(r.id)?.[1] : undefined;
    found.push({ name: r.name, category: r.category, id });
  }
  if ($('meta[name="google-site-verification"]').length) found.push({ name: "Google Search Console (verificação)", category: "verificacao" });
  if ($('meta[name="msvalidate.01"]').length) found.push({ name: "Bing Webmaster Tools (verificação)", category: "verificacao" });
  if ($('meta[name="facebook-domain-verification"]').length) found.push({ name: "Meta Business (verificação de domínio)", category: "verificacao" });
  return found;
}

export const CMS_NAMES = new Set(RULES.filter((r) => r.category === "cms").map((r) => r.name));

export const UF = "AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO";

export const SOCIAL_RE = /https?:\/\/(?:www\.|m\.|br\.)?(instagram|facebook|linkedin|youtube|tiktok|twitter|x|pinterest|threads)\.com\/[^\s"'<>]+/gi;
