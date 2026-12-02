import type { Analyzer, Check } from "../types";

/** Aula: Checklist de Hospedagem do Site */
export const hospedagem: Analyzer = {
  id: "hospedagem",
  title: "Checklist de Hospedagem",
  description: "Certificado SSL, servidor, CDN, cache, segurança e estabilidade da hospedagem.",
  module: "Onpage",
  fullOnly: true,
  run(ctx) {
    const h = ctx.headers;
    const checks: Check[] = [];

    if (ctx.url.protocol === "https:") {
      const t = ctx.tls;
      if (!t) {
        checks.push({ id: "ssl", title: "Certificado SSL", status: "info", message: "Não foi possível ler o certificado SSL." });
      } else {
        checks.push({
          id: "ssl", title: "Certificado SSL", status: t.daysLeft < 0 ? "fail" : t.daysLeft < 15 ? "fail" : t.daysLeft < 30 ? "warning" : "pass", weight: 3,
          message: t.daysLeft < 0
            ? `Certificado VENCIDO há ${-t.daysLeft} dias (emissor: ${t.issuer}).`
            : `Válido até ${new Date(t.validTo).toLocaleDateString("pt-BR")} — faltam ${t.daysLeft} dias (emissor: ${t.issuer}).`,
          recommendation: t.daysLeft < 30 ? "Renove o certificado (ou ative renovação automática). Certificado vencido derruba o tráfego: o navegador bloqueia o site." : undefined,
        });
      }
    }

    const server = h["server"] || h["x-powered-by"] || "";
    const cdn =
      h["cf-ray"] ? "Cloudflare" : h["x-vercel-id"] ? "Vercel" : h["x-amz-cf-id"] ? "Amazon CloudFront" : h["x-served-by"]?.includes("cache") ? "Fastly" :
      h["x-netlify-request-id"] || /netlify/i.test(server) ? "Netlify" : h["x-cdn"] || h["x-cache"] ? "CDN/cache" : /hostinger|litespeed/i.test(server) ? null : null;
    checks.push({
      id: "server", title: "Servidor", status: "info",
      recommendation: "Informativo: útil para saber onde o site está hospedado ao planejar melhorias de velocidade.",
      message: [server && `Servidor: ${server}`, h["x-powered-by"] && h["server"] && `Tecnologia: ${h["x-powered-by"]}`].filter(Boolean).join(" · ") || "Servidor não identificado.",
    });
    checks.push({
      id: "cdn", title: "CDN", status: cdn ? "pass" : "info",
      message: cdn ? `O site usa ${cdn}.` : "Nenhuma CDN identificada.",
      recommendation: cdn ? undefined : "Uma CDN (ex.: Cloudflare gratuito) acelera o site e protege contra ataques.",
    });

    const cache = h["cache-control"] || "";
    const anyCache = cache && !/no-store|no-cache|max-age=0/i.test(cache);
    checks.push({
      id: "cache", title: "Cache", status: anyCache || /hit/i.test(h["x-cache"] || "") || h["cf-cache-status"] === "HIT" ? "pass" : "info",
      message: [cache && `Cache-Control: ${cache}`, h["cf-cache-status"] && `Cloudflare cache: ${h["cf-cache-status"]}`, h["x-cache"] && `X-Cache: ${h["x-cache"]}`].filter(Boolean).join(" · ") || "Cabeçalho de cache não definido no HTML.",
      recommendation: anyCache ? undefined : "Ative cache de página (plugin de cache no WordPress ou cache da hospedagem/CDN) para respostas mais rápidas.",
    });

    // Tempo médio de resposta
    const ok = ctx.pages.filter((p) => p.status === 200);
    if (ok.length > 1) {
      const avg = Math.round(ok.reduce((n, p) => n + p.responseTimeMs, 0) / ok.length);
      const slow = ok.filter((p) => p.responseTimeMs > 2000);
      checks.push({
        id: "avg-response", title: "Tempo médio de resposta", status: avg < 800 ? "pass" : avg < 1800 ? "warning" : "fail", weight: 2,
        message: `Média de ${avg} ms em ${ok.length} páginas${slow.length ? `; ${slow.length} acima de 2s` : ""}.`,
        details: slow.map((p) => `${p.responseTimeMs} ms — ${p.url}`),
        recommendation: avg >= 800 ? "Servidor lento afeta ranqueamento e conversão (inclusive custo de anúncios). Avalie hospedagem melhor, cache e CDN." : undefined,
      });
    }
    const serverErrors = ctx.pages.filter((p) => p.status >= 500);
    if (serverErrors.length) {
      checks.push({
        id: "5xx", title: "Erros de servidor (5xx)", status: "fail", weight: 3, message: `${serverErrors.length} página(s) com erro de servidor.`,
        details: serverErrors.map((p) => `${p.status} — ${p.url}`), recommendation: "Erros 5xx indicam instabilidade da hospedagem. Verifique logs/limites do plano.",
      });
    }

    // Cabeçalhos de segurança
    const sec: [string, string][] = [
      ["strict-transport-security", "HSTS"],
      ["x-content-type-options", "X-Content-Type-Options"],
      ["x-frame-options", "X-Frame-Options"],
      ["content-security-policy", "Content-Security-Policy"],
      ["referrer-policy", "Referrer-Policy"],
    ];
    const present = sec.filter(([k]) => h[k]);
    checks.push({
      id: "security-headers", title: "Cabeçalhos de segurança", status: present.length >= 3 ? "pass" : present.length >= 1 ? "warning" : "warning",
      message: `${present.length} de ${sec.length} cabeçalhos de segurança configurados.`,
      details: sec.map(([k, n]) => `${h[k] ? "✓" : "✗"} ${n}`),
      recommendation: present.length < 3 ? "Peça à hospedagem/desenvolvedor para ativar HSTS e cabeçalhos de segurança (ou use Cloudflare)." : undefined,
    });

    return checks;
  },
};
