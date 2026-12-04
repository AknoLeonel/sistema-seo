import type { Analyzer, Check, PageData } from "../types";

function duplicates(pages: PageData[], pick: (p: PageData) => string | null): string[] {
  const map = new Map<string, string[]>();
  for (const p of pages) {
    if (p.status !== 200 || p.noindex) continue;
    const v = pick(p)?.trim().toLowerCase();
    if (!v) continue;
    map.set(v, [...(map.get(v) || []), p.url]);
  }
  return [...map.entries()].filter(([, urls]) => urls.length > 1).map(([v, urls]) => `"${v}" → ${urls.length} páginas: ${urls.join(", ")}`);
}

/** Aulas: Checklist de Títulos, Checklist de Meta-Description */
export const onPage: Analyzer = {
  id: "on-page",
  title: "Títulos e Meta Description",
  description: "O que aparece no resultado do Google: título (title), descrição, canonical e indexação.",
  module: "Onpage",
  run(ctx) {
    const { $ } = ctx;
    const checks: Check[] = [];
    const brand = (ctx.url.hostname.replace(/^www\./, "").split(".")[0] || "").toLowerCase();

    // Title
    const titles = $("head title");
    const title = titles.first().text().trim();
    if (!title) {
      checks.push({
        id: "title", title: "Title da home", status: "fail", weight: 3, message: "A página não tem <title>.",
        recommendation: "O title é o texto azul do resultado no Google. Crie um título único com a palavra-chave principal (30–60 caracteres).",
      });
    } else {
      const len = title.length;
      checks.push({
        id: "title", title: "Title da home",
        status: len >= 30 && len <= 60 ? "pass" : len < 15 || len > 75 ? "fail" : "warning",
        weight: 3,
        message: `"${title}" (${len} caracteres).`,
        recommendation:
          len < 30 ? "Título curto: inclua palavra-chave + diferencial/cidade + marca." : len > 60 ? "Título longo: o Google corta por volta de 60 caracteres (~600px)." : undefined,
      });
      if (brand.length > 2) {
        const hasBrand = title.toLowerCase().replace(/[^a-z0-9]/g, "").includes(brand.replace(/[^a-z0-9]/g, ""));
        checks.push({
          id: "title-brand", title: "Marca no título", status: hasBrand ? "pass" : "info",
          message: hasBrand ? "O nome da marca aparece no título." : "O nome do domínio não aparece no título.",
          recommendation: hasBrand ? undefined : "Padrão recomendado: 'Palavra-chave principal | Marca'.",
        });
      }
      if (/^(home|início|inicio|página inicial|bem[- ]vindo)/i.test(title)) {
        checks.push({
          id: "title-generic", title: "Título genérico", status: "warning", message: `O título começa com "${title.split(/[|\-–]/)[0].trim()}".`,
          recommendation: "Palavras como 'Home' ou 'Bem-vindo' desperdiçam o início do título. Comece pela palavra-chave.",
        });
      }
    }
    if (titles.length > 1) {
      checks.push({ id: "title-multiple", title: "Mais de um <title>", status: "warning", message: `Encontradas ${titles.length} tags <title>.`, recommendation: "Mantenha apenas uma." });
    }

    // Meta description
    const desc = $('meta[name="description"]').attr("content")?.trim();
    if (!desc) {
      checks.push({
        id: "description", title: "Meta description da home", status: "fail", weight: 2, message: "Meta description ausente.",
        recommendation: "Escreva um resumo persuasivo (70–155 caracteres) com benefício, com palavra-chave e chamada para ação. Ela influencia a taxa de clique (CTR).",
      });
    } else {
      const len = desc.length;
      const hasCta = /(confira|saiba|conheça|peça|solicite|agende|ligue|fale|compre|aproveite|descubra|acesse|veja|garanta|entre em contato|orçamento)/i.test(desc);
      checks.push({
        id: "description", title: "Meta description da home",
        status: len >= 70 && len <= 155 ? "pass" : "warning", weight: 2,
        message: `"${desc}" (${len} caracteres).`,
        recommendation: len < 70 ? "Descrição curta: use de 70 a 155 caracteres com benefício + chamada para ação." : len > 155 ? "Descrição longa: o limite é ~155 caracteres; o restante é cortado no Google." : undefined,
      });
      checks.push({
        id: "description-cta", title: "Chamada para ação na descrição", status: hasCta ? "pass" : "warning",
        message: hasCta ? "A descrição tem chamada para ação." : "A descrição não tem chamada para ação.",
        recommendation: hasCta ? undefined : "Termine com um convite: 'Peça seu orçamento', 'Agende agora', 'Confira'.",
      });
    }

    // Todas as páginas rastreadas
    const ok = ctx.pages.filter((p) => p.status === 200 && !p.noindex);
    if (ok.length > 1) {
      const noTitle = ok.filter((p) => !p.title).map((p) => p.url);
      const noDesc = ok.filter((p) => !p.description).map((p) => p.url);
      const longTitle = ok.filter((p) => p.title && p.title.length > 65).map((p) => `${p.title!.length} car. — ${p.url}`);
      checks.push({
        id: "pages-title", title: "Páginas sem title", status: noTitle.length ? "fail" : "pass", weight: 2,
        message: noTitle.length ? `${noTitle.length} de ${ok.length} páginas sem title.` : `Todas as ${ok.length} páginas analisadas têm title.`,
        details: noTitle, recommendation: noTitle.length ? "Toda página precisa de um title único." : undefined,
      });
      if (longTitle.length) {
        checks.push({ id: "pages-title-long", title: "Títulos longos", status: "warning", message: `${longTitle.length} página(s) com título acima de 65 caracteres.`, details: longTitle, recommendation: "Encurte para até 60 caracteres para não ser cortado." });
      }
      checks.push({
        id: "pages-description", title: "Páginas sem meta description", status: noDesc.length === 0 ? "pass" : noDesc.length / ok.length > 0.5 ? "fail" : "warning", weight: 2,
        message: noDesc.length ? `${noDesc.length} de ${ok.length} páginas sem meta description.` : `Todas as ${ok.length} páginas analisadas têm meta description.`,
        details: noDesc, recommendation: noDesc.length ? "Sem descrição o Google escolhe um trecho aleatório da página — geralmente pior para o clique." : undefined,
      });
      const dupT = duplicates(ok, (p) => p.title);
      const dupD = duplicates(ok, (p) => p.description);
      checks.push({
        id: "dup-title", title: "Títulos duplicados", status: dupT.length ? "fail" : "pass", weight: 2,
        message: dupT.length ? `${dupT.length} título(s) repetido(s) em várias páginas.` : "Nenhum título duplicado.",
        details: dupT, recommendation: dupT.length ? "Páginas com o mesmo título competem entre si (canibalização). Cada página deve ter seu próprio foco." : undefined,
      });
      checks.push({
        id: "dup-description", title: "Descrições duplicadas", status: dupD.length ? "warning" : "pass",
        message: dupD.length ? `${dupD.length} descrição(ões) repetida(s).` : "Nenhuma descrição duplicada.",
        details: dupD, recommendation: dupD.length ? "Escreva uma descrição específica para cada página." : undefined,
      });
    }

    // Canonical
    const canonical = $('link[rel="canonical"]').attr("href");
    if (!canonical) {
      checks.push({
        id: "canonical", title: "Canonical", status: "warning", message: "Tag canonical não encontrada.",
        recommendation: "A canonical indica a versão oficial da página e evita conteúdo duplicado (com/sem www, parâmetros de anúncio como ?utm= e ?gclid=).",
      });
    } else {
      let abs = canonical;
      try {
        abs = new URL(canonical, ctx.finalUrl).toString();
      } catch {}
      const same = abs.replace(/\/$/, "") === ctx.finalUrl.replace(/\/$/, "");
      checks.push({
        id: "canonical", title: "Canonical", status: same ? "pass" : "warning",
        message: same ? "Canonical aponta para a própria página." : `Canonical aponta para outra URL: ${abs}`,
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
            id: "noindex", title: "Home liberada para o Google", status: "fail", weight: 3,
            message: "A página está marcada como NOINDEX — o Google não vai mostrá-la.",
            recommendation: "Remova o noindex da meta robots / X-Robots-Tag se a página deve aparecer no Google.",
          }
        : { id: "noindex", title: "Home liberada para o Google", status: "pass", weight: 3, message: "A página permite indexação." },
    );

    return checks;
  },
};
