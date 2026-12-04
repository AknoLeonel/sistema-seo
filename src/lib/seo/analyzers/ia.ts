import { visibleText } from "../text";
import type { Analyzer, Check } from "../types";
import { BUSINESS_TYPES, collectTypes } from "./dados-estruturados";

/** Robôs de IA: os de "busca" trazem o site para as respostas; os de "treino" só coletam para treinar modelos */
const AI_BOTS: { ua: string; name: string; kind: "busca" | "treino" }[] = [
  { ua: "OAI-SearchBot", name: "ChatGPT Search", kind: "busca" },
  { ua: "ChatGPT-User", name: "ChatGPT (navegação)", kind: "busca" },
  { ua: "PerplexityBot", name: "Perplexity", kind: "busca" },
  { ua: "Claude-SearchBot", name: "Claude (busca)", kind: "busca" },
  { ua: "Googlebot", name: "Google (Visão geral criada por IA / Modo IA)", kind: "busca" },
  { ua: "Bingbot", name: "Bing / Copilot (base do ChatGPT Search)", kind: "busca" },
  { ua: "GPTBot", name: "OpenAI (treino)", kind: "treino" },
  { ua: "ClaudeBot", name: "Anthropic (treino)", kind: "treino" },
  { ua: "Google-Extended", name: "Gemini (treino)", kind: "treino" },
  { ua: "Applebot-Extended", name: "Apple Intelligence (treino)", kind: "treino" },
  { ua: "CCBot", name: "Common Crawl (treino)", kind: "treino" },
];

interface RobotsGroup {
  agents: string[];
  disallowRoot: boolean;
  allowRoot: boolean;
}

function parseRobots(txt: string): RobotsGroup[] {
  const groups: RobotsGroup[] = [];
  let current: RobotsGroup | null = null;
  let lastWasAgent = false;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    if (!line) continue;
    const [key, ...rest] = line.split(":");
    const k = key.trim().toLowerCase();
    const v = rest.join(":").trim();
    if (k === "user-agent") {
      if (!current || !lastWasAgent) {
        current = { agents: [], disallowRoot: false, allowRoot: false };
        groups.push(current);
      }
      current.agents.push(v.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (!current) continue;
    if (k === "disallow" && v === "/") current.disallowRoot = true;
    if (k === "allow" && v === "/") current.allowRoot = true;
  }
  return groups;
}

/** O robô está proibido de acessar o site inteiro? (usa o grupo específico do robô; senão o grupo "*") */
export function isBotBlocked(robots: string | null, ua: string): boolean {
  if (!robots) return false;
  const groups = parseRobots(robots);
  const specific = groups.filter((g) => g.agents.includes(ua.toLowerCase()));
  const applicable = specific.length ? specific : groups.filter((g) => g.agents.includes("*"));
  return applicable.some((g) => g.disallowRoot && !g.allowRoot);
}

/** Aulas relacionadas: SERP Domination, Como escrever textos com foco em SEO — aplicado às buscas com IA (GEO) */
export const ia: Analyzer = {
  id: "ia",
  title: "Visibilidade em IA (ChatGPT, Gemini, Perplexity)",
  description: "O site pode ser lido e citado por buscadores de IA e pela Visão geral criada por IA do Google?",
  module: "SEO para IA",
  run(ctx) {
    const { $ } = ctx;
    const checks: Check[] = [];

    // 1. Robôs de IA liberados no robots.txt
    const blocked = AI_BOTS.filter((b) => isBotBlocked(ctx.robotsTxt, b.ua));
    const blockedSearch = blocked.filter((b) => b.kind === "busca");
    // Googlebot/Bingbot bloqueados já reprovam em "Rastreamento e Indexação"; aqui o erro conta só para os robôs de IA
    const blockedAiSearch = blockedSearch.filter((b) => b.ua !== "Googlebot" && b.ua !== "Bingbot");
    const blockedTrain = blocked.filter((b) => b.kind === "treino");
    checks.push({
      id: "ai-search-bots", title: "Robôs de busca com IA liberados",
      status: blockedAiSearch.length ? "fail" : blockedSearch.length ? "warning" : "pass", weight: 3,
      message: blockedSearch.length
        ? `O robots.txt bloqueia: ${blockedSearch.map((b) => b.name).join(", ")}.`
        : "ChatGPT, Perplexity, Claude, Google e Bing podem ler o site.",
      details: AI_BOTS.filter((b) => b.kind === "busca").map((b) => `${blockedSearch.includes(b) ? "✗ bloqueado" : "✓ liberado"} — ${b.ua} (${b.name})`),
      recommendation: blockedSearch.length
        ? "Remova o bloqueio desses robôs no robots.txt. Bloqueados, eles não conseguem citar nem recomendar a empresa nas respostas de IA."
        : undefined,
    });
    checks.push({
      id: "ai-training-bots", title: "Robôs de treino de IA", status: "info",
      message: blockedTrain.length ? `Bloqueados: ${blockedTrain.map((b) => b.ua).join(", ")}.` : "Nenhum robô de treino bloqueado.",
      details: AI_BOTS.filter((b) => b.kind === "treino").map((b) => `${blockedTrain.includes(b) ? "✗ bloqueado" : "✓ liberado"} — ${b.ua} (${b.name})`),
      recommendation: "Decisão de negócio: liberar ajuda a marca a ser 'conhecida' pelos modelos; bloquear protege o conteúdo. Não afeta o Google tradicional.",
    });

    // 1b. Acesso real com o user-agent dos robôs (Cloudflare/CDN/firewall podem bloquear mesmo com robots.txt liberado)
    if (ctx.aiBotFetch.length) {
      const normal = ctx.pages[0]?.wordCount ?? 0;
      const blockedFetch = ctx.aiBotFetch.filter(
        (b) => b.status === 0 || b.status === 401 || b.status === 403 || b.status === 429 || b.status >= 500 || (normal >= 100 && b.wordCount < normal * 0.3),
      );
      const searchBlocked = blockedFetch.filter((b) => b.bot === "OAI-SearchBot" || b.bot === "PerplexityBot");
      checks.push({
        id: "ai-bot-access", title: "Teste real com robôs de IA (Cloudflare/CDN)",
        status: searchBlocked.length ? "fail" : blockedFetch.length ? "warning" : "pass", weight: 3,
        message: blockedFetch.length
          ? `O servidor bloqueou ou devolveu página vazia para: ${blockedFetch.map((b) => b.bot).join(", ")}.`
          : "O site respondeu normalmente para GPTBot, OAI-SearchBot, ClaudeBot e PerplexityBot.",
        details: ctx.aiBotFetch.map((b) => `${b.bot}: ${b.status || b.error} · ${b.wordCount} palavras (navegador: ${normal})`),
        recommendation: blockedFetch.length
          ? "Libere esses robôs no firewall/Cloudflare (Security → Bots → desativar 'Block AI bots' para os robôs de busca). Bloqueados, eles não leem nem citam o site."
          : undefined,
      });
    }

    // 2. llms.txt
    checks.push({
      id: "llms-txt", title: "Arquivo llms.txt", status: ctx.llmsTxt ? "pass" : "warning",
      message: ctx.llmsTxt ? `llms.txt encontrado (${ctx.llmsTxt.split(/\r?\n/).filter((l) => l.trim()).length} linhas).` : "Não existe /llms.txt.",
      details: ctx.llmsTxt ? ctx.llmsTxt.split(/\r?\n/).filter((l) => l.trim()).slice(0, 12) : undefined,
      recommendation: ctx.llmsTxt
        ? undefined
        : "Crie um /llms.txt: um resumo em texto da empresa, serviços, região e links das páginas principais. É um padrão novo que ajuda IAs a entender o site.",
    });

    // 3. Conteúdo legível sem JavaScript (a maioria dos robôs de IA não executa JS)
    const words = ctx.pages[0]?.wordCount ?? 0;
    const spa = /<div id="(root|app|__next)"><\/div>|<div id="(root|app)"\s*\/?>\s*<\/div>/i.test(ctx.html);
    checks.push({
      id: "ai-no-js", title: "Conteúdo visível sem JavaScript",
      status: words >= 150 ? "pass" : spa || words < 50 ? "fail" : "warning", weight: 2,
      message: words >= 150 ? `${words} palavras já vêm no HTML.` : `Só ${words} palavras no HTML inicial${spa ? " (site montado por JavaScript)" : ""}.`,
      recommendation: words >= 150
        ? undefined
        : "Robôs de IA (ChatGPT, Perplexity, Claude) quase não executam JavaScript: o texto precisa vir no HTML (renderização no servidor / SSR). Sites Wix e React puros costumam ter esse problema.",
    });

    // 4. Entidade clara: schema da empresa completo
    const ld = $('script[type="application/ld+json"]').text();
    const types = new Set<string>();
    $('script[type="application/ld+json"]').each((_, el) => {
      try {
        collectTypes(JSON.parse($(el).text()), types);
      } catch {}
    });
    $("[itemtype]").each((_, el) => {
      types.add(($(el).attr("itemtype") || "").split("/").pop() || "");
    });
    const hasOrg = [...types].some((t) => BUSINESS_TYPES.test(t));
    const hasSameAs = /"sameAs"/.test(ld);
    const hasLogo = /"logo"/.test(ld);
    const parts = [hasOrg, hasSameAs, hasLogo].filter(Boolean).length;
    checks.push({
      id: "ai-entity", title: "Empresa bem identificada (entidade)",
      status: parts === 3 ? "pass" : parts >= 1 ? "warning" : "fail", weight: 2,
      message: `Schema da empresa: ${hasOrg ? "✓" : "✗"} · perfis oficiais (sameAs): ${hasSameAs ? "✓" : "✗"} · logo: ${hasLogo ? "✓" : "✗"}`,
      recommendation: parts === 3
        ? undefined
        : "IAs citam marcas que conseguem identificar com certeza. Use JSON-LD Organization/LocalBusiness com nome, logo, endereço, telefone e sameAs (Instagram, LinkedIn, Google Meu Negócio).",
    });

    // 5. Conteúdo em formato de pergunta e resposta
    const questions = $("h2, h3, h4, summary, dt")
      .map((_, el) => $(el).text().trim())
      .get()
      .filter((t) => t.endsWith("?"));
    const faqSchema = /FAQPage|QAPage/.test(ld);
    checks.push({
      id: "ai-questions", title: "Perguntas e respostas no conteúdo",
      status: questions.length >= 3 || faqSchema ? "pass" : "warning",
      message: `${questions.length} subtítulo(s) em forma de pergunta${faqSchema ? " + schema FAQ" : ""}.`,
      details: questions.slice(0, 10),
      recommendation: questions.length >= 3 || faqSchema
        ? undefined
        : "IAs respondem perguntas. Crie uma seção de Perguntas Frequentes com as dúvidas reais dos clientes (aba Palavras-chave → Perguntas) e respostas diretas de 2–3 frases.",
    });

    // 6. Autoria e confiança (E-E-A-T)
    const author = $('meta[name="author"], [rel="author"], .author, [itemprop="author"]').length > 0 || /"author"\s*:/.test(ld);
    const about = ctx.pages.flatMap((p) => p.links).some((l) => l.internal && /sobre|quem-somos|about|nossa-historia/i.test(l.href));
    checks.push({
      id: "ai-eeat", title: "Autoria e confiança (E-E-A-T)",
      status: author && about ? "pass" : "warning",
      message: `Autor identificado: ${author ? "sim" : "não"} · página Sobre: ${about ? "sim" : "não"}.`,
      recommendation: author && about
        ? undefined
        : "Mostre quem está por trás do conteúdo: página Sobre com história, equipe e credenciais, e autor com nome e minibio nos artigos.",
    });

    // 7. Bing (o ChatGPT Search usa o índice do Bing)
    const bing = $('meta[name="msvalidate.01"]').length > 0;
    checks.push({
      id: "ai-bing", title: "Bing Webmaster Tools", status: bing ? "pass" : "warning",
      message: bing ? "Site verificado no Bing Webmaster Tools." : "Verificação do Bing não encontrada no HTML.",
      recommendation: bing
        ? undefined
        : "O ChatGPT Search e o Copilot usam o índice do Bing. Cadastre o site em bing.com/webmasters (dá para importar direto do Search Console) e envie o sitemap.",
    });

    // 8a. Resposta direta logo após cada pergunta (blocos autossuficientes)
    const qHeads = $("h2, h3").filter((_, el) => $(el).text().trim().endsWith("?")).toArray();
    if (qHeads.length) {
      let direct = 0;
      const weak: string[] = [];
      for (const h of qHeads) {
        const answer = $(h).nextAll("p, div, ul, ol").first().text().replace(/\s+/g, " ").trim();
        const first = answer.split(/(?<=[.!?])\s/)[0] || "";
        const words = first.split(" ").filter(Boolean).length;
        if (words >= 5 && words <= 40) direct++;
        else weak.push($(h).text().trim());
      }
      const ratio = direct / qHeads.length;
      checks.push({
        id: "ai-direct-answers", title: "Respostas diretas após as perguntas",
        status: ratio >= 0.7 ? "pass" : ratio >= 0.4 ? "warning" : "fail", weight: 2,
        message: `${direct} de ${qHeads.length} perguntas têm resposta direta logo na primeira frase.`,
        details: weak.slice(0, 10).map((q) => `sem resposta direta — ${q}`),
        recommendation: ratio >= 0.7 ? undefined : "Depois de cada subtítulo em forma de pergunta, a primeira frase já deve ser a resposta (até ~30 palavras). Depois vem o detalhe. É o formato que as IAs citam.",
      });
    }

    // 8b. Fatos concretos: preços, prazos, números, tabelas
    const text = visibleText($);
    const prices = (text.match(/R\$\s?\d/g) || []).length;
    const facts = (text.match(/\d+\s?(dias?|horas?|h\b|minutos?|anos?|meses|km|%|m²|clientes|unidades)/gi) || []).length;
    const tables = $("table").filter((_, el) => $(el).find("tr").length >= 2).length;
    checks.push({
      id: "ai-facts", title: "Fatos específicos (preços, prazos, números)",
      status: prices + facts >= 5 || tables ? "pass" : "warning",
      message: `${prices} preço(s) em R$, ${facts} número(s) com unidade (prazos, anos, %) e ${tables} tabela(s) em HTML.`,
      recommendation: prices + facts >= 5 || tables ? undefined : "IAs preferem citar fatos verificáveis: preços, prazos, bairros atendidos, anos de mercado. Use tabelas em HTML para comparar planos/serviços.",
    });

    // 8. Datas de atualização visíveis para as IAs
    const visibleDate = /(atualizad[oa] em|última atualização|publicad[oa] em)\s*:?\s*\d/i.test(visibleText($));
    const dated = visibleDate || $('meta[property="article:modified_time"], meta[property="article:published_time"], time[datetime]').length > 0 || /"date(Modified|Published)"/.test(ld);
    checks.push({
      id: "ai-dates", title: "Datas de publicação/atualização", status: dated ? "pass" : "info",
      message: dated ? "A página informa datas de publicação/atualização." : "Nenhuma data de publicação/atualização marcada.",
      recommendation: dated ? undefined : "IAs preferem fontes recentes. Em artigos, marque a data de publicação e de atualização (schema dateModified).",
    });

    return checks;
  },
};
