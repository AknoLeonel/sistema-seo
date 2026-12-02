import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * Ideias de palavras-chave via Google Autocomplete (o que as pessoas digitam no Google).
 * GET /api/keywords?seed=troca de oleo&seed=mecanica brasilia
 */
async function suggest(q: string): Promise<string[]> {
  const url = `https://suggestqueries.google.com/complete/search?client=firefox&hl=pt-BR&gl=br&q=${encodeURIComponent(q)}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(6000), headers: { "User-Agent": "Mozilla/5.0" } });
    if (!res.ok) return [];
    const buf = await res.arrayBuffer();
    // a resposta pode vir em latin1
    let text = new TextDecoder("utf-8").decode(buf);
    if (text.includes("�")) text = new TextDecoder("latin1").decode(buf);
    const data = JSON.parse(text);
    return Array.isArray(data?.[1]) ? data[1] : [];
  } catch {
    return [];
  }
}

const QUESTION_PREFIXES = ["como", "quanto custa", "qual", "melhor", "onde"];

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const seeds = searchParams.getAll("seed").map((s) => s.trim().toLowerCase()).filter(Boolean).slice(0, 5);
  if (!seeds.length) return NextResponse.json({ error: "Informe ao menos uma palavra (seed)." }, { status: 400 });

  const groups = await Promise.all(
    seeds.map(async (seed) => {
      const queries = [seed, ...QUESTION_PREFIXES.map((p) => `${p} ${seed}`), `${seed} perto de mim`];
      const results = await Promise.all(queries.map(suggest));
      const all = [...new Set(results.flat().map((s) => s.toLowerCase()))].filter((s) => s !== seed);
      return {
        seed,
        suggestions: all.filter((s) => !QUESTION_PREFIXES.some((p) => s.startsWith(p + " "))).slice(0, 15),
        questions: all.filter((s) => QUESTION_PREFIXES.some((p) => s.startsWith(p + " "))).slice(0, 15),
      };
    }),
  );
  return NextResponse.json({ groups });
}
