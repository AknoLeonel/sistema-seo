import { detectCity } from "../detect";
import { visibleText } from "../text";
import type { Analyzer, Check } from "../types";

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Padrão SEO local (ex.: DF): cidade/região no title, H1, texto e schema; Google Perfil e avaliações */
export const local: Analyzer = {
  id: "local",
  title: "SEO Local",
  description: "Cidade ou região administrativa (ex.: “Guará – DF”) no título, H1, texto e schema; ligação com o Google Perfil da Empresa e avaliações.",
  module: "SEO Local",
  run(ctx) {
    const { $ } = ctx;
    const checks: Check[] = [];
    const text = visibleText($);
    const found = detectCity($, text);

    if (!found) {
      checks.push({
        id: "local-city", title: "Cidade/região identificada", status: "warning", weight: 2,
        message: "Não foi possível identificar a cidade ou região atendida.",
        recommendation: "Escreva a cidade/região (ex.: “Guará – DF”) no title, no H1, no texto e no endereço do schema LocalBusiness. Sem isso o Google não sabe onde mostrar a empresa.",
      });
      return checks;
    }

    // Negócio local de fato? Endereço no schema, CEP, rua ou mapa na página. Sem isso, a cidade pode ser só uma menção no texto.
    const isLocal =
      found.source === "schema" ||
      /\b\d{5}-?\d{3}\b/.test(text) ||
      /(rua|av\.|avenida|quadra|qd\.|setor|rodovia|alameda)\s+[A-ZÀ-Ú0-9]/i.test(text) ||
      /google\.[a-z.]+\/maps|maps\.google|maps\.app\.goo\.gl|g\.page\//i.test(ctx.html);
    if (!isLocal) {
      checks.push({
        id: "local-city", title: "Negócio local?", status: "info",
        message: `Nenhum endereço, CEP ou mapa no site (a página cita ${found.city}, mas parece atender de forma ampla).`,
        recommendation: "Se a empresa atende uma cidade/região específica, mostre endereço ou região atendida e cite a região no title, H1 e schema. Se atende o Brasil todo, ignore este bloco.",
      });
      return checks;
    }

    const city = norm(found.city);
    const where = found.uf ? `${found.city} – ${found.uf}` : found.city;
    const title = norm($("title").first().text());
    const h1 = norm($("h1").first().text());
    const inSchema = /"addressLocality"/.test($('script[type="application/ld+json"]').text());

    checks.push({
      id: "local-city", title: "Cidade/região identificada", status: "info",
      message: `Região identificada: ${where}.`,
      recommendation: "Confirme se é a região certa; o ideal é ter uma página por serviço citando a região.",
    });
    checks.push({
      id: "local-title", title: "Região no title", status: title.includes(city) ? "pass" : "warning", weight: 2,
      message: title.includes(city) ? `O title cita ${found.city}.` : `O title não cita ${found.city}.`,
      recommendation: title.includes(city) ? undefined : `Padrão: “Serviço em ${where} | Marca” (até 60 caracteres).`,
    });
    checks.push({
      id: "local-h1", title: "Região no H1", status: h1.includes(city) ? "pass" : "warning",
      message: h1.includes(city) ? `O H1 cita ${found.city}.` : `O H1 não cita ${found.city}.`,
      recommendation: h1.includes(city) ? undefined : `Inclua a região no H1, ex.: “Mecânica de confiança no ${found.city}”.`,
    });
    checks.push({
      id: "local-schema", title: "Endereço no schema", status: inSchema ? "pass" : "warning", weight: 2,
      message: inSchema ? "O schema informa a cidade (addressLocality)." : "O schema não informa o endereço/cidade.",
      recommendation: inSchema ? undefined : "Adicione PostalAddress no LocalBusiness com rua, bairro, cidade, UF e CEP, iguais ao Google Perfil da Empresa.",
    });

    const reviewLink = /search\.google\.com\/local\/writereview|g\.page\/r\/[^"']+\/review|writereview/i.test(ctx.html);
    const reviewText = /(avalie|deixe sua avalia[çc][ãa]o|avalia[çc][õo]es no google|nos avalie)/i.test(text);
    checks.push({
      id: "local-reviews", title: "Incentivo a avaliações no Google", status: reviewLink ? "pass" : "warning",
      details: reviewText && !reviewLink ? ["O texto pede avaliação, mas sem link direto."] : undefined,
      message: reviewLink ? "Há link direto para avaliar a empresa no Google." : "Nenhum link direto para avaliar no Google.",
      recommendation: reviewLink
        ? undefined
        : "Coloque um botão “Avalie no Google” com o link de avaliação do Google Perfil (Perfil → Pedir avaliações). Avaliações são o fator nº 1 do mapa local.",
    });

    return checks;
  },
};
