"use client";

import { useState } from "react";
import type { Report } from "@/lib/seo/types";
import { Audit } from "./audit";
import { Competitors } from "./competitors";
import { DomainOverview } from "./domain-overview";
import { History } from "./history";
import { Keywords } from "./keywords";
import { Overview } from "./overview";
import { PagesTable } from "./pages-table";
import { Planning } from "./planning";
import { Speed } from "./speed";

const TABS = [
  { id: "visao", label: "Visão geral" },
  { id: "dominio", label: "Domínio e IA" },
  { id: "auditoria", label: "Auditoria" },
  { id: "paginas", label: "Páginas" },
  { id: "palavras", label: "Palavras-chave" },
  { id: "velocidade", label: "Velocidade" },
  { id: "concorrencia", label: "Concorrência" },
  { id: "plano", label: "Plano de ação" },
  { id: "historico", label: "Histórico" },
] as const;

export function ReportView({ report, onOpen }: { report: Report; onOpen: (url: string) => void }) {
  const [tab, setTab] = useState<string>("visao");

  function goTo(t: string, anchor?: string) {
    setTab(t);
    setTimeout(() => {
      if (anchor) document.getElementById(anchor)?.scrollIntoView({ behavior: "smooth" });
      else document.getElementById("report-top")?.scrollIntoView({ behavior: "smooth" });
    }, 50);
  }

  // Todas as abas ficam montadas (preserva o estado e permite imprimir tudo); só a ativa aparece na tela.
  const panel = (id: string, title: string, node: React.ReactNode) => (
    <div className={`${tab === id ? "block" : "hidden"} print:mb-8 print:block`}>
      <h2 className="display mb-4 hidden text-3xl print:block">{title}</h2>
      {node}
    </div>
  );

  return (
    <div id="report-top" className="mt-8 scroll-mt-4">
      <div className="sticky top-0 z-10 -mx-4 mb-6 bg-cream/90 px-4 py-3 backdrop-blur print:hidden">
        <div className="flex items-center gap-2">
          <nav className="no-scrollbar flex flex-1 gap-2 overflow-x-auto pb-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => goTo(t.id)}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold transition ${tab === t.id ? "bg-pink text-white shadow-[3px_3px_0_0] shadow-navy" : "bg-white text-navy/70 hover:text-navy"}`}
              >
                {t.label}
              </button>
            ))}
          </nav>
          <button onClick={() => window.print()} className="display hidden whitespace-nowrap rounded-full bg-sun px-5 py-2 text-base text-navy shadow-[3px_3px_0_0] shadow-navy transition hover:-translate-y-0.5 sm:block">
            Baixar PDF
          </button>
        </div>
      </div>

      {panel("visao", "Visão geral", <Overview report={report} goTo={goTo} />)}
      {panel("dominio", "Domínio e visibilidade em IA", <DomainOverview report={report} goTo={goTo} />)}
      {panel("auditoria", "Auditoria completa", <Audit report={report} />)}
      {panel("paginas", "Páginas", <PagesTable report={report} />)}
      {panel("palavras", "Palavras-chave e conteúdo", <Keywords report={report} />)}
      {panel("velocidade", "Velocidade", <Speed url={report.finalUrl} />)}
      {panel("concorrencia", "Concorrência", <Competitors report={report} />)}
      {panel("plano", "Plano de ação", <Planning report={report} />)}
      {panel("historico", "Histórico", <History currentUrl={report.finalUrl} onOpen={onOpen} />)}
    </div>
  );
}
