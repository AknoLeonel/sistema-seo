# Base SEO + GEO 2026 (atualização do curso)

Fonte: material interno "Base de SEO · Equipe de Marketing" (dez/2026). Atualiza o Checklist SEO (2019, Rafael Rez / Nova Escola de Marketing) com o livro *GEO: Decisões influenciadas pela IA* (2026) e cruza cada aula com o SEMrush.

## Os 4 pilares
On-page · Off-page · Técnico · **GEO** (ser citado nas respostas das IAs: Google AI Overviews/AI Mode, ChatGPT, Gemini, Perplexity).

## O que saiu do curso (não pesa mais na nota)
| Item de 2019 | Situação em 2026 | No sistema |
|---|---|---|
| Rel Publisher | Acabou com o Google+; usar schema Organization + autoria | Informativo em `presenca.ts`; peso em `dados-estruturados.ts` e `ia.ts` |
| Botões sociais | Não ranqueiam; vale o Open Graph | `share-buttons` virou informativo; `og-image-size` (1200×630) |
| rel=next/prev | Ignorado pelo Google desde 2019 | `navegacao.ts` cobra links rastreáveis + canonical próprio |
| Excellent Analytics / Universal Analytics | Desligado; GA4 + Search Console | `setup.ts` alerta UA antigo |
| Uma página por palavra-chave | Organização por tópicos (pilar + apoio) | Calendário e ideias agrupados por tópico |

## O que entrou e é obrigatório
- **GEO:** blocos de resposta direta → `ai-direct-answers`, `ai-questions`, `ai-facts`
- **Core Web Vitals:** LCP ≤ 2,5 s · INP ≤ 200 ms (substituiu o FID em 2024) · CLS ≤ 0,1 → `performance.ts` + aba Velocidade
- **JSON-LD:** Organization/LocalBusiness completo (nome, logo, endereço, telefone, horário, sameAs) + WebSite + BreadcrumbList → `schema-business-fields`, `schema-website`, `schema-nap`, `schema-offer`, `schema-faq`
- **Robôs de IA** não executam JavaScript → `ai-no-js` e o teste real com user-agent `ai-bot-access` (detecta bloqueio de Cloudflare/CDN)
- **E-E-A-T e marca:** autoria, menções, NAP consistente → `ai-eeat`, `ai-entity`, `schema-nap`

## Regras por área (o que o sistema cobra)
**Rastreabilidade:** conteúdo no HTML inicial; robots.txt liberando Googlebot, Bingbot, OAI-SearchBot, ChatGPT-User, PerplexityBot, Claude-SearchBot (nunca `Disallow: /` geral); sitemap, canonical, HTTPS, URLs limpas, `lang="pt-BR"`; llms.txt é opcional.

**Performance:** imagem principal em WebP/AVIF com prioridade alta (sem lazy); fontes pré-carregadas; scripts de terceiros adiados; imagens e iframes com largura/altura; mapa com carregamento tardio.

**Conteúdo (GEO):** cada H2/H3 responde uma pergunta e a 1ª frase já é a resposta; fatos específicos (preços, prazos, bairros, números) e tabelas em HTML; FAQ visível + FAQPage; autor com nome; data de atualização visível.

**Landing pages:** 1 objetivo, 1 CTA principal (WhatsApp com mensagem pronta ou formulário curto); title ≤ 60 com palavra-chave + cidade; meta description ≤ 155 com benefício + CTA; Open Graph 1200×630; GA4 com eventos de conversão; LP só de campanha paga pode ter noindex.

**SEO local (DF):** região administrativa no title, H1, texto e schema (ex.: "Guará – DF"); uma página por serviço; mapa com carregamento tardio; link para o Google Perfil e incentivo a avaliações → `local.ts`.

## Checklist antes de publicar
Painel na Visão geral do relatório (`prepublish-checklist.tsx`), marcado automaticamente:
1. HTML inicial contém o conteúdo · 2. robots + sitemap + canonical · 3. JSON-LD válido · 4. Title, description e OG · 5. 1 H1, H2 em pergunta, respostas diretas · 6. FAQ + FAQPage · 7. Imagens otimizadas · 8. Scripts de terceiros adiados · 9. CTA rastreado no GA4 · 10. Search Console, Cloudflare, Google Perfil.

## Lacunas do SEMrush (cobertas fora dele)
Search Console (indexação, AI Overviews/AI Mode) · GA4 (conversões) · PageSpeed/CrUX (INP real) · teste de robôs de IA · visibilidade em IA (perguntar nas IAs) · Google Perfil da Empresa.
