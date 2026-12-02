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
