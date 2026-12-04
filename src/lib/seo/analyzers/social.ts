import type { Analyzer, Check } from "../types";

/** Aula: Botões Sociais (+ Open Graph) */
export const social: Analyzer = {
  id: "social",
  title: "Compartilhamento e Botões Sociais",
  description: "Como o link aparece no WhatsApp/Facebook/LinkedIn (Open Graph) e se há botões de compartilhar.",
  module: "Onpage",
  run(ctx) {
    const { $ } = ctx;
    const og = (p: string) => $(`meta[property="og:${p}"]`).attr("content")?.trim();
    const tw = (p: string) => $(`meta[name="twitter:${p}"]`).attr("content")?.trim();

    const items: [string, string, string | undefined, number][] = [
      ["og-title", "og:title", og("title"), 2],
      ["og-description", "og:description", og("description"), 1],
      ["og-image", "og:image", og("image"), 2],
      ["og-url", "og:url", og("url"), 1],
      ["og-type", "og:type", og("type"), 1],
      ["og-site-name", "og:site_name", og("site_name"), 1],
    ];

    const checks: Check[] = items.map(([id, label, value, weight]) =>
      value
        ? { id, title: label, status: "pass", weight, message: value }
        : {
            id, title: label, status: "warning", weight, message: `${label} ausente.`,
            recommendation:
              id === "og-image"
                ? "Sem og:image o link compartilhado no WhatsApp/Facebook aparece sem imagem. Use 1200×630px."
                : `Adicione <meta property="${label}" ...> para controlar a prévia do link.`,
          },
    );

    if (og("image")) {
      const w = Number($('meta[property="og:image:width"]').attr("content") || 0);
      const h = Number($('meta[property="og:image:height"]').attr("content") || 0);
      const ratioOk = w && h ? Math.abs(w / h - 1.905) < 0.1 && w >= 1200 : false;
      checks.push({
        id: "og-image-size", title: "Imagem de compartilhamento 1200×630",
        status: !w || !h ? "info" : ratioOk ? "pass" : "warning",
        message: !w || !h ? "Tamanho da og:image não declarado (og:image:width / og:image:height)." : `og:image declarada com ${w}×${h}.`,
        recommendation: ratioOk ? undefined : "Use imagem de 1200×630 px e declare og:image:width e og:image:height: a prévia no WhatsApp e nas redes fica grande e sem cortes.",
      });
    }

    const card = tw("card");
    checks.push(
      card
        ? { id: "twitter-card", title: "Twitter/X Card", status: "pass", message: `twitter:card = ${card}` }
        : { id: "twitter-card", title: "Twitter/X Card", status: "info", message: "twitter:card não definido (o X usa o Open Graph como fallback)." },
    );

    // Botões de compartilhar (home + páginas internas)
    const allHrefs = ctx.pages.flatMap((p) => p.links.map((l) => l.href)).concat($("a[href]").map((_, el) => $(el).attr("href")!).get());
    const shareRe = /facebook\.com\/sharer|twitter\.com\/intent|x\.com\/intent|linkedin\.com\/(sharing|shareArticle)|api\.whatsapp\.com\/send\?text|wa\.me\/\?text|pinterest\.com\/pin\/create|t\.me\/share/i;
    const shareLinks = [...new Set(allHrefs.filter((h) => shareRe.test(h)))];
    const sharePlugin = /addtoany|sharethis|shareaholic|social-warfare|novashare|sassy-social|a2a_kit/i.test(ctx.html);
    checks.push({
      id: "share-buttons", title: "Botões de compartilhar",
      status: "info",
      message: shareLinks.length || sharePlugin ? `Botões de compartilhamento encontrados${sharePlugin ? " (plugin)" : ""}.` : "Nenhum botão de compartilhar encontrado nas páginas analisadas.",
      details: shareLinks.slice(0, 10),
      recommendation: "Botões de compartilhar não são fator de ranking (não pesam na nota). O que importa é o Open Graph completo, para a prévia no WhatsApp e nas redes. Em artigos, um botão de WhatsApp ainda ajuda a espalhar o conteúdo.",
    });

    return checks;
  },
};
