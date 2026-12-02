# APIs para conectar ao Sistema SEO

Lista de integrações que melhoram o relatório, separadas por custo. Preços são referências aproximadas de 2026: confira no site de cada serviço antes de contratar.

Legenda de prioridade: ⭐⭐⭐ = maior ganho para o sistema.

## Gratuitas

| API | O que acrescenta ao sistema | Prioridade | Observações |
|---|---|---|---|
| **Google PageSpeed Insights** | Velocidade, Core Web Vitals, notas Lighthouse (já integrada) | ⭐⭐⭐ | Grátis com chave (`PAGESPEED_API_KEY`), ~25 mil consultas/dia |
| **Chrome UX Report (CrUX)** | Core Web Vitals de usuários reais dos últimos 28 dias e histórico mensal | ⭐⭐ | Grátis com a mesma chave do Google Cloud |
| **Google Search Console API** | Cliques, impressões, CTR, posição média e palavras-chave reais do cliente; status de indexação (URL Inspection) | ⭐⭐⭐ | Grátis. Exige login Google (OAuth) e acesso do cliente à propriedade |
| **Google Analytics Data API (GA4)** | Sessões orgânicas, conversões e páginas mais visitadas | ⭐⭐⭐ | Grátis. Também exige OAuth |
| **Google Business Profile API** | Avaliações, nota média, fotos, horários e insights do Perfil da Empresa (SEO local) | ⭐⭐⭐ | Grátis, mas precisa pedir acesso ao Google |
| **Google Places API (New)** | Busca a ficha da empresa no Maps pelo nome: nota, nº de avaliações e categoria, sem login do cliente | ⭐⭐ | Crédito mensal gratuito do Google Maps Platform |
| **Google Autocomplete** | Ideias de palavras-chave (já integrada) | ⭐⭐ | Endpoint público, sem chave; sem SLA |
| **Google Trends** (via SerpApi ou biblioteca não-oficial) | Sazonalidade e tendência das palavras-chave | ⭐ | Não há API oficial gratuita estável |
| **Bing Webmaster Tools API** | Cliques e palavras-chave no Bing, backlinks básicos | ⭐ | Grátis com chave |
| **Open PageRank** | Nota de autoridade do domínio (0–10) baseada em Common Crawl | ⭐⭐ | Grátis com chave, alto limite diário |
| **Common Crawl Index** | Encontrar páginas que linkam para o domínio (backlinks aproximados) | ⭐ | Grátis, mas lento e trabalhoso |
| **Wayback Machine (archive.org)** | Idade do domínio e histórico de versões do site | ⭐ | Grátis, sem chave |
| **RDAP / WHOIS** | Data de registro e vencimento do domínio | ⭐ | Grátis (registro.br para .br) |
| **Google Safe Browsing** | Detecta se o site está marcado como perigoso/malware | ⭐⭐ | Grátis com chave |
| **Mozilla HTTP Observatory** | Nota de segurança (cabeçalhos HTTP) | ⭐ | Grátis |
| **W3C Validator (Nu)** | Erros de HTML | ⭐ | Grátis |
| **YouTube Data API** | Inscritos e vídeos do canal da empresa (SERP Domination) | ⭐ | Grátis com cota diária |
| **Meta Graph API** | Seguidores e posts do Instagram/Facebook do cliente | ⭐⭐ | Grátis, exige app Meta + login do cliente |
| **Gemini API / Claude API** (plano gratuito ou barato) | Resumo executivo do relatório, sugestão de títulos/descrições, briefing de conteúdo | ⭐⭐⭐ | Gemini tem cota gratuita; Claude é pago por uso (centavos por relatório) |

## Pagas

| API | O que acrescenta ao sistema | Prioridade | Preço aproximado |
|---|---|---|---|
| **DataForSEO** | Volume de busca, CPC, dificuldade, SERP real (posições), backlinks, dados de concorrentes. Uma API cobre quase tudo que o SEMrush mostra | ⭐⭐⭐ | Pré-pago a partir de US$ 50; paga por consulta (frações de centavo a alguns centavos) |
| **SEMrush API** | Tráfego orgânico estimado, palavras-chave ranqueadas, concorrentes, backlinks | ⭐⭐ | Exige plano Business (~US$ 500/mês) + unidades de API |
| **Ahrefs API v3** | Melhor base de backlinks, Domain Rating, palavras-chave orgânicas | ⭐⭐ | Planos Enterprise; caro |
| **Moz API** | Domain Authority (DA), Page Authority, backlinks | ⭐⭐ | Plano gratuito pequeno; pagos a partir de ~US$ 20–250/mês |
| **SerpApi** | Resultados reais do Google (posições, mapa local, "As pessoas também perguntam") | ⭐⭐ | ~US$ 75/mês por 5 mil buscas (100 grátis/mês) |
| **Serper.dev** | SERP do Google, mais barato | ⭐⭐ | 2.500 grátis, depois ~US$ 50 por 50 mil |
| **Google Ads API (Keyword Planner)** | Volume de busca e CPC oficiais do Google | ⭐⭐ | API grátis, mas exige conta Google Ads com gasto ativo e aprovação |
| **Similarweb API** | Tráfego total estimado, canais (orgânico, pago, social) | ⭐ | Enterprise |
| **BuiltWith API** | Tecnologias do site com histórico (complementa a detecção atual) | ⭐ | A partir de ~US$ 295/mês |
| **ScrapingBee / Browserless** | Renderizar sites feitos em JavaScript (Wix, React) para analisar o conteúdo real | ⭐⭐⭐ | ~US$ 50/mês; resolve a limitação de sites JS |
| **Supabase / Neon (banco de dados)** | Salvar relatórios e histórico na nuvem, clientes e equipe com login | ⭐⭐⭐ | Plano gratuito generoso; pago a partir de ~US$ 25/mês |
| **Resend** | Enviar o relatório por e-mail para o cliente | ⭐ | 3 mil e-mails/mês grátis |

## Ordem sugerida de implementação

1. **Chave do PageSpeed** (gratuita): já funciona, só falta configurar na Vercel.
2. **Banco de dados (Supabase)**: guardar relatórios e histórico por cliente, acessível de qualquer computador.
3. **Renderização de JavaScript (Browserless/ScrapingBee)**: analisar corretamente sites Wix/React.
4. **DataForSEO**: volume de busca, posição no Google e backlinks. É o que mais aproxima o sistema do SEMrush, pagando só pelo que usar.
5. **Search Console + GA4 (OAuth)**: dados reais do cliente para os relatórios mensais de KPI.
6. **IA (Claude/Gemini)**: resumo executivo e sugestões de títulos/descrições prontos.
7. **Google Places / Business Profile**: nota e avaliações do Google Meu Negócio (SEO local).
