import type { Analyzer, Check } from "../types";

export function collectTypes(node: unknown, out: Set<string>) {
  if (Array.isArray(node)) return node.forEach((n) => collectTypes(n, out));
  if (node && typeof node === "object") {
    const obj = node as Record<string, unknown>;
    const t = obj["@type"];
    if (typeof t === "string") out.add(t);
    if (Array.isArray(t)) t.forEach((x) => typeof x === "string" && out.add(x));
    Object.values(obj).forEach((v) => collectTypes(v, out));
  }
}

export const BUSINESS_TYPES = /Organization|LocalBusiness|Store|Restaurant|AutoRepair|AutoDealer|Dentist|Physician|MedicalBusiness|MedicalClinic|HealthClub|ProfessionalService|LegalService|Attorney|AccountingService|HomeAndConstructionBusiness|RealEstateAgent|TravelAgency|EducationalOrganization|FoodEstablishment|LodgingBusiness|Corporation/i;

export const dadosEstruturados: Analyzer = {
  id: "dados-estruturados",
  title: "Dados estruturados",
  description: "Schema.org (JSON-LD) que gera resultados enriquecidos no Google.",
  module: "Onpage",
  run(ctx) {
    const { $ } = ctx;
    const scripts = $('script[type="application/ld+json"]').toArray();
    const types = new Set<string>();
    const errors: string[] = [];

    scripts.forEach((el, i) => {
      const raw = $(el).text();
      try {
        collectTypes(JSON.parse(raw), types);
      } catch (e) {
        errors.push(`Bloco ${i + 1}: JSON inválido (${(e as Error).message})`);
      }
    });
    const microdata = $("[itemtype]")
      .map((_, el) => $(el).attr("itemtype")!.split("/").pop()!)
      .get();
    microdata.forEach((t) => types.add(t));

    const checks: Check[] = [];
    checks.push({
      id: "schema-present",
      title: "Schema.org presente",
      status: types.size > 0 ? "pass" : "fail",
      weight: 2,
      message: types.size > 0 ? `Tipos encontrados: ${[...types].join(", ")}.` : "Nenhum dado estruturado encontrado.",
      recommendation: types.size === 0 ? "Adicione JSON-LD (ex.: LocalBusiness/Organization) para o Google entender quem é a empresa, endereço, telefone e horário." : undefined,
    });

    if (errors.length) {
      checks.push({
        id: "schema-errors",
        title: "Erros no JSON-LD",
        status: "fail",
        message: `${errors.length} bloco(s) com erro de sintaxe.`,
        details: errors,
        recommendation: "Valide em https://validator.schema.org/ — blocos inválidos são ignorados pelo Google.",
      });
    }

    const hasBusiness = [...types].some((t) => BUSINESS_TYPES.test(t));
    checks.push({
      id: "schema-business",
      title: "Schema da empresa",
      status: hasBusiness ? "pass" : "warning",
      message: hasBusiness ? "Schema de empresa/organização encontrado." : "Nenhum schema Organization/LocalBusiness.",
      recommendation: hasBusiness ? undefined : "Essencial para SEO local e para o painel de conhecimento da marca no Google.",
    });

    const hasBreadcrumb = types.has("BreadcrumbList");
    const hasFaq = types.has("FAQPage");
    checks.push({
      id: "schema-extras",
      title: "Schemas complementares",
      status: "info",
      message: `Breadcrumb: ${hasBreadcrumb ? "sim" : "não"} · FAQ: ${hasFaq ? "sim" : "não"} · WebSite: ${types.has("WebSite") ? "sim" : "não"}`,
    });

    return checks;
  },
};
