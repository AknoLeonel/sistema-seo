import type { CheerioAPI } from "cheerio";

export type CheckStatus = "pass" | "warning" | "fail" | "info";

export interface Check {
  id: string;
  title: string;
  status: CheckStatus;
  /** O que foi encontrado (linguagem simples) */
  message: string;
  /** Como resolver */
  recommendation?: string;
  /** Lista de itens encontrados (ex.: imagens sem alt) */
  details?: string[];
  /** Peso no score da categoria (1 = normal, 3 = crítico) */
  weight?: number;
}

export interface CategoryResult {
  id: string;
  title: string;
  description: string;
  /** Módulo do curso ao qual a categoria pertence */
  module: string;
  score: number; // 0-100
  checks: Check[];
}

export interface RedirectHop {
  url: string;
  status: number;
}

export interface SitemapUrl {
  loc: string;
  lastmod?: string;
}

export interface SitemapInfo {
  url: string;
  found: boolean;
  urlCount: number;
  urls: SitemapUrl[];
}

export interface LinkInfo {
  href: string;
  anchor: string;
  rel: string;
  internal: boolean;
}

/** Dados resumidos de cada página rastreada */
export interface PageData {
  url: string;
  status: number;
  responseTimeMs: number;
  title: string | null;
  description: string | null;
  h1: string[];
  canonical: string | null;
  noindex: boolean;
  wordCount: number;
  lang: string | null;
  hasBreadcrumb: boolean;
  hasPagination: boolean;
  imagesWithoutAlt: number;
  links: LinkInfo[];
}

export interface VariantCheck {
  tested: string;
  finalUrl: string | null;
  status: number;
  error?: string;
}

export interface NotFoundProbe {
  url: string;
  status: number;
  finalUrl: string;
  title: string | null;
  wordCount: number;
  linkCount: number;
}

export interface TlsInfo {
  validTo: string;
  daysLeft: number;
  issuer: string;
}

export interface LinkStatus {
  url: string;
  status: number;
  internal: boolean;
  foundOn: string;
  error?: string;
}

export interface FeedInfo {
  url: string;
  itemCount: number;
  lastDate: string | null;
}

export type AnalysisMode = "full" | "lite";

/** Tudo que foi coletado do site e é entregue a cada analisador */
export interface AnalysisContext {
  mode: AnalysisMode;
  inputUrl: string;
  finalUrl: string;
  url: URL;
  status: number;
  headers: Record<string, string>;
  html: string;
  $: CheerioAPI;
  responseTimeMs: number;
  redirectChain: RedirectHop[];
  robotsTxt: string | null;
  sitemap: SitemapInfo | null;
  /** Páginas rastreadas (a primeira é a home) */
  pages: PageData[];
  variants: VariantCheck[];
  notFound: NotFoundProbe | null;
  tls: TlsInfo | null;
  linkStatuses: LinkStatus[];
  feed: FeedInfo | null;
  /** Erro ao tentar HTTPS quando a análise caiu para http (ex.: certificado inválido) */
  httpsError: string | null;
  /** Conteúdo de /llms.txt (guia do site para IAs), se existir */
  llmsTxt: string | null;
  /** A home acessada se passando pelos robôs de IA (testa bloqueio de Cloudflare/CDN/firewall) */
  aiBotFetch: AiBotFetch[];
}

export interface AiBotFetch {
  bot: string;
  status: number;
  wordCount: number;
  error?: string;
}

/**
 * Um analisador = um tópico/aula do curso.
 * Para adicionar um tópico novo, crie um arquivo em analyzers/ e registre em analyzers/index.ts.
 */
export interface Analyzer {
  id: string;
  title: string;
  description: string;
  module: string;
  /** Se true, o analisador só roda na análise completa (não roda para concorrentes) */
  fullOnly?: boolean;
  run(ctx: AnalysisContext): Check[] | Promise<Check[]>;
}

export interface DetectedTool {
  name: string;
  category: "analytics" | "ads" | "tag-manager" | "verificacao" | "ux" | "chat" | "privacidade" | "cms" | "seo-plugin" | "crm";
  id?: string;
}

export interface KeywordStat {
  term: string;
  count: number;
  density: number;
  inTitle: boolean;
  inH1: boolean;
  inDescription: boolean;
  inUrl: boolean;
}

export interface ActionItem {
  priority: "alta" | "media" | "baixa";
  category: string;
  module: string;
  title: string;
  problem: string;
  recommendation: string;
}

export interface Insights {
  business: {
    name: string | null;
    description: string | null;
    city: string | null;
    phones: string[];
    emails: string[];
    whatsapp: string[];
    socialProfiles: string[];
    cms: string | null;
    tools: DetectedTool[];
  };
  keywords: KeywordStat[];
  bigrams: KeywordStat[];
  pages: Omit<PageData, "links">[];
  serp: { title: string; description: string; url: string; titleCut: boolean; descriptionCut: boolean };
  swot: { strengths: string[]; weaknesses: string[]; opportunities: string[]; threats: string[] };
  actionPlan: ActionItem[];
  kpis: { label: string; value: string; hint?: string }[];
  brokenLinks: LinkStatus[];
  sitemapSample: SitemapUrl[];
}

export interface Report {
  mode: AnalysisMode;
  inputUrl: string;
  finalUrl: string;
  analyzedAt: string;
  durationMs: number;
  score: number;
  summary: { pass: number; warning: number; fail: number; info: number };
  page: {
    statusCode: number;
    responseTimeMs: number;
    sizeKb: number;
    redirects: RedirectHop[];
    title: string | null;
    pagesCrawled: number;
  };
  categories: CategoryResult[];
  insights: Insights;
}
