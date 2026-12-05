# AGENTS.md

Regras para agentes que trabalham neste repositório. Antes de qualquer mudança, leia [`docs/architecture.md`](docs/architecture.md) e o contrato correspondente em [`docs/contracts/`](docs/contracts/).

## Responsabilidades

| Agente | Papel | Áreas |
|---|---|---|
| **Claude** | Planejamento e arquitetura | `docs/architecture.md`, `docs/contracts/`, `docs/adr/`, `docs/planning/` |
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
4. Entrada em `docs/adr/README.md`.

A implementação acompanha o contrato, nunca o contrário.

## Regras invioláveis

1. Nenhuma API exclusiva do Bun em `site/`, `api/` ou `packages/`.
2. Astro com saída estática, sem adaptador de plataforma.
3. Código de domínio não importa nada da Cloudflare. Plataforma apenas em adaptadores e configuração.
4. Nenhum segredo no repositório. Nenhum e-mail, IP ou token de leitor em logs, artefatos ou commits. O repositório e os logs de CI são públicos.
5. Conteúdo: Markdown padrão; MDX sem `import`, `export` ou expressões; sem HTML bruto em Markdown; toda imagem com texto alternativo.
6. Nenhum componente, estilo ou script dentro de `content/`. Necessidade nova vira proposta de componente para o catálogo.
7. Slugs publicados não mudam.
8. Nenhuma tecnologia ou dependência estrutural nova sem entrada no registro de decisões.
9. O build deve falhar com mensagem clara diante de conteúdo inválido. Nunca relaxar uma validação para fazer o build passar.

## Idioma

- Conteúdo editorial, interface apresentada ao leitor e e-mails transacionais em **português brasileiro** (`pt-BR`).
- Documentação textual e mensagens de commit em **português**.
- Código e identificadores técnicos em **inglês**: pastas, arquivos, pacotes, tipos, funções, SQL, endpoints, campos JSON, códigos de erro e variáveis.
- `error.message` é diagnóstico técnico em inglês. A interface traduz `error.code` e não exibe `message`.
- URLs públicas editoriais permanecem em português (`/publicacoes`, `/projetos`, `/empreendimentos`, `/recursos`, `/paginas`, `/newsletter/confirmar`, `/newsletter/descadastrar`, `/newsletter/verifique-seu-email`, `/arquivos/`, `/dados/`).
- A chave técnica da coleção é `publications`, `projects`, `ventures`, `resources`, `pages`. Não há alias com o nome antigo.
- Os contratos desta branch ainda descrevem a nomenclatura técnica antiga. Até a revisão deles, a implementação em inglês prevalece. O registro está em [`docs/operations/technical-naming.md`](docs/operations/technical-naming.md). Não copie esses nomes para o código e não altere os contratos por conta própria.

## Fluxo de trabalho

- Toda mudança entra por PR, com prévia publicada para mudanças em `site/` ou `content/`.
- O PR indica qual contrato ou decisão implementa.
- Marco atual: **Marco 1 (validação visual)**. Não implementar itens do Marco 2 antes da aprovação, exceto nas frentes independentes listadas em [`docs/architecture.md` §11](docs/architecture.md#11-execução-por-marcos).
