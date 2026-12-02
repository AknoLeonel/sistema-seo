"use client";

import { useEffect, useState } from "react";
import { CheckBadge, Drip, Logo, RocketArt, TargetArt } from "@/components/brand";
import { ReportView } from "@/components/report/report-view";
import { saveToHistory } from "@/lib/history";
import type { Report } from "@/lib/seo/types";

const STEPS = [
  "Baixando a página inicial…",
  "Lendo robots.txt e sitemap…",
  "Testando domínio, SSL e página 404…",
  "Rastreando páginas internas…",
  "Caçando links quebrados…",
  "Montando o relatório…",
];

const FEATURES = [
  ["Auditoria completa", "17 análises e mais de 120 verificações de SEO técnico, on-page e conteúdo."],
  ["Palavras-chave reais", "Ideias do Google, perguntas do público e calendário editorial pronto."],
  ["Raio-x da concorrência", "Compare o site com até 3 concorrentes lado a lado."],
  ["Plano de ação", "SWOT, prioridades, KPIs e PDF para apresentar ao cliente."],
];

const MODULES = [
  "Planejamento", "Setup", "Onpage", "Offpage", "Conteúdo", "SERP Domination", "Relatórios e KPI's", "Gestão de Tráfego",
];

const CHECKS = [
  "Títulos e meta description", "Headings H1–H6", "URLs amigáveis", "Links quebrados", "Redirecionamentos e 404",
  "Breadcrumbs e paginação", "Idioma e hreflang", "Imagens e alt", "Dados estruturados", "Open Graph e botões sociais",
  "Hospedagem e SSL", "Velocidade (Core Web Vitals)", "GA4, GTM e Search Console", "Pixels Meta / Google Ads",
  "Legibilidade e conteúdo", "Perfis sociais e Google Meu Negócio", "WhatsApp, CTA e conversão", "LGPD e cookies",
];

function SearchForm({ url, setUrl, loading, onSubmit, big }: { url: string; setUrl: (v: string) => void; loading: boolean; onSubmit: () => void; big?: boolean }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className={`flex w-full flex-col gap-2 rounded-2xl bg-white p-2 shadow-[6px_6px_0_0] shadow-pink sm:flex-row sm:rounded-full ${big ? "max-w-2xl" : "max-w-xl"}`}
    >
      <label htmlFor="url" className="sr-only">Domínio ou URL da empresa</label>
      <input
        id="url"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="digite o site: minhaempresa.com.br"
        className={`min-w-0 flex-1 rounded-full bg-transparent px-5 text-navy outline-none placeholder:text-navy/40 ${big ? "py-4 text-lg" : "py-2.5"}`}
        autoFocus
      />
      <button
        type="submit"
        disabled={loading || !url.trim()}
        className={`display rounded-full bg-sun px-7 text-navy transition hover:bg-sun-dark disabled:opacity-60 ${big ? "py-4 text-xl" : "py-2.5 text-lg"}`}
      >
        {loading ? "Analisando…" : "Analisar agora"}
      </button>
    </form>
  );
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<Report | null>(null);

  useEffect(() => {
    if (!loading) return;
    setStep(0);
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 3000);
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

  const landing = !report && !loading;

  return (
    <div className="min-h-screen">
      {/* ---------- TOPO ---------- */}
      <header className="texture relative bg-navy text-white print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5">
          <button onClick={() => { setReport(null); setError(null); }} className="text-left">
            <Logo light />
          </button>
          {!landing && <SearchForm url={url} setUrl={setUrl} loading={loading} onSubmit={() => analyze(url)} />}
          {landing && (
            <span className="hidden rounded-full border border-white/20 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-white/70 sm:block">
              Para gestores de tráfego e agências
            </span>
          )}
        </div>

        {landing && (
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-6 md:grid-cols-[1.25fr_1fr] md:pt-10">
            <div>
              <p className="mb-4 inline-block rotate-[-2deg] rounded-md bg-sun px-3 py-1 text-sm font-extrabold uppercase tracking-wide text-navy">
                Auditoria de SEO em segundos
              </p>
              <h1 className="display text-[clamp(3rem,8vw,6.2rem)]">
                Coloque o site
                <br />
                <span className="my-1 inline-block rotate-[-1.5deg] bg-pink px-3 pb-1 text-white">no topo</span>
                <br />
                <span className="text-sun">do Google</span>
              </h1>
              <p className="mt-5 max-w-xl text-lg text-white/75">
                Digite o domínio da empresa e receba um raio-x completo: SEO técnico, conteúdo, concorrência, palavras-chave e um plano de ação pronto para apresentar.
              </p>
              <div className="mt-8">
                <SearchForm big url={url} setUrl={setUrl} loading={loading} onSubmit={() => analyze(url)} />
              </div>
              {error && <p className="mt-4 max-w-2xl rounded-xl bg-pink px-4 py-2 text-sm font-medium text-white">{error}</p>}
            </div>

            <div className="relative mx-auto hidden aspect-square w-full max-w-md md:block">
              <div className="absolute inset-6 rounded-full bg-pink/20 blur-3xl" />
              <TargetArt className="float relative w-full" />
              <div className="float absolute -left-6 top-10 rounded-2xl bg-white px-4 py-3 text-navy shadow-xl [--r:-6deg]" style={{ animationDelay: "-1s" }}>
                <div className="text-[11px] font-bold uppercase text-navy/50">Nota SEO</div>
                <div className="display text-4xl text-emerald-500">92</div>
              </div>
              <div className="float absolute -right-2 bottom-16 rounded-2xl bg-sun px-4 py-3 text-navy shadow-xl [--r:5deg]" style={{ animationDelay: "-2.5s" }}>
                <div className="display text-3xl leading-none">+ Clientes</div>
                <div className="text-xs font-semibold">vindo do Google</div>
              </div>
              <div className="float absolute bottom-0 left-8 flex items-center gap-2 rounded-full bg-white px-3 py-2 text-sm font-semibold text-navy shadow-xl" style={{ animationDelay: "-4s" }}>
                <CheckBadge className="h-6 w-6 text-xs" /> 0 links quebrados
              </div>
            </div>
          </div>
        )}
      </header>

      {/* gotas escorrendo: rosa por trás, azul na frente */}
      <div className="relative -mb-4 -mt-px print:hidden">
        <Drip className="absolute inset-x-0 top-0 text-pink" base={34} drips={[[90, 60, 70], [330, 80, 100], [600, 50, 60], [880, 90, 110], [1150, 60, 75], [1360, 50, 55]]} />
        <Drip className="relative text-navy" base={20} />
      </div>

      {/* ---------- LANDING ---------- */}
      {landing && (
        <main>
          <section className="mx-auto max-w-6xl px-4 pb-16 pt-16">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map(([title, desc], i) => (
                <div key={title} className="group relative rounded-3xl bg-navy p-6 text-white shadow-[6px_6px_0_0] shadow-sun transition hover:-translate-y-1">
                  <div className="display mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-pink text-3xl">{i + 1}</div>
                  <h3 className="display text-2xl">{title}</h3>
                  <p className="mt-2 text-sm text-white/70">{desc}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="relative bg-sun">
            <Drip className="text-cream" base={10} drips={[[120, 70, 40], [420, 90, 55], [760, 60, 35], [1040, 100, 60], [1320, 60, 30]]} />
            <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:grid-cols-[1fr_1.4fr]">
              <div>
                <h2 className="display text-5xl text-navy md:text-6xl">
                  Tudo que o
                  <br />
                  <span className="inline-block rotate-[-1.5deg] bg-pink px-2 text-white">curso de SEO</span>
                  <br />
                  ensina, automático
                </h2>
                <p className="mt-4 text-navy/80">
                  Cada aula do curso virou uma verificação. Você vê o que está certo, o que está errado e como resolver, em linguagem que o cliente entende.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {MODULES.map((m) => (
                    <span key={m} className="rounded-full bg-navy px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">{m}</span>
                  ))}
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {CHECKS.map((c) => (
                  <div key={c} className="flex items-center gap-3 rounded-2xl bg-white/90 px-4 py-3 text-sm font-semibold text-navy shadow-sm">
                    <CheckBadge tone="pink" className="h-6 w-6 shrink-0 text-xs" />
                    {c}
                  </div>
                ))}
              </div>
            </div>
            <Drip className="text-sun" base={1} drips={[[200, 80, 45], [520, 60, 30], [900, 90, 55], [1250, 70, 40]]} />
          </section>

          <section className="mx-auto max-w-6xl px-4 py-16">
            <div className="relative overflow-hidden rounded-[2rem] bg-pink px-6 py-12 text-white md:px-12">
              <RocketArt className="float pointer-events-none absolute -right-6 -top-4 hidden w-56 opacity-90 md:block" />
              <h2 className="display text-5xl md:text-6xl">Pronto para decolar?</h2>
              <p className="mt-3 max-w-xl text-white/85">Analise o site de um cliente agora e descubra o que está travando o crescimento no Google.</p>
              <button
                onClick={() => {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                  document.getElementById("url")?.focus();
                }}
                className="display mt-6 rounded-full bg-sun px-8 py-3 text-xl text-navy shadow-[4px_4px_0_0] shadow-navy transition hover:-translate-y-0.5"
              >
                Fazer análise grátis
              </button>
            </div>
          </section>

          <footer className="bg-navy py-8 text-center text-sm text-white/60">
            <Logo light />
          </footer>
        </main>
      )}

      {/* ---------- ANÁLISE ---------- */}
      {!landing && (
        <main className="mx-auto max-w-6xl px-4 pb-16 pt-6">
          {error && <p className="mb-4 rounded-xl bg-pink px-4 py-2 text-sm font-medium text-white">{error}</p>}
          {loading && (
            <div className="relative mt-6 overflow-hidden rounded-[2rem] bg-navy px-6 py-14 text-center text-white">
              <RocketArt className="float mx-auto w-28" />
              <div className="display mt-4 text-4xl">Analisando o site…</div>
              <div className="mt-2 text-sun">{STEPS[step]}</div>
              <div className="mx-auto mt-6 h-2 max-w-sm overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-pink transition-all duration-700" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
              </div>
              <p className="mt-4 text-xs text-white/50">A análise completa leva de 10 a 45 segundos.</p>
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
        </main>
      )}
    </div>
  );
}
