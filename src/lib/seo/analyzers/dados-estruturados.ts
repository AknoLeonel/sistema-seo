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

    // Campos do schema da empresa (padrão 2026: nome, logo, endereço, telefone, horário, sameAs)
    const nodes: Record<string, unknown>[] = [];
    const walk = (n: unknown): void => {
      if (Array.isArray(n)) return n.forEach(walk);
      if (n && typeof n === "object") {
        nodes.push(n as Record<string, unknown>);
        Object.values(n).forEach(walk);
      }
    };
    scripts.forEach((el) => {
      try {
        walk(JSON.parse($(el).text()));
      } catch {}
    });
    const typeOf = (o: Record<string, unknown>) => [o["@type"]].flat().map(String);
    const biz = nodes.find((o) => typeOf(o).some((t) => BUSINESS_TYPES.test(t)));
    if (biz) {
      const fields: [string, boolean][] = [
        ["nome", !!biz.name],
        ["logo/imagem", !!(biz.logo || biz.image)],
        ["endereço", !!biz.address],
        ["telefone", !!biz.telephone],
        ["horário", !!(biz.openingHours || biz.openingHoursSpecification)],
        ["perfis (sameAs)", !!biz.sameAs],
      ];
      const ok = fields.filter(([, v]) => v).length;
      checks.push({
        id: "schema-business-fields", title: "Schema da empresa completo",
        status: ok >= 6 ? "pass" : ok >= 4 ? "warning" : "fail", weight: 2,
        message: `${ok} de 6 campos preenchidos.`,
        details: fields.map(([n, v]) => `${v ? "✓" : "✗"} ${n}`),
        recommendation: ok >= 6 ? undefined : "Preencha nome, logo, endereço, telefone, horário de funcionamento e sameAs (perfis oficiais), idênticos ao Google Perfil da Empresa.",
      });

      // Telefone do schema igual ao da página (NAP)
      const digits = (s: string) => s.replace(/\D/g, "").slice(-8);
      const schemaPhone = typeof biz.telephone === "string" ? digits(biz.telephone) : "";
      const pagePhones = $('a[href^="tel:"]').map((_, el) => digits($(el).attr("href") || "")).get().filter(Boolean);
      if (schemaPhone && pagePhones.length) {
        const same = pagePhones.includes(schemaPhone);
        checks.push({
          id: "schema-nap", title: "Telefone igual no site e no schema", status: same ? "pass" : "warning",
          message: same ? "O telefone do schema é o mesmo exibido no site." : "O telefone do schema é diferente do telefone clicável do site.",
          recommendation: same ? undefined : "Nome, endereço e telefone (NAP) precisam ser idênticos no site, no schema e no Google Perfil da Empresa.",
        });
      }
    }

    checks.push({
      id: "schema-website", title: "Schema WebSite", status: types.has("WebSite") ? "pass" : "warning",
      message: types.has("WebSite") ? "Schema WebSite presente." : "Schema WebSite ausente.",
      recommendation: types.has("WebSite") ? undefined : "Adicione o schema WebSite (nome do site e URL). Faz parte do padrão mínimo junto com Organization/LocalBusiness e BreadcrumbList.",
    });

    // FAQ visível + FAQPage
    const questions = $("h2, h3, h4, summary, dt").filter((_, el) => $(el).text().trim().endsWith("?")).length;
    const hasFaq = types.has("FAQPage");
    if (questions >= 3 || hasFaq) {
      checks.push({
        id: "schema-faq", title: "FAQ com schema FAQPage", status: hasFaq ? "pass" : "warning",
        message: hasFaq ? "Schema FAQPage presente." : `${questions} perguntas na página, mas sem schema FAQPage.`,
        recommendation: hasFaq ? undefined : "Marque as perguntas e respostas com o schema FAQPage: ajuda Google e IAs a extrair as respostas.",
      });
    }

    // Preços em reais
    const offers = nodes.filter((o) => o.price !== undefined || typeOf(o).includes("Offer"));
    if (offers.length) {
      const wrong = offers.filter((o) => String(o.priceCurrency || "").toUpperCase() !== "BRL");
      checks.push({
        id: "schema-offer", title: "Preços no schema (Offer)", status: wrong.length ? "warning" : "pass",
        message: wrong.length ? `${wrong.length} oferta(s) sem priceCurrency "BRL".` : `${offers.length} oferta(s) com preço em BRL.`,
        recommendation: wrong.length ? 'Informe "priceCurrency": "BRL" e o preço em todas as ofertas (Product/Service).' : undefined,
      });
    }

    checks.push({
      id: "schema-extras", title: "Schemas complementares", status: "info",
      message: `Breadcrumb: ${types.has("BreadcrumbList") ? "sim" : "não"} · FAQ: ${hasFaq ? "sim" : "não"} · Article: ${types.has("Article") || types.has("BlogPosting") ? "sim" : "não"} · Service/Product: ${types.has("Service") || types.has("Product") ? "sim" : "não"}`,
      recommendation: "Conforme a página: Service, Product/Offer (BRL), FAQPage, Event, Article com autor.",
    });

    return checks;
  },
};
