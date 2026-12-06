# Registro de mudanças dos contratos

Mudanças nos contratos de [`content.md`](content.md), [`editorial-catalog.md`](editorial-catalog.md) e [`api.md`](api.md), com o que cada implementação precisa ajustar. As entradas mais recentes vêm primeiro.

---

## 2026-12-06 — Business e apresentações das áreas (D35)

**Decisão:** [D35](../adr/README.md). **Contrato:** [conteúdo §2, §6, §10 e §11](content.md#2-coleções-e-mapa-de-rotas).

A coleção `ventures` passa a se chamar `business`. O diretório é `business/` e o segmento público, definido no mapa de rotas, é `/business/`. O rótulo da interface é Business, no mesmo critério de Open Source. A área reúne negócios, empresas e iniciativas comerciais, próprias ou de terceiros, e não se restringe a negócios do autor. Não há rota de compatibilidade para `/empreendimentos/`: o site ainda não foi publicado. Imagens, dados e arquivos continuam nos pacotes das coleções.

`areas.yaml` guarda as apresentações de `publications`, `projects`, `business`, `openSource` e `subjects`. O texto aparece no cabeçalho da área, também quando ela não tem conteúdos. Sem o arquivo, ou sem uma chave, vale o dicionário `pt-BR`.

---

## 2026-12-06 — Página de contato editorial (D34)

**Decisão:** [D34](../adr/README.md). **Contrato:** [conteúdo §4 e §16](content.md#4-metadados).

A página de contato é uma entrada da coleção `pages`, com `purpose: contact`. O slug fica na fonte editorial e a URL pública é `/{slug}`. O código não reserva nem fixa esse slug. Textos, links e canais mudam no repositório de conteúdo.

`channels` é opcional e só vale com `purpose: contact`. Cada canal tem `label`, `url` (`http`, `https` ou `mailto`) e `group` (`direct` ou `distribution`). Grupos vazios não aparecem. Os títulos dos grupos vêm do dicionário. Menu, rodapé e a seção Contato de `/sobre` apontam para a única página publicada com esse `purpose`. Duas páginas publicadas assim falham o build.

Não há formulário, chat, CAPTCHA, endpoint, persistência nem integração com rede social. A página entra no sitemap e no SEO do índice (`ContactPage`). Não entra na seleção automática da home.

---

## 2026-12-06 — Saída da coleção Recursos e página Sobre (D33)

**Decisão:** [D33](../adr/README.md). **Contrato:** [conteúdo §2, §4, §6 e §11](content.md#2-coleções-e-mapa-de-rotas), [API §1 e §5.1](api.md).

O autor retirou a área Recursos do escopo. A coleção `resources` e o segmento `/recursos/` deixam de existir. Não há coleção substituta nem rota de compatibilidade: o site ainda não foi publicado. As decisões anteriores permanecem no histórico.

Imagens, dados, arquivos e anexos continuam nos pacotes das coleções restantes (`images/`, `data/`, `files/`). A avaliação pública fica nas publicações. A relação `about` passa a ser publicação → projeto.

`/sobre` entra como página fixa do sistema, com texto no dicionário `pt-BR` e rota pelo mapa. O menu Sobre continua podendo apontar para conteúdos editoriais, além dessa página.

---

## 2026-12-06 — Arquivos técnicos das páginas do sistema em inglês (D26, D27)

**Decisões:** [D26 e D27](../adr/README.md). **Arquitetura:** [§5.1](../architecture.md#51-onde-se-usa-cada-idioma). **Contrato:** [conteúdo §13](content.md#13-páginas-livres-em-astro).

A exceção que deixava o nome do arquivo em `site/src/pages/` igual à URL pública contradizia D27 e fazia o segmento em português voltar como nome técnico. As URLs públicas não mudam.

Páginas fixas do sistema (`/busca`, `/privacidade`, `/newsletter` e as subpáginas `/newsletter/confirmar`, `/newsletter/descadastrar`, `/newsletter/verifique-seu-email`) passam a ser templates em inglês. O Astro as publica com `injectRoute`: o `pattern` vem do mapa de rotas e o `entrypoint` é o template. Não há roteador próprio, redirecionamento nem alias. Conteúdos, assuntos e `/catalogo-editorial` continuam em `[...path].astro`. Endpoints de descoberta permanecem rotas por arquivo, porque a URL deles já é técnica.

As subpáginas da newsletter entram no mapa (`newsletterConfirm`, `newsletterCheckEmail`, `newsletterUnsubscribe`). Os valores continuam iguais às constantes públicas do contrato da API.

---

## 2026-12-06 — Extensão editorial Open Source (D32)

**Decisão:** [D32](../adr/README.md). **Contrato:** [conteúdo §4](content.md#4-metadados).

O campo opcional `openSource: true` inclui um registro editorial existente na área `/open-source`, sem duplicar seu conteúdo e sem classificar repositórios automaticamente. `repository`, antes disponível somente em `projects`, passa a ser opcional em todas as coleções; `license` é texto opcional para informar o identificador ou nome da licença. Nenhum dos campos é obrigatório para publicar.

O site agrega somente registros publicados marcados explicitamente. Não há API externa, sincronização, métrica de repositório ou alteração no fluxo de publicação.

---

## 2026-12-05 — Separação do repositório editorial (P12, P13)

**Decisões:** [P12, P13](../adr/README.md). **Arquitetura:** [§6.1](../architecture.md#61-fonte-editorial-e-repositório-de-conteúdo).

O autor pediu a separação. A fonte passa a ser o repositório privado `luanmonteiro-content`, com a mesma estrutura na raiz. Os caminhos de exemplo do contrato deixam de ter o prefixo `content/`, porque esse prefixo era o diretório dentro do repositório da aplicação. Metadados, URLs, validações, coleções e o critério de publicar pelo GitHub não mudam.

O pipeline da aplicação faz o checkout, define `CONTENT_DIR` e registra `appRevision` e `contentRevision`. O detalhe operacional está na arquitetura e em [`docs/operations/infrastructure.md`](../operations/infrastructure.md).

---

## 2026-12-05 — Sistema editorial (D28–D31)

**Decisões:** [D28, D29, D30, D31](../adr/README.md), com contexto e alternativas no [ADR 0028](../adr/0028-editorial-system.md). **Arquitetura:** [§6.1](../architecture.md#61-fonte-editorial-e-repositório-de-conteúdo). **Contratos:** [conteúdo](content.md) (revisão ampla), [catálogo](editorial-catalog.md) e [API](api.md) (esclarecimentos).

### Motivo

O contrato previa conteúdo independente em `content/`. A `integration/v1` mantém metadados e textos em `site/src/data/` e nos templates, e só gera rotas para IDs registrados à mão. Esta mudança corrige a implementação e consolida o modelo editorial. Também fixa o critério do autor: publicar pelo editor web do GitHub, sem terminal.

### O que muda no contrato de conteúdo

| Antes | Depois |
|---|---|
| Conteúdo em `content/`, sem regra de acesso | Fonte editorial lida somente por `CONTENT_DIR` (padrão `content/`), separável em `luanmonteiro-content` |
| Obrigatórios: `title`, `description`, `date`; `status` em projetos; `type` e `file`/`url` em recursos | Obrigatório: só `title`. `description` vem do primeiro parágrafo; `date` vem do primeiro commit; os demais são opcionais |
| `updated` só manual | Continua manual e exibido. O `lastmod` do sitemap vem do último commit do pacote |
| `projects` (publicações, recursos), `venture` (projetos) | `related`, em qualquer coleção, declarado em um lado e calculado no outro; o significado vem do par de coleções |
| — | Séries, partes e etapas por pastas em `publications`, com URLs planas, `order`, anterior/próximo e índice da série |
| — | `subjects`: assuntos em texto livre, com páginas `/assuntos` e `/assuntos/{slug}` |
| `image`/`imageAlt` | Continuam, como compartilhamento. Novos `cover` e `gallery`, independentes. O compartilhamento usa a capa como padrão |
| Rascunhos não publicados | Rascunhos fora de **todas** as saídas, inclusive prévias, manifesto, busca e arquivos do pacote |
| `home.yaml` obrigatório | `home.yaml` opcional (sem ele, os mais recentes), mais `navigation.yaml` opcional |
| Chaves desconhecidas | Falham o build, com sugestão da chave válida mais próxima |
| Links relativos sem regra | Links para arquivos do pacote e para outras entradas viram URLs públicas |
| — | Fonte única das saídas e `build-info.json` com `appRevision` e `contentRevision` |
| — | `assuntos` e `build-info.json` reservados |

`site/CONTRACT-PROPOSAL.md` foi absorvida por D30, com os ajustes registrados no [ADR 0028](../adr/0028-editorial-system.md#ajustes-à-proposta-do-codex-sitecontract-proposalmd).

### O que **não** muda

- URLs públicas existentes, mapa de rotas e slugs.
- Layouts (`editorial`, `technical`, `project`, `freeform`), o visual aprovado no Marco 1 e os componentes do catálogo.
- Stack, API (endpoints, campos, `IDENTIFIER_PATTERN`, `VERSION_PATTERN`), D1, Workers, pipelines e D25, D26 e D27.

### Ações por agente

**Codex** (`site/`, `packages/editorial/`). Faz parte do Marco 1.
1. **Schemas** em `packages/editorial/` (Zod, sem Astro), conforme o [contrato §4–10](content.md#4-metadados), com chaves estritas e mensagens em pt-BR.
2. **Coleções:** criar `site/src/content.config.ts` com `glob()` por coleção na base `{CONTENT_DIR}/{collection}`, padrão `content/` na raiz do repositório, e `file()` para `home.yaml` e `navigation.yaml`. Ignorar `_*`, `.*`, `README.md`, `images/`, `data/` e `files/`. O slug é o nome da pasta ou do arquivo.
3. **Índice editorial único,** só com entradas publicadas: URLs pelo mapa de rotas, `description` derivada, datas do Git no fuso `America/Sao_Paulo`, herança e ordem de séries, ordem de leitura, relações com inversos, assuntos, mídia e padrão de compartilhamento.
4. **Rotas e templates genéricos:**
   - `[...path].astro` e `[collection]/index.astro` passam a ler do índice. O template sai de um mapa `layout → template`.
   - Remover `supportedEntryIds` e a escolha de template por ID.
   - `site-project-page.astro` deixa de existir como template de um conteúdo: o que ele tem de diferente vira seções opcionais do layout `project`, exibidas quando há dados (relações, séries, repositório).
   - `editorial` e `freeform` usam `technical` até o Marco 2.
5. **Retirar conteúdo do código:**
   - Remover `site/src/data/content.ts` e `home.ts`, a entrada `aboutConfig` com ID em `navigation.ts` e o Markdown embutido em `technical-publication.astro`.
   - Fazer a **migração única** desses dados para `content/`, autorizada por D28 na área do autor: OTCC 001, Operon Task CE e luanmonteiro.com, com capas ilustrativas, mais `home.yaml` e `navigation.yaml`. As entradas continuam ilustrativas, como estão (P14). As capas vão para as pastas `images/` dos pacotes.
6. **Séries:** índice da série na página raiz; anterior, próximo e posição ("Parte N", "Etapa N", rótulos do dicionário) nas demais; `hasPart` e `isPartOf` com `position`.
7. **Arquivos e links:**
   - imagens pela otimização do Astro (`image()`);
   - `files/` e `data/` publicados sob a URL pública, só para entradas publicadas;
   - links relativos resolvidos para URLs públicas.
8. **Rascunhos** fora de todas as saídas; marcação visível só no servidor de desenvolvimento.
9. **Saídas derivadas do índice:**
   - `sitemap.xml.ts`, com `lastmod` do Git;
   - `rateable-content.json.ts`, com `version` = `contentRevision` em vez de `GITHUB_SHA` ou hash;
   - páginas de assunto;
   - `build-info.json`.

   RSS, JSON-LD e `llms.txt` (Marco 2) nascem consumindo o mesmo índice.
10. **Assuntos** a partir de `subjects` em texto livre: o slug é derivado, e o rótulo é o da entrada mais antiga.
11. **Exemplos** em `content/_templates/`: publicação mínima, série com parte e etapa, projeto. São só arquivos para copiar.
12. Remover `site/CONTRACT-PROPOSAL.md`, já absorvida. Atualizar `site/TECHNICAL-NAMING-REVIEW.md`, se mantido.
13. **Aceitação, na prévia:**
    - Um arquivo novo com só `title` em `content/publications/` aparece na página, na listagem, na home automática, no sitemap, no índice Pagefind e no manifesto, sem nenhuma mudança de código.
    - Uma série de exemplo mostra o índice e o anterior/próximo.
    - Um rascunho não aparece em nenhuma saída.
    - As três páginas do Marco 1 não têm regressão visual.

**Grok** (pipelines, raiz, testes):
1. `site.yml`: checkout com `fetch-depth: 0`. Passar `CONTENT_DIR`, `CONTENT_REVISION` e `APP_REVISION` ao build. Mostrar as duas revisões no resumo do job, sem dados pessoais.
2. `scripts/check-boundaries.ts`:
   - a fonte editorial não contém código nem `package.json`;
   - `site/` e `packages/` não contêm identificadores literais de conteúdo (`publications/…`, `projects/…` etc.) fora de testes e fixtures;
   - o site não lê `content/` por caminho fixo.
3. `scripts/site/validate-content-names.ts`: a validação do conteúdo passa a ser do build. Remover as regras duplicadas, ou manter só o que o build não cobre.
4. **Fixture de conteúdo** em `tests/fixtures/content/` (publicação mínima, série, rascunho, relação, assunto) e um teste de build com `CONTENT_DIR` apontando para ela. Isso prova que o site não depende da localização de `content/`.
5. `site:sync` envia o manifesto como está. A `version` já vem do build.
6. **Depois de P12, não agora:** implementar P13 (disparo entre repositórios, prévias de PR de conteúdo, `workflow_dispatch` com `appRef` e `contentRef`).

**Gemini** (`docs/guides/`, `README.md`):
1. Escrever o guia de publicação pelo editor web do GitHub, sem terminal:
   - publicação mínima;
   - imagens e arquivos;
   - série, parte e etapa;
   - assuntos e relações;
   - rascunho e prévia por PR;
   - quando informar `date`.
2. Escrever, sob aprovação do autor, a série sobre a construção do luanmonteiro.com, a primeira publicação autoral. Ela é publicada depois que o Codex entregar a correção.

**Autor:** decidir P12 e P14; aprovar a prévia segundo o critério de D31.

### Ordem

1. Codex implementa a correção sobre `integration/v1`. Grok faz os itens 1 a 5 em paralelo. Os arquivos não se sobrepõem, exceto `tests/` (Grok), que o Codex não edita.
2. Gemini escreve o guia a partir do contrato. Exemplos e prints são validados na prévia do Codex.
3. A primeira série é publicada pelo editor web do GitHub, como teste do critério de D31.

---

## 2026-12-05 — Integração do backend e registro de D25

**Decisão:** [D25](../adr/README.md), conciliada com D26 e D27. A superfície da API não muda.

A frase de viabilidade em [api.md §1](api.md#1-convenções) deixa de apontar para P11 e passa a apontar para D25. P11 sai das decisões delegadas porque D25 a responde. A confirmação com tráfego real continua pendente da zona `luanmonteiro.com` na conta e de autorização explícita de publicação.

P08 permanece delegada. A nota do servidor entra no registro: `auto-trailing-slash` e `404-page`, com listagens e conteúdo nos segmentos públicos do mapa de rotas. O `canonical` e o sitemap continuam com o Codex.

A instrução anterior desta mesma data, de descartar D25 e reapresentá-la só como proposta, fica cumprida de outro modo: o conteúdo foi preservado nos ADRs consolidados, sem reverter D26 e D27 e sem manter o texto antigo dos contratos.

---

## 2026-12-05 — Nomenclatura técnica em inglês e preparação para internacionalização

**Decisões:** [D26 e D27](../adr/README.md). **Arquitetura:** [§5](../architecture.md#5-idiomas-nomenclatura-e-preparação-para-internacionalização).

### Regra

| Elemento | Idioma |
|---|---|
| Código, identificadores, arquivos, diretórios, pacotes, componentes, schemas, chaves de metadados, tabelas, colunas, interfaces, endpoints, campos JSON, códigos, variáveis de ambiente, mensagens técnicas | **Inglês** |
| Documentação textual, fichas, mensagens de commit | **Português** |
| Conteúdo editorial, interface, e-mails aos leitores | **pt-BR**, inicialmente |
| URLs públicas editoriais (segmentos, slugs, páginas do sistema) | **Português, sem alteração** |

Convenções: arquivos e diretórios em kebab-case; chaves, propriedades e JSON em camelCase; SQL em snake_case; variáveis de ambiente em UPPER_SNAKE_CASE; componentes MDX e tipos em PascalCase; valores enumerados em snake_case.

### Origem do erro

| Documento | Trecho | Problema |
|---|---|---|
| `docs/planning/2026-12-03-arquitetura-inicial-revisao-2.md` §0 | "Somente português. Removidos i18n…" | A instrução de não trabalhar em inglês naquele momento foi aplicada como remoção total da internacionalização, sem separar *implementar traduções* de *preparar a arquitetura* |
| Mesmo documento, §4.3, §6, §8 | `conteudo/`, `titulo`, `ArmazenamentoAvaliacoes`, `/api/avaliacoes` | Exemplos técnicos escritos em português, que viraram nomes de fato |
| `docs/planning/2026-12-03-arquitetura-apresentacao-conteudo.md` §6.1 | "Nome: Em português, estável" | Regra explícita de nomes de componentes em português |
| Contratos consolidados de 2026-12-03 (`conteudo.md`, `catalogo-editorial.md`, `api.md`) | Todas as chaves, endpoints, tabelas e interfaces | Consolidaram a nomenclatura em português |
| `AGENTS.md`, seção "Idioma" | "Nomes de domínio no código em português" | Regra sem base em nenhuma instrução do autor: extrapolação de "conteúdo em português" para o código |
| `docs/adr/README.md`, D03 | "Site exclusivamente em português" | Não distinguia conteúdo e interface de preparação para outros idiomas |

Os documentos de `docs/planning/` foram preservados como histórico. Somente o diretório foi renomeado.

### O que **não** muda

- Arquitetura, componentes, fronteiras, responsabilidades e marcos.
- Comportamento, limites, idempotência, retenção e segurança da API.
- **Todas as URLs públicas:** `/publicacoes/…`, `/projetos/…`, `/empreendimentos/…`, `/recursos/…`, `/busca`, `/newsletter`, `/newsletter/confirmar`, `/newsletter/descadastrar`, `/newsletter/verifique-seu-email`, `/privacidade`, `/catalogo-editorial`, `/arquivos/`, `/dados/` nos pacotes, e os arquivos de descoberta.
- Slugs (editoriais, em português).

### Mapeamento — repositório

| Antes | Depois |
|---|---|
| `conteudo/` | `content/` |
| `conteudo/publicacoes/`, `projetos/`, `empreendimentos/`, `recursos/`, `paginas/` | `content/publications/`, `projects/`, `ventures/`, `resources/`, `pages/` |
| `conteudo/_modelos/` | `content/_templates/` |
| Subpastas do pacote `imagens/`, `dados/`, `arquivos/` | `images/`, `data/`, `files/` (URLs públicas continuam `/dados/` e `/arquivos/`) |
| `pacotes/` | `packages/` |
| `pacotes/editorial/componentes/{nome}/` | `packages/editorial/src/components/{name}/` (`schema.ts`, `render.ts`, `styles.css`, `element.ts`, `demo.md`, `README.md`) |
| `pacotes/contrato-api/` | `packages/contract-api/` |
| Workspaces `["pacotes/*", "site", "api"]` | `["packages/*", "site", "api"]` |
| `docs/arquitetura.md` | `docs/architecture.md` |
| `docs/contratos/conteudo.md`, `catalogo-editorial.md`, `api.md` | `docs/contracts/content.md`, `editorial-catalog.md`, `api.md` |
| `docs/planejamento/` | `docs/planning/` (arquivos inalterados) |
| `docs/guias/`, `docs/operacao/` | `docs/guides/`, `docs/operations/` |

### Mapeamento — conteúdo

| Antes | Depois |
|---|---|
| Coleções `publicacoes`, `projetos`, `empreendimentos`, `recursos`, `paginas` | Chaves técnicas `publications`, `projects`, `ventures`, `resources`, `pages` (segmentos públicos inalterados, via mapa de rotas) |
| Identificador `publicacoes/otcc-001` | `publications/otcc-001` |
| `titulo`, `descricao`, `data`, `atualizado`, `rascunho`, `layout`, `imagem`, `imagem_alt` | `title`, `description`, `date`, `updated`, `draft`, `layout`, `image`, `imageAlt` |
| `layout`: `editorial`, `tecnico`, `projeto`, `livre` | `editorial`, `technical`, `project`, `freeform` |
| Publicações `tipo`: `artigo`, `investigacao`, `documentacao`, `nota` | `type`: `article`, `investigation`, `documentation`, `note` |
| `projetos` (referências), `avaliacao` | `projects`, `rateable` |
| Projetos `situacao`: `planejado`, `ativo`, `pausado`, `encerrado` | `status`: `planned`, `active`, `paused`, `ended` |
| `repositorio`, `site`, `empreendimento` | `repository`, `website`, `venture` |
| Empreendimentos `site`, `fundacao` | `website`, `founded` |
| Recursos `tipo`: `arquivo`, `ferramenta`, `referencia`, `material` | `type`: `file`, `tool`, `reference`, `material` |
| Recursos `arquivo`, `url` | `file`, `url` |
| `home.yaml`: `introducao`, `destaques`, `ref`, `rotulo` | `intro`, `highlights`, `ref`, `label` |

### Mapeamento — catálogo editorial

| Antes | Depois |
|---|---|
| `figura`, `galeria`, `diagrama`, `grafico`, `metricas`, `comparativo`, `linha-do-tempo`, `referencias`, `arquivos` | `figure`, `gallery`, `diagram`, `chart`, `metrics`, `comparison`, `timeline`, `references`, `downloads` |
| `colunas`, `grade`, `secao` | `columns`, `grid`, `section` |
| MDX `<Colunas><Coluna>`, `<Grade><Item>`, `<Comparativo>`, `<Secao>` | `<Columns><Column>`, `<Grid><GridItem>`, `<Comparison>`, `<Section>` |
| `largura`: `texto`, `larga`, `total` | `width`: `reading`, `wide`, `full` |
| `figura`: `imagem`, `alt`, `legenda`, `credito`, `descricao_longa` | `figure`: `image`, `alt`, `caption`, `credit`, `longDescription` |
| `metricas`: `rotulo`, `valor`, `unidade`, `contexto` | `metrics`: `label`, `value`, `unit`, `context` |
| `linha-do-tempo`: `data`, `titulo`, `texto` | `timeline`: `date`, `title`, `text` |
| `referencias`: `titulo`, `url`, `publicacao` | `references`: `title`, `url`, `source` |
| `colunas`: `conteudo` | `columns`: `content` |
| `grade`: `titulo`, `texto`, `imagem`, `ref`, `url` | `grid`: `title`, `text`, `image`, `ref`, `url` |
| `diagrama`/`grafico`: `descricao`, `tipo`, `titulo`, `dados` | `diagram`/`chart`: `description`, `type`, `title`, `data` |
| Contextos `página`, `feed`, `texto` | `page`, `feed`, `text` |
| Portas: resolver imagem, ler dados, resolver referência | `resolveImage`, `readData`, `resolveReference`, mais `locale` e `t` |

### Mapeamento — API

| Antes | Depois |
|---|---|
| `GET`/`PUT /api/avaliacoes/{coleção}/{slug}` | `GET`/`PUT /api/ratings/{collection}/{slug}` (chave técnica: `/api/ratings/publications/otcc-001`) |
| `POST /api/newsletter/inscricoes` | `POST /api/newsletter/subscriptions` |
| `POST /api/newsletter/confirmacao` | `POST /api/newsletter/confirmation` |
| `POST /api/newsletter/descadastro` | `POST /api/newsletter/unsubscribe` |
| `POST /api/newsletter/webhooks/{provedor}` | `POST /api/newsletter/webhooks/{provider}` |
| `PUT /api/interno/conteudos` | `PUT /api/internal/content` |
| `POST /api/interno/newsletter/envios` | `POST /api/internal/newsletter/sends` |
| `{ "erro": { "codigo", "mensagem" } }` | `{ "error": { "code", "message" } }` |
| Códigos `entrada_invalida`, `nao_autorizado`, `origem_invalida`, `nao_encontrado`, `conflito`, `expirado`, `entrada_muito_grande`, `limite_excedido`, `erro_interno` | `invalid_input`, `unauthorized`, `invalid_origin`, `not_found`, `conflict`, `expired`, `payload_too_large`, `rate_limited`, `internal_error` |
| `conteudo`, `media`, `total` | `content`, `average`, `total` |
| `nota`, `leitor` | `score`, `reader` |
| `email`, `consentimento`, `site` (armadilha) | `email`, `consent`, `website` |
| `versao`, `conteudos[].avaliavel` | `version`, `contents[].rateable` |
| `edicao`, `assunto`, `html`, `texto`, `destino` (`teste` \| `inscritos`) | `edition`, `subject`, `html`, `text`, `audience` (`test` \| `subscribers`) |
| `estado` (`em_andamento` \| `concluido`), `enviados`, `pendentes` | `status` (`in_progress` \| `completed`), `sent`, `pending` |
| Eventos `devolucao_definitiva`, `reclamacao` | `hard_bounce`, `complaint` |
| Tabelas `conteudos`, `avaliacoes`, `limites`, `inscritos`, `supressoes`, `envios`, `entregas`, `eventos_webhook` | `contents`, `ratings`, `rate_limits`, `subscribers`, `suppressions`, `sends`, `deliveries`, `webhook_events` (colunas em [api.md §7](api.md#7-modelo-de-dados)) |
| `ArmazenamentoAvaliacoes`, `CatalogoConteudos`, `LimitadorTaxa`, `ArmazenamentoInscritos`, `EnviadorEmail` | `RatingStore`, `ContentCatalog`, `RateLimiter`, `SubscriberStore`, `EmailSender` |
| Adaptador `registro` | `log` |
| `PROVEDOR_EMAIL` | `EMAIL_PROVIDER` |
| `error.message` em português | Diagnóstico técnico em inglês. A interface traduz `error.code` |

### Preparação para internacionalização (sem implementar funcionalidades)

1. `defaultLocale = "pt-BR"` em configuração única. Dela derivam `lang`, `inLanguage`, a linguagem do RSS e o idioma do índice de busca.
2. Textos de interface em dicionários por idioma. Datas e números formatados com `Intl`.
3. Mapa de rotas: chave técnica → segmento público por idioma.
4. Identificador de conteúdo no nível do pacote, independente de idioma.
5. `index.{locale}.md` reservado e **rejeitado** na v1.
6. Slugs com formato de código de idioma reservados. `pt-BR` permanece na raiz.
7. E-mails transacionais em modelos por idioma (`pt-BR`).

### Ações por agente

**Codex** (`site/`, `packages/editorial/`):
1. Mover `pacotes/editorial/` para `packages/editorial/`. Não editar o `package.json` da raiz (área do Grok).
2. Aplicar os mapeamentos de conteúdo e catálogo nos schemas e componentes existentes. Por exemplo, as propriedades atuais de `figure`, `metrics`, `timeline` e `references` estão em português.
3. Criar o mapa de rotas com os segmentos públicos atuais e verificar que nenhuma URL pública mudou.
4. Mover os textos de interface para o dicionário `pt-BR` e derivar `lang` de `defaultLocale`.
5. Adicionar às validações: slugs com formato de código de idioma e arquivos `index.{locale}.*`.
6. A proposta em `site/CONTRACT-PROPOSAL.md` está fora desta mudança e continua pendente de revisão. Ao reescrevê-la, use os novos nomes (`image`, `imageAlt`, `gallery`).

**Grok** (`api/`, `packages/contract-api/`, raiz, workflows):
1. A implementação em andamento já segue a maior parte deste contrato: rotas, JSON, códigos, SQL, interfaces, `EMAIL_PROVIDER` e adaptador `log`. Faltam:
   - trocar as chaves de coleção em `COLLECTIONS` e `IDENTIFIER_PATTERN` por `publications`, `projects`, `ventures`, `resources`, `pages`;
   - **voltar as páginas públicas da newsletter para português** (`/newsletter/verifique-seu-email`, `/newsletter/confirmar`, `/newsletter/descadastrar`). Os endpoints da API continuam em inglês;
   - deixar os textos dos e-mails transacionais em `pt-BR`, em módulo de modelos por idioma, e manter `error.message` em inglês.
2. Remover os duplicados em português (`pacotes/`, `testes/`, `0001_inicial.sql`, `api/src/{dominio,adaptadores,rotas,plataforma}`, `scripts/verificar-fronteiras.ts` e equivalentes).
3. Não criar arquivos em `packages/editorial/` (área do Codex). O glob `packages/*` funciona sem ele.
4. Atualizar os gatilhos dos workflows para `content/` e `packages/`.
5. **Conflito previsto:** as alterações locais em `AGENTS.md` e `docs/adr/README.md` (D25 e a nota em P08) conflitam com esta mudança. Na integração do backend, o conteúdo foi preservado nos ADRs consolidados. Ver a entrada «Integração do backend e registro de D25», acima.
6. Mover `docs/operacao/` para `docs/operations/`.

**Gemini** (`README.md`, `docs/guides/`, `docs/operations/`):
1. Usar `docs/guides/` e `docs/operations/` e atualizar os links para os novos caminhos de `docs/`.
2. Manter o texto em português. Exemplos de metadados e componentes usam as chaves em inglês.

### Ordem para evitar conflitos

1. Todos fazem rebase das branches sobre `main` com esta mudança.
2. Grok integra primeiro a estrutura da raiz (`package.json`, workspaces, `packages/contract-api/`, workflows).
3. Codex faz rebase sobre essa integração e integra `packages/editorial/` e `site/`.
4. Gemini integra a documentação a qualquer momento: não há sobreposição de arquivos.
5. Nenhum agente edita `AGENTS.md`, `docs/architecture.md`, `docs/contracts/` ou `docs/adr/`. Mudanças nesses arquivos passam pelo fluxo de contratos.

---

## 2026-12-03 — Versão inicial

Contratos de conteúdo, catálogo editorial e API aceitos (D24).
