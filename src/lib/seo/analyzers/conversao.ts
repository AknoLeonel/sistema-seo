import type { Analyzer, Check } from "../types";

/** Aulas: Análise de Público-Alvo, Personas, Briefing — olhar de gestão de tráfego / landing page */
export const conversao: Analyzer = {
  id: "conversao",
  title: "Conversão (Gestão de Tráfego)",
  description: "O site está pronto para receber tráfego pago e orgânico? Contato, WhatsApp, formulários, CTAs e prova social.",
  module: "Gestão de Tráfego",
  run(ctx) {
    const { $ } = ctx;
    const html = ctx.html;
    const checks: Check[] = [];

    const whatsapp = $('a[href*="wa.me"], a[href*="api.whatsapp.com"], a[href*="whatsapp://"], a[href*="web.whatsapp.com"]').length || /wa\.me\/|api\.whatsapp\.com/.test(html);
    checks.push({
      id: "whatsapp", title: "WhatsApp", status: whatsapp ? "pass" : "warning", weight: 2,
      message: whatsapp ? "Link/botão de WhatsApp encontrado." : "Nenhum link de WhatsApp na página.",
      recommendation: whatsapp ? undefined : "No Brasil o WhatsApp é o canal de conversão nº 1. Coloque um botão fixo (wa.me/55DDDNUMERO) com mensagem pré-preenchida.",
    });

    if (whatsapp) {
      const waLinks = $('a[href*="wa.me"], a[href*="api.whatsapp.com"]').map((_, el) => $(el).attr("href") || "").get();
      const withText = waLinks.filter((h) => /[?&]text=./.test(h));
      checks.push({
        id: "whatsapp-text", title: "WhatsApp com mensagem pronta", status: withText.length ? "pass" : "warning",
        message: withText.length ? "O link do WhatsApp já abre com mensagem pronta." : "O link do WhatsApp abre sem mensagem.",
        recommendation: withText.length ? undefined : "Use wa.me/55DDDNUMERO?text=Olá! Vim pelo site e quero um orçamento: o cliente só aperta enviar, e você sabe de onde veio o contato.",
      });
    }

    const tel = $('a[href^="tel:"]').length;
    checks.push({
      id: "tel", title: "Telefone clicável", status: tel ? "pass" : "warning",
      message: tel ? `${tel} link(s) de telefone clicável (tel:).` : "Nenhum telefone clicável.",
      recommendation: tel ? undefined : 'No celular, o telefone deve ser um link <a href="tel:+55...">: 1 toque para ligar.',
    });

    const forms = $("form").filter((_, el) => $(el).find("input[type=email], input[type=tel], input[name*=nome i], input[name*=name i], textarea").length > 0).length;
    checks.push({
      id: "forms", title: "Formulário de contato/lead", status: forms ? "pass" : "info",
      message: forms ? `${forms} formulário(s) de captura.` : "Nenhum formulário de contato na página.",
      recommendation: forms ? undefined : "Um formulário curto (nome + WhatsApp) captura quem não quer chamar na hora e permite medir conversões.",
    });

    const ctaRe = /(orçamento|orcamento|fale conosco|fale com|entre em contato|agende|agendar|solicite|comprar|compre|peça|pedir|contratar|reserve|quero|chamar no whatsapp|ligue|saiba como|cotação|cotar|matricul|inscreva|comece|começar|comecar|teste grátis|teste gratis|experimente|cadastr|criar conta|crie sua conta|assine|baixe|garanta|whatsapp)/i;
    const ctas = $("a, button").filter((_, el) => ctaRe.test($(el).text())).length;
    checks.push({
      id: "cta", title: "Chamadas para ação (CTA)", status: ctas >= 2 ? "pass" : ctas === 1 ? "warning" : "fail", weight: 2,
      message: `${ctas} botão(ões)/link(s) de chamada para ação.`,
      recommendation: ctas >= 2 ? undefined : "Tenha CTAs claros acima da dobra e ao longo da página ('Peça seu orçamento', 'Agende agora'). Sem CTA, o tráfego pago vira só visita.",
    });

    const email = $('a[href^="mailto:"]').length || /[\w.+-]+@[\w-]+\.[\w.]+/.test($("body").text());
    checks.push({ id: "email", title: "E-mail de contato", status: email ? "pass" : "info", message: email ? "E-mail de contato visível." : "Nenhum e-mail de contato visível." });

    const text = $("body").text();
    const address = /\b\d{5}-?\d{3}\b/.test(text) || /(rua|av\.|avenida|rodovia|alameda|travessa|estrada)\s+[A-ZÀ-Ú]/i.test(text) || /"streetAddress"/.test(html);
    checks.push({
      id: "address", title: "Endereço / região atendida", status: address ? "pass" : "warning",
      message: address ? "Endereço ou CEP encontrado na página." : "Nenhum endereço/CEP encontrado.",
      recommendation: address ? undefined : "Mostre endereço completo ou região atendida (cidade/bairros). Isso pesa no SEO local e passa confiança.",
    });

    const proof = /(depoimento|avalia[çc]|clientes satisfeitos|o que dizem|estrelas|reviews?|cases?|anos de experi[eê]ncia|\+\s?\d+\s?(clientes|projetos|anos))/i.test(text);
    checks.push({
      id: "social-proof", title: "Prova social", status: proof ? "pass" : "warning",
      message: proof ? "Há depoimentos/avaliações/números de autoridade." : "Nenhuma prova social (depoimentos, avaliações, números) encontrada.",
      recommendation: proof ? undefined : "Adicione depoimentos reais, avaliações do Google e números (anos de mercado, clientes atendidos). Aumenta a conversão do tráfego.",
    });

    // Parâmetros de campanha tratados com canonical
    const canonical = $('link[rel="canonical"]').length > 0;
    checks.push({
      id: "utm-canonical", title: "Proteção contra URLs de campanha duplicadas", status: canonical ? "pass" : "warning",
      message: canonical ? "Canonical presente: links com ?utm=, ?gclid=, ?fbclid= não geram páginas duplicadas." : "Sem canonical: links de anúncios (?utm=, ?gclid=) podem ser indexados como páginas duplicadas.",
      recommendation: canonical ? undefined : "Adicione a tag canonical em todas as páginas.",
    });

    return checks;
  },
};
