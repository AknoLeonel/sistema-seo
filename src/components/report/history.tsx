"use client";

import { useEffect, useState } from "react";
import { clearHistory, hostOf, loadHistory, type HistoryEntry } from "@/lib/history";
import { Card, scoreColor } from "../ui";

function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const w = 240;
  const h = 48;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - (v / 100) * h}`).join(" ");
  return (
    <svg viewBox={`0 -4 ${w} ${h + 8}`} className="h-12 w-60">
      <polyline points={pts} fill="none" stroke="#4f46e5" strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
}

export function History({ currentUrl, onOpen }: { currentUrl: string; onOpen?: (url: string) => void }) {
  const [list, setList] = useState<HistoryEntry[]>([]);
  const host = hostOf(currentUrl);
  useEffect(() => setList(loadHistory()), [currentUrl]);

  const mine = list.filter((h) => h.host === host);
  const chronological = [...mine].reverse();
  const others = [...new Map(list.filter((h) => h.host !== host).map((h) => [h.host, h])).values()];

  return (
    <div className="space-y-6">
      <Card
        title={`Evolução de ${host}`}
        subtitle="Cada análise fica salva neste navegador. Rode de novo após as correções para ver a nota subir."
        action={
          mine.length > 0 ? (
            <button className="text-sm text-red-600 hover:underline print:hidden" onClick={() => { clearHistory(host); setList(loadHistory()); }}>
              Limpar histórico deste site
            </button>
          ) : undefined
        }
      >
        {mine.length <= 1 ? (
          <p className="text-sm text-slate-500">Esta é a primeira análise deste site. Analise de novo depois das melhorias para acompanhar a evolução.</p>
        ) : (
          <>
            <Sparkline values={chronological.map((h) => h.score)} />
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[480px] text-sm">
                <thead className="text-left text-xs uppercase text-slate-500">
                  <tr className="border-b border-slate-200">
                    <th className="py-2 pr-3">Data</th>
                    <th className="py-2 pr-3">Nota</th>
                    <th className="py-2 pr-3">Erros</th>
                    <th className="py-2 pr-3">Avisos</th>
                    <th className="py-2">Variação</th>
                  </tr>
                </thead>
                <tbody>
                  {mine.map((h, i) => {
                    const prev = mine[i + 1];
                    const diff = prev ? h.score - prev.score : 0;
                    return (
                      <tr key={h.date} className="border-b border-slate-100">
                        <td className="py-1.5 pr-3">{new Date(h.date).toLocaleString("pt-BR")}</td>
                        <td className={`py-1.5 pr-3 font-bold ${scoreColor(h.score).text}`}>{h.score}</td>
                        <td className="py-1.5 pr-3">{h.summary.fail}</td>
                        <td className="py-1.5 pr-3">{h.summary.warning}</td>
                        <td className={`py-1.5 ${diff > 0 ? "text-emerald-600" : diff < 0 ? "text-red-600" : "text-slate-400"}`}>
                          {prev ? (diff > 0 ? `+${diff}` : diff) : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>

      {others.length > 0 && (
        <Card title="Outros sites analisados" className="print:hidden">
          <ul className="divide-y divide-slate-100 text-sm">
            {others.map((h) => (
              <li key={h.host} className="flex items-center justify-between gap-3 py-2">
                <button className="text-left text-indigo-700 hover:underline" onClick={() => onOpen?.(h.url)}>{h.host}</button>
                <span className="text-slate-400">{new Date(h.date).toLocaleDateString("pt-BR")}</span>
                <span className={`font-bold ${scoreColor(h.score).text}`}>{h.score}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
