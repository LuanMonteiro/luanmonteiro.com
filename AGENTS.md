# AGENTS.md

Regras para agentes que trabalham neste repositório. Antes de qualquer mudança, leia [`docs/architecture.md`](docs/architecture.md), o contrato correspondente em [`docs/contracts/`](docs/contracts/) e o [CHANGELOG dos contratos](docs/contracts/CHANGELOG.md). Para o sistema editorial, leia também o [ADR 0028](docs/adr/0028-editorial-system.md).

## Responsabilidades

| Agente | Papel | Áreas |
|---|---|---|
| **Claude** | Planejamento e arquitetura | `docs/architecture.md`, `docs/contracts/`, `docs/adr/`, `docs/planning/`, `AGENTS.md` |
| **Codex** | Desenvolvimento e implementação visual | `site/`, `packages/editorial/` |
| **Grok** | Implementação operacional, automação e testes | `api/`, `packages/contract-api/`, `.github/workflows/`, configurações do Wrangler, `package.json` e `bun.lock` da raiz, infraestrutura de testes |
| **Gemini** | Documentação online e do repositório | `README.md`, `docs/guides/`, `docs/operations/` (com insumos técnicos do Grok), revisão textual das fichas do catálogo, publicações sobre o próprio projeto (com aprovação do autor) |
| **Autor** | Aprovação e conteúdo | repositório `luanmonteiro-content` (fonte editorial), decisões pendentes |

- Mudanças fora da própria área se limitam a correções triviais e são explicadas na descrição do PR.
- Uma necessidade em outra área vira pedido ao dono da área, não alteração direta.
- Exceção registrada: a migração única dos dados do Marco 1 de `site/src/data/` e dos templates para `content/` é feita pelo Codex, autorizada por D28.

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
11. **Publicar é escrever.** Markdown e arquivos ao lado, enviados pelo GitHub, inclusive pelo editor web, sem terminal. Nenhuma mudança pode exigir do autor comando, registro manual, edição de código, configuração extensa ou atualização de referências entre repositórios. Único metadado obrigatório: `title`. Sem CLI, gerador, CMS, painel ou ferramenta de autoria (D31).
12. **O código não conhece conteúdo específico.** Nenhum identificador, slug ou caminho de conteúdo em `site/` ou `packages/` fora de testes e fixtures. Templates escolhidos por coleção e layout; rotas, listagens, relações e séries vêm da fonte editorial (D28).
13. **Uma fonte, todas as saídas.** A aplicação lê o conteúdo somente por `CONTENT_DIR`, pela Content Layer do Astro, sem Git submodules. Páginas, listagens, RSS, sitemap, JSON-LD, `llms.txt`, Pagefind e manifesto de avaliações derivam do mesmo índice editorial. Rascunhos não entram em nenhuma saída (D28–D30).

## Idiomas e nomenclatura

Detalhes em [`docs/architecture.md` §5](docs/architecture.md#5-idiomas-nomenclatura-e-preparação-para-internacionalização).

- **Inglês:** código-fonte e identificadores; arquivos, diretórios, pacotes e componentes; schemas, chaves de metadados, tabelas, colunas, interfaces, endpoints, campos JSON, códigos de erro, variáveis de ambiente, mensagens técnicas e logs.
- **Português:** documentação textual, fichas dos componentes, mensagens de commit e descrições de PR.
- **pt-BR (inicialmente):** conteúdo editorial, interface do site, e-mails aos leitores e mensagens de validação para autores. A interface continua em português, mas preserva termos técnicos consolidados em inglês quando usados com esse sentido — por exemplo, Open Source, Framework, SDK, API, Webhook, Newsletter, Git, Fork, Pull Request e Deploy. Não faça traduções literais que tornem esses termos artificiais, nem use essa regra como justificativa para redigir a interface inteira em inglês; traduza explicações e linguagem comum ao redor deles.
- **URLs públicas editoriais em português**, via mapa de rotas. Chaves técnicas nunca aparecem em URLs públicas. Arquivos de rota e templates ficam em inglês. Páginas fixas do sistema usam `injectRoute` do Astro: o padrão vem do mapa e o template é inglês. Termos técnicos consolidados podem permanecer em inglês também no segmento público (por exemplo, `/open-source`) quando essa for a forma internacional reconhecida do conceito; isso não muda o idioma pt-BR do restante da interface. Não há roteador próprio, redirecionamento nem segundo endereço. Endpoints de descoberta (`rss.xml`, sitemaps, `llms.txt`, `build-info.json`) mantêm o nome do arquivo porque essa URL pública já é técnica.
- **Preparação para outros idiomas, sem implementação:** nada de traduções, seletor de idioma, rotas alternativas ou `hreflang` até decisão do autor.
- **Convenções:** kebab-case para arquivos e diretórios; camelCase para chaves, propriedades e JSON; snake_case para SQL e valores enumerados; UPPER_SNAKE_CASE para variáveis de ambiente; PascalCase para componentes MDX e tipos.

## Fluxo de trabalho

- Toda mudança entra por PR, com prévia publicada para mudanças em `site/` ou `content/`.
- O PR indica qual contrato ou decisão implementa.
- Marco atual: **Marco 1 (validação visual)**. Não implementar itens do Marco 2 antes da aprovação, exceto nas frentes independentes listadas em [`docs/architecture.md` §12](docs/architecture.md#12-execução-por-marcos).
- A correção do sistema editorial (D28–D31) integra o Marco 1. As ações por agente estão no [CHANGELOG dos contratos](docs/contracts/CHANGELOG.md).
- A coleção `resources` e o segmento `/recursos/` não fazem parte do escopo (D33). Não recriar a coleção, a rota nem um substituto. Os pacotes das coleções restantes continuam com `images/`, `data/` e `files/`.
- A página de contato é editorial (D34): uma entrada de `pages` com `purpose: contact`. O slug não fica no código. Não criar rota de sistema, formulário, endpoint nem integração para ela.
- A coleção técnica `business` usa o segmento público `/business` e o rótulo Business (D35). Não há coleção `ventures` nem rota `/empreendimentos/`. A área não se limita a negócios do autor.
- As apresentações das áreas principais ficam em `areas.yaml` na fonte editorial (D35). Sem o arquivo, vale o dicionário `pt-BR`. Elas aparecem também quando a área não tem conteúdos.
