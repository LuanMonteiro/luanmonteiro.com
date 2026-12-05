# Arquitetura inicial — luanmonteiro.com (revisão 2)

- **Data:** 2026-12-03
- **Status:** Consolidada em [`docs/architecture.md`](../architecture.md) e [`docs/contracts/`](../contracts/) em 2026-12-03. Mantida como registro do planejamento. Em caso de divergência, prevalecem os documentos consolidados.
- **Escopo:** arquitetura inicial, fronteiras de componentes e estratégia de substituição incremental. Não contém código nem tarefas de desenvolvimento.

---

## 0. O que mudou em relação à revisão 1

| Tema | Revisão 1 | Revisão 2 |
|---|---|---|
| Idioma | Bilíngue PT/EN | **Somente português.** Removidos i18n, `hreflang`, `translationKey`, prefixos de idioma e RSS por idioma |
| Tecnologias | Alternativas em aberto | **Definidas pelo autor:** Astro, TypeScript, Bun, Tailwind CSS, React sob demanda, Hono, Cloudflare Workers + Static Assets, D1, GitHub |
| Hospedagem e DNS | Alternativas em aberto | **Definidos:** domínio já está na Cloudflare e o repositório já existe no GitHub |
| Formato de conteúdo | Markdown puro, evitando MDX | **Markdown estendido por catálogo de componentes, MDX opcional e páginas Astro**, detalhados no documento de [arquitetura de apresentação](2026-12-03-arquitetura-apresentacao-conteudo.md) |
| Estrelas | v1 ou v1.1 | **Na v1**, anônimas, persistidas em D1, independentes do conteúdo estático |
| Newsletter | Serviço completo de terceiros | **Infraestrutura própria** para inscrição, confirmação e descadastro. Provedor externo apenas para envio |
| `llms.txt` | Em aberto | **Incluído**, como experimento |
| Rastreadores | Liberar os de IA | **Separados** em busca/descoberta e treinamento (seção 9.3) |
| Licença | Sugestões | **Não definida** neste momento |
| Conteúdo inicial | OTCC 001 com encaixe incerto | OTCC 001 é **publicação** ligada ao projeto Operon Task CE |

**Mantido da revisão 1:**
- Conteúdo como ativo durável e tecnologia substituível.
- Site estático com um único domínio dinâmico isolado.
- Sem `AggregateRating` em schema.org.
- Destaques da Home em arquivo de configuração.
- Sem tags na v1.
- URLs sem data.
- ADRs em `docs/adr/` e `AGENTS.md` como convenção comum entre agentes.
- Validação no pipeline do GitHub.

---

## 1. Princípios

1. **O conteúdo é o ativo durável.** Conteúdo e URLs sobrevivem a qualquer troca de tecnologia.
2. **Saída estática por padrão.** Tudo o que pode ser gerado no build é gerado no build. O site funciona completo sem a API.
3. **Plataforma como detalhe.** A Cloudflare hospeda, mas não estrutura. Todo acoplamento à plataforma fica em configuração ou em adaptadores, nunca na lógica de domínio nem no conteúdo.
4. **Uma tecnologia entra só quando há necessidade concreta.** Isso vale para React, MDX e qualquer biblioteca futura.
5. **Toda decisão relevante vira registro público.** A evolução do site é conteúdo do próprio site.

---

## 2. Contexto definido

- Repositório público: `github.com/LuanMonteiro/luanmonteiro.com`.
- Domínio `luanmonteiro.com` com DNS na Cloudflare.
- Conteúdo exclusivamente em português.
- Sem painel administrativo, cadastro de usuários, comentários, curtidas ou perfis.
- Primeiros conteúdos:

| Conteúdo | Tipo | Relação |
|---|---|---|
| Operon Task Community Edition | Projeto | — |
| Investigação técnica OTCC 001 | Publicação | Ligada ao projeto Operon Task CE |
| luanmonteiro.com | Projeto | Recebe as publicações sobre arquitetura, automação, decisões e evolução do site |
| I³TDM | Empreendimento | — |

Cada item existe uma única vez. As relações aparecem nas páginas por referência, sem duplicar conteúdo.

---

## 3. Visão geral

```
                         ┌──────────────────────────── GitHub (repositório público) ───────────────────────────┐
                         │  conteudo/        site/ (Astro)        api/ (Hono)        docs/        workflows/   │
                         └───────┬──────────────────┬─────────────────────┬────────────────────────────────────┘
                                 │ build            │                     │ deploy
                                 ▼                  ▼                     ▼
                         ┌──────────────────────────────┐      ┌──────────────────────────────┐
  Leitor / buscadores ──►│ Site estático                │      │ API (Worker + Hono)          │
  rastreadores de IA     │ HTML, RSS, sitemap,          │      │ /api/avaliacoes              │
                         │ JSON-LD, llms.txt, robots    │      │ /api/newsletter              │
                         │ (Workers Static Assets)      │      └───────┬──────────────┬───────┘
                         └──────────────┬───────────────┘              │              │
                                        │ widget de estrelas e         ▼              ▼
                                        │ formulário da newsletter   D1 (SQLite)   Provedor de
                                        └──────────────► /api/* ──►                envio de e-mail
```

**Propriedade central:** o site estático não depende da API para existir. Se a API cair, só as estrelas e a inscrição na newsletter deixam de funcionar. A API não depende do build do site para ser publicada.

---

## 4. Fronteiras de componentes

### 4.1 Conteúdo (`conteudo/`)

- **Responsabilidade:** textos, dados estruturados (YAML/JSON), arquivos de recursos e configuração editorial (destaques da Home).
- **Fica fora de `site/`** de propósito. O Astro lê o conteúdo de uma pasta externa, então outro gerador poderia ler a mesma pasta.
- **Não depende de:** Astro (exceto as páginas livres em `.astro`, ver 5.2), Cloudflare ou API.
- **Contrato:** schemas de metadados por coleção, documentados em `docs/` e validados no build.

### 4.2 Site (`site/`)

- **Responsabilidade:** transformar o conteúdo em HTML estático, além de RSS, sitemap, JSON-LD, `llms.txt`, `robots.txt`, cabeçalhos e redirecionamentos.
- **Saída:** pasta estática pura (`output: 'static'`). **Sem o adaptador Cloudflare do Astro.** É isso que permite publicar a mesma saída em qualquer hospedagem estática.
- **Integração com a API:** só dois pontos, o widget de estrelas e o formulário da newsletter. Ambos conversam com a API por HTTP, por um contrato documentado. Os componentes interativos do catálogo editorial são aprimoramentos no navegador, sem chamadas à API.
- **Não depende de:** D1, Hono ou provedor de e-mail.

### 4.3 API (`api/`)

- **Responsabilidade:** avaliações e newsletter. Nada mais.
- **Estrutura interna em três camadas:**
  - **Rotas (Hono):** HTTP, validação de entrada e respostas.
  - **Domínio:** regras puras em TypeScript. Por exemplo, "um voto por leitor por conteúdo" e "inscrição pendente expira em 48 h". Sem importar nada da plataforma.
  - **Adaptadores:** `ArmazenamentoAvaliacoes`, `ArmazenamentoInscritos` (implementações D1) e `EnviadorEmail` (implementação do provedor escolhido).
- **Não depende de:** conteúdo ou build do site.

### 4.4 Persistência (D1)

- SQLite gerenciado. Migrações em arquivos `.sql` numerados em `api/migrations/`, com SQL compatível com SQLite padrão.
- Acesso só pelos adaptadores da API.
- Contém dados pessoais (e-mails). Por isso **nenhum backup ou exportação vai para o repositório público nem para artefatos de CI**.

### 4.5 Envio de e-mail

- Provedor externo usado **apenas como transporte**: envia o que a API manda e informa devoluções (*bounces*) e reclamações.
- Lista de inscritos, estados, confirmações e descadastros ficam na nossa base, não no provedor.

### 4.6 Pipeline (GitHub)

- GitHub Actions para validar (schemas, links internos, build e tipos) e publicar.
- Publicação do site e da API em fluxos separados, disparados por mudanças nos respectivos diretórios.
- O pipeline fica versionado no repositório, e não na integração Git da Cloudflare. Isso mantém a automação visível, documentável e portável.

### 4.7 Documentação (`docs/`)

- `docs/planejamento/`: documentos como este, em ordem cronológica.
- `docs/adr/`: decisões de arquitetura, uma por arquivo.
- `docs/operacao/`: procedimentos operacionais (consultas às avaliações, envio de edição da newsletter, resposta a abuso).
- `AGENTS.md` na raiz: convenções comuns a Codex, Grok e Gemini.

### 4.8 Organização do repositório (nível arquitetural)

```
/
├── conteudo/            publicacoes/ projetos/ empreendimentos/ recursos/ paginas/ home.yaml
│                        (cada item pode ser uma pasta com texto, imagens, dados e arquivos)
├── pacotes/editorial/   contrato de conteúdo e componentes, núcleo de renderização, tokens (sem Astro)
├── site/                Astro (saída estática): layouts e adaptadores
├── api/                 Hono + adaptadores + migrations/
├── docs/                planejamento/ adr/ operacao/
├── .github/workflows/
├── AGENTS.md
└── package.json         workspaces do Bun (site, api)
```

---

## 5. Avaliação da composição tecnológica

| Tecnologia | Papel | Avaliação | Cuidados |
|---|---|---|---|
| **Astro** | Gerador estático | Adequado. Coleções com schema tipado, referências entre coleções, saída estática pura e integrações oficiais de RSS e sitemap | Usar `output: 'static'` sem adaptador de plataforma |
| **TypeScript** | Linguagem do site e da API | Adequado. Schemas de conteúdo e contrato da API compartilham tipos | Tipos do contrato da API em local único, consumidos pelo site e pela API |
| **Bun** | Runtime de desenvolvimento e gerenciador de pacotes | Adequado para instalação, scripts e testes de lógica pura | **O Bun não roda em produção.** A API roda no runtime de Workers (workerd), inclusive no desenvolvimento local via Wrangler. Regra: **nenhuma API exclusiva do Bun** (`Bun.*`, `bun:sqlite`) no código do site ou da API. Assim Node continua sendo alternativa imediata |
| **Tailwind CSS** | Estilos | Adequado para um design sóbrio com poucos tokens | O plugin de tipografia do próprio Tailwind provavelmente será necessário para o texto longo das publicações. Não é tecnologia nova |
| **React** | Ilhas interativas | **Nenhum componente da v1 exige React.** O widget de estrelas é pequeno o bastante para um script TypeScript sem framework, e o formulário da newsletter funciona como HTML puro | Integração adicionada só quando surgir componente que justifique |
| **Hono** | Rotas da API | Adequado, e reforça a substituibilidade: roda igual em Workers, Bun, Node e Deno | Acesso a D1 e segredos só pelos adaptadores, nunca direto nas rotas |
| **Workers + Static Assets** | Hospedagem do site e da API | Adequado. Requisições servidas como arquivo estático não invocam código | Acoplamento restrito à configuração do Wrangler (seção 11.3) |
| **D1** | Persistência | Adequado ao volume. É SQLite, portanto portável | Migrações em SQL padrão. Sem recursos exclusivos de D1 fora do adaptador |
| **GitHub** | Versionamento, CI/CD, documentação | Adequado | Logs de Actions em repositório público são públicos (seção 10) |

**MDX:** suportado desde a v1 como superfície **opcional**, com regras que preservam a portabilidade (sem `import`, `export` ou expressões). Ver o documento de arquitetura de apresentação.

**Tecnologias que esta arquitetura evita na v1:**
- Turnstile, Queues, KV, R2 e Cron Triggers: serviços Cloudflare adicionais que só entram com necessidade comprovada.
- Bibliotecas de formulário, de estado ou de UI.

### 5.1 Site e API: um Worker ou dois?

| Opção | Vantagens | Desvantagens |
|---|---|---|
| **A. Dois Workers** (site somente com assets; API com Hono), API roteada em `luanmonteiro.com/api/*` | Publicações independentes: publicar conteúdo não republica a API e vice-versa. Falhas isoladas. A saída do site é idêntica à que iria para qualquer outra hospedagem | Duas configurações do Wrangler. Precedência entre a rota da API e o domínio do site precisa ser verificada na implementação |
| B. Um Worker (assets + Hono) | Uma configuração, um deploy | Site e API passam a formar um único artefato. Publicar conteúdo republica a API |

**Recomendação: A.** É a forma mais direta de cumprir "independência em relação ao conteúdo estático".

### 5.2 Formatos de conteúdo e apresentação

**Substituída** pelo documento [Arquitetura de apresentação e renderização de conteúdo](2026-12-03-arquitetura-apresentacao-conteudo.md). Resumo:
- Markdown como formato padrão, estendido por blocos do catálogo de componentes editoriais.
- MDX opcional e sem código.
- Páginas Astro para conteúdos livres.
- Dados, imagens e arquivos mantidos junto a cada conteúdo.
- Catálogo e design tokens em um pacote independente do Astro.

Permanece daqui: atenção ao limite de tamanho por arquivo em Static Assets (atualmente 25 MiB, a confirmar).

---

## 6. Modelo de conteúdo

### 6.1 Coleções

| Coleção | Definição | Metadados específicos (além dos comuns) |
|---|---|---|
| **Publicações** | Artigos, investigações, documentação e outros textos | `projetos` (referências opcionais), `avaliacao` (padrão: ativa) |
| **Projetos** | Iniciativas técnicas, pessoais ou experimentais, com ou sem fins comerciais | `situacao` (ex.: ativo, pausado, encerrado), `repositorio` (opcional), `empreendimento` (referência opcional) |
| **Empreendimentos** | Empresas e iniciativas empresariais | `site` (opcional), `fundacao` (opcional) |
| **Recursos** | Ferramentas, arquivos, materiais, referências e conteúdos disponibilizados | `tipo` (arquivo, ferramenta, referência, material), `arquivo` ou `url`, `projetos` (opcional), `avaliacao` |
| **Páginas livres** | Conteúdos sem template convencional | Markdown com layout simples, ou `.astro` com estrutura livre |

**Metadados comuns:** `titulo`, `descricao`, `data`, `atualizado`, `rascunho`, `layout` (opcional, valores fechados: editorial, técnico, projeto, livre; cada coleção tem um padrão).

- Datas sempre exibidas na página.
- `rascunho: true` impede publicação, mas **o arquivo fica visível no repositório público** (seção 10).

### 6.2 Relações

- Publicação → Projeto: OTCC 001 → Operon Task CE; publicações sobre o site → luanmonteiro.com.
- Recurso → Projeto (opcional).
- Projeto → Empreendimento (opcional).
- **Relações inversas são calculadas no build.** O projeto lista suas publicações e recursos, e o empreendimento lista seus projetos. Nada é declarado nos dois lados.
- Referência a um item inexistente falha o build.

### 6.3 Home

Arquivo `conteudo/home.yaml` com a lista ordenada de referências a qualquer coleção. A validação no build garante que todas as referências existam.

---

## 7. URLs

| Caminho | Conteúdo |
|---|---|
| `/` | Home |
| `/publicacoes/`, `/publicacoes/{slug}` | Publicações |
| `/projetos/`, `/projetos/{slug}` | Projetos |
| `/empreendimentos/`, `/empreendimentos/{slug}` | Empreendimentos |
| `/recursos/`, `/recursos/{slug}` | Recursos |
| `/{slug}` | Páginas livres (ex.: `/newsletter`, `/privacidade`) |
| `/rss.xml`, `/sitemap-index.xml`, `/llms.txt`, `/robots.txt` | Arquivos de descoberta |
| `/api/...` | API (fora do site estático) |

**Política de permanência:**
- O slug é imutável depois de publicado.
- Exceções só com redirecionamento 301 em arquivo `_redirects`. O formato é compartilhado por Cloudflare e Netlify, e é trivial de converter para outros servidores.
- Nomes de seção e `api` são reservados: uma página livre não pode usá-los (validado no build).
- Uma única forma canônica (com ou sem barra final), coerente entre build, servidor, `canonical` e sitemap. Definida em ADR.

---

## 8. Componentes dinâmicos

### 8.1 Avaliações por estrelas

**Experiência:**
- Escala de 1 a 5 ao final de publicações e recursos, desativável por item (`avaliacao: false`).
- Sem cadastro, comentário ou texto livre.
- O widget é um aprimoramento progressivo: sem JavaScript, ou com a API indisponível, ele simplesmente não aparece. A página não é afetada.
- **Sem dados estruturados de avaliação** (mantido da revisão 1).

**Identificação do conteúdo:** `{coleção}/{slug}` (ex.: `publicacoes/otcc-001`). A imutabilidade do slug torna essa chave estável.

**Identificação anônima do leitor e deduplicação:**

| Mecanismo | Função | Dado armazenado |
|---|---|---|
| Token aleatório gerado no navegador (armazenamento local) | Um voto por navegador por conteúdo. Votar de novo **substitui** o voto anterior | Apenas o hash do token |
| Hash do IP com chave secreta rotativa diária | Limite de frequência contra abuso | Contadores de janela curta, apagados em até 48 h |

Por que não usar o IP para deduplicar: IPs compartilhados (redes corporativas, operadoras móveis) fariam leitores legítimos sobrescreverem os votos uns dos outros, e guardar IPs por mais tempo aumenta a exposição à LGPD. O token pode ser contornado limpando o navegador. É uma limitação aceita para um sinal de satisfação, não para uma votação com consequências.

**Proteção básica contra abuso (v1):**
1. Só aceita `POST` da mesma origem (verificação de `Origin` / `Sec-Fetch-Site`).
2. Validação estrita: nota inteira de 1 a 5, identificador no formato esperado, corpo pequeno.
3. Limite de votos por hash de IP por janela de tempo, aplicado em D1.
4. Limpeza oportunista dos contadores expirados durante as próprias gravações (dispensa Cron Trigger).
5. Escalonamento, apenas se houver abuso real: regra de limite de taxa no painel da Cloudflare (configuração, sem código) e, por último, Turnstile.

**Modelo de dados (conceitual):**
- `avaliacoes`: conteúdo, hash do token, nota, criado em, atualizado em. Unicidade em (conteúdo, hash do token).
- `limites`: hash diário do IP, janela, contagem.
- Agregados (média e total) calculados na leitura. No volume esperado, não precisam de tabela própria.

**Consulta pelo autor:** consultas SQL documentadas em `docs/operacao/`, executadas pelo Wrangler. Nenhum painel.

### 8.2 Newsletter (infraestrutura própria + provedor só para envio)

**Avaliação da abordagem:** viável e coerente com a arquitetura. O ciclo de inscrição tem poucas regras e cabe na mesma API e no mesmo D1 das avaliações. O que não vale construir é a **entrega** de e-mail (reputação de IP, autenticação, tratamento de devoluções), e isso fica com o provedor.

| Responsabilidade | Onde fica |
|---|---|
| Formulário de inscrição | Site (HTML puro, funciona sem JavaScript) |
| Inscrição, confirmação, descadastro, estados, supressão | API + D1 |
| Composição da edição | Repositório (texto versionado) |
| Disparo do envio | Ação manual (fluxo no GitHub) que chama um endpoint autenticado da API |
| Transporte do e-mail, devoluções, reclamações | Provedor externo |

**Ciclo de vida do inscrito:**

```
 formulário ──► pendente ──(link de confirmação, até 48 h)──► ativo ──(descadastro)──► removido
                    │                                              │
                    └──(expira)──► descartado                       └──(devolução/reclamação)──► suprimido
```

**Decisões de desenho:**
1. **Confirmação dupla obrigatória** (*double opt-in*).
2. **Links do e-mail não alteram estado via `GET`.** Antivírus e filtros de e-mail abrem links automaticamente. O link leva a uma página com um botão de confirmação, e o botão faz `POST`.
3. **Descadastro em um clique** com os cabeçalhos `List-Unsubscribe` e `List-Unsubscribe-Post` (RFC 8058), hoje exigidos pelos grandes provedores de caixa postal para envios em volume.
4. **Tokens** de confirmação e descadastro aleatórios, guardados apenas como hash.
5. **Descadastro apaga o e-mail.** Fica só um hash na lista de supressão, para impedir reenvio acidental.
6. **Proteção contra uso do formulário para incomodar terceiros** (alguém inscrevendo e-mails alheios): limite por hash de IP e por endereço, campo-armadilha (*honeypot*) e nenhum reenvio de confirmação para endereço pendente dentro da janela.
7. **Dados mínimos:** e-mail, estado, datas e versão do texto de consentimento. Sem IP, sem rastreamento de abertura ou de cliques.
8. **Envio dentro da API, não no CI.** Os logs de GitHub Actions de repositório público são públicos, e a lista de e-mails nunca deve passar por eles. O fluxo do GitHub apenas dispara o envio. A API pagina os inscritos e usa o envio em lote do provedor.
9. **Webhook do provedor** para devoluções definitivas e reclamações, alimentando a supressão. Isso protege a reputação do domínio desde o primeiro envio.

**Requisitos externos:**
- Registros SPF, DKIM e DMARC no DNS da Cloudflare.
- Página `/privacidade` descrevendo os dados das avaliações e da newsletter. Não é ampliação de escopo: é uma consequência obrigatória da coleta de e-mails.

**Limite conhecido:** o envio em lote dentro de uma invocação de Worker tem teto de subrequisições. É suficiente para listas pequenas e médias usando o envio em lote do provedor. Uma fila (Queues ou equivalente) fica registrada como evolução, acionada pelo tamanho real da lista.

**Provedores de envio:**

| Provedor | Observação |
|---|---|
| **Amazon SES** | Menor custo por envio e muito estável. Configuração inicial mais trabalhosa (saída do modo *sandbox*) |
| **Resend** | API simples, envio em lote e webhooks. Configuração rápida |
| **Postmark** | Forte reputação de entrega, separa e-mail transacional de envio em massa. Custo maior |

Os três cabem atrás do mesmo adaptador `EnviadorEmail`, então trocar depois é barato. O serviço de e-mail da própria Cloudflare não é recomendado, porque aumentaria o acoplamento à plataforma.

---

## 9. SEO e GEO

### 9.1 Estrutura

- HTML semântico (`main`, `article`, `header`, `nav`, `time datetime`, hierarquia de títulos coerente). Todo o conteúdo é legível sem JavaScript.
- Autoria e datas de publicação e de atualização visíveis em toda publicação.
- `canonical` absoluto em todas as páginas.
- Relações visíveis e navegáveis: a publicação mostra o projeto, e o projeto lista publicações e recursos. Links internos consistentes ajudam buscadores e motores generativos a montar o mesmo grafo.
- Sitemap com `lastmod` derivado de `atualizado`.
- RSS único (`/rss.xml`) com as publicações e o texto completo.
- Open Graph com imagem padrão na v1.

### 9.2 Dados estruturados (JSON-LD)

| Página | Tipo | Relações |
|---|---|---|
| Todas | `WebSite` | `publisher` → Person |
| Autor (identidade global) | `Person` com `@id` estável | `sameAs` → perfis oficiais; `founder` de I³TDM |
| Empreendimento | `Organization` | `founder` → Person |
| Publicação | `Article` / `TechArticle` | `author` → Person (`@id`); `about` → projeto(s) |
| Projeto | `SoftwareSourceCode` (com repositório) ou `CreativeWork` | `creator` → Person; `codeRepository` quando houver |
| Recurso | `DigitalDocument`, `SoftwareApplication` ou `CreativeWork`, conforme `tipo` | `isPartOf` / `about` → projeto |
| Listagens | `CollectionPage` | — |
| Todas exceto Home | `BreadcrumbList` | — |

As entidades usam `@id` estáveis (ex.: `https://luanmonteiro.com/#pessoa`), referenciados entre páginas em vez de repetidos. É a mesma lógica de não duplicar do modelo de conteúdo, aplicada ao grafo semântico.

### 9.3 Rastreadores: busca e descoberta × treinamento

| Categoria | Função | Exemplos de agentes | Proposta |
|---|---|---|---|
| **Busca tradicional** | Indexação para resultados de busca (inclusive os resumos de IA do Google, que usam o Googlebot) | Googlebot, Bingbot, Applebot, DuckDuckBot | Permitir |
| **Busca e descoberta por IA** | Indexação e consulta para respostas com citação | OAI-SearchBot, Claude-SearchBot, PerplexityBot | Permitir (motivação central de GEO) |
| **Acesso a pedido do usuário** | Busca da página quando um usuário pede ao assistente | ChatGPT-User, Claude-User, Perplexity-User | Permitir (alguns não seguem `robots.txt` por serem ação do usuário) |
| **Treinamento de modelos** | Coleta para treinar modelos | GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, CCBot, Meta-ExternalAgent | **Decisão pendente** (seção 14) |

- A lista de agentes muda com frequência. Ela fica em **um único arquivo de dados**, de onde o `robots.txt` é gerado, com revisão periódica registrada em `docs/operacao/`.
- **Content Signals** (experimental): diretiva `Content-Signal` no `robots.txt` declarando separadamente `search`, `ai-input` e `ai-train`. É proposta recente, sem garantia de respeito. É só texto, portanto independente de plataforma.
- **Atenção à Cloudflare:** a zona pode ter ativos o bloqueio de bots de IA e um `robots.txt` gerenciado, que **sobrepõem ou contradizem** o arquivo do site. A configuração da zona precisa ser verificada e alinhada com a política escolhida, e essa verificação registrada em ADR.
- `robots.txt` é um pedido, não um controle. Bloqueio efetivo exigiria regras na borda e fica fora da v1.

### 9.4 `llms.txt` (experimental)

- Gerado no build em `/llms.txt`: descrição do site, autor, seções e links para os conteúdos principais, com resumo de uma linha cada.
- Tratado publicamente como experimento: hipótese, critério de observação (registros de acesso ao arquivo por agentes) e resultado, documentados no projeto luanmonteiro.com.
- Versões em Markdown de cada página (`.md`) ficam como possível evolução, não na v1.

### 9.5 Fora do site

Google Search Console e Bing Webmaster Tools para medir indexação. São configuração operacional, não código.

---

## 10. Repositório público e material privado

**Riscos de um repositório público:**
- Rascunhos (`rascunho: true`), histórico de commits e branches são públicos.
- Logs e artefatos de GitHub Actions são públicos.
- Exportações de D1 contêm e-mails.

**Regras arquiteturais:**
1. Segredos (chave do provedor de e-mail, chave de rotação de hash, token do endpoint de envio) apenas em segredos da Cloudflare e do GitHub. Arquivos locais de variáveis (`.dev.vars`) sempre ignorados pelo Git.
2. Nenhum dado pessoal em logs de CI, artefatos ou no repositório.
3. Backups de D1 pela recuperação temporal nativa e por exportação local manual, nunca no repositório.
4. O identificador do banco D1 na configuração do Wrangler não é segredo e pode ficar público.

**Onde guardar o que não será publicado:**

| Opção | Avaliação |
|---|---|
| **Repositório privado separado** (rascunhos, notas, material de trabalho), sem nenhuma dependência do build | **Recomendada.** Backup e histórico privados. O texto é movido para o repositório público no momento de publicar |
| Pasta local ignorada pelo Git | Mais simples, mas sem backup nem histórico |
| Submódulo privado | Exige credenciais no CI e complica o build. Não recomendado |

**Licença:** não definida. Até lá, vale o padrão legal (todos os direitos reservados). O código visível não é reutilizável por terceiros sem licença explícita. A decisão será registrada em ADR quando tomada.

---

## 11. Estratégia de substituição incremental

### 11.1 Regras

1. Cada componente tem uma **fronteira explícita** (seção 4) e um **contrato** (schema de conteúdo, contrato HTTP da API, interfaces dos adaptadores).
2. Substituir um componente não pode exigir mudança no conteúdo nem nas URLs.
3. Cada substituição é registrada como **ADR + publicação** ligada ao projeto luanmonteiro.com, no formato de experimento: motivação, hipótese, procedimento, resultado e limitações.
4. Substituições são motivadas por necessidade real (custo, limite, manutenção) ou por **experimento deliberado e declarado** como tal. Ambos são válidos e documentados de forma diferente.

### 11.2 Mapa de substituição

| Componente | Atual | Ponto de acoplamento | Caminho de substituição | Alternativas plausíveis |
|---|---|---|---|---|
| Conteúdo | Markdown/YAML/`.astro`/arquivos | Schemas; páginas `.astro` | Novo gerador lê `conteudo/`. Páginas `.astro` são reescritas | — |
| Gerador estático | Astro | `site/` inteiro | Reimplementar `site/` mantendo URLs, schemas e saída | Hugo, Eleventy |
| Estilos | Tailwind CSS | Classes nos templates | Reescrita gradual dos templates | CSS puro com variáveis |
| Interatividade | TypeScript sem framework | Widget de estrelas | Isolado em um componente | React (quando necessário), Web Component |
| Runtime de desenvolvimento | Bun | Scripts e lockfile | Sem APIs exclusivas do Bun, troca direta | Node + npm/pnpm |
| Framework da API | Hono | Rotas | Domínio e adaptadores intactos | Outro framework baseado em `fetch` |
| Runtime da API | Workers | Configuração do Wrangler, bindings | Hono roda em outros runtimes. Trocam-se os adaptadores | Bun/Node em servidor próprio, Deno, outra plataforma de borda |
| Persistência | D1 | Adaptadores; migrações SQL | SQL SQLite padrão. Exportar e importar | SQLite próprio, libSQL, PostgreSQL |
| Envio de e-mail | Provedor escolhido | Adaptador `EnviadorEmail`; DNS de autenticação | Novo adaptador + novos registros DNS | SES, Resend, Postmark, SMTP próprio |
| Envio em massa | Lote síncrono na API | Endpoint de disparo | Introduzir fila quando a lista crescer | Queues, fila própria |
| Hospedagem estática | Workers Static Assets | Configuração do Wrangler; `_headers`/`_redirects` | Publicar a mesma pasta estática em outro destino | Qualquer hospedagem estática |
| CI/CD | GitHub Actions | Workflows | Comandos de build e publicação são scripts do projeto, chamados pelo workflow | Outro sistema de CI |

### 11.3 Inventário de acoplamento à Cloudflare

Tudo o que é específico da Cloudflare, e onde fica:

| Item | Onde fica | Substituível sem tocar em conteúdo ou domínio |
|---|---|---|
| Configuração dos Workers (assets, rotas, bindings) | Arquivos do Wrangler | Sim |
| Acesso a D1 | Adaptadores da API | Sim |
| `_headers` e `_redirects` | Saída do site (formato compartilhado com Netlify) | Sim |
| Configuração de bots e regras de borda | Painel da zona (registrado em ADR) | Sim |
| DNS, incluindo SPF, DKIM e DMARC | Zona Cloudflare | Sim (migração de zona) |

Nenhum item da lista está no conteúdo, no domínio da API ou nos templates do site.

---

## 12. Responsabilidades e contratos entre agentes

| Agente | Responsabilidade | Fronteira principal |
|---|---|---|
| **Claude** | Planejamento e arquitetura | `docs/planejamento/`, conteúdo decisório dos ADRs, contratos |
| **Codex** | Desenvolvimento e implementação visual | `site/` e `pacotes/editorial/` (design system, layouts, catálogo de componentes, widget, formulários) |
| **Grok** | Implementação operacional, automação e testes | `api/`, migrações, `.github/workflows/`, configuração do Wrangler, testes |
| **Gemini** | Documentação online e do repositório | `README`, `docs/operacao/`, organização de `docs/`, publicações técnicas no site |

**Contratos que precisam existir antes da implementação**, porque são os pontos onde o trabalho de dois agentes se encontra:

1. **Schemas de conteúdo** (seção 6) e **fichas do catálogo de componentes** (documento de apresentação): conteúdo ↔ site, e autores/agentes ↔ Codex.
2. **Contrato HTTP da API** (rotas, entradas, respostas, códigos de erro): Codex (widget e formulário) ↔ Grok (API).
3. **Interfaces dos adaptadores** (seção 4.3): domínio ↔ plataforma, dentro da API.
4. **`AGENTS.md`:** convenções de código, de commits, de idioma (português) e as regras desta arquitetura (sem APIs exclusivas do Bun, sem adaptador Cloudflare no Astro, sem dados pessoais em logs).

Os ADRs são o mecanismo de coordenação: um agente não muda uma fronteira sem um ADR correspondente.

---

## 13. Riscos e limitações conhecidas

| Risco | Mitigação |
|---|---|
| Votos contornáveis limpando o navegador | Aceito. O sinal é de satisfação, não de decisão. Limite de taxa por IP restringe volume |
| Inscrição de e-mails de terceiros | Confirmação dupla, limites, honeypot, sem reenvio dentro da janela |
| Primeiros envios com reputação de domínio fria | SPF, DKIM e DMARC desde o início; volume inicial pequeno; tratamento de devoluções |
| Configuração da Cloudflare contradizendo o `robots.txt` | Verificação explícita da zona, registrada em ADR |
| Dados pessoais vazando por CI público | Envio dentro da API; nada de e-mails em logs ou artefatos |
| Rascunhos expostos no repositório público | Repositório privado para material não publicado |
| GEO sem métricas confiáveis | Experimentos declarados, observação de registros de acesso, sem promessas de resultado |
| Compatibilidade pontual do Astro com o Bun | Sem APIs exclusivas do Bun. Node como alternativa imediata |
| Limite de tamanho de arquivo em Static Assets | Recursos grandes hospedados externamente (ex.: releases do GitHub) até haver necessidade real de outra solução |

**Consequência da arquitetura para "colocar no ar rapidamente":** como site e API são independentes, o núcleo estático (conteúdo, SEO, GEO, RSS, sitemap) pode ir ao ar antes das estrelas e da newsletter estarem ativas, sem retrabalho. Ambos continuam no escopo da v1. A arquitetura só permite que não bloqueiem a publicação inicial.

---

## 14. Decisões consolidadas (a registrar como ADRs)

**Definidas pelo autor:**
1. Astro, TypeScript, Bun (somente desenvolvimento), Tailwind CSS, React sob demanda, Hono, Workers + Static Assets, D1, GitHub.
2. Site exclusivamente em português.
3. Estrelas e newsletter na v1.
4. Newsletter com infraestrutura própria e provedor externo apenas para envio.
5. Repositório público, material privado preservado fora dele.
6. Licença não definida por ora.
7. `llms.txt` experimental.

**Propostas desta análise, aguardando confirmação:**
1. Conteúdo em `conteudo/`, fora de `site/`.
2. Astro com saída estática pura, sem adaptador de plataforma.
3. Dois Workers (site e API), API em `luanmonteiro.com/api/*` (seção 5.1).
4. API em camadas: rotas, domínio e adaptadores.
5. Formatos de conteúdo por tipo; MDX e React só sob necessidade (seção 5.2).
6. Modelo de conteúdo, relações e URLs (seções 6 e 7).
7. Estrelas com token anônimo de navegador e limite por hash de IP rotativo (seção 8.1).
8. Ciclo da newsletter, envio dentro da API e disparo pelo GitHub (seção 8.2).
9. Classificação de rastreadores e lista centralizada (seção 9.3).
10. Pipeline em GitHub Actions, com fluxos separados para site e API.
11. Arquitetura de apresentação: catálogo de componentes com núcleo independente do Astro, Markdown estendido por blocos cercados, MDX opcional sem código, pacotes de publicação e quatro layouts (documento próprio).

---

## 15. Questões realmente pendentes

1. **Exibição das estrelas:** a média e o total aparecem publicamente para o leitor, ou servem apenas para seu acompanhamento privado? Se forem públicos, a partir de quantos votos a média é exibida (sugestão: 5)?
2. **Conteúdo da newsletter:** edições editoriais próprias, ou aviso e resumo das novas publicações? As edições ficam arquivadas no site (bom para busca) ou existem só por e-mail?
3. **Provedor de envio e remetente:** SES, Resend ou Postmark? Qual endereço remetente? Recomenda-se um subdomínio dedicado para envio, isolando a reputação do domínio principal.
4. **Rastreadores de treinamento:** permitir, bloquear, ou decidir por agente?
5. **Material privado:** repositório privado separado (recomendado) ou pasta local ignorada?
6. **ADRs no site:** os ADRs de `docs/adr/` são publicados também como páginas do site (conteúdo no próprio domínio, bom para GEO), ou o site apenas aponta para o GitHub? Recomendação para a v1: o site publica narrativas e aponta para os ADRs no GitHub; renderizá-los no site fica como evolução.

7. **Apresentação:** as três questões da seção 16 do documento de [arquitetura de apresentação](2026-12-03-arquitetura-apresentacao-conteudo.md).

**Informação necessária (não é decisão):** lista dos perfis oficiais para `sameAs` (GitHub, LinkedIn etc.) e nome exato a ser usado na entidade `Person`.

---

## 16. Histórico de revisões

| Revisão | Data | Resumo |
|---|---|---|
| 1 | 2026-12-03 | Análise inicial, alternativas e decisões em aberto |
| 2 | 2026-12-03 | Incorpora tecnologias definidas, site somente em português, estrelas e newsletter na v1, fronteiras de componentes e estratégia de substituição |
| 2 (complemento) | 2026-12-03 | Seção 5.2 substituída pelo documento de arquitetura de apresentação; ajustes em repositório, metadados, responsabilidades, decisões e pendências |
