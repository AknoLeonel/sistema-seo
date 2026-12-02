import { guessLanguage, tokenize, visibleText } from "../text";
import type { Analyzer, Check } from "../types";

const VALID_HREFLANG = /^(x-default|[a-z]{2,3}(-[A-Za-z]{2,4})?)$/;

/** Aula: Definição de Idioma */
export const idioma: Analyzer = {
  id: "idioma",
  title: "Definição de Idioma",
  description: "Idioma declarado (lang), hreflang para sites em vários idiomas e localização.",
  module: "Onpage",
  run(ctx) {
    const { $ } = ctx;
    const checks: Check[] = [];
    const lang = $("html").attr("lang")?.trim() || null;
    const detected = guessLanguage(tokenize(visibleText($)));

    if (!lang) {
      checks.push({
        id: "lang", title: "Atributo lang", status: "warning", weight: 2, message: "A tag <html> não declara o idioma.",
        recommendation: 'Use <html lang="pt-BR">. Isso ajuda o Google a mostrar o site para o público certo e melhora a acessibilidade.',
      });
    } else {
      const declared = lang.toLowerCase().slice(0, 2);
      const mismatch = detected && declared !== detected;
      checks.push({
        id: "lang", title: "Atributo lang", status: mismatch ? "fail" : "pass", weight: 2,
        message: mismatch ? `Declarado "${lang}", mas o texto parece estar em "${detected}".` : `Idioma declarado: ${lang}${detected ? ` (confere com o texto)` : ""}.`,
        recommendation: mismatch ? `Corrija para lang="${detected === "pt" ? "pt-BR" : detected}". Temas prontos costumam vir com lang="en-US".` : undefined,
      });
      if (declared === "pt" && !/^pt-br$/i.test(lang)) {
        checks.push({ id: "lang-region", title: "Região do idioma", status: "info", message: `Declarado "${lang}".`, recommendation: 'Para público brasileiro use lang="pt-BR".' });
      }
    }

    const hreflangs = $('link[rel="alternate"][hreflang]')
      .map((_, el) => ({ lang: $(el).attr("hreflang")!, href: $(el).attr("href") || "" }))
      .get();
    if (hreflangs.length === 0) {
      checks.push({
        id: "hreflang", title: "Hreflang", status: "info",
        message: "Nenhuma tag hreflang.",
        recommendation: "Só é necessária se o site tiver versões em outros idiomas/países. Nesse caso, ligue as versões entre si com hreflang + x-default.",
      });
    } else {
      const invalid = hreflangs.filter((h) => !VALID_HREFLANG.test(h.lang));
      const hasDefault = hreflangs.some((h) => h.lang === "x-default");
      const selfRef = hreflangs.some((h) => {
        try {
          return new URL(h.href, ctx.finalUrl).toString().replace(/\/$/, "") === ctx.finalUrl.replace(/\/$/, "");
        } catch {
          return false;
        }
      });
      checks.push({
        id: "hreflang", title: "Hreflang", status: invalid.length ? "fail" : hasDefault && selfRef ? "pass" : "warning",
        message: `${hreflangs.length} versão(ões) de idioma declaradas${invalid.length ? `, ${invalid.length} com código inválido` : ""}.`,
        details: hreflangs.map((h) => `${h.lang} → ${h.href}`),
        recommendation: invalid.length
          ? "Use códigos ISO válidos (pt-BR, en, es-ES)."
          : !hasDefault || !selfRef
            ? "Inclua x-default e uma referência à própria página em cada versão."
            : undefined,
      });
    }

    const locale = $('meta[property="og:locale"]').attr("content");
    checks.push({
      id: "og-locale", title: "og:locale", status: locale ? "pass" : "info",
      message: locale ? `og:locale = ${locale}` : "og:locale não definido.",
      recommendation: locale ? undefined : 'Adicione <meta property="og:locale" content="pt_BR">.',
    });

    const langs = new Set(ctx.pages.map((p) => p.lang?.toLowerCase()).filter(Boolean));
    if (langs.size > 1 && hreflangs.length === 0) {
      checks.push({
        id: "lang-consistency", title: "Idioma consistente", status: "warning", message: `As páginas declaram idiomas diferentes: ${[...langs].join(", ")}.`,
        recommendation: "Padronize o atributo lang em todas as páginas.",
      });
    }

    return checks;
  },
};
