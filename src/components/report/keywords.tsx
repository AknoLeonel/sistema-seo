"use client";

import { useMemo, useState } from "react";
import type { KeywordStat, Report } from "@/lib/seo/types";
import { Btn, Card, Pill, Spinner, downloadFile, toCsv } from "../ui";

interface Group {
  seed: string;
  suggestions: string[];
  questions: string[];
}

function KwTable({ rows }: { rows: KeywordStat[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] text-left text-sm">
        <thead className="text-xs uppercase text-slate-500">
          <tr className="border-b border-slate-200">
            <th className="py-2 pr-3">Termo</th>
            <th className="py-2 pr-3 text-right">Vezes</th>
            <th className="py-2 pr-3 text-right">Densidade</th>
            <th className="py-2 pr-2 text-center">Title</th>
            <th className="py-2 pr-2 text-center">H1</th>
            <th className="py-2 pr-2 text-center">Descrição</th>
            <th className="py-2 text-center">URL</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((k) => (
            <tr key={k.term} className="border-b border-slate-100">
              <td className="py-1.5 pr-3 font-medium">{k.term}</td>
              <td className="py-1.5 pr-3 text-right">{k.count}</td>
              <td className={`py-1.5 pr-3 text-right ${k.density > 3.5 ? "text-amber-600" : ""}`}>{k.density}%</td>
              {[k.inTitle, k.inH1, k.inDescription, k.inUrl].map((v, i) => (
                <td key={i} className="py-1.5 pr-2 text-center">{v ? "✓" : <span className="text-slate-300">—</span>}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function nextMonday(offsetWeeks: number) {
  const d = new Date();
  d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7) + offsetWeeks * 7);
  return d;
}

export function Keywords({ report }: { report: Report }) {
  const ins = report.insights;
  const city = ins.business.city?.split(" - ")[0];
  const defaultSeeds = useMemo(() => {
    const base = (ins.bigrams.length ? ins.bigrams.map((b) => b.term) : ins.keywords.map((k) => k.term)).slice(0, 3);
    if (city && base[0]) base.push(`${base[0]} ${city.toLowerCase()}`);
    return base.join(", ");
  }, [ins, city]);
  const [seeds, setSeeds] = useState(defaultSeeds);
  const [groups, setGroups] = useState<Group[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function search() {
    const list = seeds.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 5);
    if (!list.length) return;
    setLoading(true);
    setError(null);
    try {
      const qs = list.map((s) => `seed=${encodeURIComponent(s)}`).join("&");
      const res = await fetch(`/api/keywords?${qs}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setGroups(data.groups);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  const calendar = useMemo(() => {
    if (!groups) return [];
    const ideas = [...groups.flatMap((g) => g.questions), ...groups.flatMap((g) => g.suggestions)];
    const uniq = [...new Set(ideas)].slice(0, 12);
    const types = ["Artigo de blog (dúvida)", "Página de serviço", "Post + Reels", "Artigo comparativo", "FAQ", "Guia completo"];
    return uniq.map((kw, i) => ({
      date: nextMonday(i).toLocaleDateString("pt-BR"),
      keyword: kw,
      type: /^(como|qual|quanto|onde|melhor)/.test(kw) ? types[0] : types[(i % (types.length - 1)) + 1],
      funnel: /^(como|qual|o que|por que)/.test(kw) ? "Topo" : /(preço|preco|valor|quanto custa|orçamento|perto de mim|contratar|comprar)/.test(kw) ? "Fundo" : "Meio",
    }));
  }, [groups]);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Termos mais usados na home" subtitle="Densidade ideal: até ~3%. ✓ indica onde o termo já aparece.">
          {ins.keywords.length ? <KwTable rows={ins.keywords.slice(0, 15)} /> : <p className="text-sm text-slate-500">Pouco texto para analisar.</p>}
        </Card>
        <Card title="Expressões (2 palavras)" subtitle="Candidatas a palavra-chave principal da página">
          {ins.bigrams.length ? <KwTable rows={ins.bigrams} /> : <p className="text-sm text-slate-500">Nenhuma expressão repetida encontrada.</p>}
          <p className="mt-3 text-xs text-slate-500">
            Dica: a palavra-chave principal deve aparecer no title, no H1, na descrição, na URL e no primeiro parágrafo.
          </p>
        </Card>
      </div>

      <Card title="Pesquisa de palavras-chave" subtitle="Ideias reais do Google (autocomplete): o que as pessoas digitam. Separe por vírgula.">
        <div className="flex flex-col gap-3 sm:flex-row print:hidden">
          <input
            value={seeds}
            onChange={(e) => setSeeds(e.target.value)}
            className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            placeholder="ex.: troca de óleo, mecânica em brasília"
          />
          <Btn onClick={search} disabled={loading}>{loading ? "Buscando…" : "Buscar ideias"}</Btn>
        </div>
        {loading && <Spinner label="Consultando o Google…" />}
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        {groups && (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {groups.map((g) => (
              <div key={g.seed} className="rounded-xl bg-slate-50 p-4">
                <div className="mb-2 font-semibold">“{g.seed}”</div>
                {g.suggestions.length === 0 && g.questions.length === 0 && <p className="text-sm text-slate-500">Sem sugestões.</p>}
                {g.suggestions.length > 0 && (
                  <div className="mb-2 flex flex-wrap gap-1">
                    {g.suggestions.map((s) => (
                      <span key={s} className="rounded-md bg-white px-2 py-0.5 text-xs ring-1 ring-slate-200">{s}</span>
                    ))}
                  </div>
                )}
                {g.questions.length > 0 && (
                  <>
                    <div className="mt-2 text-xs font-medium uppercase text-slate-500">Perguntas (ótimas para blog/FAQ)</div>
                    <ul className="mt-1 list-disc pl-5 text-sm">
                      {g.questions.map((q) => (
                        <li key={q}>{q}</li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {calendar.length > 0 && (
        <Card
          title="Calendário editorial sugerido"
          subtitle="Uma pauta por semana com base nas buscas reais (aula: Calendário Editorial / Ciclo de Conteúdo)"
          action={
            <button
              className="text-sm text-indigo-700 hover:underline print:hidden"
              onClick={() => downloadFile("calendario-editorial.csv", toCsv([["Data", "Palavra-chave", "Formato", "Funil"], ...calendar.map((c) => [c.date, c.keyword, c.type, c.funnel])]))}
            >
              Exportar CSV
            </button>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="text-xs uppercase text-slate-500">
                <tr className="border-b border-slate-200">
                  <th className="py-2 pr-3">Semana</th>
                  <th className="py-2 pr-3">Palavra-chave / pauta</th>
                  <th className="py-2 pr-3">Formato</th>
                  <th className="py-2">Funil</th>
                </tr>
              </thead>
              <tbody>
                {calendar.map((c) => (
                  <tr key={c.keyword} className="border-b border-slate-100">
                    <td className="py-1.5 pr-3 whitespace-nowrap">{c.date}</td>
                    <td className="py-1.5 pr-3 font-medium">{c.keyword}</td>
                    <td className="py-1.5 pr-3">{c.type}</td>
                    <td className="py-1.5"><Pill ok={null}>{c.funnel}</Pill></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
