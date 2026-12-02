import { SOCIAL_RE } from "../detect";
import type { Analyzer, Check } from "../types";

const NETWORKS = ["instagram", "facebook", "linkedin", "youtube", "tiktok", "x", "pinterest"] as const;

export function findSocialProfiles(html: string): string[] {
  const found = (html.match(SOCIAL_RE) || [])
    .map((u) => u.replace(/["'\\].*$/, "").replace(/\/$/, ""))
    .filter((u) => !/sharer|intent|share|plugins|\/tr\?|\/p\/|\/reel\/|\/watch|embed|\/status\/|dialog|login|policy|legal/i.test(u))
    .filter((u) => u.split("/").length >= 4);
  return [...new Set(found)];
}

function network(u: string) {
  const m = u.match(/(instagram|facebook|linkedin|youtube|tiktok|twitter|x|pinterest|threads)\.com/i);
  const n = m?.[1].toLowerCase();
  return n === "twitter" ? "x" : n;
}

/** Aulas: Perfis Sociais para SEO, Rel Publisher, Ativos linkáveis, Análise de sites que linkam, SERP Domination */
export const presenca: Analyzer = {
  id: "presenca",
  title: "Presença Digital e Off-page",
  description: "Perfis sociais, Google Meu Negócio, sinais de autoridade e ocupação da primeira página do Google (SERP Domination).",
  module: "Offpage",
  run(ctx) {
    const { $ } = ctx;
    const checks: Check[] = [];
    const profiles = findSocialProfiles(ctx.html);
    const nets = new Set(profiles.map(network).filter(Boolean));

    checks.push({
      id: "social-profiles", title: "Perfis sociais linkados no site",
      status: nets.size >= 3 ? "pass" : nets.size >= 1 ? "warning" : "fail", weight: 2,
      message: nets.size ? `${nets.size} rede(s): ${[...nets].join(", ")}.` : "Nenhum perfil social linkado no site.",
      details: profiles,
      recommendation: nets.size >= 3 ? undefined : `Crie e linke perfis oficiais (faltando: ${NETWORKS.filter((n) => !nets.has(n)).join(", ")}). Perfis sociais ranqueiam para o nome da marca e ocupam espaço na 1ª página do Google.`,
    });

    // sameAs no schema
    const ld = $('script[type="application/ld+json"]').text();
    const sameAs = /"sameAs"/.test(ld);
    checks.push({
      id: "same-as", title: "Perfis no schema (sameAs)", status: sameAs ? "pass" : "warning",
      message: sameAs ? "O schema da empresa liga os perfis sociais (sameAs)." : "O schema não informa os perfis oficiais (sameAs).",
      recommendation: sameAs ? undefined : "Adicione \"sameAs\" com os links das redes no JSON-LD Organization/LocalBusiness: ajuda o Google a montar o painel da marca.",
    });

    // Google Business Profile
    const gbp = /(google\.[a-z.]+\/maps|maps\.google|goo\.gl\/maps|maps\.app\.goo\.gl|g\.page\/|business\.google\.com|g\.co\/kgs)/i.test(ctx.html);
    checks.push({
      id: "gbp", title: "Google Meu Negócio / Maps", status: gbp ? "pass" : "warning", weight: 2,
      message: gbp ? "Há link ou mapa do Google no site." : "Nenhum link/mapa do Google Meu Negócio encontrado.",
      recommendation: gbp ? undefined : "Para negócio local, o Perfil da Empresa no Google é o principal canal de SEO local. Crie/otimize e coloque o mapa ou link no site.",
    });

    // Rel publisher / author
    const publisher = $('link[rel="publisher"], a[rel="publisher"]').length;
    const author = $('link[rel="author"], a[rel="author"], meta[name="author"]').length;
    checks.push({
      id: "rel-publisher", title: "Rel publisher / autoria", status: "info",
      message: `rel="publisher": ${publisher ? "sim" : "não"} · autoria: ${author ? "sim" : "não"}.`,
      recommendation: "O rel=publisher era usado com o Google+, que foi desativado. Hoje o equivalente é o schema Organization (com logo e sameAs) e autores identificados nos artigos (E-E-A-T).",
    });

    // Ativos linkáveis
    const assetsRe = /(blog|guia|e-?book|material|calculadora|simulador|ferramenta|infografico|pesquisa|estudo|relatorio|checklist|planilha|template|modelo|tabela)/i;
    const assetUrls = [...new Set([...ctx.pages.map((p) => p.url), ...(ctx.sitemap?.urls || []).map((u) => u.loc), ...ctx.pages[0].links.filter((l) => l.internal).map((l) => l.href)])]
      .filter((u) => assetsRe.test(u));
    checks.push({
      id: "linkable-assets", title: "Ativos linkáveis", status: assetUrls.length >= 3 ? "pass" : assetUrls.length ? "warning" : "warning",
      message: assetUrls.length ? `${assetUrls.length} página(s) de conteúdo que podem atrair links (blog, guias, ferramentas...).` : "Nenhum ativo linkável (guia, ferramenta, pesquisa, e-book) identificado.",
      details: assetUrls.slice(0, 15),
      recommendation: assetUrls.length >= 3 ? undefined : "Backlinks vêm de conteúdo que vale a pena citar: guias completos, calculadoras, pesquisas, listas. Crie pelo menos um ativo desses.",
    });

    // Backlinks
    checks.push({
      id: "backlinks", title: "Sites que linkam para o seu (backlinks)", status: "info",
      message: "A contagem de backlinks exige uma base externa (Ahrefs, SEMrush, Moz ou Search Console > Links).",
      recommendation: "Veja no Search Console > Links quem linka para o site. Fontes de link building para negócio local: diretórios (Google, Bing, Apontador, Reclame Aqui), fornecedores/parceiros, associações, imprensa local, guest posts.",
    });

    // SERP Domination
    const owned = 1 + nets.size + (gbp ? 1 : 0);
    checks.push({
      id: "serp-domination", title: "SERP Domination (busca pela marca)",
      status: owned >= 5 ? "pass" : owned >= 3 ? "warning" : "fail",
      message: `${owned} de ~10 resultados possíveis para a marca: site${nets.size ? ` + ${nets.size} rede(s)` : ""}${gbp ? " + Google Meu Negócio" : ""}.`,
      recommendation: owned >= 5 ? undefined : "Na busca pelo nome da empresa, o ideal é ocupar a 1ª página inteira com propriedades suas: site, Google Meu Negócio, Instagram, Facebook, LinkedIn, YouTube, perfis em diretórios e Reclame Aqui.",
    });

    return checks;
  },
};
