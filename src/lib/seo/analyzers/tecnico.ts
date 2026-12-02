import type { Analyzer, Check } from "../types";

export const tecnico: Analyzer = {
  id: "tecnico",
  title: "SEO Técnico",
  description: "Segurança, status HTTP, velocidade de resposta e base técnica da página.",
  run(ctx) {
    const { $, url, headers } = ctx;
    const checks: Check[] = [];

    checks.push(
      url.protocol === "https:"
        ? { id: "https", title: "HTTPS", status: "pass", weight: 3, message: "O site usa HTTPS (conexão segura)." }
        : {
            id: "https",
            title: "HTTPS",
            status: "fail",
            weight: 3,
            message: "O site não usa HTTPS.",
            recommendation: "Instale um certificado SSL. O Google usa HTTPS como fator de ranqueamento e o navegador marca o site como 'Não seguro'.",
          },
    );

    checks.push(
      ctx.status === 200
        ? { id: "status", title: "Código de status", status: "pass", weight: 3, message: "A página responde com 200 (OK)." }
        : {
            id: "status",
            title: "Código de status",
            status: "fail",
            weight: 3,
            message: `A página respondeu com status ${ctx.status}.`,
            recommendation: "A página principal precisa responder 200 para ser indexada.",
          },
    );

    const hops = ctx.redirectChain.length;
    checks.push({
      id: "redirects",
      title: "Redirecionamentos",
      status: hops <= 1 ? "pass" : hops === 2 ? "warning" : "fail",
      message:
        hops === 0
          ? "Nenhum redirecionamento até a página final."
          : `${hops} redirecionamento(s) até chegar na página final.`,
      details: ctx.redirectChain.map((r) => `${r.status} → ${r.url}`),
      recommendation:
        hops > 1 ? "Cadeias de redirecionamento desperdiçam crawl budget e deixam o site mais lento. Redirecione direto para a URL final." : undefined,
    });

    const t = ctx.responseTimeMs;
    checks.push({
      id: "response-time",
      title: "Tempo de resposta do servidor",
      status: t < 800 ? "pass" : t < 2000 ? "warning" : "fail",
      weight: 2,
      message: `O servidor levou ${t} ms para responder.`,
      recommendation: t >= 800 ? "Ideal abaixo de 800 ms. Avalie hospedagem, cache e CDN." : undefined,
    });

    const sizeKb = Buffer.byteLength(ctx.html, "utf8") / 1024;
    checks.push({
      id: "html-size",
      title: "Tamanho do HTML",
      status: sizeKb < 150 ? "pass" : sizeKb < 500 ? "warning" : "fail",
      message: `O HTML tem ${sizeKb.toFixed(1)} KB.`,
      recommendation: sizeKb >= 150 ? "HTML muito pesado atrasa o carregamento. Remova código inline desnecessário." : undefined,
    });

    const enc = headers["content-encoding"];
    checks.push(
      enc && /gzip|br|zstd|deflate/i.test(enc)
        ? { id: "compression", title: "Compressão", status: "pass", message: `Conteúdo comprimido (${enc}).` }
        : {
            id: "compression",
            title: "Compressão",
            status: "warning",
            message: "Não foi detectada compressão GZIP/Brotli.",
            recommendation: "Ative GZIP ou Brotli no servidor para reduzir o tempo de carregamento.",
          },
    );

    const viewport = $('meta[name="viewport"]').attr("content");
    checks.push(
      viewport
        ? { id: "viewport", title: "Mobile (viewport)", status: "pass", weight: 2, message: `Meta viewport presente: "${viewport}".` }
        : {
            id: "viewport",
            title: "Mobile (viewport)",
            status: "fail",
            weight: 2,
            message: "Meta viewport ausente.",
            recommendation: 'O Google indexa a versão mobile primeiro. Adicione <meta name="viewport" content="width=device-width, initial-scale=1">.',
          },
    );

    const lang = $("html").attr("lang");
    checks.push(
      lang
        ? { id: "lang", title: "Idioma da página", status: "pass", message: `Idioma declarado: ${lang}.` }
        : {
            id: "lang",
            title: "Idioma da página",
            status: "warning",
            message: "Atributo lang não definido na tag <html>.",
            recommendation: 'Use <html lang="pt-BR"> para ajudar buscadores e leitores de tela.',
          },
    );

    const charset = $("meta[charset]").attr("charset") || /charset=/i.test(headers["content-type"] || "");
    checks.push(
      charset
        ? { id: "charset", title: "Codificação de caracteres", status: "pass", message: "Charset declarado." }
        : {
            id: "charset",
            title: "Codificação de caracteres",
            status: "warning",
            message: "Charset não declarado.",
            recommendation: 'Adicione <meta charset="utf-8"> para evitar acentos quebrados.',
          },
    );

    checks.push(
      /^\s*<!doctype html/i.test(ctx.html)
        ? { id: "doctype", title: "Doctype", status: "pass", message: "Doctype HTML5 declarado." }
        : { id: "doctype", title: "Doctype", status: "warning", message: "Doctype ausente ou não-HTML5.", recommendation: "Comece o documento com <!DOCTYPE html>." },
    );

    if (url.protocol === "https:") {
      checks.push(
        headers["strict-transport-security"]
          ? { id: "hsts", title: "HSTS", status: "pass", message: "Cabeçalho HSTS presente." }
          : { id: "hsts", title: "HSTS", status: "info", message: "Cabeçalho HSTS não encontrado (recomendado para segurança)." },
      );
    }

    return checks;
  },
};
