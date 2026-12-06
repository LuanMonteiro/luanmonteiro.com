# Registro de decisões

Índice das decisões de arquitetura. Decisões que precisarem de contexto extenso ganham arquivo próprio nesta pasta (`NNNN-title.md`), referenciado aqui.

**Status:**
- **Aceita:** aprovada pelo autor.
- **Substituída:** mantida para histórico. Aponta a decisão que a substitui.
- **Pendente:** aguardando o autor. Tem um padrão provisório e indica o que bloqueia.
- **Delegada:** cabe ao agente indicado, dentro de critérios definidos. Registrada aqui quando tomada.

**Alterar uma decisão aceita:** proposta → revisão de arquitetura (Claude) → aprovação do autor → nova linha neste registro, marcando a anterior como substituída. Mudanças de contrato também entram no [CHANGELOG dos contratos](../contracts/CHANGELOG.md).

---

## Aceitas

| ID | Decisão | Data | Referência |
|---|---|---|---|
| D01 | Conteúdo como ativo durável, saída estática por padrão, plataforma substituível | 2026-12-03 | [Arquitetura §1](../architecture.md#1-princípios) |
| D02 | Tecnologias: Astro, TypeScript, Bun (desenvolvimento), Tailwind CSS, React sob demanda, Hono, Workers + Static Assets, D1, GitHub | 2026-12-03 | [Arquitetura §4](../architecture.md#4-tecnologias-e-regras-de-uso) |
| ~~D03~~ | ~~Site exclusivamente em português~~ — **substituída por D26** | 2026-12-03 | — |
| D04 | Astro com saída estática pura, sem adaptador de plataforma | 2026-12-03 | [Arquitetura §4](../architecture.md#4-tecnologias-e-regras-de-uso) |
| D05 | Dois Workers (site e API), API em `/api/*` na mesma origem. Viabilidade registrada em D25 | 2026-12-03 | [Arquitetura §2](../architecture.md#2-visão-geral) |
| D06 | API em camadas: rotas, domínio e adaptadores | 2026-12-03 | [Contrato da API §8](../contracts/api.md#8-adaptadores) |
| D07 | Monorepo com workspaces do Bun: `packages/*`, `site`, `api`; pacotes exportam código-fonte TypeScript (caminhos atualizados em 2026-12-05 por D27) | 2026-12-03 | [Arquitetura §6](../architecture.md#6-repositório-e-workspaces) |
| D08 | Modelo de conteúdo, relações calculadas, URLs sem data, slugs imutáveis. Relações e metadados obrigatórios atualizados por D30 e D31 | 2026-12-03 | [Contrato de conteúdo](../contracts/content.md) |
| D09 | Catálogo editorial independente do Astro, extensível sem framework próprio | 2026-12-03 | [Catálogo §2](../contracts/editorial-catalog.md#2-mecanismo-de-extensão-sem-framework-próprio) |
| D10 | Markdown com blocos YAML como extensão única; MDX opcional sem código; páginas livres com liberdade total | 2026-12-03 | [Catálogo §3 e §5](../contracts/editorial-catalog.md) |
| D11 | Pacotes de publicação autocontidos (texto, imagens, dados, arquivos) | 2026-12-03 | [Contrato de conteúdo §3](../contracts/content.md#3-descoberta-identificação-e-pacotes) |
| D12 | Layouts `editorial`, `technical`, `project` e `freeform`; larguras `reading`, `wide` e `full`; componentes de composição | 2026-12-03 | [Catálogo §6](../contracts/editorial-catalog.md#6-larguras-e-composições) |
| D13 | `timeline` no conjunto inicial de componentes | 2026-12-03 | [Catálogo §7](../contracts/editorial-catalog.md#7-conjunto-inicial) |
| D14 | Página pública de demonstração do catálogo em `/catalogo-editorial` | 2026-12-03 | [Catálogo §10](../contracts/editorial-catalog.md#10-página-pública-de-demonstração) |
| D15 | Busca interna estática com Pagefind | 2026-12-03 | [Arquitetura §8](../architecture.md#8-busca-interna) |
| D16 | Avaliações anônimas com média e total públicos e voto alterável; existência do conteúdo validada por sincronização a partir do pipeline | 2026-12-03 | [Contrato da API §2 e §5.1](../contracts/api.md) |
| D17 | Newsletter com inscrição, confirmação e descadastro próprios; provedor externo apenas para envio, escolhido por adaptador | 2026-12-03 | [Contrato da API §3 e §8](../contracts/api.md) |
| D18 | Envio idempotente por edição; webhooks autenticados e protegidos contra repetição | 2026-12-03 | [Contrato da API §4 e §5.2](../contracts/api.md) |
| D19 | Retenção mínima de dados, com limpeza diária agendada | 2026-12-03 | [Contrato da API §6](../contracts/api.md#6-retenção) |
| D20 | SEO/GEO: HTML semântico, JSON-LD com `@id` estáveis, RSS completo, sitemap, `llms.txt` experimental, rastreadores por categoria, sem `AggregateRating` | 2026-12-03 | [Arquitetura §9](../architecture.md#9-seo-e-geo) |
| D21 | Pipelines separados para site, API e newsletter, incluindo os pacotes nos gatilhos e dependências | 2026-12-03 | [Arquitetura §7](../architecture.md#7-pipelines) |
| D22 | Validação visual (Marco 1) antes do restante da plataforma | 2026-12-03 | [Arquitetura §12](../architecture.md#12-execução-por-marcos) |
| D23 | Repositório público; licença ainda não definida | 2026-12-03 | P10 |
| D24 | Consolidação arquitetural aprovada: arquitetura, contratos, registro de decisões e `AGENTS.md` passam a ser a referência. Planejamento preservado como histórico | 2026-12-03 | [Arquitetura](../architecture.md) |
| D25 | Roteamento na mesma origem com dois Workers: o site é a origem pelo Custom Domain `luanmonteiro.com` (somente assets, sem script); a API usa a Route de zona `luanmonteiro.com/api/*`, mais específica. Routes têm precedência sobre Custom Domains no mesmo hostname. A mesma origem só existe na zona; `workers.dev` e as portas locais não a reproduzem. Confirmação ao vivo pendente da zona na conta e de autorização de publicação. Não altera endpoints, campos nem o modelo de dados da API. Responde P11 | 2026-12-03 | [Arquitetura §2](../architecture.md#2-visão-geral), [Operação](../operations/infrastructure.md) |
| D26 | Conteúdo editorial, interface e e-mails aos leitores inicialmente em pt-BR, com URLs públicas em português e `pt-BR` na raiz. Arquitetura preparada para outros idiomas: `defaultLocale`, dicionários de interface, mapa de rotas, identificador de conteúdo independente de idioma, `index.{locale}.md` e slugs de código de idioma reservados. Sem traduções, seletor, rotas alternativas ou `hreflang` na v1. Substitui D03 | 2026-12-05 | [Arquitetura §5.3](../architecture.md#53-preparação-para-outros-idiomas-sem-implementação) |
| D27 | Nomenclatura técnica em inglês (código, arquivos, diretórios, pacotes, componentes, schemas, metadados, tabelas, colunas, interfaces, endpoints, mensagens técnicas). Documentação textual e commits em português. Corrige a interpretação registrada no CHANGELOG | 2026-12-05 | [Arquitetura §5.1–5.2](../architecture.md#51-onde-se-usa-cada-idioma), [CHANGELOG](../contracts/CHANGELOG.md) |
| D28 | Sistema editorial nativo do Astro. A fonte editorial (`CONTENT_DIR`, padrão `content/`) é lida pela Content Layer (`glob()` e `file()`), com descoberta automática e schemas em `packages/editorial/`. Templates genéricos são escolhidos por coleção e layout, nunca por identificador, e as rotas são geradas automaticamente. Um único índice editorial alimenta páginas, listagens, home, navegação, RSS, sitemap, JSON-LD, `llms.txt`, Pagefind e manifesto de avaliações. Home e navegação ficam em arquivos de dados. Admite `@astrojs/mdx`; `@astrojs/rss` e `@astrojs/sitemap` são opcionais | 2026-12-05 | [ADR 0028](0028-editorial-system.md), [Contrato de conteúdo §1–3, §14](../contracts/content.md) |
| D29 | Aplicação e conteúdo separáveis. O conteúdo é um diretório sem código; no futuro, será o repositório `luanmonteiro-content`. Sem Git submodules e sem referência de commit fixada à mão. O build registra `appRevision` e `contentRevision` e se reproduz a partir delas | 2026-12-05 | [ADR 0028](0028-editorial-system.md), [Arquitetura §6.1](../architecture.md#61-fonte-editorial-e-repositório-de-conteúdo) |
| D30 | Modelo editorial: séries, partes e etapas por pastas, com URLs planas; ordenação por `order`, data e slug; anterior/próximo e índice da série; relações `related` declaradas em um lado (substituem `projects` e `venture`); assuntos abertos; capa, galeria e compartilhamento independentes; rascunhos fora de todas as saídas; datas padrão do Git. Listagens de assunto ficam fora da garantia de URL imutável. Absorve `site/CONTRACT-PROPOSAL.md`, com ajustes | 2026-12-05 | [ADR 0028](0028-editorial-system.md), [Contrato de conteúdo §4–9](../contracts/content.md) |
| D31 | Simplicidade editorial. Publicar é escrever Markdown, anexar arquivos e enviar pelo GitHub; o critério é publicar pelo editor web do GitHub, sem terminal. Único metadado obrigatório: `title`. Sem CLI, gerador, CMS, painel ou ferramenta de autoria. Nenhuma mudança da aplicação pode acrescentar passos ao processo editorial | 2026-12-05 | [ADR 0028](0028-editorial-system.md), [Contrato de conteúdo §0](../contracts/content.md#0-publicar-critério-de-aceitação) |
| D32 | Classificação Open Source opt-in nos registros editoriais, com `openSource`, `repository` e `license` opcionais e agregação automática sem duplicar conteúdo | 2026-12-06 | [Contrato de conteúdo §4](../contracts/content.md#4-metadados), [CHANGELOG](../contracts/CHANGELOG.md) |
| D33 | A coleção Recursos sai do escopo. Não há coleção `resources`, segmento `/recursos/` nem rota de compatibilidade. Imagens, dados e arquivos permanecem nos pacotes das outras coleções. A página `/sobre` é página fixa do sistema | 2026-12-06 | [Contrato de conteúdo §2](../contracts/content.md#2-coleções-e-mapa-de-rotas), [CHANGELOG](../contracts/CHANGELOG.md) |
| D34 | A página de contato é editorial. Uma entrada de `pages` com `purpose: contact` fornece o texto, os links e os canais (`direct` e `distribution`). O slug não fica no código. Sem formulário, endpoint ou integração. No máximo uma página publicada | 2026-12-06 | [Contrato de conteúdo §4](../contracts/content.md#4-metadados), [CHANGELOG](../contracts/CHANGELOG.md) |
| D35 | A coleção `ventures` passa a ser `business`, com segmento público `/business` e rótulo Business. A área inclui negócios próprios ou de terceiros. Não há rota `/empreendimentos/`. As apresentações das áreas principais ficam em `areas.yaml` e aparecem mesmo sem conteúdos | 2026-12-06 | [Contrato de conteúdo §2 e §10](../contracts/content.md#2-coleções-e-mapa-de-rotas), [CHANGELOG](../contracts/CHANGELOG.md) |
| P12 | O conteúdo fica no repositório privado `luanmonteiro-content`, com a estrutura da fonte editorial na raiz. A aplicação não versiona o conteúdo nem uma revisão fixada. O pipeline lê por `CONTENT_DIR`, com deploy key somente leitura. Rascunhos não ficam no repositório público | 2026-12-05 | [Arquitetura §6.1](../architecture.md#61-fonte-editorial-e-repositório-de-conteúdo) |
| P13 | O repositório editorial avisa o fluxo do site com `workflow_dispatch`. O token tem Actions: write só no repositório da aplicação, menor que Contents: write de `repository_dispatch`. Push em `main` pede publicação; pull request pede prévia; outros branches não disparam. A publicação só ocorre se as duas revisões ainda forem as pontas de `main`, no grupo `site-production`, sem cancelar o build em andamento. `workflow_dispatch` com `appRef` e `contentRef` nos modos `preview` e `reproduce` reproduz o build sem publicar revisão antiga | 2026-12-05 | [Arquitetura §6.1](../architecture.md#61-fonte-editorial-e-repositório-de-conteúdo) |

---

## Pendentes

Nenhuma pendência impede o desenvolvimento do Marco 1.

| ID | Questão | Padrão provisório | Bloqueia |
|---|---|---|---|
| P01 | Newsletter: edições editoriais próprias ou resumo das novas publicações? Edições arquivadas no site? | A API recebe a edição já renderizada e funciona nos dois modelos | Geração das edições; primeiro envio real |
| P02 | Provedor de envio: Cloudflare, SES, Resend ou Postmark | Adaptador `log` (não envia) | Primeiro envio real |
| P03 | Endereço remetente e uso de subdomínio dedicado para envio | — | Registros DNS de e-mail; primeiro envio real |
| P04 | Rastreadores de treinamento: permitir, bloquear ou decidir por agente | Lista de dados já separa a categoria; regra final em aberto | `robots.txt` definitivo; publicação do domínio |
| P05 | Material privado: repositório privado separado (recomendado) ou pasta local ignorada | — | Nada técnico |
| P06 | ADRs também publicados como páginas do site? | O site aponta para o GitHub | Nada |
| P07 | Nome da entidade `Person` e perfis oficiais para `sameAs` | Sem `sameAs` | JSON-LD definitivo; publicação do domínio |
| P10 | Licença do código e do conteúdo | Todos os direitos reservados (padrão legal) | Nada técnico |
| P14 | Conteúdo ilustrativo do Marco 1 (OTCC 001 e Operon Task CE, com textos e capas demonstrativos) | Migrado para `luanmonteiro-content`, publicado nas prévias | Publicação do domínio: antes dela, substituir por texto real ou marcar `draft: true` |

## Delegadas

| ID | Questão | Responsável | Critérios |
|---|---|---|---|
| P08 | Forma canônica da barra final nas URLs | Codex e Grok, na primeira implementação | Uma única forma, coerente entre build, servidor, `canonical` e sitemap. Servidor (Grok, 2026-12-05), ainda em aberto no conjunto: `assets.html_handling` = `auto-trailing-slash` e `not_found_handling` = `404-page`. Listagens `/{segmento}/` em `index.html`; conteúdo `/{segmento}/{slug}` em `{slug}.html`, com os segmentos públicos do mapa de rotas. O `canonical` e o sitemap continuam com o Codex. P08 não está aceita |
| P09 | Ferramentas de gráfico e diagrama no build | Codex | [Catálogo §7](../contracts/editorial-catalog.md#7-conjunto-inicial) |
