import { detectTools } from "../detect";
import type { Analyzer, Check } from "../types";

/** Aulas: Configurando o site, Definição de KPI's (medição) */
export const setup: Analyzer = {
  id: "setup",
  title: "Setup: Medição e Ferramentas",
  description: "Google Analytics, Tag Manager, Search Console, pixels de anúncio, CMS e LGPD — a base para medir resultados.",
  module: "Setup",
  run(ctx) {
    const tools = detectTools(ctx.html, ctx.$);
    const has = (re: RegExp) => tools.find((t) => re.test(t.name));
    const checks: Check[] = [];

    const ga4 = has(/Analytics 4/);
    const gtm = has(/Tag Manager/);
    const ua = has(/Universal/);
    checks.push({
      id: "ga4", title: "Google Analytics 4",
      status: ga4 ? "pass" : gtm ? "warning" : "fail", weight: 3,
      message: ga4 ? `GA4 instalado${ga4.id ? ` (${ga4.id})` : ""}.` : gtm ? "GA4 não aparece direto no código, mas há Google Tag Manager — pode estar configurado dentro do GTM." : "Nenhum Google Analytics encontrado.",
      recommendation: ga4 ? undefined : gtm ? "Confirme no GTM se existe a tag de configuração do GA4 publicada." : "Sem Analytics você não mede visitas, origem do tráfego nem conversões. Instale o GA4 (de preferência via Tag Manager).",
    });
    if (ua) {
      checks.push({
        id: "ua", title: "Universal Analytics antigo", status: "warning", message: `Código do Universal Analytics (${ua.id ?? "UA"}) ainda no site.`,
        recommendation: "O Universal Analytics parou de coletar dados em 2023. Remova o código e use o GA4.",
      });
    }
    checks.push({
      id: "gtm", title: "Google Tag Manager", status: gtm ? "pass" : "info",
      message: gtm ? `GTM instalado${gtm.id ? ` (${gtm.id})` : ""}.` : "Google Tag Manager não encontrado.",
      recommendation: gtm ? undefined : "O GTM facilita instalar e gerenciar pixels e eventos de conversão sem mexer no código.",
    });

    const gsc = has(/Search Console/);
    checks.push({
      id: "gsc", title: "Google Search Console", status: gsc ? "pass" : "warning", weight: 2,
      message: gsc ? "Meta tag de verificação do Search Console encontrada." : "Verificação do Search Console não encontrada no HTML.",
      recommendation: gsc ? undefined : "A verificação pode ter sido feita por DNS — confirme. Sem o Search Console você não vê palavras-chave, cliques, erros de indexação nem consegue remover URLs.",
    });

    const ads = tools.filter((t) => t.category === "ads");
    checks.push({
      id: "ads-pixels", title: "Pixels de anúncios", status: ads.length ? "pass" : "warning",
      message: ads.length ? `Encontrados: ${ads.map((t) => t.name + (t.id ? ` (${t.id})` : "")).join(", ")}.` : "Nenhum pixel de anúncio (Meta, Google Ads, TikTok...) encontrado.",
      recommendation: ads.length ? undefined : "Para gestão de tráfego instale pelo menos o Meta Pixel e a tag do Google Ads: sem eles não há remarketing nem otimização por conversão.",
    });

    const ux = tools.filter((t) => t.category === "ux");
    checks.push({
      id: "ux-tools", title: "Mapa de calor / gravação de sessões", status: ux.length ? "pass" : "info",
      message: ux.length ? `Encontrado: ${ux.map((t) => t.name).join(", ")}.` : "Nenhuma ferramenta de comportamento (Clarity, Hotjar).",
      recommendation: ux.length ? undefined : "O Microsoft Clarity é gratuito e mostra onde os visitantes clicam e onde abandonam a página.",
    });

    const crm = tools.filter((t) => t.category === "crm" || t.category === "chat");
    if (crm.length) checks.push({ id: "crm", title: "CRM / Chat", status: "info", message: crm.map((t) => t.name).join(", ") });

    const cms = tools.filter((t) => t.category === "cms");
    const seoPlugin = tools.filter((t) => t.category === "seo-plugin");
    checks.push({
      id: "cms", title: "Plataforma do site (CMS)", status: "info",
      message: cms.length ? `${cms.map((t) => t.name).join(", ")}${seoPlugin.length ? ` · Plugin de SEO: ${seoPlugin.map((t) => t.name).join(", ")}` : ""}` : "Plataforma não identificada.",
    });
    if (cms.some((t) => t.name === "WordPress") && !seoPlugin.length) {
      checks.push({
        id: "seo-plugin", title: "Plugin de SEO (WordPress)", status: "warning", message: "Site em WordPress sem plugin de SEO identificado.",
        recommendation: "Instale o Yoast SEO ou Rank Math para gerenciar títulos, descrições, sitemap e schema.",
      });
    }

    // LGPD
    const privacyLink = ctx.$("a[href]").filter((_, el) => /privacidade|privacy|lgpd/i.test(`${ctx.$(el).attr("href")} ${ctx.$(el).text()}`)).length > 0;
    const cookie = has(/cookies/) || /aceitar (os |todos os )?cookies|aceito (os )?cookies|utilizamos cookies|usamos cookies|consentimento de cookies/i.test(ctx.html);
    checks.push({
      id: "privacy", title: "Política de privacidade", status: privacyLink ? "pass" : "warning",
      message: privacyLink ? "Link para política de privacidade encontrado." : "Nenhum link para política de privacidade.",
      recommendation: privacyLink ? undefined : "Obrigatória pela LGPD quando o site coleta dados (formulários, pixels). Também é exigida pelo Google Ads e Meta Ads.",
    });
    checks.push({
      id: "cookies", title: "Aviso de cookies (LGPD)", status: cookie ? "pass" : ads.length || ga4 || gtm ? "warning" : "info",
      message: cookie ? "Aviso/consentimento de cookies encontrado." : "Nenhum aviso de cookies identificado.",
      recommendation: cookie ? undefined : "Se o site usa Analytics ou pixels, exiba um aviso de consentimento de cookies (LGPD / Consent Mode v2 do Google).",
    });

    return checks;
  },
};
