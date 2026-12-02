"use client";

import { useState } from "react";
import type { Report } from "@/lib/seo/types";
import { ReportView } from "@/components/report-view";

export default function Home() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<Report | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    setLoading(true);
    setError(null);
    setReport(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Falha na análise.");
      setReport(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-4">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-indigo-600 text-sm font-bold text-white">SEO</div>
          <div>
            <h1 className="text-lg font-semibold leading-tight">Sistema SEO</h1>
            <p className="text-xs text-slate-500">Auditoria completa de SEO para sites de empresas</p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <form onSubmit={onSubmit} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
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
          <div className="mt-8 flex items-center justify-center gap-3 text-slate-500">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
            Coletando página, robots.txt e sitemap…
          </div>
        )}

        {report && <ReportView report={report} />}

        {!report && !loading && (
          <p className="mt-10 text-center text-sm text-slate-400">
            Digite o domínio e clique em analisar para gerar o relatório.
          </p>
        )}
      </main>
    </div>
  );
}
