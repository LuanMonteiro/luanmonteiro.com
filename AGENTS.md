# AGENTS.md

Regras para agentes que trabalham neste repositório. Antes de qualquer mudança, leia [`docs/arquitetura.md`](docs/arquitetura.md) e o contrato correspondente em [`docs/contratos/`](docs/contratos/).

## Responsabilidades

| Agente | Papel | Áreas |
|---|---|---|
| **Claude** | Planejamento e arquitetura | `docs/arquitetura.md`, `docs/contratos/`, `docs/adr/`, `docs/planejamento/` |
| **Codex** | Desenvolvimento e implementação visual | `site/`, `pacotes/editorial/` |
| **Grok** | Implementação operacional, automação e testes | `api/`, `pacotes/contrato-api/`, `.github/workflows/`, configurações do Wrangler, `package.json` e `bun.lock` da raiz, infraestrutura de testes |
| **Gemini** | Documentação online e do repositório | `README.md`, `docs/guias/`, `docs/operacao/` (com insumos técnicos do Grok), revisão textual das fichas do catálogo, publicações sobre o próprio projeto (com aprovação do autor) |
| **Autor** | Aprovação e conteúdo | `conteudo/`, decisões pendentes |

- Mudanças fora da própria área se limitam a correções triviais e são explicadas na descrição do PR.
- Uma necessidade em outra área vira pedido ao dono da área, não alteração direta.

## Contratos

`docs/contratos/` define as interfaces entre as áreas. Nenhum agente altera um contrato por conta própria. Fluxo:
1. Proposta.
2. Revisão de arquitetura (Claude).
3. Aprovação do autor.
4. Entrada em `docs/adr/README.md`.

A implementação acompanha o contrato, nunca o contrário.

## Regras invioláveis

1. Nenhuma API exclusiva do Bun em `site/`, `api/` ou `pacotes/`.
2. Astro com saída estática, sem adaptador de plataforma.
3. Código de domínio não importa nada da Cloudflare. Plataforma apenas em adaptadores e configuração.
4. Nenhum segredo no repositório. Nenhum e-mail, IP ou token de leitor em logs, artefatos ou commits. O repositório e os logs de CI são públicos.
5. Conteúdo: Markdown padrão; MDX sem `import`, `export` ou expressões; sem HTML bruto em Markdown; toda imagem com texto alternativo.
6. Nenhum componente, estilo ou script dentro de `conteudo/`. Necessidade nova vira proposta de componente para o catálogo.
7. Slugs publicados não mudam.
8. Nenhuma tecnologia ou dependência estrutural nova sem entrada no registro de decisões.
9. O build deve falhar com mensagem clara diante de conteúdo inválido. Nunca relaxar uma validação para fazer o build passar.

## Idioma

- Conteúdo, documentação, mensagens ao usuário e mensagens de commit em **português**.
- Nomes de domínio no código em português, alinhados aos contratos (`avaliacoes`, `inscritos`, `edicao`). Termos técnicos consagrados podem permanecer em inglês.

## Fluxo de trabalho

- Toda mudança entra por PR, com prévia publicada para mudanças em `site/` ou `conteudo/`.
- O PR indica qual contrato ou decisão implementa.
- Marco atual: **Marco 1 (validação visual)**. Não implementar itens do Marco 2 antes da aprovação, exceto nas frentes independentes listadas em [`docs/arquitetura.md` §11](docs/arquitetura.md#11-execução-por-marcos).
