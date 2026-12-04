import { isBrokenLink } from "./http";
import { findSocialProfiles } from "./analyzers/presenca";
import { detectCity, detectTools } from "./detect";
import { tokenize, topBigrams, topTerms, visibleText } from "./text";
import type { ActionItem, AnalysisContext, CategoryResult, Insights, KeywordStat } from "./types";

function walkLd(node: unknown, fn: (o: Record<string, unknown>) => void) {
  if (Array.isArray(node)) return node.forEach((n) => walkLd(n, fn));
  if (node && typeof node === "object") {
    fn(node as Record<string, unknown>);
    Object.values(node).forEach((v) => walkLd(v, fn));
  }
}

function businessInfo(ctx: AnalysisContext): Insights["business"] {
  const { $ } = ctx;
  let name: string | null = null;
  let city: string | null = null;
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      walkLd(JSON.parse($(el).text()), (o) => {
        const t = String(o["@type"] ?? "");
        if (!name && /Organization|LocalBusiness|Store|Service|Restaurant|Corporation/i.test(t) && typeof o.name === "string") name = o.name;
        if (!city && typeof o.addressLocality === "string") city = `${o.addressLocality}${typeof o.addressRegion === "string" ? ` - ${o.addressRegion}` : ""}`;
      });
    } catch {}
  });
  if (!name) {
    const og = $('meta[property="og:site_name"]').attr("content")?.trim();
    // No title, a marca é o segmento que bate com o domínio; senão o mais curto (o slogan costuma ser longo)
    const brand = ctx.url.hostname.replace(/^www\./, "").split(".")[0].toLowerCase().replace(/[^a-z0-9]/g, "");
    const segs = $("title").first().text().split(/\s[|\-–—]\s|\|/).map((s) => s.trim()).filter(Boolean);
    const byDomain = segs.find((s) => s.toLowerCase().replace(/[^a-z0-9]/g, "").includes(brand));
    name = og || byDomain || [...segs].sort((a, b) => a.length - b.length)[0] || null;
  }

  const text = visibleText($);
  if (!city) {
    const c = detectCity($, text);
    if (c) city = c.uf ? `${c.city} - ${c.uf}` : c.city;
  }

  const phones = new Set<string>();
  const whatsapp = new Set<string>();
  $('a[href^="tel:"]').each((_, el) => {
    phones.add($(el).attr("href")!.replace(/^tel:/, "").trim());
  });
  for (const m of ctx.html.matchAll(/(?:wa\.me\/|phone=)(\d{10,13})/g)) whatsapp.add(m[1]);
  const emails = new Set<string>();
  $('a[href^="mailto:"]').each((_, el) => {
    emails.add($(el).attr("href")!.replace(/^mailto:/, "").split("?")[0]);
  });
  for (const m of text.matchAll(/[\w.+-]+@[\w-]+\.[a-z.]{2,}/gi)) if (emails.size < 5) emails.add(m[0].toLowerCase());

  const tools = detectTools(ctx.html, $);
  return {
    name,
    description: $('meta[name="description"]').attr("content")?.trim() || null,
    city,
    phones: [...phones].slice(0, 5),
    emails: [...emails].slice(0, 5),
    whatsapp: [...whatsapp].slice(0, 5),
    socialProfiles: findSocialProfiles(ctx.html),
    cms: tools.find((t) => t.category === "cms")?.name ?? null,
    tools,
  };
}

function keywordStats(ctx: AnalysisContext): { keywords: KeywordStat[]; bigrams: KeywordStat[] } {
  const { $ } = ctx;
  const tokens = tokenize(visibleText($));
  const total = tokens.length || 1;
  const title = ($("title").first().text() || "").toLowerCase();
  const h1 = $("h1").text().toLowerCase();
  const desc = ($('meta[name="description"]').attr("content") || "").toLowerCase();
  const urls = ctx.pages.map((p) => decodeURIComponent(p.url).toLowerCase().replace(/[-_/]/g, " ")).join(" ");
  const stat = ({ term, count }: { term: string; count: number }): KeywordStat => ({
    term,
    count,
    density: Math.round((count / total) * 1000) / 10,
    inTitle: title.includes(term),
    inH1: h1.includes(term),
    inDescription: desc.includes(term),
    inUrl: urls.includes(term),
  });
  return { keywords: topTerms(tokens, 20).map(stat), bigrams: topBigrams(tokens, 15).map(stat) };
}

function actionPlan(categories: CategoryResult[]): ActionItem[] {
  const items: ActionItem[] = [];
  for (const cat of categories) {
    for (const c of cat.checks) {
      if (c.status !== "fail" && c.status !== "warning") continue;
      const w = c.weight ?? 1;
      const priority = c.status === "fail" && w >= 2 ? "alta" : c.status === "fail" || w >= 2 ? "media" : "baixa";
      items.push({
        priority,
        category: cat.title,
        module: cat.module,
        title: c.title,
        problem: c.message,
        recommendation: c.recommendation || "Revisar este item.",
      });
    }
  }
  const order = { alta: 0, media: 1, baixa: 2 };
  return items.sort((a, b) => order[a.priority] - order[b.priority]);
}

function swot(ctx: AnalysisContext, categories: CategoryResult[], biz: Insights["business"]): Insights["swot"] {
  const all = categories.flatMap((cat) => cat.checks.map((c) => ({ ...c, cat: cat.title })));
  const strengths = [
    ...categories.filter((c) => c.score >= 85).map((c) => `Bom desempenho em ${c.title} (${c.score}/100)`),
    ...all.filter((c) => c.status === "pass" && (c.weight ?? 1) >= 3).map((c) => `${c.title}: ${c.message}`),
  ].slice(0, 8);
  const weaknesses = all
    .filter((c) => c.status === "fail")
    .sort((a, b) => (b.weight ?? 1) - (a.weight ?? 1))
    .map((c) => `${c.title}: ${c.message}`)
    .slice(0, 8);

  const opportunities: string[] = [];
  const get = (id: string) => all.find((c) => c.id === id);
  if (get("blog")?.status !== "pass") opportunities.push("Criar um blog com conteúdo recorrente para atrair tráfego orgânico de topo de funil");
  if (get("gbp")?.status !== "pass") opportunities.push("Criar/otimizar o Perfil da Empresa no Google para SEO local");
  if (get("essential-pages")?.status !== "pass") opportunities.push("Criar páginas dedicadas para cada serviço/produto focadas em palavras-chave");
  if (get("schema-business")?.status !== "pass") opportunities.push("Adicionar dados estruturados (LocalBusiness) para resultados enriquecidos");
  if (get("social-profiles")?.status !== "pass") opportunities.push("Ocupar mais espaço na busca pela marca com perfis sociais (SERP Domination)");
  if (get("linkable-assets")?.status !== "pass") opportunities.push("Produzir ativos linkáveis (guias, calculadoras, pesquisas) para ganhar backlinks");
  if (get("ads-pixels")?.status !== "pass") opportunities.push("Instalar pixels de anúncios para remarketing e campanhas otimizadas por conversão");
  if (biz.city) opportunities.push(`Trabalhar palavras-chave locais: "[serviço] em ${biz.city.split(" - ")[0]}"`);
  opportunities.push(...all.filter((c) => c.status === "warning" && (c.weight ?? 1) >= 2).map((c) => `Melhorar: ${c.title}`));

  const threats: string[] = [];
  if (ctx.tls && ctx.tls.daysLeft < 30) threats.push(`Certificado SSL vence em ${ctx.tls.daysLeft} dias`);
  if (get("noindex")?.status === "fail") threats.push("A home está bloqueada para o Google (noindex)");
  if (get("robots")?.status === "fail") threats.push("robots.txt bloqueia o rastreamento do site");
  if (get("ga4")?.status === "fail") threats.push("Sem Analytics: decisões de marketing sem dados");
  if (get("response-time")?.status === "fail" || get("avg-response")?.status === "fail") threats.push("Site lento: perde posições e encarece o tráfego pago");
  if (get("canonical-domain")?.status === "fail") threats.push("Versões duplicadas do domínio dividem a autoridade");
  if (get("broken-internal")?.status === "fail") threats.push("Links quebrados prejudicam a experiência e o rastreamento");
  if (get("404")?.status === "fail") threats.push("Soft 404: o Google pode indexar páginas inexistentes");
  if (get("freshness")?.status === "fail") threats.push("Conteúdo desatualizado: concorrentes ativos tendem a ultrapassar");
  threats.push("Concorrentes com melhor SEO capturam as buscas — compare na aba Concorrência");

  return { strengths, weaknesses, opportunities: [...new Set(opportunities)].slice(0, 8), threats: threats.slice(0, 8) };
}

export function buildInsights(ctx: AnalysisContext, categories: CategoryResult[]): Insights {
  const business = businessInfo(ctx);
  const { keywords, bigrams } = keywordStats(ctx);
  const title = ctx.$("title").first().text().trim();
  const description = ctx.$('meta[name="description"]').attr("content")?.trim() || "";
  const broken = ctx.linkStatuses.filter(isBrokenLink);
  const indexable = ctx.pages.filter((p) => p.status === 200 && !p.noindex).length;
  const avgWords = Math.round(ctx.pages.filter((p) => p.status === 200).reduce((n, p) => n + p.wordCount, 0) / Math.max(1, ctx.pages.filter((p) => p.status === 200).length));

  return {
    business,
    keywords,
    bigrams,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    pages: ctx.pages.map(({ links, ...p }) => p),
    serp: {
      title: title.length > 60 ? `${title.slice(0, 57)}...` : title || ctx.url.hostname,
      description: description.length > 155 ? `${description.slice(0, 152)}...` : description || "(sem meta description — o Google escolherá um trecho da página)",
      url: ctx.finalUrl,
      titleCut: title.length > 60,
      descriptionCut: description.length > 155,
    },
    swot: swot(ctx, categories, business),
    actionPlan: actionPlan(categories),
    kpis: [
      { label: "Nota de saúde SEO", value: "", hint: "Meta: acima de 80" },
      { label: "Páginas indexáveis analisadas", value: String(indexable) },
      { label: "URLs no sitemap", value: ctx.sitemap?.found ? `~${ctx.sitemap.urlCount}` : "sem sitemap" },
      { label: "Média de palavras por página", value: String(avgWords), hint: "Meta: 300+ (páginas de serviço) / 800+ (artigos)" },
      { label: "Tempo de resposta da home", value: `${ctx.responseTimeMs} ms`, hint: "Meta: abaixo de 800 ms" },
      { label: "Links quebrados", value: String(broken.length), hint: "Meta: 0" },
      { label: "Perfis sociais linkados", value: String(business.socialProfiles.length), hint: "Meta: 4+" },
      { label: "Visibilidade em IA", value: `${categories.find((c) => c.id === "ia")?.score ?? "—"}/100`, hint: "Meta: acima de 80" },
      { label: "Ferramentas de medição", value: business.tools.filter((t) => ["analytics", "tag-manager", "ads", "verificacao"].includes(t.category)).length + "" },
    ],
    brokenLinks: broken,
    sitemapSample: (ctx.sitemap?.urls || []).slice(0, 50),
  };
}
