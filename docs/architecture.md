# Arquitetura — luanmonteiro.com (v1)

- **Status:** Consolidada e aprovada pelo autor em 2026-12-03. Corrigida em 2026-12-05: nomenclatura técnica em inglês e preparação para internacionalização ([D26, D27](adr/README.md); [registro de mudanças dos contratos](contracts/CHANGELOG.md)). Corrigida em 2026-12-05: sistema editorial e separação entre aplicação e conteúdo ([D28–D31](adr/README.md), [ADR 0028](adr/0028-editorial-system.md)).
- **Fonte da verdade** para a arquitetura da v1. Os documentos em [`docs/planning/`](planning/) registram o raciocínio e o histórico. Em caso de divergência, prevalecem este documento, os [contratos](contracts/) e o [registro de decisões](adr/README.md).

---

## 1. Princípios

1. **O conteúdo é o ativo durável.** Conteúdo e URLs sobrevivem a qualquer troca de tecnologia. O conteúdo não depende do código da aplicação, e o código não conhece nenhum conteúdo específico.
2. **Publicar é escrever.** Markdown, arquivos ao lado e envio pelo GitHub. Toda a automação fica na aplicação ([D31](adr/README.md)).
3. **Saída estática por padrão.** O site funciona completo sem a API.
4. **Plataforma como detalhe.** Todo acoplamento à Cloudflare fica em configuração ou adaptadores.
5. **Contratos antes de implementação.** Agentes diferentes se encontram apenas em contratos documentados.
6. **Tecnologia nova só com necessidade concreta**, registrada no registro de decisões.

---

## 2. Visão geral

```
Fonte editorial (CONTENT_DIR)           Repositório da aplicação (GitHub, público)
 luanmonteiro-content (privado)          packages/editorial/  packages/contract-api/
                                         site/  api/  docs/  .github/workflows/
          │                                             │
          └── Content Layer + contentRevision ──────────┤
                                                        ▼ build
                                        site estático (Astro + Pagefind)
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

 Pipeline do site ── após publicar ──► PUT /api/internal/content   (conteúdos avaliáveis)
 Fluxo da newsletter (manual) ───────► POST /api/internal/newsletter/sends
```

---

## 3. Componentes e fronteiras

| Componente | Diretório | Responsabilidade | Depende de | Não depende de | Dono |
|---|---|---|---|---|---|
| Conteúdo (fonte editorial) | `luanmonteiro-content` (lido por `CONTENT_DIR`) | Textos, dados, imagens, arquivos, `home.yaml`, `navigation.yaml`. Sem código | [Contrato de conteúdo](contracts/content.md), [catálogo](contracts/editorial-catalog.md) | Astro, Cloudflare, API, código da aplicação | Autor (Gemini redige textos sobre o próprio projeto, sob aprovação) |
| Pacote editorial | `packages/editorial/` | Schemas de conteúdo e componentes, renderização para HTML semântico, plugins de Markdown, tokens CSS, Custom Elements, textos de interface por idioma | unified, Zod | Astro, Cloudflare | Codex |
| Contrato da API | `packages/contract-api/` | Tipos e schemas de requisições e respostas | Zod | Astro, Hono, Cloudflare | Grok |
| Site | `site/` | Leitura da fonte editorial (Content Layer), índice editorial, layouts e templates genéricos, adaptadores Astro do catálogo, rotas automáticas, mapa de rotas públicas, páginas livres, busca, SEO/GEO | Pacotes acima, fonte editorial (só por `CONTENT_DIR`) | D1, provedor de e-mail, qualquer conteúdo específico | Codex |
| API | `api/` | Avaliações, newsletter, endpoints internos | Contrato da API, D1 e provedor (via adaptadores) | Conteúdo, site | Grok |
| Pipelines e configuração de plataforma | `.github/workflows/`, configurações do Wrangler, raiz do monorepo | Validação, build, publicação, migrações | — | — | Grok |
| Documentação | `docs/`, `README.md` | Guias, operação, documentação pública | Contratos | — | Gemini (contratos e arquitetura: Claude) |

---

## 4. Tecnologias e regras de uso

| Tecnologia | Uso | Regra |
|---|---|---|
| Astro | Gerador estático; Content Layer (`glob()`, `file()`) para a fonte editorial | `output: 'static'`, **sem adaptador de plataforma**. Sem loaders de tempo de execução ([D28](adr/README.md)) |
| TypeScript | Todo o código | Estrito |
| Bun | Desenvolvimento, gerenciador de pacotes, testes de lógica pura | **Nenhuma API exclusiva do Bun** em `site/`, `api/` ou `packages/`. Produção roda em workerd |
| Tailwind CSS | Estilos | Consome os tokens do pacote editorial. Os tokens não dependem do Tailwind |
| React | Ilhas interativas | Só quando um componente justificar, registrado no registro de decisões. Nenhum na v1 por padrão |
| MDX | Superfície opcional de autoria | Sem `import`, `export` ou expressões ([catálogo](contracts/editorial-catalog.md)) |
| Hono | Rotas da API | Acesso à plataforma só via adaptadores |
| Workers + Static Assets | Hospedagem | Dois Workers, `site` e `api`. O site é a origem pelo Custom Domain; a API usa a Route `luanmonteiro.com/api/*`, mais específica ([D25](adr/README.md)). Confirmação ao vivo pendente da zona e da autorização de publicação. A limpeza diária de dados usa Cron Trigger no Worker `api`, chamando uma função de domínio independente de plataforma |
| D1 | Persistência | SQL compatível com SQLite padrão. Migrações numeradas em `api/migrations/` |
| Pagefind | Busca interna estática | Índice gerado após o build. Funciona em qualquer hospedagem estática |
| GitHub Actions | CI/CD | Lógica em scripts do projeto. Os workflows apenas os chamam |

---

## 5. Idiomas, nomenclatura e preparação para internacionalização

### 5.1 Onde se usa cada idioma

| Elemento | Idioma |
|---|---|
| Código-fonte, identificadores, comentários de código | Inglês |
| Arquivos, diretórios, pacotes, componentes | Inglês |
| Schemas, metadados (chaves), tabelas, colunas, interfaces, endpoints da API, campos JSON, códigos de erro, variáveis de ambiente | Inglês |
| Mensagens técnicas da API (`error.message`) e logs | Inglês |
| Documentação textual (`docs/`, fichas dos componentes, `README.md`) | Português |
| Mensagens de commit e descrições de PR | Português |
| Conteúdo editorial (valores dos metadados, corpo dos textos, nomes de arquivos editoriais anexados) | Português brasileiro, inicialmente |
| Interface do site e e-mails enviados aos leitores | Português brasileiro, inicialmente |
| URLs públicas editoriais (segmentos de seção, slugs, páginas do sistema) | Português |

Arquivos e diretórios técnicos ficam em inglês, inclusive em `site/src/pages/`. O segmento público não é o nome do arquivo. Páginas fixas do sistema usam `injectRoute` do Astro: o padrão vem do mapa de rotas e o template, em `site/src/templates/`, tem nome em inglês. Conteúdos editoriais, assuntos e o catálogo continuam na rota dinâmica `[...path].astro`, com `getStaticPaths`. Endpoints de descoberta (`rss.xml`, sitemaps, `llms.txt`, `build-info.json`, `rateable-content.json`) mantêm o nome do arquivo, porque a URL pública desses recursos já é técnica e está em inglês. Não há roteador próprio, redirecionamento nem alias de URL.

### 5.2 Convenções de nomenclatura

| Elemento | Convenção | Exemplo |
|---|---|---|
| Arquivos e diretórios | kebab-case | `editorial-catalog.md`, `contract-api/` |
| Chaves de metadados, propriedades de componentes, campos JSON | camelCase | `imageAlt`, `longDescription` |
| Tabelas e colunas SQL | snake_case | `rate_limits.expires_at` |
| Variáveis de ambiente | UPPER_SNAKE_CASE | `EMAIL_PROVIDER` |
| Componentes MDX e tipos TypeScript | PascalCase | `<Columns>`, `RatingStore` |
| Nomes de blocos do catálogo em Markdown | kebab-case | ```` ```timeline ```` |
| Valores enumerados | snake_case | `hard_bounce`, `in_progress` |

### 5.3 Preparação para outros idiomas (sem implementação)

A v1 publica somente em `pt-BR`. A arquitetura evita decisões que impediriam outros idiomas:

1. **Idioma padrão em configuração única** (`defaultLocale = "pt-BR"`). Dela derivam `<html lang>`, `inLanguage` no JSON-LD, `<language>` no RSS e o idioma do índice de busca. Nada disso é fixado no código.
2. **Textos de interface fora dos componentes**, em dicionários por idioma (`pt-BR`). Isso vale para rótulos, botões, títulos de alertas e mensagens do widget e dos formulários. Datas e números são formatados com `Intl`, usando o idioma da página.
3. **Chave técnica separada de segmento público.** Coleções têm chave técnica em inglês (`publications`) e segmento público por idioma (`publicacoes`), definido num **mapa de rotas**. Chaves técnicas nunca aparecem em URLs públicas, e segmentos públicos nunca aparecem como identificadores no código fora desse mapa.
4. **Identificador de conteúdo independente de idioma.** `{collection}/{slug}` identifica o **pacote**, não uma tradução. Avaliações e referências apontam para o pacote.
5. **Convenção reservada para traduções futuras:** `index.{locale}.md` dentro do mesmo pacote, compartilhando imagens, dados e arquivos. Não aceita na v1.
6. **Esquema de URL futuro reservado.** `pt-BR` permanece na raiz, sem prefixo, e as URLs atuais nunca mudam. Outros idiomas usarão prefixo (`/en/...`). Slugs com formato de código de idioma são reservados desde já.
7. **API sem texto para o leitor.** A interface traduz `error.code`. `error.message` é diagnóstico técnico. Os e-mails transacionais vêm de modelos por idioma (`pt-BR`).

**Não implementado:** traduções, seletor de idioma, rotas alternativas, `hreflang`, feeds ou sitemaps por idioma, idioma do inscrito na newsletter.

---

## 6. Repositório e workspaces

```
/
├── content/                      checkout da fonte editorial no pipeline; não versionado aqui (D28, D29)
│   ├── publications/  projects/  business/  pages/
│   ├── _templates/               exemplos para copiar (não é gerador)
│   ├── home.yaml                 opcional
│   ├── navigation.yaml           opcional
│   └── areas.yaml                apresentações das áreas, opcional
├── packages/
│   ├── editorial/                contrato de conteúdo, catálogo, tokens, textos de interface (sem Astro)
│   └── contract-api/             tipos e schemas HTTP compartilhados por site e API
├── site/                         Astro
├── api/                          Hono, adaptadores, migrations/
├── docs/
│   ├── architecture.md           este documento
│   ├── contracts/                content.md, editorial-catalog.md, api.md, CHANGELOG.md
│   ├── adr/                      registro de decisões
│   ├── planning/                 histórico do planejamento
│   ├── guides/                   guia de publicação e outros (Gemini)
│   └── operations/               procedimentos operacionais (Gemini, com insumos técnicos do Grok)
├── .github/workflows/
├── AGENTS.md
└── package.json                  workspaces: ["packages/*", "site", "api"]
```

- Os pacotes em `packages/` exportam **código-fonte TypeScript**, consumido diretamente por `site/` e `api/`. Não há etapa de build própria dos pacotes.
- Um único `bun.lock` na raiz.

### 6.1 Fonte editorial e repositório de conteúdo

[D28](adr/README.md) e [D29](adr/README.md); justificativa no [ADR 0028](adr/0028-editorial-system.md).

**Leitura (site):**
- `CONTENT_DIR` aponta para a fonte editorial. No pipeline, o checkout ocupa `content/` na raiz da aplicação e não é versionado. É o único caminho pelo qual a aplicação conhece o conteúdo.
- `site/src/content.config.ts` define uma coleção por chave técnica, com o loader `glob()` na base `{CONTENT_DIR}/{collection}`, e `home.yaml` e `navigation.yaml` com o loader `file()`. Os schemas vêm de `packages/editorial/`. O site só os envolve, por exemplo com `image()` para validar imagens relativas.
- A renderização usa `render()` do Astro, com os plugins de Markdown do pacote editorial registrados na configuração de Markdown e na integração `@astrojs/mdx`. É uma única cadeia para `.md` e `.mdx`.
- Um **índice editorial** único, montado no build com somente entradas publicadas, resolve URLs pelo mapa de rotas, datas, descrições, séries, relações e assuntos. Todas as saídas o consomem ([contrato de conteúdo §14](contracts/content.md#14-fonte-única-das-saídas)).
- **Templates genéricos:** a rota de conteúdo escolhe o template por `layout` (declarado, herdado ou padrão da coleção), num mapa `layout → template`. Listagens usam um template por coleção, também genérico. O código de `site/` e `packages/` não contém identificadores, slugs nem caminhos de conteúdo específicos, salvo em testes e fixtures.
- Com a fonte editorial fora da raiz do Astro, o Codex ajusta o que for necessário no Vite (ex.: `server.fs.allow`) e confirma o comportamento dos loaders na documentação do Astro 7.0.0.
- Fuso do site em configuração única, `America/Sao_Paulo`, ao lado de `defaultLocale`. Converte datas do Git em datas de publicação.

**Revisões e reprodutibilidade:**
- `CONTENT_REVISION` e `APP_REVISION` são informadas pelo pipeline. Sem elas, o build as obtém do Git em `CONTENT_DIR` e na raiz da aplicação. Em CI, a falta de uma revisão falha o build.
- O build grava `build-info.json` (`appRevision`, `contentRevision`) e usa `contentRevision` como `version` do manifesto de avaliações ([contrato da API §5.1](contracts/api.md#51-sincronizar-conteúdos-avaliáveis)).
- O checkout da fonte editorial no pipeline traz o histórico completo (`fetch-depth: 0`), porque as datas padrão vêm do Git.
- Nenhuma saída depende do relógio do build.

**Dois repositórios ([P12](adr/README.md), [P13](adr/README.md)):**
- `luanmonteiro-content` é privado e tem a estrutura da fonte editorial na raiz. Um único workflow avisa o repositório da aplicação a cada push em `main` e a cada pull request, com o commit. Outros branches não disparam o pipeline.
- O fluxo do site faz o checkout da aplicação e do conteúdo com `actions/checkout` (`repository`, `ref`). O conteúdo entra com histórico completo. Depois define `CONTENT_DIR` e segue as mesmas etapas.
- Um push na aplicação usa o `main` do conteúdo naquele momento e registra o commit.
- Um push em `main` do conteúdo pede publicação. Um pull request só valida e gera as saídas.
- A publicação em produção só ocorre no ref `main` da aplicação, e somente se `appRevision` e `contentRevision` ainda forem as pontas de `main`. Esses builds compartilham o grupo `site-production` e não são cancelados; um build antigo não publica por cima de uma revisão mais nova.
- `workflow_dispatch` com `appRef` e `contentRef` reproduz qualquer build registrado. Os modos `preview` e `reproduce` não publicam.
- **Sem Git submodules** e **sem arquivo de referência fixada.** Nenhuma publicação exige atualizar referências entre repositórios.
- O aviso usa um token com Actions: write só no repositório da aplicação. A leitura do conteúdo privado usa uma deploy key somente leitura, guardada como segredo. Nenhum segredo entra no Git.

---

## 7. Pipelines

| Fluxo | Gatilhos | Etapas | Segredos |
|---|---|---|---|
| **Site** | Mudanças em `packages/`, `site/`, `package.json`, `bun.lock`, e o aviso do repositório editorial ([§6.1](#61-fonte-editorial-e-repositório-de-conteúdo)) | Checkout da aplicação e da fonte editorial com histórico completo → instalação com lockfile congelado → validação de conteúdo e tipos → build Astro, com registro das revisões → índice Pagefind → verificação de links internos → prévia (PR) ou publicação (`main`, só se as revisões ainda forem as pontas) → sincronização dos conteúdos avaliáveis com a API (`main`) | Token de publicação Cloudflare, token interno da API, deploy key de leitura do conteúdo. O aviso usa um token com Actions: write só no repositório da aplicação |
| **API** | Mudanças em `api/`, `packages/contract-api/`, `package.json`, `bun.lock` | Instalação → tipos → testes → migrações D1 → publicação | Token de publicação Cloudflare |
| **Newsletter** | Manual, com identificador da edição e público (`test` ou `subscribers`) | Obtém a edição renderizada → chama o endpoint de envio repetidamente até `completed` | Token interno da API |

**Regra para repositório público:** nenhum log ou artefato de CI contém e-mails, tokens de leitor ou IPs.

**Regra editorial:** nenhuma etapa exige ação do autor além do envio pelo GitHub ([D31](adr/README.md)).

---

## 8. Busca interna

- **Pagefind**, com índice gerado sobre a saída estática no pipeline do site. Sem servidor, sem serviço externo, portável.
- Página `/busca`. Interface implementada pelo Codex sobre a API JavaScript do Pagefind, com o visual do design system.
- Indexa o conteúdo principal de publicações (inclusive partes e etapas de séries), projetos, Business e páginas publicados, além das páginas fixas do sistema que marcam o corpo para busca. Rascunhos nunca entram, porque não geram HTML. Exclui navegação, rodapé e os exemplos do catálogo de demonstração.
- Filtro por coleção.
- Idioma do índice derivado de `defaultLocale`.
- Exige JavaScript. Sem ele, a página explica a indisponibilidade da busca.

---

## 9. SEO e GEO

- Todas as saídas de SEO/GEO derivam do índice editorial único ([contrato de conteúdo §14](contracts/content.md#14-fonte-única-das-saídas)).
- HTML semântico gerado no build, legível sem JavaScript, com autoria e datas visíveis.
- `canonical` absoluto, sitemap com `lastmod`, RSS único (`/rss.xml`) com texto completo.
- JSON-LD com entidades de `@id` estável e `inLanguage`: `WebSite`, `Person`, `Organization` (I³TDM), `Article`/`TechArticle`, `SoftwareSourceCode`/`CreativeWork`, `BreadcrumbList`, `CollectionPage`. Referências alimentam `citation`.
- **Sem `AggregateRating`.**
- `llms.txt` experimental, gerado no build.
- **Rastreadores** em quatro categorias, numa lista única de dados que gera o `robots.txt`:
  1. Busca tradicional: permitir.
  2. Busca e descoberta por IA: permitir.
  3. Acesso a pedido do usuário: permitir.
  4. Treinamento: **pendente** ([P04](adr/README.md)).
- A configuração de bots de IA da zona Cloudflare precisa estar alinhada com a política escolhida antes da publicação.

---

## 10. Dados pessoais e segurança

- Segredos apenas em Cloudflare e GitHub Secrets. `.dev.vars` sempre ignorado pelo Git.
- Logs da API sem IP, e-mail ou token.
- Backups de D1 pela recuperação temporal nativa e por exportação local manual. **Nunca** no repositório ou em artefatos.
- Retenção de cada tipo de registro: [contrato da API, seção 6](contracts/api.md#6-retenção).
- Página `/privacidade` descrevendo avaliações e newsletter, obrigatória antes de ativar a newsletter.

---

## 11. Substituição incremental

**Regras:**
- Substituir um componente não altera conteúdo nem URLs.
- Toda substituição é registrada no registro de decisões e documentada como publicação ligada ao projeto luanmonteiro.com: motivação, hipótese, procedimento, resultado e limitações.

| Componente | Ponto de acoplamento | Substituível por |
|---|---|---|
| Gerador (Astro) | `site/` | Outro gerador que leia a fonte editorial e implemente o catálogo e o mapa de rotas |
| Localização do conteúdo | `CONTENT_DIR` e checkout no pipeline | `content/` local, repositório `luanmonteiro-content` ou outro diretório com a mesma estrutura |
| Renderização editorial | Adaptadores Astro do catálogo | Novos adaptadores. O núcleo em `packages/editorial/` permanece |
| Estilos (Tailwind) | Templates | CSS sobre os mesmos tokens |
| Busca (Pagefind) | Etapa de build + página `/busca` | Outro índice estático ou serviço |
| Bun | Scripts e lockfile | Node + npm/pnpm |
| Hono / Workers | Rotas, configuração do Wrangler | Outro runtime (Hono roda em Bun, Node, Deno) |
| D1 | Adaptadores, migrações | SQLite, libSQL, PostgreSQL |
| Provedor de e-mail | Adaptador `EmailSender` | Qualquer provedor com adaptador ([contrato da API](contracts/api.md)) |
| Hospedagem estática | Configuração do Wrangler, `_headers`, `_redirects` | Qualquer hospedagem estática |
| CI | Workflows | Outro CI chamando os mesmos scripts |

---

## 12. Execução por marcos

### Marco 1: validação visual

**Objetivo:** validar a qualidade visual antes de construir o restante da plataforma.

**Escopo (Codex, com aprovação do autor):**
- Tokens e base tipográfica do design system.
- Layouts `technical` e `project`, e a Home.
- Pipeline de renderização do catálogo, cobrindo os elementos nativos e os componentes usados pela publicação de validação.
- Três páginas com conteúdo real:
  - Home.
  - Uma publicação técnica (OTCC 001, ou outro texto representativo se ela ainda não estiver pronta).
  - Uma página de projeto (Operon Task CE).

**Fora do Marco 1:**
- Layouts `editorial` e `freeform`.
- Restante do catálogo e página de demonstração.
- Busca, widget de estrelas e formulários da newsletter.
- Artefatos de SEO/GEO além do HTML semântico.

**Correção do sistema editorial ([D28–D31](adr/README.md)):** faz parte do Marco 1 e precede a primeira publicação autoral, uma série sobre a construção do luanmonteiro.com. As três páginas passam a vir da fonte editorial, por templates genéricos, sem regressão visual. Ações por agente: [CHANGELOG dos contratos](contracts/CHANGELOG.md).

**Critério de saída:** aprovação do autor sobre a prévia publicada, registrada no registro de decisões. A prévia precisa demonstrar o critério de D31: um conteúdo novo, criado pelo editor web do GitHub, publicado sem terminal.

### Frentes independentes do Marco 1

| Frente | Dono | Escopo | Depende de |
|---|---|---|---|
| Estrutura do monorepo, workspaces e pipelines com prévias | Grok | Raiz, workflows, configurações do Wrangler | Este documento |
| API de avaliações e newsletter, D1, adaptador de e-mail `log` (sem envio real) | Grok | `api/`, `packages/contract-api/` | [Contrato da API](contracts/api.md) |
| README, guia de publicação, organização de `docs/`, rascunho da política de privacidade | Gemini | `docs/guides/`, `docs/operations/`, `README.md` | Contratos |
| Conteúdo de validação e decisões pendentes | Autor | `content/`, [registro de decisões](adr/README.md) | — |

**Ordem de trabalho entre Grok e Codex:** a estrutura do monorepo (Grok) vem primeiro. O Codex começa o Marco 1 sobre ela. Se houver atraso, o Codex pode começar em `site/` e `packages/editorial/` e integrar depois, sem mudança de contrato.

### Marco 2: conclusão da v1

- Layouts `editorial` e `freeform`.
- Catálogo inicial completo e página pública de demonstração.
- Busca.
- Widget de estrelas e páginas da newsletter.
- Sitemap, RSS, JSON-LD, `llms.txt` e `robots.txt`.
- Página de privacidade.

### Antes de apontar o domínio para a v1

Decisões **P04** (rastreadores de treinamento), **P07** (identidade do autor) e **P14** (conteúdo ilustrativo do Marco 1) resolvidas, e configuração de bots da zona Cloudflare verificada.

Antes do primeiro envio real da newsletter: **P01**, **P02** e **P03** resolvidas, registros SPF, DKIM e DMARC publicados e página de privacidade no ar.

---

## 13. Documentos de referência

| Documento | Conteúdo |
|---|---|
| [`contracts/content.md`](contracts/content.md) | Coleções, metadados, pacotes de publicação, URLs, mapa de rotas, páginas livres |
| [`contracts/editorial-catalog.md`](contracts/editorial-catalog.md) | Catálogo, extensão, composições, MDX, contextos de saída |
| [`contracts/api.md`](contracts/api.md) | Endpoints, dados, idempotência, webhooks, adaptadores, retenção |
| [`contracts/CHANGELOG.md`](contracts/CHANGELOG.md) | Mudanças nos contratos e mapeamento de nomes para implementações em andamento |
| [`adr/README.md`](adr/README.md) | Decisões aceitas e pendentes |
| [`adr/0028-editorial-system.md`](adr/0028-editorial-system.md) | Sistema editorial: contexto, decisões D28–D31 e alternativas rejeitadas |
| [`../AGENTS.md`](../AGENTS.md) | Responsabilidades e regras para agentes |

---

## 14. Histórico

| Data | Mudança |
|---|---|
| 2026-12-06 | D26 e D27: páginas fixas do sistema deixam de usar o segmento público como nome de arquivo. `injectRoute` emite o caminho do mapa de rotas a partir de templates em inglês. URLs públicas inalteradas |
| 2026-12-05 | Separação operacional (P12, P13): a fonte editorial passa ao repositório privado `luanmonteiro-content`. O pipeline faz o checkout por `CONTENT_DIR`, registra as duas revisões e publica só as pontas de `main` |
| 2026-12-05 | Sistema editorial (D28–D31): fonte editorial independente via `CONTENT_DIR` e Content Layer, descoberta automática, templates genéricos, rotas automáticas, índice editorial único, séries, relações, assuntos, mídia, rascunhos, metadados mínimos, separação futura do repositório de conteúdo sem submodules, builds reproduzíveis. Stack, API, infraestrutura, D25, D26 e D27 preservados |
| 2026-12-05 | Integração do backend: D25 registra o roteamento na mesma origem. D26, D27 e os contratos permanecem |
| 2026-12-05 | Nomenclatura técnica em inglês, documentação em português, conteúdo e URLs públicas em pt-BR, preparação para internacionalização sem implementação (D26, D27). Documentos renomeados para inglês |
| 2026-12-03 | Consolidação aprovada pelo autor (D24), após revisão de consistência entre os documentos |
| 2026-12-03 | Consolidação da v1 a partir dos documentos de planejamento, com os ajustes finais do autor: busca interna, composições, linha do tempo, catálogo público, avaliações visíveis e validadas, idempotência e webhooks, retenção revisada, provedor de e-mail aberto, workspaces, páginas livres e Marco 1 de validação visual |
