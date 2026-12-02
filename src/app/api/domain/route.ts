import { NextResponse } from "next/server";
import { getDomainBasics, getMarketData } from "@/lib/seo/domain-data";
import { isPublicHost } from "@/lib/seo/http";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * GET /api/domain?domain=empresa.com.br            → dados gratuitos (idade, arquivo, autoridade)
 * GET /api/domain?domain=empresa.com.br&market=1   → + dados de mercado do DataForSEO (pago por consulta)
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const domain = (searchParams.get("domain") || "").trim();
  if (!domain || !/^[a-z0-9.-]+\.[a-z0-9-]{2,}$/i.test(domain.replace(/^https?:\/\//, "").replace(/\/.*$/, ""))) {
    return NextResponse.json({ error: "Domínio inválido." }, { status: 400 });
  }
  const host = domain.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  if (!(await isPublicHost(host))) return NextResponse.json({ error: "Domínio bloqueado." }, { status: 400 });

  const basics = await getDomainBasics(host);
  if (searchParams.get("market") !== "1") return NextResponse.json({ basics });

  // Protege os créditos pagos: exige a senha de acesso definida em APP_ACCESS_KEY
  const accessKey = process.env.APP_ACCESS_KEY;
  if (!accessKey) {
    return NextResponse.json({ basics, error: "Defina APP_ACCESS_KEY na Vercel para liberar os dados pagos com segurança." }, { status: 403 });
  }
  if (req.headers.get("x-access-key") !== accessKey) {
    return NextResponse.json({ basics, error: "Senha de acesso inválida." }, { status: 401 });
  }
  if (!basics.configured.dataForSeo) {
    return NextResponse.json({ basics, error: "DataForSEO não configurado (DATAFORSEO_LOGIN e DATAFORSEO_PASSWORD)." }, { status: 400 });
  }
  const market = await getMarketData(host);
  return NextResponse.json({ basics, market });
}
