# Referência técnica: tecnologias, SEO, GEO e descoberta

Síntese técnica baseada em documentação oficial das tecnologias adotadas na [arquitetura da v1](../arquitetura.md), com separação explícita entre **recomendações comprovadas** e **práticas experimentais**.

> **Escopo:** este documento serve como referência técnica de consulta. Ele não altera decisões da arquitetura ([`docs/adr/README.md`](../adr/README.md)) nem antecipa como implementadas funcionalidades que pertencem ao Marco 1 ou ao Marco 2.
>
> **Nota sobre nomenclatura técnica e i18n futura (2026-12-05):** pela convenção atualizada do projeto, toda nomenclatura técnica (arquivos, diretórios, código, componentes, schemas, metadados e identificadores) deve usar **inglês**, enquanto documentação textual, interface e conteúdo editorial permanecem em **português brasileiro**, com preparo estrutural para internacionalização futura (sem traduções adicionais agora). Onde este documento cita nomes em português (ex.: `pacotes/editorial/`, `referencias`), trata-se de referência aos contratos vigentes de 2026-12-03, pendentes de alinhamento formal ([ver divergências](README.md#divergências-com-os-contratos-atuais)).

---

## 1. Astro e renderização de conteúdo estático

Conforme [D04](../adr/README.md) e [`docs/arquitetura.md` §4](../arquitetura.md#4-tecnologias-e-regras-de-uso), o site utiliza Astro com `output: 'static'` e **sem adaptador de plataforma**.

### Práticas documentadas na referência oficial
- **Content Collections com `glob()`:** coleções são definidas em `src/content.config.ts` com `defineCollection`, `loader: glob({ pattern, base })` (`astro/loaders`) e validação estrita via `zod`.
- **Geração de rotas estáticas:** páginas dinâmicas usam `getStaticPaths()` com `getCollection(...)` para pré-renderizar todas as rotas no build.
- **Renderização de Markdown/MDX:** a função assíncrona `render(entry)` (de `astro:content`) compila a entrada e retorna o componente `<Content />` além de metadados extraídos como `headings`.
- **Independência do núcleo editorial:** conforme [`docs/contratos/catalogo-editorial.md` §9](../contratos/catalogo-editorial.md#9-portas-de-apresentação), o núcleo em `pacotes/editorial/` não depende do Astro; a integração com otimização de imagens e resolução de referências ocorre via adaptadores em `site/`.

**Fontes oficiais:**
- Astro Docs — Content Collections: <https://docs.astro.build/en/guides/content-collections/>
- Astro Docs — Static Site Generation / Routing: <https://docs.astro.build/en/guides/routing/>

---

## 2. Pagefind (busca interna estática)

Conforme [D15](../adr/README.md) e [`docs/arquitetura.md` §7](../arquitetura.md#7-busca-interna), a busca interna é estática, gerada após o build do Astro, e prevista para o **Marco 2**.

### Práticas documentadas na referência oficial
- **Indexação pós-build:** o CLI (`pagefind --site <diretorio_dist>`) analisa o HTML estático gerado e produz o bundle de índice em `/pagefind/`.
- **Escopo de indexação:**
  - `data-pagefind-body`: restringe a indexação ao conteúdo principal (ex.: `<main data-pagefind-body>`), evitando ruído de navegação e rodapé. Páginas sem esse atributo deixam de ser indexadas quando ao menos uma página o utiliza — mecanismo adequado para excluir páginas de demonstração como `/catalogo-editorial`.
  - `data-pagefind-ignore`: exclui blocos específicos dentro de um contêiner indexado.
  - `data-pagefind-filter`: permite filtragem por metadados (como coleção).
  - `data-pagefind-meta`: define metadados estruturados (como título e data) retornados nos resultados.
- **Idioma:** o atributo `lang="pt-BR"` no HTML orienta a tokenização/stemming do índice.
- **API JavaScript:** `import("/pagefind/pagefind.js")` permite interface customizada (`pagefind.init()`, `pagefind.search(query)` e `result.data()` para carregar título, URL e excerto sob demanda). Requer JavaScript no navegador.

**Fontes oficiais:**
- Pagefind Docs — Indexing & Scoping: <https://pagefind.app/docs/indexing/>
- Pagefind Docs — Filtering & Metadata: <https://pagefind.app/docs/filtering/>
- Pagefind Docs — JavaScript API: <https://pagefind.app/docs/api/>

---

## 3. Cloudflare Workers, Static Assets e D1

Conforme [D02, D05, D06](../adr/README.md) e [`docs/arquitetura.md` §4](../arquitetura.md#4-tecnologias-e-regras-de-uso), a hospedagem prevista usa dois Workers (`site` com Static Assets e `api` com Hono + D1), sujeito à verificação de roteamento [P11](../adr/README.md).

### Práticas documentadas na referência oficial
- **Configuração via `wrangler.jsonc`:** formato JSONC recomendado pela Cloudflare, com `$schema` local (`./node_modules/wrangler/config-schema.json`) e `compatibility_date` explícita.
- **Workers Static Assets:** configurado via bloco `"assets": { "directory": "./dist/" }` (com `binding` opcional apenas se o Worker precisar interceptar ou manipular respostas estáticas). Arquivos estáticos são enviados automaticamente no deploy.
- **D1 (SQLite gerenciado):** configurado via `d1_databases` (`binding`, `database_name`, `database_id` e `preview_database_id` para desenvolvimento/prévia). Suporta migrações SQL versionadas e recuperação temporal nativa (Time Travel).
- **Cron Triggers:** agendamentos configurados no Wrangler acionam o handler `scheduled` do Worker (usado na API para a limpeza diária de retenção).
- **AI Crawl Control e Managed `robots.txt`:** a zona Cloudflare oferece painel para inspecionar tráfego de bots de IA e gerenciar diretivas no `robots.txt` (separando treinamento de busca/assistentes) além de bloqueios via WAF/Bot Management. Conforme [`docs/arquitetura.md` §8](../arquitetura.md#8-seo-e-geo), essa configuração na zona deve estar alinhada com a política escolhida em [P04](../adr/README.md) antes de apontar o domínio.

**Fontes oficiais:**
- Cloudflare Docs — Workers Static Assets: <https://developers.cloudflare.com/workers/static-assets/>
- Cloudflare Docs — Wrangler Configuration: <https://developers.cloudflare.com/workers/wrangler/configuration/>
- Cloudflare Docs — D1 Database: <https://developers.cloudflare.com/d1/>
- Cloudflare Docs — Cron Triggers: <https://developers.cloudflare.com/workers/configuration/cron-triggers/>
- Cloudflare Docs — AI Crawl Control: <https://developers.cloudflare.com/ai-crawl-control/>

---

## 4. GitHub Actions

Conforme [`docs/arquitetura.md` §4 e §6](../arquitetura.md#6-pipelines), toda lógica de build, validação e sincronização fica em scripts do repositório; os workflows apenas os invocam, com pipelines separados para `site`, `api` e `newsletter`.

### Práticas documentadas na referência oficial
- **`workflow_dispatch`:** permite disparo manual com `inputs` tipados (como identificador da edição e destino `teste` ou `inscritos` na newsletter).
- **`concurrency`:** evita execuções simultâneas conflitantes por grupo (ex.: `group: deploy-${{ github.ref }}` ou por ambiente), prevenindo condições de corrida em publicações e envios.
- **`environment` e proteção:** vincula jobs a ambientes (`production`, `preview`) com regras de aprovação e segredos isolados por ambiente; segredos de ambiente só são expostos após aprovação.
- **`secrets` e logs públicos:** o GitHub Actions mascara automaticamente segredos declarados em `secrets.*`, mas em repositório público é obrigatório garantir que scripts nunca imprimam e-mails, IPs ou tokens de leitor em stdout/stderr ou artefatos.

**Fontes oficiais:**
- GitHub Docs — Events (`workflow_dispatch`): <https://docs.github.com/en/actions/using-workflows/events-that-trigger-workflows#workflow_dispatch>
- GitHub Docs — Concurrency: <https://docs.github.com/en/actions/using-jobs/using-concurrency>
- GitHub Docs — Deployment Environments: <https://docs.github.com/en/actions/deployment/targeting-different-environments/using-environments-for-deployment>
- GitHub Docs — Using Secrets: <https://docs.github.com/en/actions/security-guides/using-secrets-in-github-actions>

---

## 5. SEO técnico (práticas comprovadas)

As práticas abaixo têm impacto direto, documentado e verificável em rastreamento e indexação por buscadores tradicionais e sistemas de busca baseados em IA que dependem de índice web:

1. **HTML semântico completo no build:** conteúdo principal, autoria, datas e referências presentes no HTML inicial sem depender de execução de JavaScript no cliente.
2. **URL canônica absoluta (`<link rel="canonical">`):** consolida sinais de indexação e evita duplicidade por parâmetros ou variações de barra final (a padronização da barra final é delegada em [P08](../adr/README.md)).
3. **Sitemap XML com `<lastmod>` preciso:** o Google utiliza `<lastmod>` para agendar recrawls **apenas quando a data reflete alterações reais e verificáveis** no conteúdo principal, links ou dados estruturados. Atualizar `<lastmod>` em massa para todas as páginas a cada build faz o buscador ignorar o campo. Campos legados como `<priority>` e `<changefreq>` são ignorados pelo Google.
4. **RSS completo (`/rss.xml`):** facilita sindicação, leitores de feed e descoberta imediata de novas publicações.
5. **Códigos HTTP corretos:** `404` para recursos inexistentes e `301` em `_redirects` para raros casos de alteração excepcional de slug.

**Fontes oficiais:**
- Google Search Central — Canonicalization: <https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls>
- Google Search Central — Sitemaps e `lastmod`: <https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap>

---

## 6. Dados estruturados Schema.org (JSON-LD)

Conforme [`docs/arquitetura.md` §8](../arquitetura.md#8-seo-e-geo) e [D20](../adr/README.md), o projeto adota JSON-LD com entidades ligadas por `@id` estáveis, usando `@graph`, e **sem `AggregateRating`** (as avaliações internas não devem simular rich snippets de produto/avaliação comercial).

### Entidades previstas na arquitetura
- **`WebSite` e `Organization` / `Person`:** entidades raiz com `@id` estável (ex.: `https://luanmonteiro.com/#website`, `#person`, `#organization`). A definição final de `Person` e `sameAs` aguarda [P07](../adr/README.md).
- **`CollectionPage` e `BreadcrumbList`:** modelam listagens de coleção e trilha hierárquica das páginas.
- **`Article` e `TechArticle`:**
  - `TechArticle` (subtipo de `Article`) é usado para publicações de `tipo: investigacao` ou `documentacao`, suportando propriedades técnicas como `dependencies` e `proficiencyLevel`.
  - `datePublished` e `dateModified` devem refletir exatamente as datas visíveis na página (`data` e `atualizado`) e o `<lastmod>` do sitemap.
  - A propriedade `citation` recebe as referências declaradas pelo componente `referencias`.
- **`SoftwareSourceCode` e `CreativeWork`:** `SoftwareSourceCode` é ativado em projetos quando o campo `repositorio` está presente ([`docs/contratos/conteudo.md` §3.2](../contratos/conteudo.md#32-específicos)).

**Regra comprovada do Google:** o JSON-LD deve representar fielmente o conteúdo visível na página; marcações invisíveis ou incompatíveis com o texto visível violam as diretrizes de dados estruturados.

**Fontes oficiais:**
- Schema.org — `TechArticle`: <https://schema.org/TechArticle>
- Schema.org — `SoftwareSourceCode`: <https://schema.org/SoftwareSourceCode>
- Schema.org — `BreadcrumbList` / `CollectionPage`: <https://schema.org/BreadcrumbList> e <https://schema.org/CollectionPage>
- Google Search Central — Article Structured Data & General Guidelines: <https://developers.google.com/search/docs/appearance/structured-data/article>

---

## 7. GEO, rastreadores de IA e descoberta de conteúdo técnico

A arquitetura separa claramente **o que é mecanismo documentado pelos provedores** do que é **convenção experimental**.

### 7.1 Práticas comprovadas e documentadas pelos provedores

#### Separação de rastreadores por função no `robots.txt`
Os principais provedores de IA separam agentes de **treinamento** de agentes de **busca/citação** e **acesso sob demanda do usuário**:

| Provedor | Treinamento de modelos | Busca / descoberta e citação | Acesso a pedido do usuário |
|---|---|---|---|
| **OpenAI** | `GPTBot` | `OAI-SearchBot` | `ChatGPT-User` |
| **Anthropic (Claude)** | `ClaudeBot` | `Claude-SearchBot` | `Claude-User` |
| **Perplexity** | — (documenta não treinar via `PerplexityBot`) | `PerplexityBot` | `Perplexity-User` |
| **Google** | `Google-Extended` (treinamento Gemini / grounding não-Search) | `Googlebot` (Search, AI Overviews e AI Mode) | — |

**Observações documentadas:**
- Bloquear `Google-Extended` **não** remove o site de AI Overviews ou AI Mode no Google Search, pois esses recursos dependem de `Googlebot`. Para controle específico de recursos generativos no Search, o Google documenta configurações no Search Console e diretivas de snippet (`nosnippet`, `max-snippet`, `data-nosnippet`).
- Agentes acionados em tempo real pelo usuário (`ChatGPT-User`, `Perplexity-User`) podem não seguir regras de `robots.txt` da mesma forma que crawlers assíncronos; `Claude-User` documenta respeito ao `robots.txt`.
- O cumprimento de `robots.txt` é voluntário; imposição técnica exige regras na camada de borda (como Cloudflare AI Crawl Control / WAF).
- Na arquitetura do projeto, as categorias 1 (busca tradicional), 2 (busca por IA) e 3 (acesso a pedido do usuário) são permitidas; a categoria 4 (treinamento) aguarda decisão em [P04](../adr/README.md).

#### Descoberta e citação de conteúdo técnico (comprovado)
- **Acessibilidade sem JavaScript:** crawlers de busca tradicional e boa parte dos fetchers de IA consomem o HTML estático diretamente; conteúdo dependente de hidratação no cliente reduz confiabilidade de extração.
- **Estrutura semântica clara:** títulos hierárquicos (`h1` único no layout, `h2`/`h3` sequenciais no corpo), tabelas e listas de definição (`dl`), além de autoria e datas explícitas, facilitam extração precisa de trechos.
- **Referências verificáveis:** atribuir fontes primárias e manter URLs permanentes (`slug` imutável) aumenta a rastreabilidade de citações.

**Fontes oficiais:**
- OpenAI Crawlers: <https://platform.openai.com/docs/bots>
- Anthropic Crawlers: <https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler>
- Perplexity Crawlers: <https://docs.perplexity.ai/guides/bots>
- Google Search & AI Features (`Googlebot` vs `Google-Extended`): <https://developers.google.com/search/docs/appearance/ai-features>

### 7.2 Práticas experimentais (sem garantia de adoção ou impacto)

- **`llms.txt` (`/llms.txt`):**
  - **Status:** proposta comunitária (especificação em <https://llmstxt.org/>), **não é padrão oficial** da IETF ou W3C.
  - **Posicionamento de buscadores:** o Google declarou publicamente que arquivos como `llms.txt` não são necessários para aparecer em recursos de IA na busca.
  - **Uso real observado:** adoção significativa em documentação técnica e projetos open source, consumido principalmente por **agentes de programação e ferramentas de desenvolvimento**, com baixa taxa de requisição por crawlers de busca consumer.
  - **Posição no projeto:** gerado no build no Marco 2 como artefato experimental de baixo custo ([D20](../adr/README.md)), alimentado por título, URL e `descricao` das coleções.
- **Heurísticas de redação para GEO (Generative Engine Optimization):**
  - Técnicas como otimização específica de densidade de estatísticas, blocos de resumo "prontos para resposta" ou reformulação estilística visando LLMs carecem de padronização e variam conforme mudanças frequentes nos pipelines de RAG e ranqueamento dos provedores. No projeto, prioriza-se clareza técnica, estrutura semântica e fontes primárias verificáveis em vez de otimização artificial para modelos.

---

## 8. Preparo estrutural para internacionalização (i18n) futura

Conforme a convenção de 2026-12-05, nenhuma tradução adicional é implementada na v1, mas a base técnica deve evitar acoplamentos que dificultem suporte multilíngue futuro:

- **Nomenclatura técnica em inglês:** separar identificadores de sistema, schemas, componentes e chaves de metadados do idioma do conteúdo editorial evita refatorações estruturais ao adicionar novos idiomas.
- **Parametrização de idioma no HTML e Pagefind:** definir `lang` no layout e nos metadados a partir de uma constante/propriedade de locale (padrão `pt-BR`) em vez de fixar strings literais dispersas nos templates.
- **Astro i18n e rotas:** quando novos idiomas forem ativados no futuro, o Astro oferece roteamento nativo (`i18n.locales`, `defaultLocale`) compatível com `output: 'static'`; evitar assumir idioma único nos utilitários de URL e `canonical` facilita a transição.
- **SEO e Schema.org:** `inLanguage` no JSON-LD deve refletir o idioma da página (`pt-BR` na v1) e, caso traduções sejam adicionadas futuramente, cada variante idiomática deve manter `canonical` próprio acompanhado de anotações `rel="alternate" hreflang="..."`.

**Fontes oficiais:**
- Astro Docs — Internationalization (i18n) Routing: <https://docs.astro.build/en/guides/internationalization/>
- Google Search Central — Localized versions (`hreflang`): <https://developers.google.com/search/docs/specialty/international/localized-versions>
