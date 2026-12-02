"use client";

import { useEffect, useState } from "react";
import { saveToHistory } from "@/lib/history";
import type { Report } from "@/lib/seo/types";
import { ReportView } from "@/components/report/report-view";

const STEPS = [
  "Baixando a página inicial…",
  "Lendo robots.txt e sitemap…",
  "Testando versões do domínio, SSL e página 404…",
  "Rastreando páginas internas…",
  "Verificando links quebrados…",
  "Montando o relatório…",
];

export default function Home() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<Report | null>(null);

  useEffect(() => {
    if (!loading) return;
    setStep(0);
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 2500);
    return () => clearInterval(t);
  }, [loading]);

  async function analyze(target: string) {
    if (!target.trim()) return;
    setLoading(true);
    setError(null);
    setReport(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: target }),
      });
      const data = await res.json().catch(() => ({ error: "O servidor demorou demais para responder. Tente novamente." }));
      if (!res.ok) throw new Error(data.error || "Falha na análise.");
      setReport(data);
      saveToHistory(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white print:border-0">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-4">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-indigo-600 text-sm font-bold text-white">SEO</div>
          <div>
            <h1 className="text-lg font-semibold leading-tight">Sistema SEO</h1>
            <p className="text-xs text-slate-500">Auditoria completa de SEO e presença digital para empresas</p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            analyze(url);
          }}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm print:hidden"
        >
          <label htmlFor="url" className="mb-2 block text-sm font-medium text-slate-700">
            Domínio ou URL da empresa
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              id="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="ex.: minhaempresa.com.br"
              className="flex-1 rounded-xl border border-slate-300 px-4 py-3 text-base outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
              autoFocus
            />
            <button
              type="submit"
              disabled={loading || !url.trim()}
              className="rounded-xl bg-indigo-600 px-6 py-3 font-medium text-white transition hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? "Analisando…" : "Analisar site"}
            </button>
          </div>
          {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        </form>

        {loading && (
          <div className="mt-8 flex flex-col items-center gap-3 text-slate-500">
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
            <span>{STEPS[step]}</span>
            <span className="text-xs text-slate-400">A análise completa leva de 10 a 40 segundos.</span>
          </div>
        )}

        {report && (
          <ReportView
            key={report.analyzedAt}
            report={report}
            onOpen={(u) => {
              setUrl(u);
              analyze(u);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        )}

        {!report && !loading && (
          <div className="mt-10 grid gap-4 text-sm text-slate-500 sm:grid-cols-3 print:hidden">
            {[
              ["Auditoria completa", "17 análises cobrindo Setup, Onpage, Conteúdo, Offpage e Gestão de Tráfego."],
              ["Palavras-chave e concorrência", "Ideias reais do Google, calendário editorial e comparação com concorrentes."],
              ["Plano de ação", "SWOT, prioridades, KPIs e histórico para acompanhar a evolução de cada cliente."],
            ].map(([t, d]) => (
              <div key={t} className="rounded-xl border border-dashed border-slate-300 p-4">
                <div className="font-medium text-slate-700">{t}</div>
                <p>{d}</p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
