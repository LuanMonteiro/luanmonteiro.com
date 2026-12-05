# AGENTS.md

Regras para agentes que trabalham neste repositório. Antes de qualquer mudança, leia [`docs/architecture.md`](docs/architecture.md), o contrato correspondente em [`docs/contracts/`](docs/contracts/) e o [CHANGELOG dos contratos](docs/contracts/CHANGELOG.md).

## Responsabilidades

| Agente | Papel | Áreas |
|---|---|---|
| **Claude** | Planejamento e arquitetura | `docs/architecture.md`, `docs/contracts/`, `docs/adr/`, `docs/planning/`, `AGENTS.md` |
| **Codex** | Desenvolvimento e implementação visual | `site/`, `packages/editorial/` |
| **Grok** | Implementação operacional, automação e testes | `api/`, `packages/contract-api/`, `.github/workflows/`, configurações do Wrangler, `package.json` e `bun.lock` da raiz, infraestrutura de testes |
| **Gemini** | Documentação online e do repositório | `README.md`, `docs/guides/`, `docs/operations/` (com insumos técnicos do Grok), revisão textual das fichas do catálogo, publicações sobre o próprio projeto (com aprovação do autor) |
| **Autor** | Aprovação e conteúdo | `content/`, decisões pendentes |

- Mudanças fora da própria área se limitam a correções triviais e são explicadas na descrição do PR.
- Uma necessidade em outra área vira pedido ao dono da área, não alteração direta.

## Contratos

`docs/contracts/` define as interfaces entre as áreas. Nenhum agente altera um contrato por conta própria. Fluxo:
1. Proposta.
2. Revisão de arquitetura (Claude).
3. Aprovação do autor.
4. Entrada em `docs/adr/README.md` e em `docs/contracts/CHANGELOG.md`.

A implementação acompanha o contrato, nunca o contrário.

## Regras invioláveis

1. Nenhuma API exclusiva do Bun em `site/`, `api/` ou `packages/`.
2. Astro com saída estática, sem adaptador de plataforma.
3. Código de domínio não importa nada da Cloudflare. Plataforma apenas em adaptadores e configuração.
4. Nenhum segredo no repositório. Nenhum e-mail, IP ou token de leitor em logs, artefatos ou commits. O repositório e os logs de CI são públicos.
5. Conteúdo: Markdown padrão; MDX sem `import`, `export` ou expressões; sem HTML bruto em Markdown; toda imagem com texto alternativo.
6. Nenhum componente, estilo ou script dentro de `content/`. Necessidade nova vira proposta de componente para o catálogo.
7. Slugs publicados e URLs públicas não mudam.
8. Nenhuma tecnologia ou dependência estrutural nova sem entrada no registro de decisões.
9. O build deve falhar com mensagem clara diante de conteúdo inválido. Nunca relaxar uma validação para fazer o build passar.
10. Nenhum texto de interface fixado em componentes ou na API. Os textos vêm dos dicionários por idioma (`pt-BR`).

## Idiomas e nomenclatura

Detalhes em [`docs/architecture.md` §5](docs/architecture.md#5-idiomas-nomenclatura-e-preparação-para-internacionalização).

- **Inglês:** código-fonte e identificadores; arquivos, diretórios, pacotes e componentes; schemas, chaves de metadados, tabelas, colunas, interfaces, endpoints, campos JSON, códigos de erro, variáveis de ambiente, mensagens técnicas e logs.
- **Português:** documentação textual, fichas dos componentes, mensagens de commit e descrições de PR.
- **pt-BR (inicialmente):** conteúdo editorial, interface do site, e-mails aos leitores e mensagens de validação para autores.
- **URLs públicas editoriais em português**, via mapa de rotas. Chaves técnicas nunca aparecem em URLs públicas. Exceção: arquivos de rota em `site/src/pages/` cujo nome é a própria URL pública.
- **Preparação para outros idiomas, sem implementação:** nada de traduções, seletor de idioma, rotas alternativas ou `hreflang` até decisão do autor.
- **Convenções:** kebab-case para arquivos e diretórios; camelCase para chaves, propriedades e JSON; snake_case para SQL e valores enumerados; UPPER_SNAKE_CASE para variáveis de ambiente; PascalCase para componentes MDX e tipos.

## Fluxo de trabalho

- Toda mudança entra por PR, com prévia publicada para mudanças em `site/` ou `content/`.
- O PR indica qual contrato ou decisão implementa.
- Marco atual: **Marco 1 (validação visual)**. Não implementar itens do Marco 2 antes da aprovação, exceto nas frentes independentes listadas em [`docs/architecture.md` §12](docs/architecture.md#12-execução-por-marcos).
