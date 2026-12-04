# Sistema SEO — instruções para o Claude

Ferramenta de auditoria de SEO (Next.js 15 + TypeScript + Tailwind 4 + cheerio). Interface e textos em **português (pt-BR)**.

## Fluxo de trabalho com o usuário

O usuário está passando, aos poucos, os tópicos de um curso de SEO. Para cada tópico recebido:

1. Salvar um resumo em `docs/curso/NN-slug.md` (número sequencial) — o que o curso ensina e quais regras/checagens dá para automatizar.
2. Transformar as regras em checks: criar um analisador novo em `src/lib/seo/analyzers/` ou ampliar o mais próximo. Registrar em `analyzers/index.ts`.
3. Cada `Check` precisa de `message` (o que foi encontrado) e, quando não for `pass`, `recommendation` (como resolver, linguagem simples para dono de empresa). Usar `weight: 3` para problemas críticos.
4. Se a checagem precisar de dados que o `fetcher.ts` ainda não coleta, adicionar ao `AnalysisContext`.
5. Testar com `npx tsc --noEmit` e com `POST /api/analyze` em um site real.

## Comandos

- `npm run dev` — servidor de desenvolvimento
- `npx tsc --noEmit` — checagem de tipos
- `npm run lint`

## Padrão SEO + GEO 2026 (prompt-mestre)

Base: `docs/curso/07-base-seo-geo-2026.md`. Toda regra nova do curso deve ser conferida contra 2026 antes de virar check. Itens obsoletos (Rel Publisher, botões sociais, rel=next/prev, Universal Analytics) ficam como `info`, sem peso na nota.

Regras que o sistema cobra e que também valem para todo site, landing page ou web app que a equipe desenvolver:

- **Rastreabilidade:** conteúdo principal no HTML inicial (SSR/estático); robots.txt liberando Googlebot, Bingbot, OAI-SearchBot, ChatGPT-User, PerplexityBot e Claude-SearchBot; sitemap, canonical, HTTPS, `lang="pt-BR"`.
- **Performance (celular):** LCP ≤ 2,5 s · INP ≤ 200 ms · CLS ≤ 0,1; imagem principal sem lazy e com `fetchpriority="high"`; fontes pré-carregadas; scripts de terceiros com async/defer ou via GTM; imagens e iframes com dimensões.
- **Dados estruturados:** Organization/LocalBusiness (nome, logo, endereço, telefone, horário, sameAs) + WebSite + BreadcrumbList; FAQPage quando houver FAQ; Offer em BRL; NAP idêntico ao Google Perfil.
- **Conteúdo GEO:** H2/H3 em forma de pergunta, primeira frase já é a resposta; fatos concretos e tabelas HTML; data de atualização visível; autor identificado.
- **Landing page:** 1 CTA principal (WhatsApp com `?text=` ou formulário curto); title ≤ 60 com palavra-chave + cidade; description ≤ 155 com benefício + CTA; Open Graph 1200×630; GA4 com evento de conversão.
- **SEO local:** região no title, H1, texto e schema; link de avaliação do Google Perfil.
