# Curso de SEO → Sistema SEO

Mapa de cada aula do curso para o que o sistema faz automaticamente. Os resumos de cada módulo estão nos arquivos `0N-*.md`.

> **Status:** implementado com base nas boas práticas de SEO de cada tema. Depois de assistir cada aula, revise o arquivo do módulo e ajuste as regras (limites, pesos, textos) para ficarem iguais ao que o curso ensina.

| Módulo | Aula | Onde está no sistema |
|---|---|---|
| **Planejamento** | Análise de Público-Alvo | Visão geral → Perfil da empresa (cidade, contatos, redes); `conversao.ts` |
| | Relatório de Estado | O relatório inteiro + aba Plano de ação → Linha de base; botão Baixar PDF |
| | Planejamento de Páginas | `navegacao.ts` (páginas essenciais); aba Páginas |
| | Pesquisa de Palavras-Chave | Aba Palavras-chave (termos do site + ideias do Google) |
| | Análise de Concorrência | Aba Concorrência (até 3 concorrentes) |
| | Análise da SERP | Visão geral → prévia do Google; Concorrência → títulos no Google |
| | Briefing de SEO | Aba Plano de ação (prioridades, problema → solução, CSV) |
| | Definição de KPI's | Aba Plano de ação → Linha de base + KPIs recomendados; aba Histórico |
| **Setup** | Configurando o site | `setup.ts` (GA4, GTM, Search Console, pixels, CMS, LGPD) e `rastreabilidade.ts` (robots, sitemap) |
| **Onpage** | Checklist de Manutenção do Site | `tecnico.ts` + `rastreabilidade.ts` (erros de rastreamento) |
| | Links Quebrados | `links.ts` (verifica até 60 links) + aba Páginas |
| | Paginação | `navegacao.ts` |
| | Checklist de Meta-Description | `on-page.ts` |
| | Checklist de URL | `urls.ts` |
| | Checklist de Page Headers | `conteudo.ts` |
| | Checklist de Títulos | `on-page.ts` |
| | Breadcrumbs | `navegacao.ts` + `dados-estruturados.ts` |
| | Definição de Idioma | `idioma.ts` |
| | Redirecionamentos | `redirecionamentos.ts` |
| | Remoção de URL do Google | `rastreabilidade.ts` (páginas noindex + orientação) |
| | Botões Sociais | `social.ts` |
| | Página 404 | `redirecionamentos.ts` (testa URL inexistente, soft 404) |
| | Rel Publisher | `presenca.ts` |
| | Checklist de Hospedagem do Site | `hospedagem.ts` (SSL, CDN, cache, tempo médio, segurança) |
| **Offpage** | Perfis Sociais para SEO | `presenca.ts` |
| | Fontes de Link Building | `presenca.ts` (orientação) |
| | Planejamento de Link Building | `presenca.ts` (orientação) + Plano de ação |
| | Ativos linkáveis | `presenca.ts` |
| | Análise de sites que linkam para o meu | `presenca.ts` (precisa de API externa, ver "Próximos passos") |
| | Tipos de links | `links.ts` (dofollow, nofollow, sponsored, ugc) |
| **Conteúdo** | Como escrever textos com foco em SEO | `qualidade-conteudo.ts` (legibilidade) + aba Palavras-chave (densidade) |
| | Revisão de Conteúdo | `qualidade-conteudo.ts` (ano no rodapé, última atualização) |
| | SWOT de Conteúdo | Aba Plano de ação → SWOT |
| | Personas | Perfil da empresa + perguntas do Google na aba Palavras-chave |
| | Ciclo de Conteúdo | `qualidade-conteudo.ts` (blog, frequência) |
| | Aparência do conteúdo | `qualidade-conteudo.ts` (parágrafos, listas, imagens, vídeo) |
| | Calendário Editorial | Aba Palavras-chave → Calendário editorial sugerido |
| **SERP Domination** | SERP Domination com sites | `presenca.ts` |
| | SERP Domination com Perfis Sociais | `presenca.ts` |
| **Relatórios e KPI's** | Relatório de SEO | Baixar PDF, exportações CSV, aba Histórico |
| **Base 2026** | Atualização SEO + GEO | [07-base-seo-geo-2026.md](07-base-seo-geo-2026.md): performance, schema completo, GEO, SEO local, teste com robôs de IA e Checklist antes de publicar |

## Próximos passos (precisam de API/conta)

- **Backlinks reais** (Análise de sites que linkam): integrar Ahrefs, SEMrush ou Moz (pagas) ou importar o CSV do Search Console > Links.
- **Dados do Search Console e GA4** (cliques, impressões, posição): login com Google (OAuth) para puxar os dados reais do cliente.
- **Volume de busca** das palavras-chave: Google Ads Keyword Planner API ou DataForSEO.
- **Posição no Google** (SERP real): DataForSEO / SerpApi.
