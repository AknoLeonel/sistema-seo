"use client";

import { useState } from "react";
import type { Report } from "@/lib/seo/types";
import { Btn, Card, scoreColor } from "../ui";
import { moduleScores } from "./overview";

type Row = { label: string; get: (r: Report) => string | number; better?: "high" | "low" };

const find = (r: Report, id: string) => r.categories.flatMap((c) => c.checks).find((c) => c.id === id);
const ok = (r: Report, id: string) => (find(r, id)?.status === "pass" ? "✓" : find(r, id) ? "✗" : "—");

const ROWS: Row[] = [
  { label: "Nota geral", get: (r) => r.score, better: "high" },
  { label: "Erros", get: (r) => r.summary.fail, better: "low" },
  { label: "Tempo de resposta (ms)", get: (r) => r.page.responseTimeMs, better: "low" },
  { label: "Tamanho do title", get: (r) => r.page.title?.length ?? 0 },
  { label: "Palavras na home", get: (r) => r.insights.pages[0]?.wordCount ?? 0, better: "high" },
  { label: "URLs no sitemap", get: (r) => Number(r.insights.kpis.find((k) => k.label === "URLs no sitemap")?.value.replace(/\D/g, "") || 0), better: "high" },
  { label: "Perfis sociais", get: (r) => r.insights.business.socialProfiles.length, better: "high" },
  { label: "Meta description", get: (r) => ok(r, "description") },
  { label: "H1 único", get: (r) => ok(r, "h1") },
  { label: "Schema da empresa", get: (r) => ok(r, "schema-business") },
  { label: "Google Analytics 4", get: (r) => ok(r, "ga4") },
  { label: "Pixels de anúncio", get: (r) => ok(r, "ads-pixels") },
  { label: "WhatsApp", get: (r) => ok(r, "whatsapp") },
  { label: "Google Meu Negócio", get: (r) => ok(r, "gbp") },
  { label: "Blog", get: (r) => ok(r, "blog") },
  { label: "Plataforma", get: (r) => r.insights.business.cms ?? "—" },
];

export function Competitors({ report }: { report: Report }) {
  const [inputs, setInputs] = useState(["", "", ""]);
  const [results, setResults] = useState<(Report | { error: string; url: string })[]>([]);
  const [loading, setLoading] = useState(false);

  async function run() {
    const urls = inputs.map((s) => s.trim()).filter(Boolean);
    if (!urls.length) return;
    setLoading(true);
    const out = await Promise.all(
      urls.map(async (url) => {
        try {
          const res = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url, mode: "lite" }) });
          const data = await res.json();
          return res.ok ? (data as Report) : { error: data.error as string, url };
        } catch (e) {
          return { error: (e as Error).message, url };
        }
      }),
    );
    setResults(out);
    setLoading(false);
  }

  const ok2 = results.filter((r): r is Report => !("error" in r));
  const all = [report, ...ok2];
  const host = (r: Report) => new URL(r.finalUrl).hostname.replace(/^www\./, "");

  function best(row: Row, v: string | number) {
    if (!row.better || typeof v !== "number") return false;
    const vals = all.map((r) => row.get(r) as number);
    return v === (row.better === "high" ? Math.max(...vals) : Math.min(...vals)) && all.length > 1;
  }

  return (
    <div className="space-y-6">
      <Card title="Análise de concorrência" subtitle="Compare o site com até 3 concorrentes (análise rápida da página inicial).">
        <div className="grid gap-3 sm:grid-cols-3 print:hidden">
          {inputs.map((v, i) => (
            <input
              key={i}
              value={v}
              onChange={(e) => setInputs((arr) => arr.map((x, j) => (j === i ? e.target.value : x)))}
              placeholder={`concorrente${i + 1}.com.br`}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          ))}
        </div>
        <div className="mt-3 print:hidden">
          <Btn onClick={run} disabled={loading || !inputs.some((s) => s.trim())}>{loading ? "Analisando concorrentes…" : "Comparar"}</Btn>
        </div>
        {results
          .filter((r): r is { error: string; url: string } => "error" in r)
          .map((r) => (
            <p key={r.url} className="mt-2 text-sm text-red-600">{r.url}: {r.error}</p>
          ))}
      </Card>

      {ok2.length > 0 && (
        <Card title="Comparativo" subtitle="Em verde, o melhor valor de cada linha">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left">
                  <th className="py-2 pr-3 text-xs uppercase text-slate-500">Item</th>
                  {all.map((r, i) => (
                    <th key={r.finalUrl} className={`py-2 pr-3 ${i === 0 ? "text-indigo-700" : ""}`}>{host(r)}{i === 0 && " (você)"}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ROWS.map((row) => (
                  <tr key={row.label} className="border-b border-slate-100">
                    <td className="py-1.5 pr-3 text-slate-600">{row.label}</td>
                    {all.map((r) => {
                      const v = row.get(r);
                      return (
                        <td key={r.finalUrl} className={`py-1.5 pr-3 font-medium ${best(row, v) ? "text-emerald-600" : ""} ${v === "✗" ? "text-red-500" : v === "✓" ? "text-emerald-600" : ""}`}>
                          {v}
                        </td>
                      );
                    })}
                  </tr>
                ))}
                {moduleScores(report).map((m) => (
                  <tr key={m.module} className="border-b border-slate-100">
                    <td className="py-1.5 pr-3 text-slate-600">Módulo {m.module}</td>
                    {all.map((r) => {
                      const s = moduleScores(r).find((x) => x.module === m.module)?.score;
                      return (
                        <td key={r.finalUrl} className={`py-1.5 pr-3 font-semibold ${s !== undefined ? scoreColor(s).text : ""}`}>{s ?? "—"}</td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Concorrentes são analisados no modo rápido (só a home). Para a análise completa de um concorrente, pesquise o domínio dele na busca principal.
          </p>
        </Card>
      )}

      {ok2.length > 0 && (
        <Card title="Títulos dos concorrentes no Google" subtitle="Aula: Análise da SERP — compare como cada um se apresenta">
          <div className="space-y-4">
            {all.map((r) => (
              <div key={r.finalUrl} className="font-[arial,sans-serif]">
                <div className="truncate text-sm text-slate-700">{host(r)}</div>
                <div className="text-lg leading-snug text-[#1a0dab]">{r.insights.serp.title}</div>
                <div className="text-sm text-slate-600">{r.insights.serp.description}</div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
