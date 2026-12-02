import type { Analyzer, Check } from "../types";

/** Aula: Checklist de URL */
export const urls: Analyzer = {
  id: "urls",
  title: "Checklist de URL",
  description: "URLs curtas, legíveis, em minúsculas, com hífens e sem parâmetros desnecessários.",
  module: "Onpage",
  run(ctx) {
    const list = [
      ...new Set([
        ...ctx.pages.map((p) => p.url),
        ...ctx.pages[0].links.filter((l) => l.internal).map((l) => l.href),
        ...(ctx.sitemap?.urls || []).slice(0, 200).map((u) => u.loc),
      ]),
    ].filter((u) => {
      try {
        return new URL(u).pathname !== "/";
      } catch {
        return false;
      }
    });

    if (list.length === 0) {
      return [{ id: "urls-none", title: "URLs internas", status: "info", message: "Não foram encontradas URLs internas para avaliar." }];
    }

    const paths = list.map((u) => new URL(u));
    const long = paths.filter((u) => u.toString().length > 100);
    const upper = paths.filter((u) => /[A-Z]/.test(u.pathname));
    const underscore = paths.filter((u) => u.pathname.includes("_"));
    const accents = paths.filter((u) => /%[0-9A-F]{2}|[^\x00-\x7F]/i.test(u.pathname));
    const params = paths.filter((u) => u.search && !/^\?(page|p|lang)=/i.test(u.search));
    const deep = paths.filter((u) => u.pathname.split("/").filter(Boolean).length > 4);
    const ids = paths.filter((u) => /[?&](id|p|page_id)=\d+|\/\d{4,}\/?$/i.test(u.toString()));
    const ext = paths.filter((u) => /\.(php|aspx?|html?|jsp)$/i.test(u.pathname));

    const n = paths.length;
    const pct = (a: unknown[]) => a.length / n;
    const show = (a: URL[]) => a.slice(0, 15).map((u) => u.toString());
    const checks: Check[] = [];

    checks.push({
      id: "url-length", title: "Tamanho das URLs", status: long.length === 0 ? "pass" : pct(long) > 0.2 ? "fail" : "warning",
      message: long.length ? `${long.length} de ${n} URLs com mais de 100 caracteres.` : `Todas as ${n} URLs avaliadas são curtas.`,
      details: show(long), recommendation: long.length ? "URLs curtas e descritivas são mais clicadas e mais fáceis de compartilhar (ex.: /servicos/troca-de-oleo)." : undefined,
    });
    checks.push({
      id: "url-case", title: "Letras maiúsculas", status: upper.length ? "warning" : "pass",
      message: upper.length ? `${upper.length} URL(s) com letras maiúsculas.` : "Todas as URLs estão em minúsculas.",
      details: show(upper), recommendation: upper.length ? "Use só minúsculas: /Servicos e /servicos são URLs diferentes para o Google." : undefined,
    });
    checks.push({
      id: "url-underscore", title: "Separador de palavras", status: underscore.length ? "warning" : "pass",
      message: underscore.length ? `${underscore.length} URL(s) usam underline (_).` : "As URLs usam hífen como separador.",
      details: show(underscore), recommendation: underscore.length ? "O Google trata hífen (-) como separador de palavras; underline (_) não." : undefined,
    });
    checks.push({
      id: "url-accents", title: "Acentos e caracteres especiais", status: accents.length ? "warning" : "pass",
      message: accents.length ? `${accents.length} URL(s) com acentos/caracteres especiais.` : "Nenhuma URL com acentos ou caracteres especiais.",
      details: show(accents), recommendation: accents.length ? "Remova acentos e ç das URLs (ex.: /servicos em vez de /serviços)." : undefined,
    });
    checks.push({
      id: "url-params", title: "Parâmetros na URL", status: params.length === 0 ? "pass" : pct(params) > 0.3 ? "warning" : "info",
      message: params.length ? `${params.length} URL(s) internas com parâmetros (?...).` : "As URLs internas não usam parâmetros.",
      details: show(params), recommendation: params.length ? "Prefira URLs amigáveis. Se precisar de parâmetros, use canonical para a versão sem eles." : undefined,
    });
    checks.push({
      id: "url-depth", title: "Profundidade das URLs", status: deep.length === 0 ? "pass" : "warning",
      message: deep.length ? `${deep.length} URL(s) com mais de 4 níveis de pasta.` : "Estrutura de pastas rasa (até 4 níveis).",
      details: show(deep), recommendation: deep.length ? "Páginas importantes devem estar a poucos cliques/níveis da home." : undefined,
    });
    if (ids.length) {
      checks.push({
        id: "url-ids", title: "URLs com números/IDs", status: "warning", message: `${ids.length} URL(s) usam IDs em vez de palavras.`,
        details: show(ids), recommendation: "Troque URLs como ?p=123 por URLs com a palavra-chave (no WordPress: Configurações > Links permanentes > Nome do post).",
      });
    }
    if (ext.length) {
      checks.push({ id: "url-ext", title: "Extensões na URL", status: "info", message: `${ext.length} URL(s) terminam em .php/.html/.asp.`, details: show(ext) });
    }

    return checks;
  },
};
