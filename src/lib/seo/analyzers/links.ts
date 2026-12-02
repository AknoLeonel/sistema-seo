import type { Analyzer, Check } from "../types";

const GENERIC_ANCHORS = ["clique aqui", "saiba mais", "aqui", "leia mais", "veja mais", "click here", "read more", "mais", "link"];

export const links: Analyzer = {
  id: "links",
  title: "Links",
  description: "Links internos, externos e qualidade dos textos âncora.",
  run(ctx) {
    const { $, url } = ctx;
    const internal: string[] = [];
    const external: string[] = [];
    const nofollowInternal: string[] = [];
    const emptyAnchor: string[] = [];
    const generic: string[] = [];

    $("a[href]").each((_, el) => {
      const href = $(el).attr("href")!.trim();
      if (!href || href.startsWith("#") || /^(mailto|tel|javascript|whatsapp):/i.test(href)) return;
      let abs: URL;
      try {
        abs = new URL(href, ctx.finalUrl);
      } catch {
        return;
      }
      const isInternal = abs.hostname.replace(/^www\./, "") === url.hostname.replace(/^www\./, "");
      (isInternal ? internal : external).push(abs.toString());

      const rel = ($(el).attr("rel") || "").toLowerCase();
      if (isInternal && rel.includes("nofollow")) nofollowInternal.push(abs.toString());

      const anchor = ($(el).text() || $(el).attr("aria-label") || $(el).attr("title") || $(el).find("img").attr("alt") || "")
        .replace(/\s+/g, " ")
        .trim();
      if (!anchor) emptyAnchor.push(abs.toString());
      else if (GENERIC_ANCHORS.includes(anchor.toLowerCase())) generic.push(`"${anchor}" → ${abs.toString()}`);
    });

    const uniqInternal = [...new Set(internal)];
    const uniqExternal = [...new Set(external)];
    const checks: Check[] = [];

    checks.push({
      id: "internal",
      title: "Links internos",
      status: uniqInternal.length >= 5 ? "pass" : uniqInternal.length >= 1 ? "warning" : "fail",
      weight: 2,
      message: `${uniqInternal.length} links internos únicos.`,
      details: uniqInternal.slice(0, 30),
      recommendation:
        uniqInternal.length < 5 ? "Links internos distribuem autoridade e ajudam o Google a descobrir as páginas. Linke serviços, blog e contato." : undefined,
    });

    checks.push({
      id: "external",
      title: "Links externos",
      status: "info",
      message: `${uniqExternal.length} links externos únicos.`,
      details: uniqExternal.slice(0, 30),
    });

    if (nofollowInternal.length) {
      checks.push({
        id: "nofollow-internal",
        title: "Nofollow em links internos",
        status: "warning",
        message: `${nofollowInternal.length} link(s) internos com nofollow.`,
        details: nofollowInternal.slice(0, 20),
        recommendation: "Não use nofollow em links para o próprio site: isso desperdiça autoridade interna.",
      });
    }

    checks.push({
      id: "empty-anchor",
      title: "Links sem texto",
      status: emptyAnchor.length === 0 ? "pass" : "warning",
      message: emptyAnchor.length === 0 ? "Todos os links têm texto âncora." : `${emptyAnchor.length} link(s) sem texto âncora.`,
      details: emptyAnchor.slice(0, 20),
      recommendation: emptyAnchor.length ? "Links sem texto não passam contexto ao Google. Adicione texto ou aria-label." : undefined,
    });

    checks.push({
      id: "generic-anchor",
      title: "Âncoras genéricas",
      status: generic.length === 0 ? "pass" : "warning",
      message: generic.length === 0 ? "Nenhuma âncora genérica encontrada." : `${generic.length} âncora(s) genérica(s) ("clique aqui", "saiba mais"...).`,
      details: generic.slice(0, 20),
      recommendation: generic.length ? "Troque por textos descritivos, ex.: 'conheça nossos serviços de troca de óleo'." : undefined,
    });

    return checks;
  },
};
