import { UNVERIFIABLE_STATUS } from "../http";
import type { Analyzer, Check } from "../types";

/** Verifica se o grupo "User-agent: *" (ou Googlebot) bloqueia o site inteiro */
function blocksEverything(robots: string): boolean {
  let applies = false;
  for (const raw of robots.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    const ua = line.match(/^user-agent\s*:\s*(.+)$/i);
    if (ua) {
      applies = ua[1].trim() === "*" || /googlebot/i.test(ua[1]);
      continue;
    }
    if (applies && /^disallow\s*:\s*\/\s*$/i.test(line)) return true;
  }
  return false;
}

/** Aulas: Configurando o site (robots/sitemap), Remoção de URL do Google */
export const rastreabilidade: Analyzer = {
  id: "rastreabilidade",
  title: "Rastreamento e Indexação",
  description: "robots.txt, sitemap.xml e páginas bloqueadas: como o Google encontra e indexa o site.",
  module: "Setup",
  run(ctx) {
    const checks: Check[] = [];

    if (!ctx.robotsTxt) {
      checks.push({
        id: "robots", title: "robots.txt", status: "warning", message: "robots.txt não encontrado.",
        recommendation: "Crie um /robots.txt indicando o sitemap. Sem ele o Google rastreia tudo, mas você perde controle.",
      });
    } else {
      const blocked = blocksEverything(ctx.robotsTxt);
      checks.push({
        id: "robots", title: "robots.txt", status: blocked ? "fail" : "pass", weight: blocked ? 3 : 1,
        message: blocked ? "robots.txt BLOQUEIA o site inteiro (Disallow: /)." : "robots.txt encontrado e não bloqueia o site.",
        details: ctx.robotsTxt.split(/\r?\n/).filter((l) => l.trim()).slice(0, 25),
        recommendation: blocked ? "Remova o 'Disallow: /' — o Google não está autorizado a rastrear o site." : undefined,
      });
      const declaresSitemap = /^\s*sitemap\s*:/im.test(ctx.robotsTxt);
      checks.push({
        id: "robots-sitemap", title: "Sitemap no robots.txt", status: declaresSitemap ? "pass" : "warning",
        message: declaresSitemap ? "robots.txt aponta o sitemap." : "robots.txt não declara o sitemap.",
        recommendation: declaresSitemap ? undefined : "Adicione 'Sitemap: https://seudominio/sitemap.xml' no robots.txt.",
      });
    }

    const sm = ctx.sitemap;
    checks.push(
      sm?.found
        ? { id: "sitemap", title: "Sitemap XML", status: sm.urlCount > 0 ? "pass" : "warning", weight: 2, message: `Sitemap encontrado em ${sm.url} com ~${sm.urlCount} URL(s).` }
        : {
            id: "sitemap", title: "Sitemap XML", status: "fail", weight: 2, message: "Nenhum sitemap XML encontrado.",
            recommendation: "Gere um sitemap.xml (no WordPress, Yoast/Rank Math fazem isso) e envie no Google Search Console.",
          },
    );

    if (sm?.found && sm.urls.length) {
      const otherHost = sm.urls.filter((u) => {
        try {
          return new URL(u.loc).hostname !== ctx.url.hostname;
        } catch {
          return true;
        }
      });
      if (otherHost.length) {
        checks.push({
          id: "sitemap-host", title: "Domínio das URLs do sitemap", status: "warning",
          message: `${otherHost.length} URL(s) do sitemap usam outro domínio/versão (ex.: com/sem www, http).`,
          details: otherHost.slice(0, 10).map((u) => u.loc),
          recommendation: "O sitemap deve listar apenas URLs na versão oficial do site (a mesma da canonical).",
        });
      }
      const withLastmod = sm.urls.filter((u) => u.lastmod).length;
      checks.push({
        id: "sitemap-lastmod", title: "Datas no sitemap (lastmod)", status: withLastmod > 0 ? "pass" : "info",
        message: withLastmod ? `${withLastmod} de ${sm.urls.length} URLs com data de atualização.` : "O sitemap não informa datas de atualização.",
      });
    }

    if (ctx.mode === "full" && ctx.pages.length > 1) {
      const fromSitemap = new Set((sm?.urls || []).map((u) => u.loc));
      const errors = ctx.pages.filter((p) => p.status !== 200 && !UNVERIFIABLE_STATUS.has(p.status) && p.status !== 0);
      const blockedPages = ctx.pages.filter((p) => UNVERIFIABLE_STATUS.has(p.status) || p.status === 0);
      if (blockedPages.length) {
        checks.push({
          id: "crawl-blocked", title: "Páginas não verificáveis", status: "info",
          message: `${blockedPages.length} página(s) bloquearam o robô de análise (proteção/limite do servidor ou tempo esgotado).`,
          details: blockedPages.map((p) => `${p.status || "sem resposta"} — ${p.url}`),
          recommendation: "Confira essas páginas no Search Console (Inspeção de URL). Se o Google também for bloqueado, elas não serão indexadas.",
        });
      }
      const sitemapErrors = errors.filter((p) => fromSitemap.has(p.url));
      checks.push({
        id: "crawl-errors", title: "Páginas com erro no rastreamento", status: errors.length === 0 ? "pass" : "fail", weight: 2,
        message: errors.length ? `${errors.length} de ${ctx.pages.length} páginas rastreadas retornaram erro.` : `Todas as ${ctx.pages.length - blockedPages.length} páginas verificadas responderam 200.`,
        details: errors.map((p) => `${p.status || "sem resposta"} — ${p.url}${fromSitemap.has(p.url) ? " (está no sitemap!)" : ""}`),
        recommendation: errors.length ? `Corrija ou redirecione essas páginas${sitemapErrors.length ? " e remova do sitemap as que não existem mais" : ""}.` : undefined,
      });

      const noindex = ctx.pages.filter((p) => p.noindex);
      checks.push({
        id: "noindex-pages", title: "Páginas bloqueadas (noindex)", status: noindex.length === 0 ? "pass" : "info",
        message: noindex.length ? `${noindex.length} página(s) marcadas para NÃO aparecer no Google.` : "Nenhuma página rastreada está com noindex.",
        details: noindex.map((p) => p.url),
        recommendation: noindex.length
          ? "Confira se é intencional (ex.: páginas de obrigado, login). Para tirar uma URL do Google rápido use a ferramenta 'Remoções' do Search Console + noindex; para tirar de vez, use noindex ou 404/410."
          : undefined,
      });

      const canonOther = ctx.pages.filter((p) => {
        if (!p.canonical || p.status !== 200) return false;
        try {
          return new URL(p.canonical, p.url).toString().replace(/\/$/, "") !== p.url.replace(/\/$/, "");
        } catch {
          return false;
        }
      });
      if (canonOther.length) {
        checks.push({
          id: "canonical-other", title: "Páginas com canonical para outra URL", status: "info",
          message: `${canonOther.length} página(s) indicam outra URL como oficial.`,
          details: canonOther.map((p) => `${p.url} → ${p.canonical}`),
          recommendation: "Essas páginas não serão indexadas como estão. Confira se é intencional.",
        });
      }
    }

    return checks;
  },
};
