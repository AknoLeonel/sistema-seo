import { isBrokenLink, UNVERIFIABLE_STATUS } from "../http";
import type { Analyzer, Check } from "../types";

const GENERIC_ANCHORS = ["clique aqui", "saiba mais", "aqui", "leia mais", "veja mais", "click here", "read more", "mais", "link", "acesse", "confira"];

/** Aulas: Links Quebrados, Tipos de links */
export const links: Analyzer = {
  id: "links",
  title: "Links e Links Quebrados",
  description: "Links internos, externos, links quebrados (404) e tipos de link (dofollow, nofollow, sponsored, ugc).",
  module: "Onpage",
  run(ctx) {
    const home = ctx.pages[0];
    const all = ctx.pages.flatMap((p) => p.links);
    const internal = [...new Set(home.links.filter((l) => l.internal).map((l) => l.href))];
    const externalLinks = home.links.filter((l) => !l.internal);
    const external = [...new Set(externalLinks.map((l) => l.href))];
    const nofollowInternal = [...new Set(all.filter((l) => l.internal && l.rel.includes("nofollow")).map((l) => l.href))];
    const emptyAnchor = [...new Set(home.links.filter((l) => !l.anchor).map((l) => l.href))];
    const generic = [...new Set(home.links.filter((l) => GENERIC_ANCHORS.includes(l.anchor.toLowerCase())).map((l) => `"${l.anchor}" → ${l.href}`))];
    const checks: Check[] = [];

    // Links quebrados
    if (ctx.mode === "full") {
      const broken = ctx.linkStatuses.filter(isBrokenLink);
      const blocked = ctx.linkStatuses.filter((l) => UNVERIFIABLE_STATUS.has(l.status) || (l.status === 0 && !isBrokenLink(l)));
      const brokenInternal = broken.filter((b) => b.internal);
      const brokenExternal = broken.filter((b) => !b.internal);
      const checked = ctx.linkStatuses.length + ctx.pages.length;
      checks.push({
        id: "broken-internal", title: "Links internos quebrados", status: brokenInternal.length === 0 ? "pass" : "fail", weight: 3,
        message: brokenInternal.length ? `${brokenInternal.length} link(s) interno(s) com erro.` : `Nenhum link interno quebrado (${checked} URLs verificadas).`,
        details: brokenInternal.map((b) => `${b.status || b.error} — ${b.url} (em ${b.foundOn})`),
        recommendation: brokenInternal.length ? "Links quebrados frustram o visitante e desperdiçam autoridade. Corrija o endereço ou crie um redirecionamento 301." : undefined,
      });
      checks.push({
        id: "broken-external", title: "Links externos quebrados", status: brokenExternal.length === 0 ? "pass" : "warning",
        message: brokenExternal.length ? `${brokenExternal.length} link(s) externo(s) quebrado(s).` : "Nenhum link externo quebrado entre os verificados.",
        details: brokenExternal.map((b) => `${b.status || b.error} — ${b.url} (em ${b.foundOn})`),
        recommendation: brokenExternal.length ? "Atualize ou remova links para sites que não existem mais." : undefined,
      });
      if (blocked.length) {
        checks.push({
          id: "links-unverified", title: "Links não verificáveis", status: "info",
          message: `${blocked.length} link(s) não puderam ser verificados (o servidor bloqueou, limitou as requisições ou demorou).`,
          details: blocked.slice(0, 20).map((b) => `${b.status || b.error} — ${b.url}`),
          recommendation: "Abra esses links no navegador para conferir. Se o site usa proteção anti-robô (Cloudflare, firewall), ela pode também atrapalhar o Googlebot: confira no Search Console > Configurações > Estatísticas de rastreamento.",
        });
      }
    }

    checks.push({
      id: "internal", title: "Links internos (home)",
      status: internal.length >= 5 ? "pass" : internal.length >= 1 ? "warning" : "fail", weight: 2,
      message: `${internal.length} links internos únicos na home.`,
      details: internal.slice(0, 40),
      recommendation: internal.length < 5 ? "Links internos distribuem autoridade e ajudam o Google a descobrir as páginas. Linke serviços, blog e contato." : undefined,
    });

    // Tipos de link (externos)
    const types = { dofollow: 0, nofollow: 0, sponsored: 0, ugc: 0 };
    for (const l of externalLinks) {
      if (l.rel.includes("sponsored")) types.sponsored++;
      else if (l.rel.includes("ugc")) types.ugc++;
      else if (l.rel.includes("nofollow")) types.nofollow++;
      else types.dofollow++;
    }
    checks.push({
      id: "link-types", title: "Tipos de links externos", status: "info",
      message: `${external.length} externos únicos — dofollow: ${types.dofollow} · nofollow: ${types.nofollow} · sponsored: ${types.sponsored} · ugc: ${types.ugc}`,
      details: external.slice(0, 40),
      recommendation: "Links pagos/patrocinados devem usar rel=\"sponsored\"; comentários de usuários, rel=\"ugc\".",
    });

    const blankNoOpener = ctx.$('a[target="_blank"]').filter((_, el) => {
      const rel = (ctx.$(el).attr("rel") || "").toLowerCase();
      return !rel.includes("noopener") && !rel.includes("noreferrer");
    }).length;
    if (blankNoOpener > 0) {
      checks.push({
        id: "noopener", title: "Links em nova aba sem noopener", status: "info", message: `${blankNoOpener} link(s) com target=_blank sem rel="noopener".`,
        recommendation: "Adicione rel=\"noopener\" por segurança e desempenho.",
      });
    }

    if (nofollowInternal.length) {
      checks.push({
        id: "nofollow-internal", title: "Nofollow em links internos", status: "warning",
        message: `${nofollowInternal.length} link(s) internos com nofollow.`, details: nofollowInternal.slice(0, 20),
        recommendation: "Não use nofollow em links para o próprio site: isso desperdiça autoridade interna.",
      });
    }

    checks.push({
      id: "empty-anchor", title: "Links sem texto", status: emptyAnchor.length === 0 ? "pass" : "warning",
      message: emptyAnchor.length === 0 ? "Todos os links têm texto âncora." : `${emptyAnchor.length} link(s) sem texto âncora.`,
      details: emptyAnchor.slice(0, 20),
      recommendation: emptyAnchor.length ? "Links sem texto não passam contexto ao Google. Adicione texto ou aria-label." : undefined,
    });

    checks.push({
      id: "generic-anchor", title: "Âncoras genéricas", status: generic.length === 0 ? "pass" : "warning",
      message: generic.length === 0 ? "Nenhuma âncora genérica encontrada." : `${generic.length} âncora(s) genérica(s) ("clique aqui", "saiba mais"...).`,
      details: generic.slice(0, 20),
      recommendation: generic.length ? "Troque por textos descritivos, ex.: 'conheça nossos serviços de troca de óleo'." : undefined,
    });

    return checks;
  },
};
