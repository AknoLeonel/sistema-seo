# Sistema SEO

Plataforma de auditoria de SEO: você informa o domínio de uma empresa e o sistema gera um relatório completo (estilo SEMrush Site Audit), com nota geral, nota por categoria, prioridades e recomendações de correção em português.

## Rodar localmente

```bash
npm install
npm run dev
```

Abra http://localhost:3000 (ou a porta indicada no terminal).

## Como funciona

```
Domínio ──► fetcher.ts (baixa HTML, segue redirects, robots.txt, sitemap)
              │
              ▼
        AnalysisContext ──► analisadores (1 por tópico do curso) ──► checks
                                                                       │
                                     engine.ts (calcula notas) ◄───────┘
                                              │
                                              ▼
                               Report (JSON) ──► tela do relatório
```

| Pasta / arquivo | Função |
|---|---|
| `src/lib/seo/types.ts` | Tipos: `Check`, `Analyzer`, `AnalysisContext`, `Report` |
| `src/lib/seo/fetcher.ts` | Coleta dos dados do site |
| `src/lib/seo/engine.ts` | Roda os analisadores e calcula as notas |
| `src/lib/seo/analyzers/` | **Um arquivo por tópico do curso** |
| `src/app/api/analyze/route.ts` | API `POST /api/analyze { url }` |
| `src/components/report-view.tsx` | Tela do relatório |
| `docs/curso/` | Resumo de cada tópico do curso de SEO |

### Nota (score)

Cada check tem um status (`pass` = 100%, `warning` = 50%, `fail` = 0%, `info` = não conta) e um peso (1 = normal, 3 = crítico). A nota da categoria é a média ponderada; a nota geral é a média ponderada de todos os checks.

## Módulos atuais

- **Meta tags (On-page)** — title, meta description, canonical, noindex, favicon
- **Conteúdo e Headings** — H1, hierarquia, volume de texto, coerência title × H1
- **SEO Técnico** — HTTPS, status, redirects, tempo de resposta, compressão, viewport, lang, charset
- **Rastreamento e Indexação** — robots.txt, sitemap.xml
- **Imagens** — alt, WebP/AVIF, lazy loading, width/height (CLS)
- **Links** — internos, externos, nofollow, âncoras vazias/genéricas
- **Dados estruturados** — JSON-LD / Schema.org, Organization/LocalBusiness
- **Redes sociais** — Open Graph e Twitter Card

## Adicionar um tópico novo do curso

1. Salve o resumo do tópico em `docs/curso/NN-nome-do-topico.md`.
2. Crie `src/lib/seo/analyzers/<topico>.ts` exportando um `Analyzer` (ou amplie um existente).
3. Registre em `src/lib/seo/analyzers/index.ts`.
