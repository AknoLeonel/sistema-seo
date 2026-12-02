import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * Core Web Vitals + Lighthouse via Google PageSpeed Insights.
 * Funciona sem chave (cota baixa). Para uso intenso, defina PAGESPEED_API_KEY na Vercel.
 */
interface Audit {
  id: string;
  title: string;
  displayValue?: string;
  score: number | null;
  details?: { type?: string; overallSavingsMs?: number };
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const url = searchParams.get("url");
  const strategy = searchParams.get("strategy") === "desktop" ? "desktop" : "mobile";
  if (!url) return NextResponse.json({ error: "Informe a URL." }, { status: 400 });

  const api = new URL("https://www.googleapis.com/pagespeedonline/v5/runPagespeed");
  api.searchParams.set("url", url);
  api.searchParams.set("strategy", strategy);
  api.searchParams.set("locale", "pt_BR");
  for (const c of ["performance", "seo", "accessibility", "best-practices"]) api.searchParams.append("category", c);
  if (process.env.PAGESPEED_API_KEY) api.searchParams.set("key", process.env.PAGESPEED_API_KEY);

  try {
    const res = await fetch(api, { signal: AbortSignal.timeout(55000) });
    const data = await res.json();
    if (!res.ok) {
      const msg = data?.error?.message || `Erro ${res.status}`;
      return NextResponse.json(
        { error: res.status === 429 ? "Limite gratuito do PageSpeed atingido. Configure PAGESPEED_API_KEY ou tente mais tarde." : msg },
        { status: 502 },
      );
    }
    const lh = data.lighthouseResult;
    const cats = lh?.categories || {};
    const audits: Record<string, Audit> = lh?.audits || {};
    const field = data.loadingExperience?.metrics || {};
    const fieldMetric = (k: string) => (field[k] ? { value: field[k].percentile, category: field[k].category } : null);

    const opportunities = Object.values(audits)
      .filter((a) => a.details?.type === "opportunity" && (a.details.overallSavingsMs ?? 0) > 100)
      .sort((a, b) => (b.details!.overallSavingsMs ?? 0) - (a.details!.overallSavingsMs ?? 0))
      .slice(0, 8)
      .map((a) => ({ title: a.title, savingsMs: Math.round(a.details!.overallSavingsMs ?? 0), displayValue: a.displayValue }));

    const metric = (id: string) => (audits[id] ? { value: audits[id].displayValue ?? "", score: audits[id].score } : null);

    return NextResponse.json({
      strategy,
      scores: {
        performance: Math.round((cats.performance?.score ?? 0) * 100),
        seo: Math.round((cats.seo?.score ?? 0) * 100),
        accessibility: Math.round((cats.accessibility?.score ?? 0) * 100),
        bestPractices: Math.round((cats["best-practices"]?.score ?? 0) * 100),
      },
      lab: {
        fcp: metric("first-contentful-paint"),
        lcp: metric("largest-contentful-paint"),
        tbt: metric("total-blocking-time"),
        cls: metric("cumulative-layout-shift"),
        si: metric("speed-index"),
      },
      field: {
        lcp: fieldMetric("LARGEST_CONTENTFUL_PAINT_MS"),
        inp: fieldMetric("INTERACTION_TO_NEXT_PAINT"),
        cls: fieldMetric("CUMULATIVE_LAYOUT_SHIFT_SCORE"),
        overall: data.loadingExperience?.overall_category ?? null,
      },
      opportunities,
    });
  } catch (err) {
    return NextResponse.json({ error: `Falha ao consultar o PageSpeed: ${(err as Error).message}` }, { status: 502 });
  }
}
