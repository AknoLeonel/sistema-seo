# Módulo 3 — Onpage (15 aulas)

| Aula | Regras aplicadas | Arquivo |
|---|---|---|
| Checklist de Manutenção do Site | HTTPS, status 200, tempo de resposta (< 800 ms), compressão, viewport, charset, doctype, nº de CSS/JS, iframes, meta refresh, Flash/frames | `tecnico.ts` |
| Links Quebrados | Verifica até 60 links (internos primeiro). Quebrado = 404/410/5xx/DNS. 401/403/429 = "não verificável" | `links.ts` |
| Paginação | Detecta paginação; página 2+ deve ter canonical para ela mesma | `navegacao.ts` |
| Checklist de Meta-Description | 70–160 caracteres, CTA, ausentes e duplicadas em todas as páginas | `on-page.ts` |
| Checklist de URL | < 100 caracteres, minúsculas, hífen, sem acento, sem parâmetros/IDs, até 4 níveis | `urls.ts` |
| Checklist de Page Headers | 1 H1 por página, 20–70 caracteres, hierarquia sem saltos, H2 suficientes, title × H1 | `conteudo.ts` |
| Checklist de Títulos | 30–60 caracteres, marca no título, sem "Home/Bem-vindo", sem duplicados | `on-page.ts` |
| Breadcrumbs | Breadcrumb nas páginas internas + schema BreadcrumbList | `navegacao.ts` |
| Definição de Idioma | lang presente e coerente com o texto, pt-BR, hreflang válido com x-default, og:locale | `idioma.ts` |
| Redirecionamentos | Cadeia ≤ 1, 301 em vez de 302, http/https/www levam à mesma URL | `redirecionamentos.ts` |
| Remoção de URL do Google | Lista páginas noindex e orienta: Search Console > Remoções + noindex/404/410 | `rastreabilidade.ts` |
| Botões Sociais | Botões de compartilhar (WhatsApp, Facebook, X, LinkedIn) + Open Graph completo | `social.ts` |
| Página 404 | Testa uma URL inexistente: deve responder 404 (não 200 = soft 404, nem redirecionar para a home) e ter links úteis | `redirecionamentos.ts` |
| Rel Publisher | Informa que é legado (Google+) e indica schema Organization + sameAs | `presenca.ts` |
| Checklist de Hospedagem | SSL (dias até vencer), CDN, cache, tempo médio das páginas, erros 5xx, cabeçalhos de segurança | `hospedagem.ts` |

Também no Onpage: imagens (`imagens.ts`: alt, WebP/AVIF, lazy, width/height) e dados estruturados (`dados-estruturados.ts`).
