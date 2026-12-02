import type { CheerioAPI } from "cheerio";

export const STOPWORDS_PT = new Set(
  `a à às ao aos as o os um uma uns umas de da das do dos dum duma em na nas no nos num numa por pela pelas pelo pelos para pra com sem sob sobre entre até após ante contra desde
  e é ou mas nem que se como quando onde porque pois porém então já também muito muita muitos muitas mais menos bem mal
  eu tu ele ela nós vós eles elas você vocês seu sua seus suas meu minha meus minhas nosso nossa nossos nossas teu tua lhe lhes me te nos
  este esta estes estas esse essa esses essas isto isso aquele aquela aqueles aquelas aquilo aqui ali lá
  ser são foi era está estão estar ter tem têm tinha há haver fazer faz pode podem vai vão será sendo sido todo toda todos todas cada
  qual quais quem cujo outro outra outros outras mesmo mesma não sim só apenas ainda sempre nunca agora hoje
  the and for with you your our are this that from have has was were will can all not but more home menu
  favor preencha campo obrigatório clique login senha cookies aceitar enviar voltar topo copyright reservados direitos todos`.split(/\s+/),
);

/** Texto visível do <body>, sem scripts/estilos */
export function visibleText($: CheerioAPI): string {
  const body = $("body").clone();
  body.find("script,style,noscript,svg,iframe,template,select,option,[hidden],[aria-hidden=true],[style*=\"display:none\"],[style*=\"display: none\"]").remove();
  // Mensagens de erro de formulário e banners de cookies: remove só blocos pequenos,
  // nunca um wrapper que por acaso tenha "error"/"cookie" no nome da classe.
  body
    .find('[class*="error" i],[class*="cookie" i],[id*="cookie" i]')
    .filter((_, el) => $(el).text().length < 400)
    .remove();
  // adiciona espaços entre blocos para não grudar palavras (inline como span/a não, para não partir palavras)
  body.find("p,div,li,h1,h2,h3,h4,h5,h6,br,td,th,section,article,header,footer,nav,button,label").each((_, el) => {
    $(el).append(" ");
  });
  return body.text().replace(/\s+/g, " ").trim();
}

export function tokenize(text: string): string[] {
  return (text.toLowerCase().match(/[\p{L}][\p{L}\p{N}-]*/gu) || []).filter((w) => !/^-|-$/.test(w));
}

export function wordCount(text: string): number {
  return tokenize(text).length;
}

/** Contagem aproximada de sílabas em português (grupos de vogais) */
function syllables(word: string): number {
  const groups = word.toLowerCase().match(/[aeiouáéíóúâêôãõàü]+/g);
  return Math.max(1, groups ? groups.length : 1);
}

/** Índice de Flesch adaptado ao português (Martins et al., 1996). 0-100, maior = mais fácil */
export function fleschPt(text: string): { score: number; avgSentence: number } | null {
  const sentences = text.split(/[.!?]+\s/).filter((s) => tokenize(s).length >= 3);
  const words = tokenize(text);
  if (sentences.length < 3 || words.length < 50) return null;
  const asl = words.length / sentences.length;
  const asw = words.reduce((n, w) => n + syllables(w), 0) / words.length;
  const score = Math.max(0, Math.min(100, 248.835 - 1.015 * asl - 84.6 * asw));
  return { score: Math.round(score), avgSentence: Math.round(asl) };
}

export function topTerms(tokens: string[], n: number): { term: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const t of tokens) {
    if (t.length < 3 || STOPWORDS_PT.has(t) || /^\d+$/.test(t)) continue;
    counts.set(t, (counts.get(t) || 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([term, count]) => ({ term, count }));
}

export function topBigrams(tokens: string[], n: number): { term: string; count: number }[] {
  const counts = new Map<string, number>();
  for (let i = 0; i < tokens.length - 1; i++) {
    const a = tokens[i];
    const b = tokens[i + 1];
    if (a.length < 3 || b.length < 3 || STOPWORDS_PT.has(a) || STOPWORDS_PT.has(b)) continue;
    if (/^\d+$/.test(a) || /^\d+$/.test(b)) continue;
    const key = `${a} ${b}`;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts.entries()]
    .filter(([, c]) => c >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([term, count]) => ({ term, count }));
}

/** Detecta o idioma predominante comparando stopwords */
export function guessLanguage(tokens: string[]): "pt" | "en" | "es" | null {
  const sets = {
    pt: ["de", "que", "não", "para", "com", "uma", "os", "você", "seu", "são", "mais", "nossa"],
    en: ["the", "and", "for", "with", "you", "your", "our", "are", "this", "that"],
    es: ["el", "los", "las", "del", "una", "para", "con", "usted", "nuestro", "más", "y"],
  };
  const scores = Object.fromEntries(
    Object.entries(sets).map(([lang, words]) => [lang, tokens.filter((t) => words.includes(t)).length]),
  ) as Record<"pt" | "en" | "es", number>;
  const best = (Object.keys(scores) as ("pt" | "en" | "es")[]).sort((a, b) => scores[b] - scores[a])[0];
  return scores[best] >= 5 ? best : null;
}

export function normalizeHost(h: string) {
  return h.toLowerCase().replace(/^www\./, "");
}
