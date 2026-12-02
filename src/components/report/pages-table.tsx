"use client";

import type { Report } from "@/lib/seo/types";
import { Card, Pill, downloadFile, toCsv } from "../ui";

export function PagesTable({ report }: { report: Report }) {
  const pages = report.insights.pages;
  const broken = report.insights.brokenLinks;

  function exportCsv() {
    downloadFile(
      `paginas-${new URL(report.finalUrl).hostname}.csv`,
      toCsv([
        ["URL", "Status", "Tempo (ms)", "Title", "Tam. title", "Meta description", "H1", "Palavras", "Noindex", "Breadcrumb"],
        ...pages.map((p) => [p.url, p.status, p.responseTimeMs, p.title || "", p.title?.length || 0, p.description || "", p.h1.join(" | "), p.wordCount, p.noindex ? "sim" : "não", p.hasBreadcrumb ? "sim" : "não"]),
      ]),
    );
  }

  return (
    <div className="space-y-6">
      <Card
        title={`Páginas rastreadas (${pages.length})`}
        subtitle="Mapa das páginas analisadas — base para o Planejamento de Páginas e o Relatório de Estado"
        action={<button onClick={exportCsv} className="text-sm text-indigo-700 hover:underline print:hidden">Exportar CSV</button>}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead className="text-xs uppercase text-slate-500">
              <tr className="border-b border-slate-200">
                <th className="py-2 pr-3">Página</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Title</th>
                <th className="py-2 pr-3">Descrição</th>
                <th className="py-2 pr-3">H1</th>
                <th className="py-2 pr-3 text-right">Palavras</th>
                <th className="py-2 text-right">ms</th>
              </tr>
            </thead>
            <tbody>
              {pages.map((p) => (
                <tr key={p.url} className="border-b border-slate-100 align-top">
                  <td className="max-w-[260px] py-2 pr-3">
                    <a href={p.url} target="_blank" rel="noreferrer" className="break-all text-indigo-700 hover:underline">
                      {p.url.replace(/^https?:\/\/[^/]+/, "") || "/"}
                    </a>
                    {p.noindex && <div><Pill ok={false}>noindex</Pill></div>}
                  </td>
                  <td className="py-2 pr-3"><Pill ok={p.status === 200}>{p.status || "—"}</Pill></td>
                  <td className="max-w-[240px] py-2 pr-3">
                    {p.title ? <span>{p.title} <span className={`text-xs ${p.title.length > 60 ? "text-amber-600" : "text-slate-400"}`}>({p.title.length})</span></span> : <Pill ok={false}>sem title</Pill>}
                  </td>
                  <td className="py-2 pr-3">{p.description ? <Pill ok>{p.description.length} car.</Pill> : <Pill ok={false}>ausente</Pill>}</td>
                  <td className="max-w-[220px] py-2 pr-3">{p.h1.length === 1 ? p.h1[0] : <Pill ok={false}>{p.h1.length} H1</Pill>}</td>
                  <td className={`py-2 pr-3 text-right ${p.wordCount < 200 ? "text-amber-600" : ""}`}>{p.wordCount}</td>
                  <td className="py-2 text-right text-slate-500">{p.responseTimeMs}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title={`Links quebrados (${broken.length})`} subtitle="Aula: Links Quebrados">
        {broken.length === 0 ? (
          <p className="text-sm text-emerald-700">✓ Nenhum link quebrado entre os verificados.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {broken.map((b) => (
              <li key={b.url} className="break-all">
                <Pill ok={false}>{b.status || b.error}</Pill> {b.url} <span className="text-slate-400">— em {b.foundOn}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {report.insights.sitemapSample.length > 0 && (
        <Card title="Amostra do sitemap" subtitle="Primeiras URLs declaradas no sitemap.xml">
          <ul className="max-h-80 space-y-0.5 overflow-auto font-mono text-xs text-slate-600">
            {report.insights.sitemapSample.map((u) => (
              <li key={u.loc} className="break-all">
                {u.loc} {u.lastmod && <span className="text-slate-400">· {u.lastmod.slice(0, 10)}</span>}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
