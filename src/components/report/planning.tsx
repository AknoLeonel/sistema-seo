"use client";

import { useState } from "react";
import type { ActionItem, Report } from "@/lib/seo/types";
import { Card, downloadFile, toCsv } from "../ui";

const PRIORITY: Record<ActionItem["priority"], { label: string; cls: string }> = {
  alta: { label: "Alta", cls: "bg-red-100 text-red-700" },
  media: { label: "Média", cls: "bg-amber-100 text-amber-700" },
  baixa: { label: "Baixa", cls: "bg-slate-100 text-slate-600" },
};

const KPI_GUIDE = [
  { name: "Cliques orgânicos", tool: "Google Search Console", desc: "Quantas visitas vêm do Google orgânico. Principal KPI de SEO." },
  { name: "Impressões e posição média", tool: "Google Search Console", desc: "Para quantas buscas o site aparece e em que posição." },
  { name: "CTR orgânico", tool: "Google Search Console", desc: "Cliques ÷ impressões. Sobe com bons títulos e descrições." },
  { name: "Palavras-chave no Top 10", tool: "Search Console / SEMrush", desc: "Quantas palavras-chave estão na 1ª página." },
  { name: "Sessões orgânicas e engajamento", tool: "Google Analytics 4", desc: "Visitas do orgânico, tempo de engajamento e páginas por sessão." },
  { name: "Conversões orgânicas (leads)", tool: "GA4 + eventos (WhatsApp, formulário, ligação)", desc: "Quantos contatos vêm do orgânico. Configure eventos no GTM." },
  { name: "Páginas indexadas", tool: "Search Console > Páginas", desc: "Quantas páginas o Google tem no índice." },
  { name: "Domínios de referência (backlinks)", tool: "Search Console > Links / Ahrefs", desc: "Quantos sites diferentes linkam para você." },
  { name: "Core Web Vitals (celular)", tool: "PageSpeed / Search Console", desc: "LCP ≤ 2,5s · INP ≤ 200ms (substituiu o FID em 2024) · CLS ≤ 0,1." },
  { name: "Presença em IA", tool: "Search Console (AI Overviews / AI Mode) + teste no ChatGPT, Gemini e Perplexity", desc: "Se a marca é citada nas respostas de IA para as principais perguntas do público." },
  { name: "Nota de saúde SEO", tool: "Sistema SEO (este relatório)", desc: "Acompanhe a evolução a cada mês na aba Histórico." },
];

export function Planning({ report }: { report: Report }) {
  const ins = report.insights;
  const [done, setDone] = useState<Set<number>>(new Set());
  const host = new URL(report.finalUrl).hostname;

  function toggle(i: number) {
    setDone((s) => {
      const n = new Set(s);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });
  }

  function exportPlan() {
    downloadFile(
      `plano-de-acao-${host}.csv`,
      toCsv([
        ["Prioridade", "Módulo", "Análise", "Item", "Problema encontrado", "Como resolver", "Status"],
        ...ins.actionPlan.map((a, i) => [PRIORITY[a.priority].label, a.module, a.category, a.title, a.problem, a.recommendation, done.has(i) ? "Feito" : "Pendente"]),
      ]),
    );
  }

  const swot: [string, string[], string][] = [
    ["Forças", ins.swot.strengths, "border-emerald-200 bg-emerald-50"],
    ["Fraquezas", ins.swot.weaknesses, "border-red-200 bg-red-50"],
    ["Oportunidades", ins.swot.opportunities, "border-sky-200 bg-sky-50"],
    ["Ameaças", ins.swot.threats, "border-amber-200 bg-amber-50"],
  ];

  return (
    <div className="space-y-6">
      <Card title="SWOT de SEO" subtitle="Gerada a partir da auditoria (aula: SWOT de Conteúdo)">
        <div className="grid gap-3 md:grid-cols-2">
          {swot.map(([title, items, cls]) => (
            <div key={title} className={`rounded-xl border p-4 ${cls}`}>
              <h4 className="mb-2 font-semibold">{title}</h4>
              {items.length ? (
                <ul className="list-disc space-y-1 pl-5 text-sm">
                  {items.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">Nada relevante.</p>
              )}
            </div>
          ))}
        </div>
      </Card>

      <Card
        title={`Plano de ação / Briefing de SEO (${ins.actionPlan.length} itens)`}
        subtitle={`Marque o que já foi feito. ${done.size} de ${ins.actionPlan.length} concluídos.`}
        action={<button onClick={exportPlan} className="text-sm text-pink hover:underline print:hidden">Exportar CSV</button>}
      >
        <ul className="divide-y divide-slate-100">
          {ins.actionPlan.map((a, i) => (
            <li key={i} className={`flex gap-3 py-3 ${done.has(i) ? "opacity-50" : ""}`}>
              <input type="checkbox" checked={done.has(i)} onChange={() => toggle(i)} className="mt-1 h-4 w-4 shrink-0 accent-pink" />
              <div className="min-w-0 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${PRIORITY[a.priority].cls}`}>{PRIORITY[a.priority].label}</span>
                  <strong className={done.has(i) ? "line-through" : ""}>{a.title}</strong>
                  <span className="text-xs text-slate-400">{a.module} · {a.category}</span>
                </div>
                <p className="text-slate-600">{a.problem}</p>
                <p className="text-navy">→ {a.recommendation}</p>
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Linha de base (hoje)" subtitle="Registre estes números para medir a evolução">
          <dl className="space-y-2 text-sm">
            {ins.kpis.map((k) => (
              <div key={k.label} className="flex justify-between gap-3 border-b border-slate-100 pb-1">
                <dt className="text-slate-600">
                  {k.label}
                  {k.hint && <span className="block text-xs text-slate-400">{k.hint}</span>}
                </dt>
                <dd className="font-semibold">{k.value}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card title="KPIs recomendados" subtitle="O que acompanhar todo mês (aula: Definição de KPI's)">
          <ul className="space-y-2 text-sm">
            {KPI_GUIDE.map((k) => (
              <li key={k.name}>
                <strong>{k.name}</strong> <span className="text-xs text-slate-400">· {k.tool}</span>
                <p className="text-slate-600">{k.desc}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
