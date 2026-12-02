import { visibleText, wordCount } from "../text";
import type { Analyzer, Check } from "../types";

/** Aula: Checklist de Page Headers */
export const conteudo: Analyzer = {
  id: "conteudo",
  title: "Page Headers (H1–H6)",
  description: "Estrutura de títulos da página, volume de texto e coerência com o title.",
  module: "Onpage",
  run(ctx) {
    const { $ } = ctx;
    const checks: Check[] = [];

    const h1s = $("h1")
      .map((_, el) => $(el).text().replace(/\s+/g, " ").trim())
      .get();
    checks.push({
      id: "h1", title: "H1 da home",
      status: h1s.length === 1 ? "pass" : h1s.length === 0 ? "fail" : "warning", weight: 3,
      message: h1s.length === 0 ? "Nenhum H1 encontrado." : h1s.length === 1 ? `H1: "${h1s[0]}"` : `${h1s.length} H1 encontrados.`,
      details: h1s.length > 1 ? h1s : undefined,
      recommendation:
        h1s.length === 0 ? "Cada página deve ter um H1 claro com a palavra-chave principal." : h1s.length > 1 ? "Prefira um único H1 por página e use H2/H3 para subtítulos." : undefined,
    });
    if (h1s[0] && (h1s[0].length < 10 || h1s[0].length > 80)) {
      checks.push({
        id: "h1-length", title: "Tamanho do H1", status: "warning", message: `O H1 tem ${h1s[0].length} caracteres.`,
        recommendation: "Um bom H1 tem entre 20 e 70 caracteres e descreve exatamente o assunto da página.",
      });
    }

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
      id: "heading-hierarchy", title: "Hierarquia de headings",
      status: levels.length === 0 ? "fail" : skips.length === 0 ? "pass" : "warning",
      message: levels.length === 0 ? "Nenhum heading encontrado." : skips.length === 0 ? `Hierarquia correta. ${counts}` : `${skips.length} salto(s) de nível. ${counts}`,
      details: skips.length ? [...new Set(skips)] : undefined,
      recommendation: skips.length ? "Não pule níveis (ex.: H2 direto para H4). A hierarquia ajuda o Google a entender os tópicos." : undefined,
    });

    const h2 = levels.filter((l) => l === 2).length;
    checks.push({
      id: "h2", title: "Subtítulos (H2)", status: h2 >= 2 ? "pass" : "warning",
      message: `${h2} subtítulo(s) H2 na página.`,
      recommendation: h2 < 2 ? "Divida o conteúdo em seções com H2 (ex.: serviços, diferenciais, depoimentos, perguntas frequentes)." : undefined,
    });

    // Texto visível
    const text = visibleText($);
    const words = wordCount(text);
    checks.push({
      id: "word-count", title: "Quantidade de conteúdo (home)",
      status: words >= 300 ? "pass" : words >= 150 ? "warning" : "fail", weight: 2,
      message: `${words} palavras de texto visível.`,
      recommendation: words < 300 ? "Páginas com pouco texto ('thin content') têm dificuldade para ranquear. Explique serviços, diferenciais, região atendida e dúvidas frequentes." : undefined,
    });

    // Páginas internas
    const ok = ctx.pages.slice(1).filter((p) => p.status === 200 && !p.noindex);
    if (ok.length) {
      const noH1 = ok.filter((p) => p.h1.length === 0).map((p) => p.url);
      const multiH1 = ok.filter((p) => p.h1.length > 1).map((p) => `${p.h1.length} H1 — ${p.url}`);
      const thin = ok.filter((p) => p.wordCount < 200).map((p) => `${p.wordCount} palavras — ${p.url}`);
      checks.push({
        id: "pages-h1", title: "H1 nas páginas internas", status: noH1.length === 0 ? (multiH1.length ? "warning" : "pass") : "fail", weight: 2,
        message: `${noH1.length} página(s) sem H1 e ${multiH1.length} com mais de um, de ${ok.length} analisadas.`,
        details: [...noH1.map((u) => `sem H1 — ${u}`), ...multiH1],
        recommendation: noH1.length || multiH1.length ? "Cada página precisa de exatamente um H1 próprio." : undefined,
      });
      checks.push({
        id: "pages-thin", title: "Páginas com pouco conteúdo", status: thin.length === 0 ? "pass" : thin.length / ok.length > 0.4 ? "fail" : "warning",
        message: thin.length ? `${thin.length} de ${ok.length} páginas com menos de 200 palavras.` : "Todas as páginas analisadas têm conteúdo razoável.",
        details: thin, recommendation: thin.length ? "Amplie o conteúdo dessas páginas ou junte páginas parecidas em uma só mais completa." : undefined,
      });
    }

    // Título x H1
    const title = $("title").first().text().toLowerCase();
    if (title && h1s[0]) {
      const tw = new Set(title.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3));
      const common = h1s[0].toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3 && tw.has(w));
      checks.push({
        id: "title-h1", title: "Coerência Title × H1", status: common.length > 0 ? "pass" : "warning",
        message: common.length ? `Palavras em comum: ${[...new Set(common)].join(", ")}.` : "Title e H1 não compartilham palavras relevantes.",
        recommendation: common.length ? undefined : "Title e H1 devem reforçar o mesmo tema/palavra-chave.",
      });
    }

    return checks;
  },
};
