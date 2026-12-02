import type { Analyzer, Check } from "../types";

export const conteudo: Analyzer = {
  id: "conteudo",
  title: "Conteúdo e Headings",
  description: "Estrutura de títulos (H1–H6), volume de texto e organização do conteúdo.",
  run(ctx) {
    const { $ } = ctx;
    const checks: Check[] = [];

    const h1s = $("h1")
      .map((_, el) => $(el).text().replace(/\s+/g, " ").trim())
      .get();
    checks.push({
      id: "h1",
      title: "H1",
      status: h1s.length === 1 ? "pass" : h1s.length === 0 ? "fail" : "warning",
      weight: 3,
      message:
        h1s.length === 0 ? "Nenhum H1 encontrado." : h1s.length === 1 ? `H1: "${h1s[0]}"` : `${h1s.length} H1 encontrados.`,
      details: h1s.length > 1 ? h1s : undefined,
      recommendation:
        h1s.length === 0
          ? "Cada página deve ter um H1 claro com a palavra-chave principal."
          : h1s.length > 1
            ? "Prefira um único H1 por página e use H2/H3 para subtítulos."
            : undefined,
    });

    // Hierarquia
    const levels = $("h1,h2,h3,h4,h5,h6")
      .map((_, el) => Number(el.tagName.substring(1)))
      .get() as number[];
    const skips: string[] = [];
    for (let i = 1; i < levels.length; i++) {
      if (levels[i] > levels[i - 1] + 1) skips.push(`H${levels[i - 1]} → H${levels[i]}`);
    }
    const counts = [1, 2, 3, 4, 5, 6].map((n) => `H${n}: ${levels.filter((l) => l === n).length}`).join(" · ");
    checks.push({
      id: "heading-hierarchy",
      title: "Hierarquia de headings",
      status: levels.length === 0 ? "fail" : skips.length === 0 ? "pass" : "warning",
      message: levels.length === 0 ? "Nenhum heading encontrado." : skips.length === 0 ? `Hierarquia correta. ${counts}` : `${skips.length} salto(s) de nível. ${counts}`,
      details: skips.length ? [...new Set(skips)] : undefined,
      recommendation: skips.length ? "Não pule níveis (ex.: H2 direto para H4). A hierarquia ajuda o Google a entender os tópicos." : undefined,
    });

    // Texto visível
    const body = $("body").clone();
    body.find("script,style,noscript,svg,iframe,template").remove();
    const text = body.text().replace(/\s+/g, " ").trim();
    const words = text ? text.split(" ").filter((w) => /\p{L}/u.test(w)).length : 0;
    checks.push({
      id: "word-count",
      title: "Quantidade de conteúdo",
      status: words >= 300 ? "pass" : words >= 150 ? "warning" : "fail",
      weight: 2,
      message: `${words} palavras de texto visível.`,
      recommendation: words < 300 ? "Páginas com pouco texto ('thin content') têm dificuldade para ranquear. Explique serviços, diferenciais, região atendida e dúvidas frequentes." : undefined,
    });

    const ratio = ctx.html.length ? (text.length / ctx.html.length) * 100 : 0;
    checks.push({
      id: "text-ratio",
      title: "Proporção texto/código",
      status: ratio >= 10 ? "pass" : ratio >= 5 ? "warning" : "info",
      message: `${ratio.toFixed(1)}% do HTML é texto visível.`,
      recommendation: ratio < 10 ? "Muito código para pouco conteúdo. Considere mais texto útil ou HTML mais enxuto." : undefined,
    });

    // Título x H1 (palavras em comum)
    const title = $("title").first().text().toLowerCase();
    if (title && h1s[0]) {
      const tw = new Set(title.split(/\W+/u).filter((w) => w.length > 3));
      const common = h1s[0]
        .toLowerCase()
        .split(/\W+/u)
        .filter((w) => w.length > 3 && tw.has(w));
      checks.push({
        id: "title-h1",
        title: "Coerência Title × H1",
        status: common.length > 0 ? "pass" : "warning",
        message: common.length ? `Palavras em comum: ${[...new Set(common)].join(", ")}.` : "Title e H1 não compartilham palavras relevantes.",
        recommendation: common.length ? undefined : "Title e H1 devem reforçar o mesmo tema/palavra-chave.",
      });
    }

    return checks;
  },
};
