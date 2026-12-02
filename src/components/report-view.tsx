"use client";

import { useState } from "react";
import type { CategoryResult, Check, CheckStatus, Report } from "@/lib/seo/types";

function scoreColor(score: number) {
  if (score >= 80) return { text: "text-emerald-600", bar: "bg-emerald-500", stroke: "#10b981" };
  if (score >= 50) return { text: "text-amber-600", bar: "bg-amber-500", stroke: "#f59e0b" };
  return { text: "text-red-600", bar: "bg-red-500", stroke: "#ef4444" };
}

const STATUS_STYLE: Record<CheckStatus, { label: string; dot: string; badge: string; icon: string }> = {
  fail: { label: "Erro", dot: "bg-red-500", badge: "bg-red-50 text-red-700", icon: "✕" },
  warning: { label: "Atenção", dot: "bg-amber-500", badge: "bg-amber-50 text-amber-700", icon: "!" },
  pass: { label: "OK", dot: "bg-emerald-500", badge: "bg-emerald-50 text-emerald-700", icon: "✓" },
  info: { label: "Info", dot: "bg-slate-400", badge: "bg-slate-100 text-slate-600", icon: "i" },
};
const ORDER: CheckStatus[] = ["fail", "warning", "info", "pass"];

function Gauge({ score }: { score: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const color = scoreColor(score);
  return (
    <div className="relative h-36 w-36">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#e2e8f0" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke={color.stroke}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (score / 100) * c}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className={`text-4xl font-bold ${color.text}`}>{score}</div>
          <div className="text-xs text-slate-500">de 100</div>
        </div>
      </div>
    </div>
  );
}

function CheckRow({ check }: { check: Check }) {
  const [open, setOpen] = useState(false);
  const s = STATUS_STYLE[check.status];
  const expandable = !!(check.recommendation || check.details?.length);
  return (
    <li className="border-t border-slate-100 first:border-t-0">
      <button
        type="button"
        onClick={() => expandable && setOpen(!open)}
        className={`flex w-full items-start gap-3 px-4 py-3 text-left ${expandable ? "hover:bg-slate-50" : "cursor-default"}`}
      >
        <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold text-white ${s.dot}`}>
          {s.icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-slate-800">{check.title}</span>
          <span className="block break-words text-sm text-slate-600">{check.message}</span>
        </span>
        {expandable && <span className="text-xs text-slate-400">{open ? "▲" : "▼"}</span>}
      </button>
      {open && (
        <div className="space-y-2 px-12 pb-4 text-sm">
          {check.recommendation && (
            <p className="rounded-lg bg-indigo-50 px-3 py-2 text-indigo-900">
              <strong>Como resolver: </strong>
              {check.recommendation}
            </p>
          )}
          {check.details && check.details.length > 0 && (
            <ul className="max-h-60 overflow-auto rounded-lg bg-slate-50 px-3 py-2 font-mono text-xs text-slate-600">
              {check.details.map((d, i) => (
                <li key={i} className="break-all py-0.5">
                  {d}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </li>
  );
}

function CategoryCard({ cat }: { cat: CategoryResult }) {
  const color = scoreColor(cat.score);
  const sorted = [...cat.checks].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status));
  const fails = cat.checks.filter((c) => c.status === "fail").length;
  const warns = cat.checks.filter((c) => c.status === "warning").length;
  return (
    <section id={cat.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-4 border-b border-slate-100 px-4 py-4">
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold">{cat.title}</h3>
          <p className="text-sm text-slate-500">{cat.description}</p>
        </div>
        <div className="text-right">
          <div className={`text-2xl font-bold ${color.text}`}>{cat.score}</div>
          <div className="text-xs text-slate-500">
            {fails} erro(s) · {warns} aviso(s)
          </div>
        </div>
      </div>
      <ul>
        {sorted.map((c) => (
          <CheckRow key={c.id} check={c} />
        ))}
      </ul>
    </section>
  );
}

export function ReportView({ report }: { report: Report }) {
  const topIssues = report.categories
    .flatMap((cat) => cat.checks.map((c) => ({ ...c, cat: cat.title })))
    .filter((c) => c.status === "fail")
    .sort((a, b) => (b.weight ?? 1) - (a.weight ?? 1))
    .slice(0, 6);

  return (
    <div className="mt-8 space-y-6">
      {/* Resumo */}
      <div className="grid gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-[auto_1fr]">
        <div className="flex flex-col items-center gap-2">
          <Gauge score={report.score} />
          <span className="text-sm font-medium text-slate-600">Saúde do site</span>
        </div>
        <div className="min-w-0 space-y-4">
          <div>
            <a href={report.finalUrl} target="_blank" rel="noreferrer" className="break-all text-lg font-semibold text-indigo-700 hover:underline">
              {report.finalUrl}
            </a>
            {report.page.title && <p className="text-sm text-slate-500">{report.page.title}</p>}
            <p className="text-xs text-slate-400">Analisado em {new Date(report.analyzedAt).toLocaleString("pt-BR")}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(["fail", "warning", "pass", "info"] as CheckStatus[]).map((s) => (
              <div key={s} className={`rounded-xl px-3 py-2 ${STATUS_STYLE[s].badge}`}>
                <div className="text-2xl font-bold">{report.summary[s]}</div>
                <div className="text-xs">{{ fail: "Erros", warning: "Avisos", pass: "Aprovados", info: "Informativos" }[s]}</div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-600">
            <span>
              Status: <strong>{report.page.statusCode}</strong>
            </span>
            <span>
              Resposta: <strong>{report.page.responseTimeMs} ms</strong>
            </span>
            <span>
              HTML: <strong>{report.page.sizeKb} KB</strong>
            </span>
            <span>
              Redirecionamentos: <strong>{report.page.redirects.length}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Categorias */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {report.categories.map((cat) => {
          const color = scoreColor(cat.score);
          return (
            <a key={cat.id} href={`#${cat.id}`} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-indigo-300">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-medium text-slate-700">{cat.title}</span>
                <span className={`text-lg font-bold ${color.text}`}>{cat.score}</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                <div className={`h-full rounded-full ${color.bar}`} style={{ width: `${cat.score}%` }} />
              </div>
            </a>
          );
        })}
      </div>

      {/* Prioridades */}
      {topIssues.length > 0 && (
        <section className="rounded-2xl border border-red-200 bg-white p-5 shadow-sm">
          <h3 className="mb-3 font-semibold text-red-700">Prioridades: corrija primeiro</h3>
          <ol className="space-y-2">
            {topIssues.map((c, i) => (
              <li key={`${c.cat}-${c.id}`} className="flex gap-3 text-sm">
                <span className="font-bold text-red-600">{i + 1}.</span>
                <span>
                  <strong>{c.title}</strong> <span className="text-slate-400">({c.cat})</span> — {c.recommendation || c.message}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <div className="space-y-6">
        {report.categories.map((cat) => (
          <CategoryCard key={cat.id} cat={cat} />
        ))}
      </div>
    </div>
  );
}
