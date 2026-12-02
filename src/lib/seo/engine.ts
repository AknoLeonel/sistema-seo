import { analyzers } from "./analyzers";
import { collect } from "./fetcher";
import type { CategoryResult, Check, Report } from "./types";

const STATUS_VALUE = { pass: 1, warning: 0.5, fail: 0 } as const;

export function scoreChecks(checks: Check[]): number {
  let total = 0;
  let earned = 0;
  for (const c of checks) {
    if (c.status === "info") continue;
    const w = c.weight ?? 1;
    total += w;
    earned += w * STATUS_VALUE[c.status];
  }
  return total === 0 ? 100 : Math.round((earned / total) * 100);
}

export async function analyze(input: string): Promise<Report> {
  const ctx = await collect(input);

  const categories: CategoryResult[] = [];
  for (const a of analyzers) {
    let checks: Check[];
    try {
      checks = await a.run(ctx);
    } catch (err) {
      checks = [
        {
          id: `${a.id}-erro`,
          title: "Erro na análise",
          status: "info",
          message: `Este módulo falhou: ${(err as Error).message}`,
        },
      ];
    }
    categories.push({ id: a.id, title: a.title, description: a.description, score: scoreChecks(checks), checks });
  }

  const all = categories.flatMap((c) => c.checks);
  const summary = { pass: 0, warning: 0, fail: 0, info: 0 };
  for (const c of all) summary[c.status]++;

  return {
    inputUrl: input,
    finalUrl: ctx.finalUrl,
    analyzedAt: new Date().toISOString(),
    score: scoreChecks(all),
    summary,
    page: {
      statusCode: ctx.status,
      responseTimeMs: ctx.responseTimeMs,
      sizeKb: Math.round(Buffer.byteLength(ctx.html, "utf8") / 102.4) / 10,
      redirects: ctx.redirectChain,
      title: ctx.$("title").first().text().trim() || null,
    },
    categories,
  };
}
