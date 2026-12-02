import type { Analyzer, Check } from "../types";

export const tecnico: Analyzer = {
  id: "tecnico",
  title: "Checklist Técnico do Site",
  description: "Manutenção técnica: HTTPS, status, velocidade de resposta, mobile, compressão e código da página.",
  module: "Onpage",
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
            message: ctx.httpsError ? `O HTTPS está com erro (${ctx.httpsError}) e a análise caiu para http — provável certificado SSL inválido ou vencido.` : "O site não usa HTTPS.",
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

    // Recursos que bloqueiam renderização / peso
    const scripts = $("script[src]").length;
    const css = $('link[rel="stylesheet"]').length;
    checks.push({
      id: "resources",
      title: "Arquivos CSS/JS carregados",
      status: scripts + css <= 25 ? "pass" : scripts + css <= 45 ? "warning" : "fail",
      message: `${scripts} scripts e ${css} folhas de estilo externas.`,
      recommendation: scripts + css > 25 ? "Muitos arquivos atrasam o carregamento. Remova plugins sem uso e combine/adie scripts (defer/async)." : undefined,
    });

    const iframes = $("iframe").length;
    if (iframes > 2) {
      checks.push({ id: "iframes", title: "Iframes", status: "warning", message: `${iframes} iframes na página (vídeos, mapas, widgets).`, recommendation: "Iframes pesam bastante. Use loading=\"lazy\" ou carregue sob clique." });
    }

    if ($("meta[http-equiv='refresh' i]").length) {
      checks.push({ id: "meta-refresh", title: "Meta refresh", status: "fail", message: "A página usa meta refresh para redirecionar.", recommendation: "Use redirecionamento 301 no servidor, não meta refresh." });
    }

    if (/<frameset|<frame\s/i.test(ctx.html) || $("object, embed[src$='.swf']").length) {
      checks.push({ id: "legacy", title: "Tecnologias obsoletas", status: "fail", message: "Foram encontrados frames/Flash.", recommendation: "Frames e Flash não são indexados corretamente. Refaça essas partes em HTML." });
    }

    return checks;
  },
};
