"use client";

import { useState } from "react";
import type { CategoryResult, Check, CheckStatus, Report } from "@/lib/seo/types";
import { STATUS_STYLE, scoreColor } from "../ui";
import { MODULE_ORDER } from "./overview";

const ORDER: CheckStatus[] = ["fail", "warning", "info", "pass"];

function CheckRow({ check }: { check: Check }) {
  const [open, setOpen] = useState(false);
  const s = STATUS_STYLE[check.status];
  const expandable = !!(check.recommendation || check.details?.length);
  return (
    <li className="break-inside-avoid border-t border-slate-100 first:border-t-0">
      <button
        type="button"
        onClick={() => expandable && setOpen(!open)}
        className={`flex w-full items-start gap-3 px-4 py-3 text-left ${expandable ? "hover:bg-slate-50" : "cursor-default"}`}
      >
        <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold text-white ${s.dot}`}>{s.icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-slate-800">{check.title}</span>
          <span className="block break-words text-sm text-slate-600">{check.message}</span>
          {check.recommendation && check.status !== "pass" && (
            <span className="mt-1 hidden text-sm text-indigo-900 print:block">→ {check.recommendation}</span>
          )}
        </span>
        {expandable && <span className="text-xs text-slate-400 print:hidden">{open ? "▲" : "▼"}</span>}
      </button>
      {open && (
        <div className="space-y-2 px-12 pb-4 text-sm print:hidden">
          {check.recommendation && (
            <p className="rounded-lg bg-indigo-50 px-3 py-2 text-indigo-900">
              <strong>Como resolver: </strong>
              {check.recommendation}
            </p>
          )}
          {check.details && check.details.length > 0 && (
            <ul className="max-h-72 overflow-auto rounded-lg bg-slate-50 px-3 py-2 font-mono text-xs text-slate-600">
              {check.details.map((d, i) => (
                <li key={i} className="break-all py-0.5">{d}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </li>
  );
}

function CategoryCard({ cat, filter }: { cat: CategoryResult; filter: CheckStatus | "all" }) {
  const color = scoreColor(cat.score);
  const sorted = [...cat.checks]
    .filter((c) => filter === "all" || c.status === filter)
    .sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status));
  if (!sorted.length) return null;
  const fails = cat.checks.filter((c) => c.status === "fail").length;
  const warns = cat.checks.filter((c) => c.status === "warning").length;
  return (
    <section id={cat.id} className="scroll-mt-24 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-4 border-b border-slate-100 px-4 py-4">
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold">{cat.title}</h3>
          <p className="text-sm text-slate-500">{cat.description}</p>
        </div>
        <div className="text-right">
          <div className={`text-2xl font-bold ${color.text}`}>{cat.score}</div>
          <div className="whitespace-nowrap text-xs text-slate-500">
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

export function Audit({ report }: { report: Report }) {
  const [filter, setFilter] = useState<CheckStatus | "all">("all");
  const filters: [CheckStatus | "all", string][] = [
    ["all", "Todos"],
    ["fail", `Erros (${report.summary.fail})`],
    ["warning", `Avisos (${report.summary.warning})`],
    ["pass", `Aprovados (${report.summary.pass})`],
  ];
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 print:hidden">
        {filters.map(([k, label]) => (
          <button key={k} onClick={() => setFilter(k)} className={`rounded-full px-3 py-1 text-sm ${filter === k ? "bg-indigo-600 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}>
            {label}
          </button>
        ))}
      </div>
      {MODULE_ORDER.map((m) => {
        const cats = report.categories.filter((c) => c.module === m);
        if (!cats.length) return null;
        return (
          <div key={m} className="space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Módulo {m}</h2>
            {cats.map((cat) => (
              <CategoryCard key={cat.id} cat={cat} filter={filter} />
            ))}
          </div>
        );
      })}
    </div>
  );
}
