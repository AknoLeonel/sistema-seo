import { fleschPt, visibleText } from "../text";
import type { Analyzer, Check } from "../types";

/** Aulas: Como escrever textos com foco em SEO, Revisão de Conteúdo, Ciclo de Conteúdo, Aparência do conteúdo */
export const qualidadeConteudo: Analyzer = {
  id: "qualidade-conteudo",
  title: "Qualidade e Ciclo do Conteúdo",
  description: "Legibilidade do texto, aparência (parágrafos, listas, imagens), atualização e frequência de publicação.",
  module: "Conteúdo",
  run(ctx) {
    const { $ } = ctx;
    const checks: Check[] = [];
    const text = visibleText($);

    // Legibilidade
    const pText = $("p").map((_, el) => $(el).text().replace(/\s+/g, " ").trim()).get().filter((t) => t.length > 40).join(". ");
    const read = fleschPt(pText || text);
    if (read) {
      const label = read.score >= 75 ? "fácil" : read.score >= 50 ? "razoável" : read.score >= 25 ? "difícil" : "muito difícil";
      checks.push({
        id: "readability", title: "Legibilidade (Flesch PT)", status: read.score >= 50 ? "pass" : read.score >= 30 ? "warning" : "fail",
        message: `Índice ${read.score}/100 — leitura ${label}. Média de ${read.avgSentence} palavras por frase.`,
        recommendation: read.score < 50 ? "Use frases curtas (até ~20 palavras), palavras simples e voz ativa. Texto fácil prende o leitor e converte mais." : undefined,
      });
    }

    // Aparência
    const paragraphs = $("p").map((_, el) => $(el).text().replace(/\s+/g, " ").trim().split(" ").length).get();
    const longP = paragraphs.filter((n) => n > 120).length;
    checks.push({
      id: "paragraphs", title: "Tamanho dos parágrafos", status: longP === 0 ? "pass" : "warning",
      message: longP ? `${longP} parágrafo(s) com mais de 120 palavras.` : `${paragraphs.length} parágrafos, nenhum muito longo.`,
      recommendation: longP ? "Quebre parágrafos longos em blocos de 3–4 linhas: a maioria lê no celular." : undefined,
    });
    const lists = $("main ul, main ol, article ul, article ol, .content ul, section ul").filter((_, el) => $(el).find("li").length >= 2 && $(el).closest("nav,header,footer").length === 0).length;
    const strong = $("p strong, p b").length;
    checks.push({
      id: "formatting", title: "Formatação escaneável", status: lists > 0 || strong > 2 ? "pass" : "warning",
      message: `${lists} lista(s) no conteúdo e ${strong} destaque(s) em negrito.`,
      recommendation: lists > 0 || strong > 2 ? undefined : "Use listas, negrito nos pontos-chave e subtítulos: o visitante escaneia antes de ler.",
    });
    const words = text.split(" ").length;
    const imgs = $("main img, article img, section img").length || $("img").length;
    checks.push({
      id: "media", title: "Imagens ao longo do texto", status: imgs > 0 && words / Math.max(imgs, 1) < 400 ? "pass" : "warning",
      message: `${imgs} imagem(ns) para ${words} palavras.`,
      recommendation: imgs === 0 || words / imgs >= 400 ? "Intercale imagens/vídeos a cada ~300 palavras para deixar o conteúdo mais agradável." : undefined,
    });
    const video = $('iframe[src*="youtube"], iframe[src*="vimeo"], video').length;
    checks.push({
      id: "video", title: "Vídeo", status: "info", message: video ? `${video} vídeo(s) na página.` : "Nenhum vídeo na página.",
      recommendation: video ? undefined : "Um vídeo curto (institucional ou de serviço) aumenta o tempo de permanência e pode ranquear no YouTube.",
    });

    // Revisão de conteúdo: data/copyright
    const year = new Date().getFullYear();
    const footer = $("footer").text() || text.slice(-1500);
    const yearMatch = footer.match(/(?:©|copyright|direitos)[^0-9]{0,40}(?:\d{4}\s*[-–]\s*)?(\d{4})/i);
    if (yearMatch) {
      const y = Number(yearMatch[1]);
      checks.push({
        id: "copyright", title: "Ano no rodapé", status: y >= year - 1 ? "pass" : "warning",
        message: `Rodapé mostra ${y}.`,
        recommendation: y >= year - 1 ? undefined : "Ano desatualizado passa a impressão de site abandonado. Atualize (ou use o ano automático).",
      });
    }

    // Ciclo de conteúdo: blog e frequência
    if (ctx.mode === "full") {
      const dates = [
        ...(ctx.sitemap?.urls || []).map((u) => u.lastmod),
        ctx.feed?.lastDate ?? undefined,
      ]
        .filter((d): d is string => !!d)
        .map((d) => new Date(d))
        .filter((d) => !isNaN(d.getTime()) && d.getTime() <= Date.now() + 86400000);
      const last = dates.sort((a, b) => b.getTime() - a.getTime())[0];
      const hasBlog = !!ctx.feed || ctx.pages.some((p) => /\/(blog|artigos?|noticias|dicas)(\/|$)/i.test(p.url)) || (ctx.sitemap?.urls || []).some((u) => /\/(blog|artigos?|noticias|dicas)\//i.test(u.loc));

      checks.push({
        id: "blog", title: "Blog / produção de conteúdo", status: hasBlog ? "pass" : "warning", weight: 2,
        message: hasBlog ? `Blog/conteúdo encontrado${ctx.feed ? ` (feed RSS com ${ctx.feed.itemCount} itens)` : ""}.` : "Nenhum blog ou seção de conteúdo encontrada.",
        recommendation: hasBlog ? undefined : "Conteúdo recorrente (blog) é o que traz tráfego orgânico de topo de funil e baixa o custo por lead. Comece com 2 artigos por mês respondendo dúvidas dos clientes.",
      });
      if (last) {
        const days = Math.floor((Date.now() - last.getTime()) / 86400000);
        checks.push({
          id: "freshness", title: "Última atualização de conteúdo", status: days <= 60 ? "pass" : days <= 180 ? "warning" : "fail",
          message: `Última atualização detectada há ${days} dias (${last.toLocaleDateString("pt-BR")}).`,
          recommendation: days > 60 ? "Mantenha um calendário editorial: publique e revise páginas antigas regularmente. O Google favorece sites ativos." : undefined,
        });
      } else {
        checks.push({ id: "freshness", title: "Última atualização de conteúdo", status: "info", message: "Não foi possível identificar datas de publicação (sem lastmod no sitemap e sem feed)." });
      }
    }

    return checks;
  },
};
