# Registro de mudanças dos contratos

Mudanças nos contratos de [`content.md`](content.md), [`editorial-catalog.md`](editorial-catalog.md) e [`api.md`](api.md), com o que cada implementação precisa ajustar. As entradas mais recentes vêm primeiro.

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
