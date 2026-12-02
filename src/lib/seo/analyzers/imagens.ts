import type { Analyzer, Check } from "../types";

export const imagens: Analyzer = {
  id: "imagens",
  title: "Imagens",
  description: "Texto alternativo, formatos modernos, lazy loading e dimensões.",
  module: "Onpage",
  run(ctx) {
    const { $ } = ctx;
    const imgs = $("img").toArray();
    if (imgs.length === 0) {
      return [{ id: "images", title: "Imagens", status: "info", message: "Nenhuma tag <img> encontrada na página." }];
    }
    const src = (el: (typeof imgs)[number]) =>
      $(el).attr("src") || $(el).attr("data-src") || $(el).attr("srcset")?.split(" ")[0] || "(sem src)";

    const noAlt = imgs.filter((el) => $(el).attr("alt") === undefined);
    const emptyAlt = imgs.filter((el) => $(el).attr("alt")?.trim() === "");
    const lazy = imgs.filter((el) => $(el).attr("loading") === "lazy" || $(el).attr("data-src"));
    const noDims = imgs.filter((el) => !$(el).attr("width") || !$(el).attr("height"));
    // SVG e data: URIs não entram na conta de formato (vetores/inline já são leves)
    const raster = imgs.filter((el) => !/\.svg(\?|$)|^data:/i.test(src(el)));
    const modern = raster.filter(
      (el) =>
        /\.(webp|avif)(\?|$)/i.test(src(el)) ||
        /\/_next\/image|[?&](format|fm)=(webp|avif)|auto=format/i.test(src(el)) ||
        $(el).parent("picture").length > 0,
    );

    const checks: Check[] = [];
    const pctAlt = noAlt.length / imgs.length;
    checks.push({
      id: "alt",
      title: "Texto alternativo (alt)",
      status: noAlt.length === 0 ? "pass" : pctAlt <= 0.2 ? "warning" : "fail",
      weight: 2,
      message:
        noAlt.length === 0
          ? `Todas as ${imgs.length} imagens têm atributo alt.`
          : `${noAlt.length} de ${imgs.length} imagens sem atributo alt.`,
      details: noAlt.slice(0, 20).map(src),
      recommendation: noAlt.length ? "Descreva cada imagem no alt (com palavra-chave quando fizer sentido). Ajuda no Google Imagens e acessibilidade." : undefined,
    });
    if (emptyAlt.length) {
      checks.push({
        id: "alt-empty",
        title: "Alt vazio",
        status: "info",
        message: `${emptyAlt.length} imagem(ns) com alt="" (ok apenas para imagens decorativas).`,
        details: emptyAlt.slice(0, 20).map(src),
      });
    }

    if (raster.length === 0) {
      checks.push({ id: "modern-format", title: "Formatos modernos (WebP/AVIF)", status: "pass", message: "Só há imagens vetoriais (SVG) ou inline." });
    } else {
      const ok = modern.length / raster.length >= 0.5;
      checks.push({
        id: "modern-format",
        title: "Formatos modernos (WebP/AVIF)",
        status: ok ? "pass" : "warning",
        message: `${modern.length} de ${raster.length} imagens (não-SVG) em WebP/AVIF ou otimizadas.`,
        details: ok ? undefined : raster.filter((el) => !modern.includes(el)).slice(0, 20).map(src),
        recommendation: ok ? undefined : "Converta JPG/PNG para WebP ou AVIF: arquivos até 30–50% menores.",
      });
    }

    checks.push({
      id: "lazy",
      title: "Lazy loading",
      status: imgs.length <= 3 || lazy.length > 0 ? "pass" : "warning",
      message: `${lazy.length} de ${imgs.length} imagens com carregamento tardio.`,
      recommendation: imgs.length > 3 && lazy.length === 0 ? 'Use loading="lazy" nas imagens abaixo da dobra para acelerar a página.' : undefined,
    });

    checks.push({
      id: "dimensions",
      title: "Largura/altura definidas",
      status: noDims.length === 0 ? "pass" : noDims.length / imgs.length <= 0.3 ? "warning" : "fail",
      message: `${noDims.length} de ${imgs.length} imagens sem width/height.`,
      details: noDims.slice(0, 20).map(src),
      recommendation: noDims.length ? "Definir width e height evita que o layout 'pule' (CLS — Core Web Vitals)." : undefined,
    });

    return checks;
  },
};
