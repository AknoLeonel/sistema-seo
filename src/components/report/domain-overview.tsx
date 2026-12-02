"use client";

import { useEffect, useState } from "react";
import type { DomainBasics, MarketData } from "@/lib/seo/domain-data";
import type { Report } from "@/lib/seo/types";
import { Btn, Card, Spinner, scoreColor } from "../ui";

const fmt = (n: number) => n.toLocaleString("pt-BR");

/** "3 anos", "5 meses" */
function ageLabel(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return null;
  const months = Math.floor((Date.now() - d.getTime()) / (30.44 * 86400000));
  if (months < 12) return `${months} ${months === 1 ? "mês" : "meses"}`;
  const years = Math.floor(months / 12);
  return `${years} ano${years === 1 ? "" : "s"}`;
}

function Stat({ label, value, hint, tone = "navy" }: { label: string; value: React.ReactNode; hint?: string; tone?: "navy" | "pink" | "sun" }) {
  const cls = tone === "pink" ? "bg-pink text-white" : tone === "sun" ? "bg-sun text-navy" : "bg-navy text-white";
  return (
    <div className={`rounded-2xl p-4 ${cls}`}>
      <div className="text-[11px] font-extrabold uppercase tracking-wider opacity-70">{label}</div>
      <div className="display mt-1 text-3xl">{value}</div>
      {hint && <div className="mt-1 text-xs opacity-70">{hint}</div>}
    </div>
  );
}

export function DomainOverview({ report, goTo }: { report: Report; goTo: (tab: string, anchor?: string) => void }) {
  const domain = new URL(report.finalUrl).hostname.replace(/^www\./, "");
  const [basics, setBasics] = useState<DomainBasics | null>(null);
  const [basicsError, setBasicsError] = useState<string | null>(null);
  const [accessKey, setAccessKey] = useState("");
  useEffect(() => {
    try {
      setAccessKey(localStorage.getItem("sistema-seo:access-key") || "");
    } catch {}
  }, []);
  const [market, setMarket] = useState<MarketData | null>(null);
  const [loadingMarket, setLoadingMarket] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch(`/api/domain?domain=${encodeURIComponent(domain)}`)
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!alive) return;
        if (d.basics) setBasics(d.basics);
        else setBasicsError(d.error || "Não foi possível consultar o domínio.");
      })
      .catch(() => alive && setBasicsError("Não foi possível consultar o domínio."));
    return () => {
      alive = false;
    };
  }, [domain]);

  async function loadMarket() {
    setLoadingMarket(true);
    setError(null);
    try {
      try {
        localStorage.setItem("sistema-seo:access-key", accessKey);
      } catch {}
      const res = await fetch(`/api/domain?domain=${encodeURIComponent(domain)}&market=1`, { headers: { "x-access-key": accessKey } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMarket(data.market);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoadingMarket(false);
    }
  }

  const age = ageLabel(basics?.registeredAt ?? null);
  const expiresDays = basics?.expiresAt ? Math.floor((new Date(basics.expiresAt).getTime() - Date.now()) / 86400000) : null;
  const aiCat = report.categories.find((c) => c.id === "ia");
  const maxPos = Math.max(1, ...(market?.organic?.positions.map((p) => p.count) ?? [1]));

  return (
    <div className="space-y-6">
      {/* Gratuitos */}
      <Card title={`Visão geral do domínio: ${domain}`} subtitle="Idade, histórico e autoridade do domínio">
        {basicsError ? (
          <p className="text-sm text-red-600">{basicsError}</p>
        ) : !basics ? (
          <Spinner label="Consultando registro do domínio…" />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Idade do domínio" value={age ?? "—"} hint={basics.registeredAt ? `Registrado em ${new Date(basics.registeredAt).toLocaleDateString("pt-BR")}` : "Registro não informado"} />
            <Stat
              label="Vencimento do domínio"
              tone={expiresDays !== null && expiresDays < 60 ? "pink" : "navy"}
              value={expiresDays === null ? "—" : expiresDays < 0 ? "Vencido" : `${expiresDays} dias`}
              hint={basics.expiresAt ? `Vence em ${new Date(basics.expiresAt).toLocaleDateString("pt-BR")}${basics.registrar ? ` · ${basics.registrar}` : ""}` : "Data não informada"}
            />
            <Stat label="1º registro no Arquivo da Internet" value={basics.firstArchived ? basics.firstArchived.slice(0, 4) : "—"} hint={basics.firstArchived ? `Desde ${basics.firstArchived.split("-").reverse().join("/")}` : "Nunca arquivado"} />
            <Stat
              label="Autoridade (Open PageRank)"
              tone="sun"
              value={basics.authority ? `${basics.authority.pageRank.toFixed(1)}/10` : "—"}
              hint={basics.configured.openPageRank ? (basics.authority?.globalRank ? `Posição global: ${fmt(basics.authority.globalRank)}` : "Sem dados para este domínio") : "Configure OPENPAGERANK_API_KEY (grátis)"}
            />
          </div>
        )}
        {expiresDays !== null && expiresDays < 60 && (
          <p className="mt-3 rounded-xl bg-pink-soft px-3 py-2 text-sm text-pink-dark">
            ⚠ {expiresDays < 0 ? `O domínio está VENCIDO há ${-expiresDays} dias.` : `O domínio vence em ${expiresDays} dias.`} Sem renovação o site sai do ar e perde todo o SEO. Renove e ative a renovação automática.
          </p>
        )}
      </Card>

      {aiCat && (
        <Card title="Visibilidade em IA" subtitle="ChatGPT, Gemini, Perplexity e Visão geral criada por IA do Google" action={<button onClick={() => goTo("auditoria", "ia")} className="text-sm font-bold text-pink hover:underline print:hidden">Ver detalhes →</button>}>
          <div className="flex flex-wrap items-center gap-6">
            <div className={`display text-6xl ${scoreColor(aiCat.score).text}`}>{aiCat.score}</div>
            <ul className="grid flex-1 gap-1 text-sm sm:grid-cols-2">
              {aiCat.checks.filter((c) => c.status !== "info").map((c) => (
                <li key={c.id} className="flex items-center gap-2">
                  <span className={c.status === "pass" ? "text-emerald-600" : c.status === "warning" ? "text-amber-600" : "text-red-600"}>
                    {c.status === "pass" ? "✓" : c.status === "warning" ? "!" : "✕"}
                  </span>
                  {c.title}
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-3 text-xs text-navy/50">
            Medimos se o site está preparado para ser lido e citado pelas IAs. O número de menções e citações reais em respostas de IA exige uma base paga (ex.: DataForSEO AI Optimization).
          </p>
        </Card>
      )}

      {/* Mercado (DataForSEO) */}
      <Card
        title="Tráfego, palavras-chave e backlinks"
        subtitle="Estimativas de mercado do Google Brasil (equivalente a Tráfego orgânico, Palavras-chave e Backlinks do SEMrush)"
        action={
          basics?.configured.dataForSeo ? (
            <span className="flex flex-wrap items-center gap-2 print:hidden">
              <input
                type="password"
                value={accessKey}
                onChange={(e) => setAccessKey(e.target.value)}
                placeholder="senha de acesso"
                className="w-40 rounded-full border border-navy/15 px-3 py-2 text-sm outline-none focus:border-pink"
                aria-label="Senha de acesso aos dados pagos"
              />
              <Btn onClick={loadMarket} disabled={loadingMarket}>{loadingMarket ? "Consultando…" : market ? "Atualizar" : "Carregar dados de mercado"}</Btn>
            </span>
          ) : undefined
        }
      >
        {basics && !basics.configured.dataForSeo && (
          <div className="rounded-2xl bg-sun-soft p-4 text-sm">
            <p className="font-bold">Conecte o DataForSEO para liberar esta seção.</p>
            <p className="mt-1">
              Mostra tráfego orgânico e pago estimado, quantas palavras-chave o site ranqueia, distribuição de posições no Google, principais palavras-chave,
              concorrentes orgânicos, backlinks e domínios de referência. É pago por consulta (cerca de US$ 0,05 por site).
            </p>
            <ol className="mt-2 list-decimal space-y-0.5 pl-5">
              <li>Crie a conta em dataforseo.com e adicione créditos.</li>
              <li>Em API Access, copie o login e a senha da API.</li>
              <li>Na Vercel, crie <code>DATAFORSEO_LOGIN</code>, <code>DATAFORSEO_PASSWORD</code> e <code>APP_ACCESS_KEY</code> (uma senha sua, para ninguém gastar seus créditos) e faça o Redeploy.</li>
            </ol>
          </div>
        )}
        {loadingMarket && <Spinner label="Buscando dados no DataForSEO…" />}
        {error && <p className="text-sm text-red-600">{error}</p>}
        {basics?.configured.dataForSeo && !market && !loadingMarket && !error && (
          <p className="text-sm text-navy/60">Clique em “Carregar dados de mercado”. Cada consulta gasta créditos do DataForSEO, por isso não carrega automaticamente.</p>
        )}

        {market && (
          <div className="space-y-6">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Stat label="Tráfego orgânico/mês" value={market.organic ? fmt(market.organic.traffic) : "n.d."} hint="Visitas estimadas do Google" />
              <Stat label="Palavras-chave orgânicas" tone="pink" value={market.organic ? fmt(market.organic.keywords) : "n.d."} hint="Palavras em que o site aparece no top 100" />
              <Stat label="Valor do tráfego" tone="sun" value={market.organic ? `US$ ${fmt(market.organic.trafficCost)}` : "n.d."} hint="Quanto custaria esse tráfego em anúncios" />
              <Stat label="Tráfego pago/mês" value={market.paid ? fmt(market.paid.traffic) : "n.d."} hint={market.paid ? `${fmt(market.paid.keywords)} palavras-chave em anúncios` : undefined} />
              <Stat label="Domínios de referência" tone="pink" value={market.backlinks ? fmt(market.backlinks.referringDomains) : "n.d."} hint="Sites diferentes que linkam" />
              <Stat label="Backlinks" value={market.backlinks ? fmt(market.backlinks.backlinks) : "n.d."} hint={market.backlinks?.nofollowShare != null ? `${market.backlinks.nofollowShare}% nofollow` : undefined} />
              <Stat label="Rank de autoridade" tone="sun" value={market.backlinks ? `${market.backlinks.rank}` : "n.d."} hint="Escala 0–1000 (DataForSEO)" />
            </div>

            {market.organic && (
              <div>
                <h4 className="display mb-2 text-xl">Distribuição das posições no Google</h4>
                <div className="space-y-1.5">
                  {market.organic.positions.map((p) => (
                    <div key={p.label} className="flex items-center gap-3 text-sm">
                      <span className="w-14 shrink-0 font-bold">{p.label}</span>
                      <div className="h-5 flex-1 overflow-hidden rounded-full bg-cream">
                        <div className="h-full rounded-full bg-pink" style={{ width: `${(p.count / maxPos) * 100}%` }} />
                      </div>
                      <span className="w-14 shrink-0 text-right">{fmt(p.count)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {market.topKeywords.length > 0 && (
              <div>
                <h4 className="display mb-2 text-xl">Principais palavras-chave orgânicas</h4>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="text-xs uppercase text-navy/50">
                      <tr className="border-b border-navy/10">
                        <th className="py-2 pr-3">Palavra-chave</th>
                        <th className="py-2 pr-3 text-right">Posição</th>
                        <th className="py-2 pr-3 text-right">Volume</th>
                        <th className="py-2 pr-3 text-right">Tráfego</th>
                        <th className="py-2 pr-3 text-right">CPC</th>
                        <th className="py-2 pr-3 text-right">Dificuldade</th>
                        <th className="py-2">Página</th>
                      </tr>
                    </thead>
                    <tbody>
                      {market.topKeywords.map((k) => (
                        <tr key={`${k.keyword}-${k.url}`} className="border-b border-navy/5">
                          <td className="py-1.5 pr-3 font-semibold">{k.keyword}</td>
                          <td className="py-1.5 pr-3 text-right">{k.position}</td>
                          <td className="py-1.5 pr-3 text-right">{fmt(k.volume)}</td>
                          <td className="py-1.5 pr-3 text-right">{fmt(k.traffic)}</td>
                          <td className="py-1.5 pr-3 text-right">{k.cpc != null ? `US$ ${k.cpc.toFixed(2)}` : "—"}</td>
                          <td className="py-1.5 pr-3 text-right">{k.difficulty ?? "—"}</td>
                          <td className="max-w-[220px] truncate py-1.5 text-navy/60">{k.url.replace(/^https?:\/\/[^/]+/, "") || "/"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {market.competitors.length > 0 && (
              <div>
                <h4 className="display mb-2 text-xl">Concorrentes orgânicos</h4>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[480px] text-left text-sm">
                    <thead className="text-xs uppercase text-navy/50">
                      <tr className="border-b border-navy/10">
                        <th className="py-2 pr-3">Domínio</th>
                        <th className="py-2 pr-3 text-right">Palavras em comum</th>
                        <th className="py-2 pr-3 text-right">Palavras-chave</th>
                        <th className="py-2 text-right">Tráfego/mês</th>
                      </tr>
                    </thead>
                    <tbody>
                      {market.competitors.map((c) => (
                        <tr key={c.domain} className="border-b border-navy/5">
                          <td className="py-1.5 pr-3 font-semibold">{c.domain}</td>
                          <td className="py-1.5 pr-3 text-right">{fmt(c.commonKeywords)}</td>
                          <td className="py-1.5 pr-3 text-right">{fmt(c.keywords)}</td>
                          <td className="py-1.5 text-right">{fmt(c.traffic)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button onClick={() => goTo("concorrencia")} className="mt-2 text-sm font-bold text-pink hover:underline print:hidden">
                  Comparar com estes concorrentes na aba Concorrência →
                </button>
              </div>
            )}

            {market.errors.length > 0 && (
              <ul className="rounded-xl bg-cream p-3 text-xs text-navy/60">
                {market.errors.map((e) => (
                  <li key={e}>
                    • {e}
                    {e.startsWith("Backlinks") && " — a API de Backlinks do DataForSEO exige assinatura própria."}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
