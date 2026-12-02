import { normalizeHost } from "../text";
import type { Analyzer, Check } from "../types";

/** Aulas: Redirecionamentos, Página 404 */
export const redirecionamentos: Analyzer = {
  id: "redirecionamentos",
  title: "Redirecionamentos e Página 404",
  description: "Versão única do domínio (http/https, com/sem www), cadeias de redirecionamento e página de erro 404.",
  module: "Onpage",
  run(ctx) {
    const checks: Check[] = [];
    const hops = ctx.redirectChain.length;
    checks.push({
      id: "redirects", title: "Redirecionamentos até a home", status: hops <= 1 ? "pass" : hops === 2 ? "warning" : "fail",
      message: hops === 0 ? "Nenhum redirecionamento até a página final." : `${hops} redirecionamento(s) até chegar em ${ctx.finalUrl}.`,
      details: ctx.redirectChain.map((r) => `${r.status} — ${r.url}`),
      recommendation: hops > 1 ? "Cadeias de redirecionamento deixam o site lento e perdem autoridade. Redirecione direto para a URL final." : undefined,
    });
    const temp = ctx.redirectChain.filter((r) => r.status === 302 || r.status === 307);
    if (temp.length) {
      checks.push({
        id: "redirect-temp", title: "Redirecionamento temporário", status: "warning",
        message: `${temp.length} redirecionamento(s) temporário(s) (302/307).`, details: temp.map((r) => `${r.status} — ${r.url}`),
        recommendation: "Para mudanças definitivas use 301 (permanente): ele transfere a autoridade para a nova URL.",
      });
    }

    if (ctx.mode === "full" && ctx.variants.length) {
      const strip = (u: string) => {
        const x = new URL(u);
        return (x.origin + x.pathname).replace(/\/$/, "");
      };
      const official = strip(ctx.finalUrl);
      const officialOrigin = ctx.url.origin;
      const reachable = ctx.variants.filter((v) => v.finalUrl);
      const wrong = reachable.filter((v) => strip(v.finalUrl!) !== official);
      checks.push({
        id: "canonical-domain", title: "Versão única do domínio", status: wrong.length === 0 ? "pass" : "fail", weight: 3,
        message: wrong.length === 0
          ? `Todas as variações (http, https, com e sem www) levam a ${officialOrigin}.`
          : `${wrong.length} variação(ões) do domínio não redirecionam para ${officialOrigin}.`,
        details: ctx.variants.map((v) => `${v.tested} → ${v.finalUrl ?? `erro (${v.error})`}${v.status ? ` [${v.status}]` : ""}`),
        recommendation: wrong.length ? "Configure redirecionamento 301 de todas as versões para uma só. Senão o Google vê sites duplicados e divide a autoridade." : undefined,
      });

      const httpVariant = ctx.variants.find((v) => v.tested === `http://${normalizeHost(ctx.url.hostname)}${ctx.url.pathname}`);
      if (httpVariant?.finalUrl) {
        const goesHttps = httpVariant.finalUrl.startsWith("https://");
        checks.push({
          id: "http-to-https", title: "HTTP → HTTPS", status: goesHttps ? "pass" : "fail", weight: 2,
          message: goesHttps ? "A versão http redireciona para https." : "A versão http NÃO redireciona para https.",
          recommendation: goesHttps ? undefined : "Force o HTTPS com um redirecionamento 301 no servidor ou na hospedagem.",
        });
      }
    }

    if (ctx.mode === "full") {
      const nf = ctx.notFound;
      if (!nf) {
        checks.push({ id: "404", title: "Página 404", status: "info", message: "Não foi possível testar a página de erro." });
      } else if (nf.status === 404 || nf.status === 410) {
        const helpful = nf.linkCount >= 5;
        checks.push({ id: "404", title: "Página 404", status: "pass", weight: 2, message: "Endereços inexistentes retornam o código 404 corretamente." });
        checks.push({
          id: "404-custom", title: "Página 404 personalizada", status: helpful ? "pass" : "warning",
          message: helpful ? `A página de erro tem ${nf.linkCount} links para o visitante continuar navegando.` : "A página de erro tem poucos links para o visitante continuar.",
          recommendation: helpful ? undefined : "Crie uma 404 com menu, busca e links para as páginas principais/contato, para não perder o visitante.",
        });
      } else if (nf.status === 200 && new URL(nf.finalUrl).pathname === "/") {
        checks.push({
          id: "404", title: "Página 404", status: "warning", weight: 2, message: "Endereços inexistentes redirecionam para a home.",
          recommendation: "Redirecionar tudo para a home é tratado pelo Google como 'soft 404'. Retorne 404 de verdade com uma página útil.",
        });
      } else if (nf.status === 200) {
        checks.push({
          id: "404", title: "Página 404", status: "fail", weight: 2, message: `Endereços inexistentes respondem 200 (OK) — "soft 404". Testado: ${nf.url}`,
          recommendation: "O servidor precisa responder com código 404 para páginas que não existem; senão o Google indexa páginas vazias/duplicadas.",
        });
      } else {
        checks.push({ id: "404", title: "Página 404", status: "warning", message: `Endereços inexistentes respondem com status ${nf.status}.`, recommendation: "O correto é responder 404." });
      }
    }

    return checks;
  },
};
