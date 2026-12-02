# Sistema SEO

Plataforma de auditoria de SEO e presença digital: você informa o domínio de uma empresa e o sistema gera um relatório completo (estilo SEMrush Site Audit) com nota geral, nota por módulo do curso, prioridades, plano de ação, palavras-chave, concorrência, velocidade e histórico, tudo em português.

## O que o relatório tem

| Aba | Conteúdo |
|---|---|
| Visão geral | Nota, perfil da empresa (cidade, contatos, redes, ferramentas), prévia no Google, prioridades |
| Auditoria | 17 análises (~120 verificações) agrupadas por módulo: Setup, Onpage, Conteúdo, Offpage, Gestão de Tráfego |
| Páginas | Até 15 páginas rastreadas (title, descrição, H1, palavras, status), links quebrados, sitemap |
| Palavras-chave | Termos do site, ideias reais do Google (autocomplete), perguntas e calendário editorial |
| Velocidade | Google PageSpeed / Core Web Vitals (celular e desktop) |
| Concorrência | Comparativo com até 3 concorrentes |
| Plano de ação | SWOT, briefing priorizado com checklist, linha de base e KPIs |
| Histórico | Evolução da nota de cada site (salvo no navegador) |

Exporta PDF (botão "Baixar PDF") e CSV (páginas, plano de ação, calendário).

O mapa **aula do curso → verificação** está em [docs/curso/README.md](docs/curso/README.md).

APIs gratuitas e pagas que podem ser conectadas: [docs/apis.md](docs/apis.md).

## Rodar localmente

```bash
npm install
npm run dev
```

Abra http://localhost:3000 (ou a porta indicada no terminal).

## Publicar na Vercel

1. Acesse https://vercel.com/new e importe o repositório `AknoLeonel/sistema-seo`.
2. Framework: **Next.js** (detectado automaticamente). Não precisa mudar nada no build.
3. (Recomendado) Em **Settings → Environment Variables**, adicione `PAGESPEED_API_KEY` (veja abaixo).
4. Deploy. A cada `git push` na `main` a Vercel publica de novo.

### Variáveis de ambiente

| Variável | Obrigatória | Para quê |
|---|---|---|
| `OPENPAGERANK_API_KEY` | Opcional (grátis) | Nota de autoridade do domínio na aba Domínio e IA. Cadastro em openpagerank.com. |
| `DATAFORSEO_LOGIN` / `DATAFORSEO_PASSWORD` | Opcional (pago) | Tráfego orgânico/pago, palavras-chave, posições, concorrentes e backlinks (como a Visão geral do domínio do SEMrush). |
| `APP_ACCESS_KEY` | Obrigatória se usar DataForSEO | Senha digitada na aba Domínio e IA para liberar as consultas pagas. Impede que outras pessoas gastem seus créditos. |
| `PAGESPEED_API_KEY` | Recomendada | Aba Velocidade. Sem chave o Google bloqueia rápido. Gratuita: Google Cloud Console → APIs e serviços → ativar "PageSpeed Insights API" → Credenciais → Criar chave de API. |

## Arquitetura

```
Domínio ─► fetcher.ts ─ home, robots.txt, sitemap, variações http/www, SSL, página 404,
             │           RSS, até 15 páginas internas, verificação de até 60 links
             ▼
      AnalysisContext ─► analyzers/ (1 arquivo por grupo de aulas) ─► checks
             │                                                         │
             └──► insights.ts (empresa, palavras-chave, SWOT, plano) ◄─┘
                                      │
                          engine.ts ─► Report (JSON) ─► tela (components/report/)
```

| Arquivo | Função |
|---|---|
| `src/lib/seo/fetcher.ts` | Coleta de dados do site |
| `src/lib/seo/analyzers/*.ts` | Verificações, um arquivo por grupo de aulas |
| `src/lib/seo/insights.ts` | Perfil da empresa, palavras-chave, SWOT, plano de ação, KPIs |
| `src/lib/seo/detect.ts` | Detecção de ferramentas (GA4, GTM, pixels, CMS...) |
| `src/app/api/analyze` | `POST { url, mode: "full" \| "lite" }` |
| `src/app/api/keywords` | `GET ?seed=...` ideias do Google Autocomplete |
| `src/app/api/pagespeed` | `GET ?url=...&strategy=mobile\|desktop` |
| `src/components/report/` | Abas do relatório |

### Nota (score)

Cada verificação tem um status (`pass` = 100%, `warning` = 50%, `fail` = 0%, `info` = não conta) e um peso (1 = normal, 3 = crítico). A nota é a média ponderada.

## Adicionar/ajustar um tópico do curso

1. Atualize o resumo em `docs/curso/`.
2. Crie ou edite o analisador em `src/lib/seo/analyzers/` e registre em `analyzers/index.ts`.
