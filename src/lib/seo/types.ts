import type { CheerioAPI } from "cheerio";

export type CheckStatus = "pass" | "warning" | "fail" | "info";

export interface Check {
  id: string;
  title: string;
  status: CheckStatus;
  /** O que foi encontrado (linguagem simples) */
  message: string;
  /** Por que isso importa / o que fazer */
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
  score: number; // 0-100
  checks: Check[];
}

export interface RedirectHop {
  url: string;
  status: number;
}

export interface SitemapInfo {
  url: string;
  found: boolean;
  urlCount: number;
}

/** Tudo que foi coletado do site e é entregue a cada analisador */
export interface AnalysisContext {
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
}

/**
 * Um analisador = um tópico do curso.
 * Para adicionar um tópico novo, crie um arquivo em analyzers/ e registre em analyzers/index.ts.
 */
export interface Analyzer {
  id: string;
  title: string;
  description: string;
  run(ctx: AnalysisContext): Check[] | Promise<Check[]>;
}

export interface Report {
  inputUrl: string;
  finalUrl: string;
  analyzedAt: string;
  score: number;
  summary: { pass: number; warning: number; fail: number; info: number };
  page: {
    statusCode: number;
    responseTimeMs: number;
    sizeKb: number;
    redirects: RedirectHop[];
    title: string | null;
  };
  categories: CategoryResult[];
}
