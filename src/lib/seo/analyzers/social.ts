import type { Analyzer, Check } from "../types";

export const social: Analyzer = {
  id: "social",
  title: "Redes sociais (Open Graph)",
  description: "Como o link aparece quando compartilhado no WhatsApp, Facebook, LinkedIn e X.",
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
    ];

    const checks: Check[] = items.map(([id, label, value, weight]) =>
      value
        ? { id, title: label, status: "pass", weight, message: value }
        : {
            id,
            title: label,
            status: "warning",
            weight,
            message: `${label} ausente.`,
            recommendation:
              id === "og-image"
                ? "Sem og:image o link compartilhado no WhatsApp/Facebook aparece sem imagem. Use 1200×630px."
                : `Adicione <meta property="${label}" ...> para controlar a prévia do link.`,
          },
    );

    const card = tw("card");
    checks.push(
      card
        ? { id: "twitter-card", title: "Twitter/X Card", status: "pass", message: `twitter:card = ${card}` }
        : { id: "twitter-card", title: "Twitter/X Card", status: "info", message: "twitter:card não definido (o X usa o Open Graph como fallback)." },
    );

    const socialLinks = $("a[href]")
      .map((_, el) => $(el).attr("href")!)
      .get()
      .filter((h) => /(instagram|facebook|linkedin|youtube|tiktok|twitter|x)\.com\//i.test(h));
    checks.push({
      id: "social-profiles",
      title: "Perfis sociais linkados",
      status: "info",
      message: socialLinks.length ? `${new Set(socialLinks).size} link(s) para redes sociais.` : "Nenhum link para redes sociais encontrado.",
      details: [...new Set(socialLinks)],
    });

    return checks;
  },
};
