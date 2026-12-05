# 0028 — Sistema editorial

- **Decisões:** D28, D29, D30, D31 ([registro](README.md)).
- **Data:** 2026-12-05.
- **Status:** Aceita. Requisitos definidos pelo autor; detalhamento pela revisão de arquitetura (Claude).
- **Contratos afetados:** [conteúdo](../contracts/content.md) (revisão ampla), [catálogo editorial](../contracts/editorial-catalog.md) e [API](../contracts/api.md) (esclarecimentos, sem mudança de formato). Ver o [CHANGELOG](../contracts/CHANGELOG.md).
- **Preserva:** layouts e catálogo editorial existentes, stack (D02), API e infraestrutura, D25, D26 e D27.

## Contexto

O contrato de conteúdo previa uma fonte editorial em `content/`, mas a integração `integration/v1` não a implementou. Uma investigação do Codex confirmou, e a revisão da arquitetura verificou:

- Metadados e textos estão no código: `site/src/data/content.ts`, `home.ts`, `navigation.ts` e o corpo da publicação dentro de `technical-publication.astro`.
- As rotas dependem de IDs registrados à mão (`supportedEntryIds` em `site/src/pages/[...path].astro`). Um conteúdo novo exige editar código.
- Há um template exclusivo de um único conteúdo (`site-project-page.astro`).
- O diretório `content/` não existe.

Publicar exige, hoje, um desenvolvedor. O conteúdo deixou de ser o ativo independente previsto em D01 e D08.

## Decisões

**D28 — Sistema editorial nativo do Astro.**
- A fonte editorial é lida pela Content Layer do Astro: loaders `glob()` por coleção e `file()` para `home.yaml` e `navigation.yaml`, a partir de `CONTENT_DIR`.
- Os schemas ficam em `packages/editorial/` (Zod, sem Astro). `site/src/content.config.ts` apenas os envolve.
- Templates genéricos, selecionados por coleção e layout, com rotas geradas automaticamente.
- Um único índice editorial alimenta todas as saídas.
- A integração oficial `@astrojs/mdx` é admitida para a superfície MDX já aprovada em D10. `@astrojs/rss` e `@astrojs/sitemap` podem ser usados, à escolha do Codex.

**D29 — Aplicação e conteúdo separáveis.**
- O conteúdo é um diretório sem código, com estrutura contratual. Hoje é `content/` neste repositório; no futuro, será o repositório `luanmonteiro-content` (P12).
- Não há submodules nem referência de commit fixada manualmente.
- O build registra as revisões da aplicação e do conteúdo, e um build se reproduz a partir delas.
- O disparo entre repositórios é automático (P13).

**D30 — Modelo editorial.**
- Séries, partes e etapas por pastas, com URLs planas.
- Ordenação por `order`, data e slug.
- Navegação anterior/próxima e índice da série.
- Relações em `related`, declaradas em um lado e calculadas no outro. Substituem `projects` e `venture` e atualizam D08.
- Assuntos abertos.
- Capa, galeria e compartilhamento independentes. Absorve `site/CONTRACT-PROPOSAL.md`, com os ajustes abaixo.
- Rascunhos fora de todas as saídas.
- Datas padrão vindas do Git.

**D31 — Simplicidade editorial.**
- Publicar é escrever Markdown, anexar arquivos se necessário e enviar pelo GitHub. Critério: publicar pelo editor web do GitHub, sem terminal.
- O único metadado obrigatório é `title`.
- Sem CLI, gerador, CMS, painel ou ferramenta de autoria.
- A complexidade fica na aplicação.

## Ajustes à proposta do Codex (`site/CONTRACT-PROPOSAL.md`)

| Proposta | Consolidado | Motivo |
|---|---|---|
| Assuntos como `{ slug, label }` | Texto livre, slug derivado | Menos metadado para o autor |
| `ratio` declarado na imagem | Proporção lida do arquivo | Evita metadado redundante |
| Indicação demonstrativa (`illustrative`) | Removida. Usa-se `caption` | Campo útil só para conteúdo provisório do Marco 1 |
| Capa nunca alimenta o compartilhamento | Os campos continuam independentes, mas o compartilhamento usa a capa como padrão | Valor padrão sem custo editorial. `image` continua prevalecendo |

## Alternativas rejeitadas

| Alternativa | Motivo |
|---|---|
| Leitor de arquivos e registro próprios | É um framework próprio. A Content Layer resolve descoberta, schema, cache e renderização |
| Git submodules | Exigência do autor. Exigiriam atualizar a referência a cada publicação |
| Arquivo com o commit do conteúdo fixado no repositório da aplicação | Exige atualizar referências entre repositórios a cada publicação |
| Conteúdo publicado como pacote npm | Exige versionar e publicar um pacote para cada texto |
| Carregamento do conteúdo em tempo de execução | Contraria a saída estática (D04) |
| URLs aninhadas para séries (`/publicacoes/serie/parte`) | A URL mudaria ao mover uma publicação para dentro ou para fora de uma série, e o identificador da API (`{collection}/{slug}`) teria de mudar |
| Ordem por prefixo numérico no nome da pasta | O número entraria no slug, que é imutável |
| `updated` automático e exibido | Uma correção tipográfica viraria "atualizado em". O Git alimenta só o `lastmod` |
| Categorias fixas | Exigência do autor. Assuntos abertos |
| `title` derivado do primeiro `#` do corpo | Seriam duas formas de fazer a mesma coisa, e o contrato reserva o `h1` ao layout |

## Consequências

- Uma publicação nova não toca código, e o código não conhece nenhum conteúdo específico.
- Os slugs são únicos por coleção, inclusive dentro de séries. Uma colisão aparece no build, com mensagem clara, antes da publicação.
- `date` vem do primeiro commit do arquivo. Rascunhos mantidos por muito tempo devem receber `date` explícito ao serem publicados. O guia de publicação (Gemini) explica isso.
- O pipeline precisa do histórico completo da fonte editorial.
- As URLs de assunto são listagens derivadas, fora da garantia de imutabilidade.
- A separação do repositório (P12) passa a ser só operacional: mover `content/` e ajustar o pipeline. Nenhum arquivo de conteúdo, URL ou código de renderização muda. Executada em 2026-12-05 no repositório privado `luanmonteiro-content` (P12, P13).
