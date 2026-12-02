import type { Analyzer, Check } from "../types";

/** Aulas: Breadcrumbs, Paginação, Planejamento de Páginas */
export const navegacao: Analyzer = {
  id: "navegacao",
  title: "Estrutura, Breadcrumbs e Paginação",
  description: "Menu, rodapé, migalhas de pão (breadcrumbs), paginação e páginas essenciais do site.",
  module: "Onpage",
  run(ctx) {
    const { $ } = ctx;
    const checks: Check[] = [];

    const navLinks = $("nav a[href], header a[href]").length;
    checks.push({
      id: "menu", title: "Menu de navegação", status: navLinks >= 3 ? "pass" : "warning",
      message: navLinks >= 3 ? `Menu com ${navLinks} links.` : "Não foi encontrado um menu de navegação claro (<nav>/<header>).",
      recommendation: navLinks >= 3 ? undefined : "Um menu em HTML com as páginas principais ajuda o visitante e o Google a entender a estrutura do site.",
    });
    const footerLinks = $("footer a[href]").length;
    checks.push({
      id: "footer", title: "Rodapé com links", status: footerLinks >= 3 ? "pass" : "info",
      message: footerLinks ? `Rodapé com ${footerLinks} links.` : "Rodapé sem links (ou sem tag <footer>).",
    });

    // Breadcrumbs (em páginas internas)
    if (ctx.mode === "full") {
      const internals = ctx.pages.slice(1).filter((p) => p.status === 200);
      const withBc = internals.filter((p) => p.hasBreadcrumb);
      if (internals.length) {
        checks.push({
          id: "breadcrumbs", title: "Breadcrumbs (migalhas de pão)", status: withBc.length / internals.length >= 0.5 ? "pass" : withBc.length ? "warning" : "warning",
          message: `${withBc.length} de ${internals.length} páginas internas têm breadcrumb.`,
          recommendation: withBc.length / internals.length >= 0.5 ? undefined : "Breadcrumbs (Início > Serviços > Serviço X) melhoram a navegação e aparecem no Google. Use também o schema BreadcrumbList.",
        });
      }

      // Paginação
      const paged = ctx.pages.filter((p) => p.hasPagination);
      if (paged.length) {
        const pagedUrls = ctx.pages.filter((p) => /\/page\/\d+|[?&](page|pg|p)=\d+/i.test(p.url));
        const badCanon = pagedUrls.filter((p) => {
          if (!p.canonical) return false;
          try {
            return new URL(p.canonical, p.url).toString() !== p.url;
          } catch {
            return false;
          }
        });
        checks.push({
          id: "pagination", title: "Paginação", status: badCanon.length ? "warning" : "pass",
          message: `Paginação encontrada em ${paged.length} página(s)${badCanon.length ? `; ${badCanon.length} página(s) paginadas com canonical para a página 1` : ""}.`,
          details: badCanon.map((p) => `${p.url} → ${p.canonical}`),
          recommendation: badCanon.length
            ? "Cada página da paginação (página 2, 3...) deve ter canonical para ela mesma, senão os itens dessas páginas não são descobertos."
            : "Mantenha links normais (<a href>) entre as páginas da paginação; o Google não usa mais rel=next/prev, mas precisa conseguir seguir os links.",
        });
      } else {
        checks.push({ id: "pagination", title: "Paginação", status: "info", message: "Nenhuma paginação encontrada nas páginas analisadas.", recommendation: "Se o site tiver listagens longas (blog, produtos), use links normais entre as páginas 1, 2, 3..." });
      }
    }

    // Páginas essenciais (Planejamento de Páginas)
    const hrefs = [
      ...ctx.pages.flatMap((p) => p.links.filter((l) => l.internal).map((l) => `${l.href} ${l.anchor}`)),
      ...(ctx.sitemap?.urls || []).map((u) => u.loc),
    ]
      .join(" \n ")
      .toLowerCase();
    const essentials: [string, RegExp, boolean][] = [
      ["Sobre / Quem somos", /sobre|quem-somos|quem somos|empresa|about|nossa-historia/, true],
      ["Contato", /contato|fale-conosco|fale conosco|contact/, true],
      ["Serviços / Produtos", /servi[cç]os?|produtos?|solu[cç][oõ]es|loja|shop|catalogo|cardapio/, true],
      ["Blog / Conteúdo", /blog|artigos?|noticias|dicas|conteudos?/, false],
      ["Política de privacidade", /privacidade|privacy|lgpd/, false],
      ["Perguntas frequentes (FAQ)", /faq|perguntas|duvidas/, false],
      ["Depoimentos / Cases", /depoimentos|cases|clientes|portfolio|avalia/, false],
    ];
    const missing = essentials.filter(([, re]) => !re.test(hrefs));
    const missingCore = missing.filter(([, , core]) => core);
    checks.push({
      id: "essential-pages", title: "Páginas essenciais",
      status: missingCore.length ? "warning" : missing.length > 2 ? "warning" : "pass",
      message: missing.length ? `Não encontradas: ${missing.map(([n]) => n).join(", ")}.` : "Todas as páginas essenciais foram encontradas.",
      details: essentials.map(([n, re]) => `${re.test(hrefs) ? "✓" : "✗"} ${n}`),
      recommendation: missing.length
        ? "Planeje uma página dedicada para cada serviço/produto principal (cada uma focada em uma palavra-chave), além de Sobre, Contato e conteúdo (blog/FAQ)."
        : undefined,
    });

    const sitemapCount = ctx.sitemap?.urlCount ?? 0;
    checks.push({
      id: "site-size", title: "Tamanho do site", status: "info",
      message: `${sitemapCount ? `~${sitemapCount} URLs no sitemap · ` : ""}${ctx.pages.length} página(s) analisadas nesta auditoria.`,
      recommendation: "Compare com o número de páginas indexadas no Search Console (Páginas > Indexadas) para achar páginas fora do índice.",
    });

    return checks;
  },
};
