import { NextResponse } from "next/server";
import { analyze } from "@/lib/seo/engine";
import { FetchError } from "@/lib/seo/fetcher";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  let url = "";
  let mode: "full" | "lite" = "full";
  try {
    const body = await req.json();
    url = String(body?.url ?? "");
    if (body?.mode === "lite") mode = "lite";
  } catch {
    return NextResponse.json({ error: "Corpo da requisição inválido." }, { status: 400 });
  }

  try {
    const report = await analyze(url, mode);
    return NextResponse.json(report);
  } catch (err) {
    const message = err instanceof FetchError ? err.message : "Erro inesperado ao analisar o site.";
    if (!(err instanceof FetchError)) console.error(err);
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
