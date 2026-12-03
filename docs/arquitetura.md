# Arquitetura — luanmonteiro.com (v1)

- **Status:** Consolidada e aprovada pelo autor em 2026-12-03.
- **Fonte da verdade** para a arquitetura da v1. Os documentos em [`docs/planejamento/`](planejamento/) registram o raciocínio e o histórico. Em caso de divergência, prevalecem este documento, os [contratos](contratos/) e o [registro de decisões](adr/README.md).

---

## 1. Princípios

1. **O conteúdo é o ativo durável.** Conteúdo e URLs sobrevivem a qualquer troca de tecnologia.
2. **Saída estática por padrão.** O site funciona completo sem a API.
3. **Plataforma como detalhe.** Todo acoplamento à Cloudflare fica em configuração ou adaptadores.
4. **Contratos antes de implementação.** Agentes diferentes se encontram apenas em contratos documentados.
5. **Tecnologia nova só com necessidade concreta**, registrada no registro de decisões.

---

## 2. Visão geral

```
GitHub (repositório público)
 conteudo/  pacotes/editorial/  pacotes/contrato-api/  site/  api/  docs/  .github/workflows/
     │              │                    │                │      │
     └──────────────┴──── build ─────────┴──────►  site estático (Astro + Pagefind)
                                                        │  HTML, RSS, sitemap, JSON-LD,
                                                        │  llms.txt, robots.txt, índice de busca
                                                        ▼
 Leitor, buscadores, rastreadores ─────────────►  Worker "site" (somente Static Assets)
                                                        │
                    widget de estrelas, formulários     │  /api/*
                                                        ▼
                                                  Worker "api" (Hono) ──► D1
                                                        │
                                                        └──► Provedor de envio de e-mail
                                                             (adaptador substituível)

 Pipeline do site ── após publicar ──► PUT /api/interno/conteudos   (lista de conteúdos avaliáveis)
 Fluxo da newsletter (manual) ───────► POST /api/interno/newsletter/envios
```

---

## 3. Componentes e fronteiras

| Componente | Diretório | Responsabilidade | Depende de | Não depende de | Dono |
|---|---|---|---|---|---|
| Conteúdo | `conteudo/` | Textos, dados, imagens, arquivos, `home.yaml` | [Contrato de conteúdo](contratos/conteudo.md), [catálogo](contratos/catalogo-editorial.md) | Astro, Cloudflare, API | Autor (Gemini redige textos sobre o próprio projeto, sob aprovação) |
| Pacote editorial | `pacotes/editorial/` | Schemas de conteúdo e componentes, renderização para HTML semântico, plugins de Markdown, tokens CSS, Custom Elements | unified, Zod | Astro, Cloudflare | Codex |
| Contrato da API | `pacotes/contrato-api/` | Tipos e schemas de requisições e respostas | Zod | Astro, Hono, Cloudflare | Grok |
| Site | `site/` | Layouts, adaptadores Astro do catálogo, rotas, páginas livres, busca, SEO/GEO | Pacotes acima | D1, provedor de e-mail | Codex |
| API | `api/` | Avaliações, newsletter, endpoints internos | Contrato da API, D1 e provedor (via adaptadores) | Conteúdo, site | Grok |
| Pipelines e configuração de plataforma | `.github/workflows/`, configurações do Wrangler, raiz do monorepo | Validação, build, publicação, migrações | — | — | Grok |
| Documentação | `docs/`, `README.md` | Guias, operação, documentação pública | Contratos | — | Gemini (contratos e arquitetura: Claude) |

---

## 4. Tecnologias e regras de uso

| Tecnologia | Uso | Regra |
|---|---|---|
| Astro | Gerador estático | `output: 'static'`, **sem adaptador de plataforma** |
| TypeScript | Todo o código | Estrito |
| Bun | Desenvolvimento, gerenciador de pacotes, testes de lógica pura | **Nenhuma API exclusiva do Bun** em `site/`, `api/` ou `pacotes/`. Produção roda em workerd |
| Tailwind CSS | Estilos | Consome os tokens do pacote editorial. Os tokens não dependem do Tailwind |
| React | Ilhas interativas | Só quando um componente justificar, registrado no registro de decisões. Nenhum na v1 por padrão |
| MDX | Superfície opcional de autoria | Sem `import`, `export` ou expressões ([catálogo](contratos/catalogo-editorial.md)) |
| Hono | Rotas da API | Acesso à plataforma só via adaptadores |
| Workers + Static Assets | Hospedagem | Dois Workers: `site` e `api` (roteamento a verificar em P11). A limpeza diária de dados usa Cron Trigger no Worker `api`, chamando uma função de domínio independente de plataforma |
| D1 | Persistência | SQL compatível com SQLite padrão. Migrações numeradas em `api/migrations/` |
| Pagefind | Busca interna estática | Índice gerado após o build. Funciona em qualquer hospedagem estática |
| GitHub Actions | CI/CD | Lógica em scripts do projeto. Os workflows apenas os chamam |

---

## 5. Repositório e workspaces

```
/
├── conteudo/
│   ├── publicacoes/  projetos/  empreendimentos/  recursos/  paginas/
│   ├── _modelos/                 modelos de pacote para novas entradas
│   └── home.yaml
├── pacotes/
│   ├── editorial/                contrato de conteúdo, catálogo, tokens (sem Astro)
│   └── contrato-api/             tipos e schemas HTTP compartilhados por site e API
├── site/                         Astro
├── api/                          Hono, adaptadores, migrations/
├── docs/
│   ├── arquitetura.md            este documento
│   ├── contratos/                conteudo.md, catalogo-editorial.md, api.md
│   ├── adr/                      registro de decisões
│   ├── planejamento/             histórico do planejamento
│   ├── guias/                    guia de publicação e outros (Gemini)
│   └── operacao/                 procedimentos operacionais (Gemini, com insumos técnicos do Grok)
├── .github/workflows/
├── AGENTS.md
└── package.json                  workspaces: ["pacotes/*", "site", "api"]
```

- Os pacotes em `pacotes/` exportam **código-fonte TypeScript**, consumido diretamente por `site/` e `api/`. Não há etapa de build própria dos pacotes.
- Um único `bun.lock` na raiz.

---

## 6. Pipelines

| Fluxo | Gatilhos | Etapas | Segredos |
|---|---|---|---|
| **Site** | Mudanças em `conteudo/`, `pacotes/`, `site/`, `package.json`, `bun.lock` | Instalação com lockfile congelado → validação de conteúdo e tipos → build Astro → índice Pagefind → verificação de links internos → prévia (PR) ou publicação (`main`) → sincronização dos conteúdos avaliáveis com a API (`main`) | Token de publicação Cloudflare, token interno da API |
| **API** | Mudanças em `api/`, `pacotes/contrato-api/`, `package.json`, `bun.lock` | Instalação → tipos → testes → migrações D1 → publicação | Token de publicação Cloudflare |
| **Newsletter** | Manual, com identificador da edição e destino (`teste` ou `inscritos`) | Obtém a edição renderizada → chama o endpoint de envio repetidamente até `concluido` | Token interno da API |

**Regra para repositório público:** nenhum log ou artefato de CI contém e-mails, tokens de leitor ou IPs.

---

## 7. Busca interna

- **Pagefind**, com índice gerado sobre a saída estática no pipeline do site. Sem servidor, sem serviço externo, portável.
- Página `/busca`. Interface implementada pelo Codex sobre a API JavaScript do Pagefind, com o visual do design system.
- Indexa o conteúdo principal de publicações, projetos, empreendimentos, recursos e páginas. Exclui navegação, rodapé e os exemplos do catálogo de demonstração.
- Filtro por coleção.
- Idioma `pt-BR` declarado no HTML.
- Exige JavaScript. Sem ele, a página explica a indisponibilidade da busca.

---

## 8. SEO e GEO

- HTML semântico gerado no build, legível sem JavaScript, com autoria e datas visíveis.
- `canonical` absoluto, sitemap com `lastmod`, RSS único (`/rss.xml`) com texto completo.
- JSON-LD com entidades de `@id` estável: `WebSite`, `Person`, `Organization` (I³TDM), `Article`/`TechArticle`, `SoftwareSourceCode`/`CreativeWork`, `BreadcrumbList`, `CollectionPage`. Referências alimentam `citation`.
- **Sem `AggregateRating`.**
- `llms.txt` experimental, gerado no build.
- **Rastreadores** em quatro categorias, numa lista única de dados que gera o `robots.txt`:
  1. Busca tradicional: permitir.
  2. Busca e descoberta por IA: permitir.
  3. Acesso a pedido do usuário: permitir.
  4. Treinamento: **pendente** ([P04](adr/README.md)).
- A configuração de bots de IA da zona Cloudflare precisa estar alinhada com a política escolhida antes da publicação.

---

## 9. Dados pessoais e segurança

- Segredos apenas em Cloudflare e GitHub Secrets. `.dev.vars` sempre ignorado pelo Git.
- Logs da API sem IP, e-mail ou token.
- Backups de D1 pela recuperação temporal nativa e por exportação local manual. **Nunca** no repositório ou em artefatos.
- Retenção de cada tipo de registro: [contrato da API, seção 6](contratos/api.md#6-retenção).
- Página `/privacidade` descrevendo avaliações e newsletter, obrigatória antes de ativar a newsletter.

---

## 10. Substituição incremental

**Regras:**
- Substituir um componente não altera conteúdo nem URLs.
- Toda substituição é registrada no registro de decisões e documentada como publicação ligada ao projeto luanmonteiro.com: motivação, hipótese, procedimento, resultado e limitações.

| Componente | Ponto de acoplamento | Substituível por |
|---|---|---|
| Gerador (Astro) | `site/` | Outro gerador que leia `conteudo/` e implemente o catálogo |
| Renderização editorial | Adaptadores Astro do catálogo | Novos adaptadores. O núcleo em `pacotes/editorial/` permanece |
| Estilos (Tailwind) | Templates | CSS sobre os mesmos tokens |
| Busca (Pagefind) | Etapa de build + página `/busca` | Outro índice estático ou serviço |
| Bun | Scripts e lockfile | Node + npm/pnpm |
| Hono / Workers | Rotas, configuração do Wrangler | Outro runtime (Hono roda em Bun, Node, Deno) |
| D1 | Adaptadores, migrações | SQLite, libSQL, PostgreSQL |
| Provedor de e-mail | Adaptador `EnviadorEmail` | Qualquer provedor com adaptador ([contrato da API](contratos/api.md)) |
| Hospedagem estática | Configuração do Wrangler, `_headers`, `_redirects` | Qualquer hospedagem estática |
| CI | Workflows | Outro CI chamando os mesmos scripts |

---

## 11. Execução por marcos

### Marco 1: validação visual

**Objetivo:** validar a qualidade visual antes de construir o restante da plataforma.

**Escopo (Codex, com aprovação do autor):**
- Tokens e base tipográfica do design system.
- Layouts **técnico** e **projeto**, e a **Home**.
- Pipeline de renderização do catálogo, cobrindo os elementos nativos e os componentes usados pela publicação de validação.
- Três páginas com conteúdo real:
  - Home.
  - Uma publicação técnica (OTCC 001, ou outro texto representativo se ela ainda não estiver pronta).
  - Uma página de projeto (Operon Task CE).

**Fora do Marco 1:**
- Layouts editorial e livre.
- Restante do catálogo e página de demonstração.
- Busca, widget de estrelas e formulários da newsletter.
- Artefatos de SEO/GEO além do HTML semântico.

**Critério de saída:** aprovação do autor sobre a prévia publicada, registrada no registro de decisões.

### Frentes independentes do Marco 1

| Frente | Dono | Escopo | Depende de |
|---|---|---|---|
| Estrutura do monorepo, workspaces e pipelines com prévias | Grok | Raiz, workflows, configurações do Wrangler | Este documento |
| API de avaliações e newsletter, D1, adaptador de e-mail de registro (sem envio real) | Grok | `api/`, `pacotes/contrato-api/` | [Contrato da API](contratos/api.md) |
| README, guia de publicação, organização de `docs/`, rascunho da política de privacidade | Gemini | `docs/guias/`, `docs/operacao/`, `README.md` | Contratos |
| Conteúdo de validação e decisões pendentes | Autor | `conteudo/`, [registro de decisões](adr/README.md) | — |

**Ordem de trabalho entre Grok e Codex:** a estrutura do monorepo (Grok) vem primeiro. O Codex começa o Marco 1 sobre ela. Se houver atraso, o Codex pode começar em `site/` e `pacotes/editorial/` e integrar depois, sem mudança de contrato.

### Marco 2: conclusão da v1

- Layouts editorial e livre.
- Catálogo inicial completo e página pública de demonstração.
- Busca.
- Widget de estrelas e páginas da newsletter.
- Sitemap, RSS, JSON-LD, `llms.txt` e `robots.txt`.
- Página de privacidade.

### Antes de apontar o domínio para a v1

Decisões **P04** (rastreadores de treinamento) e **P07** (identidade do autor) resolvidas, e configuração de bots da zona Cloudflare verificada.

Antes do primeiro envio real da newsletter: **P01**, **P02** e **P03** resolvidas, registros SPF, DKIM e DMARC publicados e página de privacidade no ar.

---

## 12. Documentos de referência

| Documento | Conteúdo |
|---|---|
| [`contratos/conteudo.md`](contratos/conteudo.md) | Coleções, metadados, pacotes de publicação, URLs, páginas livres |
| [`contratos/catalogo-editorial.md`](contratos/catalogo-editorial.md) | Catálogo, extensão, composições, MDX, contextos de saída |
| [`contratos/api.md`](contratos/api.md) | Endpoints, dados, idempotência, webhooks, adaptadores, retenção |
| [`adr/README.md`](adr/README.md) | Decisões aceitas e pendentes |
| [`../AGENTS.md`](../AGENTS.md) | Responsabilidades e regras para agentes |

---

## 13. Histórico

| Data | Mudança |
|---|---|
| 2026-12-03 | Consolidação aprovada pelo autor ([D24](adr/README.md)), após revisão de consistência entre os documentos |
| 2026-12-03 | Consolidação da v1 a partir dos documentos de planejamento, com os ajustes finais do autor: busca interna, composições, linha do tempo, catálogo público, avaliações visíveis e validadas, idempotência e webhooks, retenção revisada, provedor de e-mail aberto, workspaces, páginas livres e Marco 1 de validação visual |
