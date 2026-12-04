import { normalizeHost } from "../text";
import type { Analyzer, Check } from "../types";

/** Aulas: Checklist de Hospedagem, Checklist de Manutenção — regras de performance do padrão SEO+GEO 2026 */
export const performance: Analyzer = {
  id: "performance",
  title: "Performance (Core Web Vitals)",
  description: "O que no código atrasa o carregamento: imagem principal, fontes, scripts de terceiros e iframes. Metas: LCP ≤ 2,5 s · INP ≤ 200 ms · CLS ≤ 0,1 no celular.",
  module: "Onpage",
  run(ctx) {
    const { $ } = ctx;
    const checks: Check[] = [];
    const host = normalizeHost(ctx.url.hostname);

    // 1. Imagem principal (provável LCP): a primeira imagem fora do cabeçalho/menu
    const candidates = $("main img, section img, article img, body img")
      .filter((_, el) => $(el).closest("header, nav, footer").length === 0)
      .toArray();
    const hero = candidates[0];
    if (hero) {
      const src = $(hero).attr("src") || $(hero).attr("data-src") || "";
      const lazy = $(hero).attr("loading") === "lazy" || !!$(hero).attr("data-src");
      const priority = $(hero).attr("fetchpriority") === "high" || $('link[rel="preload"][as="image"]').length > 0;
      checks.push({
        id: "perf-hero-image", title: "Imagem principal com prioridade",
        status: lazy ? "fail" : priority ? "pass" : "warning", weight: 2,
        message: lazy
          ? "A primeira imagem da página está com carregamento tardio (lazy)."
          : priority
            ? "A imagem principal carrega com prioridade alta."
            : "A imagem principal não tem prioridade de carregamento.",
        details: src ? [src] : undefined,
        recommendation: lazy || !priority
          ? 'A imagem do topo define o LCP. Tire o loading="lazy" dela e use fetchpriority="high" (em WebP/AVIF). O lazy é só para imagens abaixo da dobra.'
          : undefined,
      });
    }

    // 2. Fontes pré-carregadas
    const webFonts = $('link[href*="fonts.googleapis.com"], link[href*="use.typekit"], link[href$=".woff2"]').length > 0 || /@font-face/.test(ctx.html);
    if (webFonts) {
      const preload = $('link[rel="preload"][as="font"]').length > 0 || $('link[rel="preconnect"][href*="fonts.gstatic.com"]').length > 0;
      checks.push({
        id: "perf-fonts", title: "Fontes pré-carregadas", status: preload ? "pass" : "warning",
        message: preload ? "As fontes têm preload/preconnect." : "O site usa fontes externas sem preload/preconnect.",
        recommendation: preload ? undefined : 'Adicione <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin> e preload da fonte principal, com font-display: swap.',
      });
    }

    // 3. Scripts de terceiros bloqueando o carregamento
    const blocking = $("head script[src]")
      .filter((_, el) => {
        const s = $(el);
        if (s.attr("async") !== undefined || s.attr("defer") !== undefined || s.attr("type") === "module") return false;
        try {
          return normalizeHost(new URL(s.attr("src")!, ctx.finalUrl).hostname) !== host;
        } catch {
          return false;
        }
      })
      .map((_, el) => $(el).attr("src")!)
      .get();
    checks.push({
      id: "perf-third-party", title: "Scripts de terceiros adiados", status: blocking.length === 0 ? "pass" : blocking.length <= 2 ? "warning" : "fail",
      weight: 2,
      message: blocking.length ? `${blocking.length} script(s) de terceiros bloqueiam o carregamento no <head>.` : "Nenhum script de terceiros bloqueando o carregamento.",
      details: blocking.slice(0, 15),
      recommendation: blocking.length
        ? "Pixels, chat e analytics devem carregar depois do conteúdo: use async/defer ou carregue pelo Google Tag Manager. Isso melhora o INP e o LCP."
        : undefined,
    });

    // 4. Iframes com dimensões e mapa com carregamento tardio
    const iframes = $("iframe").toArray();
    if (iframes.length) {
      const noDims = iframes.filter((el) => !$(el).attr("width") || !$(el).attr("height"));
      checks.push({
        id: "perf-iframes", title: "Iframes com largura e altura", status: noDims.length ? "warning" : "pass",
        message: noDims.length ? `${noDims.length} de ${iframes.length} iframe(s) sem width/height.` : "Todos os iframes têm dimensões definidas.",
        details: noDims.slice(0, 10).map((el) => $(el).attr("src") || "(sem src)"),
        recommendation: noDims.length ? "Defina largura e altura (ou aspect-ratio) nos iframes para o layout não 'pular' (CLS)." : undefined,
      });
      const maps = iframes.filter((el) => /google\.[a-z.]+\/maps|maps\.google/i.test($(el).attr("src") || ""));
      if (maps.length) {
        const lazyMaps = maps.filter((el) => $(el).attr("loading") === "lazy");
        checks.push({
          id: "perf-map", title: "Mapa com carregamento tardio", status: lazyMaps.length === maps.length ? "pass" : "warning",
          message: lazyMaps.length === maps.length ? "O mapa do Google carrega só quando aparece na tela." : "O mapa do Google carrega junto com a página.",
          recommendation: lazyMaps.length === maps.length ? undefined : 'Adicione loading="lazy" no iframe do mapa: ele é pesado e atrasa o carregamento no celular.',
        });
      }
    }

    checks.push({
      id: "perf-cwv", title: "Core Web Vitals reais", status: "info",
      message: "Meça LCP, INP e CLS na aba Velocidade (PageSpeed, celular).",
      recommendation: "Metas: LCP ≤ 2,5 s · INP ≤ 200 ms (substituiu o FID em 2024) · CLS ≤ 0,1, sempre no celular.",
    });

    return checks;
  },
};
