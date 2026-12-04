"use client";

import type { Check, Report } from "@/lib/seo/types";
import { Card } from "../ui";

type State = "ok" | "atencao" | "pendente" | "manual";

/** As 10 caixinhas do "Checklist antes de publicar" (Base SEO+GEO 2026), ligadas às verificações da auditoria */
const ITEMS: { label: string; ids: string[]; manual?: string }[] = [
  { label: "HTML inicial contém o conteúdo (teste sem JavaScript)", ids: ["ai-no-js", "ai-bot-access"] },
  { label: "robots.txt + sitemap.xml + canonical", ids: ["robots", "sitemap", "canonical"] },
  { label: "JSON-LD válido (Organização/Negócio Local + tipo da página)", ids: ["schema-present", "schema-errors", "schema-business", "schema-business-fields"] },
  { label: "Title, meta description e imagem Open Graph", ids: ["title", "description", "og-image"] },
  { label: "1 H1, H2 em forma de pergunta, respostas diretas", ids: ["h1", "ai-questions", "ai-direct-answers"] },
  { label: "FAQ + FAQPage", ids: ["schema-faq"], manual: "Sem FAQ na página: crie uma seção de perguntas frequentes com schema FAQPage." },
  { label: "Imagens otimizadas, com alt e dimensões", ids: ["alt", "dimensions", "modern-format", "perf-hero-image"] },
  { label: "Scripts de terceiros adiados", ids: ["perf-third-party"] },
  { label: "CTA rastreado no GA4", ids: ["ga4", "cta"], manual: "Confirme no GA4 se o clique no WhatsApp/formulário está marcado como evento de conversão." },
  { label: "Fora do código: Search Console, Cloudflare, Google Perfil", ids: ["gsc", "ai-bot-access", "gbp"] },
];

const STYLE: Record<State, { icon: string; cls: string; label: string }> = {
  ok: { icon: "✓", cls: "bg-emerald-500 text-white", label: "OK" },
  atencao: { icon: "!", cls: "bg-sun text-navy", label: "Atenção" },
  pendente: { icon: "✕", cls: "bg-pink text-white", label: "Pendente" },
  manual: { icon: "?", cls: "bg-navy/15 text-navy", label: "Verificar" },
};

export function PrepublishChecklist({ report }: { report: Report }) {
  const all = new Map<string, Check>(report.categories.flatMap((c) => c.checks.map((k) => [k.id, k] as [string, Check])));

  const rows = ITEMS.map((item) => {
    const found = item.ids.map((id) => all.get(id)).filter((c): c is Check => !!c && c.status !== "info");
    let state: State;
    if (!found.length) state = "manual";
    else if (found.some((c) => c.status === "fail")) state = "pendente";
    else if (found.some((c) => c.status === "warning")) state = "atencao";
    else state = item.manual && item.ids.includes("cta") ? "manual" : "ok";
    const problems = found.filter((c) => c.status !== "pass").map((c) => c.title);
    const note = problems.length ? problems.join(" · ") : state === "manual" ? item.manual : undefined;
    return { ...item, state, note };
  });
  const done = rows.filter((r) => r.state === "ok").length;

  return (
    <Card title="Checklist antes de publicar" subtitle={`Padrão SEO + GEO 2026 · ${done} de ${rows.length} itens OK`}>
      <ul className="grid gap-2 md:grid-cols-2">
        {rows.map((r) => (
          <li key={r.label} className="flex items-start gap-3 rounded-2xl bg-cream px-3 py-2.5">
            <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md text-xs font-extrabold ${STYLE[r.state].cls}`} title={STYLE[r.state].label}>
              {STYLE[r.state].icon}
            </span>
            <span className="min-w-0 text-sm">
              <span className="block font-semibold">{r.label}</span>
              {r.note && <span className="block text-xs text-navy/60">{r.note}</span>}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
