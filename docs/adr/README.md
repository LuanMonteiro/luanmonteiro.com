# Registro de decisões

Índice das decisões de arquitetura. Decisões que precisarem de contexto extenso ganham arquivo próprio nesta pasta (`NNNN-titulo.md`), referenciado aqui.

**Status:**
- **Aceita:** aprovada pelo autor.
- **Pendente:** aguardando o autor. Tem um padrão provisório e indica o que bloqueia.
- **Delegada:** cabe ao agente indicado, dentro de critérios definidos. Registrada aqui quando tomada.

**Alterar uma decisão aceita:** proposta → revisão de arquitetura (Claude) → aprovação do autor → nova linha neste registro, marcando a anterior como substituída.

---

## Aceitas

| ID | Decisão | Data | Referência |
|---|---|---|---|
| D01 | Conteúdo como ativo durável, saída estática por padrão, plataforma substituível | 2026-12-03 | [Arquitetura §1](../arquitetura.md#1-princípios) |
| D02 | Tecnologias: Astro, TypeScript, Bun (desenvolvimento), Tailwind CSS, React sob demanda, Hono, Workers + Static Assets, D1, GitHub | 2026-12-03 | [Arquitetura §4](../arquitetura.md#4-tecnologias-e-regras-de-uso) |
| D03 | Site exclusivamente em português | 2026-12-03 | — |
| D04 | Astro com saída estática pura, sem adaptador de plataforma | 2026-12-03 | [Arquitetura §4](../arquitetura.md#4-tecnologias-e-regras-de-uso) |
| D05 | Dois Workers (site e API), API em `/api/*` na mesma origem (viabilidade do roteamento: P11) | 2026-12-03 | [Arquitetura §2](../arquitetura.md#2-visão-geral) |
| D06 | API em camadas: rotas, domínio e adaptadores | 2026-12-03 | [Contrato da API §8](../contratos/api.md#8-adaptadores) |
| D07 | Monorepo com workspaces do Bun: `pacotes/*`, `site`, `api`; pacotes exportam código-fonte TypeScript | 2026-12-03 | [Arquitetura §5](../arquitetura.md#5-repositório-e-workspaces) |
| D08 | Modelo de conteúdo, relações calculadas, URLs sem data, slugs imutáveis | 2026-12-03 | [Contrato de conteúdo](../contratos/conteudo.md) |
| D09 | Catálogo editorial independente do Astro, extensível sem framework próprio | 2026-12-03 | [Catálogo §2](../contratos/catalogo-editorial.md#2-mecanismo-de-extensão-sem-framework-próprio) |
| D10 | Markdown com blocos YAML como extensão única; MDX opcional sem código; páginas livres com liberdade total | 2026-12-03 | [Catálogo §3 e §5](../contratos/catalogo-editorial.md) |
| D11 | Pacotes de publicação autocontidos (texto, imagens, dados, arquivos) | 2026-12-03 | [Contrato de conteúdo §2](../contratos/conteudo.md#2-identificação-e-pacotes) |
| D12 | Layouts editorial, técnico, projeto e livre; larguras texto, larga e total; componentes de composição | 2026-12-03 | [Catálogo §6](../contratos/catalogo-editorial.md#6-larguras-e-composições) |
| D13 | Linha do tempo no conjunto inicial de componentes | 2026-12-03 | [Catálogo §7](../contratos/catalogo-editorial.md#7-conjunto-inicial) |
| D14 | Página pública de demonstração do catálogo em `/catalogo-editorial` | 2026-12-03 | [Catálogo §10](../contratos/catalogo-editorial.md#10-página-pública-de-demonstração) |
| D15 | Busca interna estática com Pagefind | 2026-12-03 | [Arquitetura §7](../arquitetura.md#7-busca-interna) |
| D16 | Avaliações anônimas com média e total públicos e voto alterável; existência do conteúdo validada por sincronização a partir do pipeline | 2026-12-03 | [Contrato da API §2 e §5.1](../contratos/api.md) |
| D17 | Newsletter com inscrição, confirmação e descadastro próprios; provedor externo apenas para envio, escolhido por adaptador | 2026-12-03 | [Contrato da API §3 e §8](../contratos/api.md) |
| D18 | Envio idempotente por edição; webhooks autenticados e protegidos contra repetição | 2026-12-03 | [Contrato da API §4 e §5.2](../contratos/api.md) |
| D19 | Retenção mínima de dados, com limpeza diária agendada | 2026-12-03 | [Contrato da API §6](../contratos/api.md#6-retenção) |
| D20 | SEO/GEO: HTML semântico, JSON-LD com `@id` estáveis, RSS completo, sitemap, `llms.txt` experimental, rastreadores por categoria, sem `AggregateRating` | 2026-12-03 | [Arquitetura §8](../arquitetura.md#8-seo-e-geo) |
| D21 | Pipelines separados para site, API e newsletter, incluindo os pacotes nos gatilhos e dependências | 2026-12-03 | [Arquitetura §6](../arquitetura.md#6-pipelines) |
| D22 | Validação visual (Marco 1) antes do restante da plataforma | 2026-12-03 | [Arquitetura §11](../arquitetura.md#11-execução-por-marcos) |
| D23 | Repositório público; licença ainda não definida | 2026-12-03 | P10 |
| D24 | Consolidação arquitetural aprovada: arquitetura, contratos, registro de decisões e `AGENTS.md` passam a ser a referência. Planejamento preservado como histórico | 2026-12-03 | [Arquitetura](../arquitetura.md) |

---

## Pendentes

Nenhuma pendência impede o início das frentes do Marco 1.

| ID | Questão | Padrão provisório | Bloqueia |
|---|---|---|---|
| P01 | Newsletter: edições editoriais próprias ou resumo das novas publicações? Edições arquivadas no site? | A API recebe a edição já renderizada e funciona nos dois modelos | Geração das edições; primeiro envio real |
| P02 | Provedor de envio: Cloudflare, SES, Resend ou Postmark | Adaptador `registro` (não envia) | Primeiro envio real |
| P03 | Endereço remetente e uso de subdomínio dedicado para envio | — | Registros DNS de e-mail; primeiro envio real |
| P04 | Rastreadores de treinamento: permitir, bloquear ou decidir por agente | Lista de dados já separa a categoria; regra final em aberto | `robots.txt` definitivo; publicação do domínio |
| P05 | Material privado: repositório privado separado (recomendado) ou pasta local ignorada | — | Nada técnico |
| P06 | ADRs também publicados como páginas do site? | O site aponta para o GitHub | Nada |
| P07 | Nome da entidade `Person` e perfis oficiais para `sameAs` | Sem `sameAs` | JSON-LD definitivo; publicação do domínio |
| P10 | Licença do código e do conteúdo | Todos os direitos reservados (padrão legal) | Nada técnico |

## Delegadas

| ID | Questão | Responsável | Critérios |
|---|---|---|---|
| P08 | Forma canônica da barra final nas URLs | Codex e Grok, na primeira implementação | Uma única forma, coerente entre build, servidor, `canonical` e sitemap |
| P09 | Ferramentas de gráfico e diagrama no build | Codex | [Catálogo §7](../contratos/catalogo-editorial.md#7-conjunto-inicial) |
| P11 | Precedência entre a rota `/api/*` do Worker da API e o domínio do Worker do site | Grok | Se a configuração com dois Workers não for viável, propor alternativa (Worker único ou subdomínio) antes de implementar |
