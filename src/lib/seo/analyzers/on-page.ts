import type { Analyzer, Check } from "../types";

export const onPage: Analyzer = {
  id: "on-page",
  title: "Meta tags (On-page)",
  description: "Título, descrição, canonical e diretivas que aparecem no Google.",
  run(ctx) {
    const { $ } = ctx;
    const checks: Check[] = [];

    // Title
    const titles = $("head title");
    const title = titles.first().text().trim();
    if (!title) {
      checks.push({
        id: "title",
        title: "Title",
        status: "fail",
        weight: 3,
        message: "A página não tem <title>.",
        recommendation: "O title é o texto azul do resultado no Google. Crie um título único com a palavra-chave principal (30–60 caracteres).",
      });
    } else {
      const len = title.length;
      checks.push({
        id: "title",
        title: "Title",
        status: len >= 30 && len <= 60 ? "pass" : len < 15 || len > 75 ? "fail" : "warning",
        weight: 3,
        message: `"${title}" (${len} caracteres).`,
        recommendation:
          len < 30 ? "Título curto: aproveite para incluir palavra-chave + diferencial/cidade." : len > 60 ? "Título longo: o Google corta por volta de 60 caracteres." : undefined,
      });
    }
    if (titles.length > 1) {
      checks.push({ id: "title-multiple", title: "Títulos duplicados", status: "warning", message: `Encontradas ${titles.length} tags <title>.`, recommendation: "Mantenha apenas uma." });
    }

    // Meta description
    const desc = $('meta[name="description"]').attr("content")?.trim();
    if (!desc) {
      checks.push({
        id: "description",
        title: "Meta description",
        status: "fail",
        weight: 2,
        message: "Meta description ausente.",
        recommendation: "Escreva um resumo persuasivo (70–160 caracteres) com chamada para ação. Ela influencia a taxa de clique (CTR).",
      });
    } else {
      const len = desc.length;
      checks.push({
        id: "description",
        title: "Meta description",
        status: len >= 70 && len <= 160 ? "pass" : "warning",
        weight: 2,
        message: `"${desc}" (${len} caracteres).`,
        recommendation: len < 70 ? "Descrição curta: use até 160 caracteres." : len > 160 ? "Descrição longa: o Google corta após ~160 caracteres." : undefined,
      });
    }

    // Canonical
    const canonical = $('link[rel="canonical"]').attr("href");
    if (!canonical) {
      checks.push({
        id: "canonical",
        title: "Canonical",
        status: "warning",
        message: "Tag canonical não encontrada.",
        recommendation: "A canonical indica a versão oficial da página e evita conteúdo duplicado (ex.: com/sem www, parâmetros).",
      });
    } else {
      let abs = canonical;
      try {
        abs = new URL(canonical, ctx.finalUrl).toString();
      } catch {}
      const same = abs.replace(/\/$/, "") === ctx.finalUrl.replace(/\/$/, "");
      checks.push({
        id: "canonical",
        title: "Canonical",
        status: same ? "pass" : "warning",
        message: same ? `Canonical aponta para a própria página.` : `Canonical aponta para outra URL: ${abs}`,
        recommendation: same ? undefined : "Confirme se é intencional; se não, a página pode não ser indexada.",
      });
    }

    // Robots meta / header
    const robotsMeta = ($('meta[name="robots"]').attr("content") || "").toLowerCase();
    const xRobots = (ctx.headers["x-robots-tag"] || "").toLowerCase();
    const noindex = robotsMeta.includes("noindex") || xRobots.includes("noindex");
    checks.push(
      noindex
        ? {
            id: "noindex",
            title: "Indexação permitida",
            status: "fail",
            weight: 3,
            message: "A página está marcada como NOINDEX — o Google não vai mostrá-la.",
            recommendation: "Remova o noindex da meta robots / X-Robots-Tag se a página deve aparecer no Google.",
          }
        : { id: "noindex", title: "Indexação permitida", status: "pass", weight: 3, message: "A página permite indexação." },
    );

    // Favicon
    const favicon = $('link[rel~="icon"]').length > 0;
    checks.push(
      favicon
        ? { id: "favicon", title: "Favicon", status: "pass", message: "Favicon declarado." }
        : { id: "favicon", title: "Favicon", status: "warning", message: "Favicon não declarado no HTML.", recommendation: "O favicon aparece nos resultados mobile do Google." },
    );

    return checks;
  },
};
