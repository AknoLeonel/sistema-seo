"use client";

import type { CheckStatus, Report } from "@/lib/seo/types";
import { PrepublishChecklist } from "./prepublish-checklist";
import { Bar, Card, Gauge, STATUS_STYLE, scoreColor } from "../ui";

export const MODULE_ORDER = ["Setup", "Onpage", "Conteúdo", "Offpage", "SEO para IA", "SEO Local", "Gestão de Tráfego"];

export function moduleScores(report: Report) {
  return MODULE_ORDER.map((m) => {
    const cats = report.categories.filter((c) => c.module === m);
    if (!cats.length) return null;
    const score = Math.round(cats.reduce((n, c) => n + c.score, 0) / cats.length);
    return { module: m, score, cats };
  }).filter((x): x is NonNullable<typeof x> => x !== null);
}

export function Overview({ report, goTo }: { report: Report; goTo: (tab: string, anchor?: string) => void }) {
  const ins = report.insights;
  const biz = ins.business;
  const top = ins.actionPlan.filter((a) => a.priority === "alta").slice(0, 7);

  return (
    <div className="space-y-6">
      <div className="texture relative grid gap-6 overflow-hidden rounded-[2rem] bg-navy p-6 text-white shadow-[6px_6px_0_0] shadow-pink md:grid-cols-[auto_1fr] md:p-8">
        <div className="flex flex-col items-center gap-2">
          <Gauge score={report.score} dark size={160} />
          <span className="display text-lg text-sun">Saúde SEO do site</span>
        </div>
        <div className="min-w-0 space-y-4">
          <div>
            <a href={report.finalUrl} target="_blank" rel="noreferrer" className="display break-all text-2xl text-white hover:text-sun sm:text-3xl">
              {report.finalUrl}
            </a>
            {report.page.title && <p className="text-sm text-white/70">{report.page.title}</p>}
            <p className="text-xs text-white/45">
              Analisado em {new Date(report.analyzedAt).toLocaleString("pt-BR")} · {report.page.pagesCrawled} página(s) rastreadas em {(report.durationMs / 1000).toFixed(1)}s
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(["fail", "warning", "pass", "info"] as CheckStatus[]).map((s) => (
              <button key={s} onClick={() => goTo("auditoria")} className={`rounded-xl px-3 py-2 text-left ${STATUS_STYLE[s].badge}`}>
                <div className="display text-3xl">{report.summary[s]}</div>
                <div className="text-xs">{{ fail: "Erros", warning: "Avisos", pass: "Aprovados", info: "Informativos" }[s]}</div>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-white/70">
            <span>Status: <strong>{report.page.statusCode}</strong></span>
            <span>Resposta: <strong>{report.page.responseTimeMs} ms</strong></span>
            <span>HTML: <strong>{report.page.sizeKb} KB</strong></span>
            <span>Redirecionamentos: <strong>{report.page.redirects.length}</strong></span>
          </div>
        </div>
      </div>

      {/* Notas por módulo do curso */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {moduleScores(report).map((m) => (
          <div key={m.module} className={`rounded-2xl p-4 shadow-sm ${scoreColor(m.score).bg}`}>
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-navy/50">Módulo</div>
            <div className="flex items-baseline justify-between">
              <span className="display text-xl">{m.module}</span>
              <span className={`display text-4xl ${scoreColor(m.score).text}`}>{m.score}</span>
            </div>
            <div className="mt-1 text-xs text-slate-500">{m.cats.length} análise(s)</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Perfil da empresa" subtitle="Dados identificados automaticamente no site">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-slate-500">Nome</dt>
            <dd className="font-medium">{biz.name || "—"}</dd>
            <dt className="text-slate-500">Cidade</dt>
            <dd>{biz.city || "não identificada"}</dd>
            <dt className="text-slate-500">Plataforma</dt>
            <dd>{biz.cms || "não identificada"}</dd>
            <dt className="text-slate-500">Telefone</dt>
            <dd className="break-all">{biz.phones.join(", ") || "—"}</dd>
            <dt className="text-slate-500">WhatsApp</dt>
            <dd className="break-all">{biz.whatsapp.join(", ") || "—"}</dd>
            <dt className="text-slate-500">E-mail</dt>
            <dd className="break-all">{biz.emails.join(", ") || "—"}</dd>
            <dt className="text-slate-500">Redes</dt>
            <dd className="space-y-0.5">
              {biz.socialProfiles.length
                ? biz.socialProfiles.map((s) => (
                    <a key={s} href={s} target="_blank" rel="noreferrer" className="block break-all text-pink hover:underline">
                      {s.replace(/^https?:\/\/(www\.)?/, "")}
                    </a>
                  ))
                : "nenhuma linkada"}
            </dd>
            <dt className="text-slate-500">Ferramentas</dt>
            <dd className="flex flex-wrap gap-1">
              {biz.tools.length
                ? biz.tools.map((t) => (
                    <span key={t.name} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs">
                      {t.name}
                      {t.id ? ` · ${t.id}` : ""}
                    </span>
                  ))
                : "nenhuma detectada"}
            </dd>
          </dl>
        </Card>

        <Card title="Como aparece no Google" subtitle="Prévia do resultado de busca (desktop)">
          <div className="rounded-xl border border-slate-100 p-4 font-[arial,sans-serif]">
            <div className="truncate text-sm text-slate-700">{ins.serp.url.replace(/^https?:\/\//, "").replace(/\/$/, "").replace(/\//g, " › ")}</div>
            <div className="text-xl leading-snug text-[#1a0dab]">{ins.serp.title}</div>
            <div className="mt-1 text-sm leading-snug text-slate-600">{ins.serp.description}</div>
          </div>
          <ul className="mt-3 space-y-1 text-sm">
            {ins.serp.titleCut && <li className="text-amber-700">⚠ O título será cortado (mais de 60 caracteres).</li>}
            {ins.serp.descriptionCut && <li className="text-amber-700">⚠ A descrição será cortada (mais de 155 caracteres).</li>}
            {!ins.serp.titleCut && !ins.serp.descriptionCut && <li className="text-emerald-700">✓ Título e descrição cabem no resultado.</li>}
          </ul>
        </Card>
      </div>

      <PrepublishChecklist report={report} />

      {top.length > 0 && (
        <Card title="Prioridades: corrija primeiro" subtitle="Problemas de maior impacto encontrados" className="border-2 border-pink" action={<button onClick={() => goTo("plano")} className="text-sm text-pink hover:underline">Ver plano completo →</button>}>
          <ol className="space-y-2">
            {top.map((c, i) => (
              <li key={i} className="flex gap-3 text-sm">
                <span className="font-bold text-red-600">{i + 1}.</span>
                <span>
                  <strong>{c.title}</strong> <span className="text-slate-400">({c.category})</span> — {c.recommendation}
                </span>
              </li>
            ))}
          </ol>
        </Card>
      )}

      <Card title="Notas por análise">
        <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
          {report.categories.map((cat) => (
            <button key={cat.id} onClick={() => goTo("auditoria", cat.id)} className="text-left">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="text-slate-700">{cat.title}</span>
                <span className={`font-bold ${scoreColor(cat.score).text}`}>{cat.score}</span>
              </div>
              <Bar value={cat.score} />
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
}
