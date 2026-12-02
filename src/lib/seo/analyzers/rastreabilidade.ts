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

export const rastreabilidade: Analyzer = {
  id: "rastreabilidade",
  title: "Rastreamento e Indexação",
  description: "robots.txt e sitemap.xml: como o Google encontra as páginas do site.",
  run(ctx) {
    const checks: Check[] = [];

    if (!ctx.robotsTxt) {
      checks.push({
        id: "robots",
        title: "robots.txt",
        status: "warning",
        message: "robots.txt não encontrado.",
        recommendation: "Crie um /robots.txt indicando o sitemap. Sem ele o Google rastreia tudo, mas você perde controle.",
      });
    } else {
      const blocked = blocksEverything(ctx.robotsTxt);
      checks.push({
        id: "robots",
        title: "robots.txt",
        status: blocked ? "fail" : "pass",
        weight: blocked ? 3 : 1,
        message: blocked ? "robots.txt BLOQUEIA o site inteiro (Disallow: /)." : "robots.txt encontrado e não bloqueia o site.",
        details: ctx.robotsTxt.split(/\r?\n/).filter((l) => l.trim()).slice(0, 25),
        recommendation: blocked ? "Remova o 'Disallow: /' — o Google não está autorizado a rastrear o site." : undefined,
      });
      const declaresSitemap = /^\s*sitemap\s*:/im.test(ctx.robotsTxt);
      checks.push({
        id: "robots-sitemap",
        title: "Sitemap no robots.txt",
        status: declaresSitemap ? "pass" : "warning",
        message: declaresSitemap ? "robots.txt aponta o sitemap." : "robots.txt não declara o sitemap.",
        recommendation: declaresSitemap ? undefined : "Adicione 'Sitemap: https://seudominio/sitemap.xml' no robots.txt.",
      });
    }

    const sm = ctx.sitemap;
    checks.push(
      sm?.found
        ? {
            id: "sitemap",
            title: "Sitemap XML",
            status: sm.urlCount > 0 ? "pass" : "warning",
            weight: 2,
            message: `Sitemap encontrado em ${sm.url} com ${sm.urlCount} entrada(s).`,
          }
        : {
            id: "sitemap",
            title: "Sitemap XML",
            status: "fail",
            weight: 2,
            message: "Nenhum sitemap XML encontrado.",
            recommendation: "Gere um sitemap.xml e envie no Google Search Console para acelerar a indexação.",
          },
    );

    return checks;
  },
};
