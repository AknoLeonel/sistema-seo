"use client";

import { useState } from "react";
import { Btn, Card, Gauge, Spinner, scoreColor } from "../ui";

interface Metric {
  value: string;
  score: number | null;
}
interface Field {
  value: number;
  category: string;
}
interface PsiResult {
  strategy: string;
  scores: { performance: number; seo: number; accessibility: number; bestPractices: number };
  lab: Record<string, Metric | null>;
  field: { lcp: Field | null; inp: Field | null; cls: Field | null; overall: string | null };
  opportunities: { title: string; savingsMs: number; displayValue?: string }[];
}

const LAB_LABELS: Record<string, string> = {
  fcp: "First Contentful Paint",
  lcp: "Largest Contentful Paint (LCP)",
  tbt: "Total Blocking Time",
  cls: "Cumulative Layout Shift (CLS)",
  si: "Speed Index",
};
const CAT_PT: Record<string, string> = { FAST: "Bom", AVERAGE: "Precisa melhorar", SLOW: "Ruim" };

export function Speed({ url }: { url: string }) {
  const [data, setData] = useState<Record<string, PsiResult>>({});
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(strategy: "mobile" | "desktop") {
    setLoading(strategy);
    setError(null);
    try {
      const res = await fetch(`/api/pagespeed?url=${encodeURIComponent(url)}&strategy=${strategy}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setData((d) => ({ ...d, [strategy]: json }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="space-y-6">
      <Card
        title="Velocidade e Core Web Vitals"
        subtitle="Dados do Google PageSpeed Insights (Lighthouse). Leva de 15 a 40 segundos."
        action={
          <div className="flex gap-2 print:hidden">
            <Btn onClick={() => run("mobile")} disabled={!!loading}>Analisar celular</Btn>
            <Btn variant="ghost" onClick={() => run("desktop")} disabled={!!loading}>Desktop</Btn>
          </div>
        }
      >
        {loading && <Spinner label={`Rodando Lighthouse (${loading === "mobile" ? "celular" : "desktop"})…`} />}
        {error && <p className="text-sm text-red-600">{error}</p>}
        {!loading && !Object.keys(data).length && !error && (
          <p className="text-sm text-slate-500">
            Clique em “Analisar celular”. O Google usa a versão mobile para ranquear, e a velocidade também afeta o Índice de Qualidade dos anúncios.
          </p>
        )}
      </Card>

      {(["mobile", "desktop"] as const).map((k) => {
        const d = data[k];
        if (!d) return null;
        return (
          <Card key={k} title={k === "mobile" ? "📱 Celular" : "🖥️ Desktop"}>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {(
                [
                  ["Performance", d.scores.performance],
                  ["SEO", d.scores.seo],
                  ["Acessibilidade", d.scores.accessibility],
                  ["Boas práticas", d.scores.bestPractices],
                ] as [string, number][]
              ).map(([label, v]) => (
                <div key={label} className="flex flex-col items-center gap-1">
                  <Gauge score={v} size={96} />
                  <span className="text-sm text-slate-600">{label}</span>
                </div>
              ))}
            </div>

            {(d.field.lcp || d.field.inp || d.field.cls) && (
              <div className="mt-6">
                <h4 className="mb-2 text-sm font-semibold">Usuários reais (últimos 28 dias — Chrome UX Report)</h4>
                <div className="grid gap-3 sm:grid-cols-3">
                  {(
                    [
                      ["LCP", d.field.lcp, (v: number) => `${(v / 1000).toFixed(1)} s`],
                      ["INP", d.field.inp, (v: number) => `${v} ms`],
                      ["CLS", d.field.cls, (v: number) => (v / 100).toFixed(2)],
                    ] as [string, Field | null, (v: number) => string][]
                  ).map(([n, f, fmt]) =>
                    f ? (
                      <div key={n} className="rounded-xl bg-slate-50 p-3">
                        <div className="text-xs text-slate-500">{n}</div>
                        <div className="text-xl font-bold">{fmt(f.value)}</div>
                        <div className={`text-xs ${f.category === "FAST" ? "text-emerald-600" : f.category === "AVERAGE" ? "text-amber-600" : "text-red-600"}`}>{CAT_PT[f.category] ?? f.category}</div>
                      </div>
                    ) : null,
                  )}
                </div>
              </div>
            )}

            <div className="mt-6">
              <h4 className="mb-2 text-sm font-semibold">Métricas de laboratório</h4>
              <dl className="grid gap-2 text-sm sm:grid-cols-2">
                {Object.entries(d.lab).map(([k2, m]) =>
                  m ? (
                    <div key={k2} className="flex justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
                      <dt className="text-slate-600">{LAB_LABELS[k2] ?? k2}</dt>
                      <dd className={`font-semibold ${scoreColor((m.score ?? 0) * 100).text}`}>{m.value}</dd>
                    </div>
                  ) : null,
                )}
              </dl>
            </div>

            {d.opportunities.length > 0 && (
              <div className="mt-6">
                <h4 className="mb-2 text-sm font-semibold">Oportunidades de melhoria</h4>
                <ul className="space-y-1 text-sm">
                  {d.opportunities.map((o) => (
                    <li key={o.title} className="flex justify-between gap-3 border-b border-slate-100 py-1">
                      <span>{o.title}</span>
                      <span className="whitespace-nowrap text-amber-700">-{(o.savingsMs / 1000).toFixed(1)} s</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}
