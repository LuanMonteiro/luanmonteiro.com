# Contrato de conteúdo

- **Status:** Aceito em 2026-12-03. Revisado em 2026-12-05 para nomes técnicos em inglês e preparação para internacionalização. Revisado de novo em 2026-12-05 para o sistema editorial ([D28–D31](../adr/README.md), [ADR 0028](../adr/0028-editorial-system.md)): fonte independente, descoberta automática, metadados mínimos, séries, relações, assuntos, mídia e rascunhos. Revisado em 2026-12-06 para a página de contato ([D34](../adr/README.md)) e para a coleção Business e as apresentações das áreas ([D35](../adr/README.md)). Histórico em [CHANGELOG](CHANGELOG.md).
- **Partes:** autores (humanos e agentes) ↔ pacote editorial e site.
- **Implementação dos schemas:** `packages/editorial/` (Codex). Leitura e índice editorial: `site/` (Codex).
- **Mudanças:** por proposta no registro de decisões, com aprovação do autor. Toda mudança entra no [CHANGELOG](CHANGELOG.md).

Nomes técnicos (diretórios, chaves, valores enumerados) estão em inglês. Conteúdo editorial e URLs públicas estão em português ([arquitetura §5](../architecture.md#5-idiomas-nomenclatura-e-preparação-para-internacionalização)).

---

## 0. Publicar (critério de aceitação)

Para publicar, basta **escrever um arquivo Markdown**, adicionar imagens ou arquivos ao lado dele quando necessário e **enviar pelo GitHub**. A aplicação faz todo o resto: descoberta, rotas, renderização, listagens, relações, séries, SEO/GEO, RSS, sitemap, busca, sincronização com a API, build e publicação ([D31](../adr/README.md)).

**Critério de aceitação:** publicar um conteúdo novo pelo editor web do GitHub, sem terminal.

Exemplo completo de uma publicação:

```markdown
---
title: Como organizei os contratos entre agentes
---

Primeiro parágrafo, que também vira a descrição da publicação.

## Contexto
…
```

Salvo como `publications/como-organizei-os-contratos.md` na raiz da fonte editorial, o arquivo aparece em `/publicacoes/como-organizei-os-contratos`.

- O único metadado obrigatório é `title`. Todos os outros têm um padrão automático ou são opcionais.
- Não há lista de registro, comando a executar, código a editar nem referência entre repositórios a atualizar.
- Séries, capa, galeria, assuntos, relações e layout são opcionais.
- Não há CLI, gerador de publicações, CMS, painel nem ferramenta de autoria. Os arquivos de `_templates/` são exemplos para copiar.

---

## 1. Fonte editorial

- O conteúdo é um **diretório com a estrutura deste contrato**. Não contém código, estilos, scripts, `package.json` nem dependências.
- A aplicação lê esse diretório somente pela configuração `CONTENT_DIR`. No pipeline, o checkout ocupa `content/` e `CONTENT_DIR` aponta para ele. Nada na aplicação aponta para um conteúdo específico por outro caminho.
- A fonte editorial é o repositório privado `luanmonteiro-content`, com esta estrutura na raiz ([D29](../adr/README.md), [P12](../adr/README.md)). Não há submodule nem revisão fixada no repositório da aplicação. A separação não altera arquivos de conteúdo nem URLs.
- **Revisão do conteúdo** é o commit da fonte editorial usado no build. Todo build a registra (§15).

---

## 2. Coleções e mapa de rotas

| Chave técnica | Diretório | Segmento público (`pt-BR`) | Definição | Layout padrão |
|---|---|---|---|---|
| `publications` | `publications/` | `/publicacoes/` | Artigos, investigações, documentação, séries e outros textos | `technical` para `type` `investigation` ou `documentation`; senão `editorial` |
| `projects` | `projects/` | `/projetos/` | Iniciativas técnicas, pessoais ou experimentais, com ou sem finalidade comercial | `project` |
| `business` | `business/` | `/business/` | Negócios, empresas e iniciativas comerciais, próprias ou de terceiros | `project` |
| `pages` | `pages/` | raiz (`/{slug}`) | Páginas simples sem coleção | `freeform` |

Os diretórios são relativos à fonte editorial. Arquivos de dados na raiz da fonte: `home.yaml`, `navigation.yaml` e `areas.yaml` (§10). O segmento `/business/` é o termo público em inglês, como `/open-source`, e está declarado no mapa de rotas. A área não se restringe a negócios do autor. Não há rota `/empreendimentos/`.

- O **mapa de rotas** (chave técnica → segmento público, por idioma) fica em um único lugar do site e é a única ponte entre nomes técnicos e URLs.
- Os segmentos públicos dos arquivos de pacote também estão no mapa: `files` → `arquivos`, `data` → `dados`.
- Enquanto os layouts `editorial` e `freeform` não existirem (Marco 2), o site usa `technical` no lugar deles.

Páginas livres em Astro estão na seção 13.

---

## 3. Descoberta, identificação e pacotes

- **Descoberta automática.** Cada `index.md` ou `index.mdx` dentro de uma pasta e cada arquivo `*.md` ou `*.mdx` sob o diretório de uma coleção é uma entrada. Não existe lista de registro.
- **Ignorados:** nomes iniciados por `_` ou `.` (ex.: `_templates/`), arquivos `README.md` e o conteúdo das pastas de pacote `images/`, `data/` e `files/`.
- **Slug:** nome da pasta (pacote) ou do arquivo sem extensão (entrada simples). É editorial e público: em português, no formato `[a-z0-9]+(-[a-z0-9]+)*`, sem acentos. É **único na coleção**, mesmo para entradas dentro de séries (§5). **Não muda depois de publicado.** Não existe campo `slug` nos metadados.
- **Identificador:** `{collection}/{slug}`, com a chave técnica da coleção (ex.: `publications/otcc-001`). Identifica o pacote, sem depender de idioma nem da pasta em que ele está. É usado em referências, avaliações, destaques e navegação.
- **Pacote:** pasta com `index.md` ou `index.mdx`. Pode ter as subpastas opcionais `images/`, `data/` e `files/` e, só em `publications`, outras publicações (§5).
- **Entrada simples:** `{slug}.md` ou `{slug}.mdx`, sem arquivos auxiliares.
- **Reservado para traduções futuras, não aceito na v1:** `index.{locale}.md` / `index.{locale}.mdx` no mesmo pacote.
- Referências a arquivos são sempre relativas ao próprio pacote. Entre conteúdos, a referência é por identificador ou por link relativo (§12).
- Nomes de arquivos anexados (imagens, PDFs, dados) são editoriais e podem estar em português.
- Arquivos em `files/` e `data/` são publicados sob a URL do conteúdo, com os segmentos do mapa de rotas (ex.: `publications/otcc-001/files/relatorio.pdf` → `/publicacoes/otcc-001/arquivos/relatorio.pdf`), com a mesma permanência. Isso só vale para entradas publicadas (§8).

---

## 4. Metadados

Chaves em inglês (camelCase). Valores textuais em português. Uma chave desconhecida falha o build, e a mensagem sugere a chave válida mais próxima, para pegar erros de digitação.

### 4.1 Comuns a todas as coleções

| Campo | Obrigatório | Padrão automático | Regra |
|---|---|---|---|
| `title` | **sim** | — | — |
| `description` | não | Primeiro parágrafo do corpo em texto puro, até 160 caracteres, cortado em fim de palavra | Usada em listagens, `meta description`, RSS e `llms.txt`. Sem parágrafo nem `description`, o build falha |
| `date` | não | Data do primeiro commit do arquivo principal da entrada na fonte editorial | Data de publicação, `YYYY-MM-DD`, no fuso do site (`America/Sao_Paulo`). Um rascunho mantido por muito tempo deve receber `date` ao ser publicado |
| `updated` | não | — | Exibida só quando o autor a informa. Alimenta `dateModified`. O `lastmod` do sitemap usa a data do último commit que alterou o pacote, sem exibi-la |
| `draft` | não | `false` | §8 |
| `layout` | não | Padrão da coleção (§2), ou herdado na série | `editorial` \| `technical` \| `project` \| `freeform` |
| `subjects` | não | Herdado na série | §7 |
| `related` | não | Herdado na série | §6 |
| `openSource` | não | `false` | Somente `true` inclui o conteúdo em `/open-source`; a classificação é explícita e nunca inferida do repositório |
| `repository` | não | — | URL do repositório associado; pode ser usada em qualquer coleção |
| `license` | não | — | Identificador ou nome da licença, por exemplo `MIT` ou `Apache-2.0`; exibida nos conteúdos marcados como Open Source |
| `cover` | não | — | §9 |
| `gallery` | não | — | §9 |
| `image`, `imageAlt` | não | Capa; senão, a imagem padrão do site | Compartilhamento (§9). `imageAlt` é obrigatório quando `image` está presente |

O idioma do conteúdo é o `defaultLocale` (`pt-BR`). Não há campo de idioma na v1.

Sem `date` e sem histórico Git disponível para a fonte editorial, o build falha com mensagem clara. O pipeline sempre fornece o histórico.

### 4.2 Específicos (todos opcionais)

| Coleção | Campo | Tipo | Padrão | Regra |
|---|---|---|---|---|
| `publications` | `type` | `article` \| `investigation` \| `documentation` \| `note` | `article`, ou herdado na série | `investigation` e `documentation` usam o layout `technical` e o tipo `TechArticle` |
| | `rateable` | booleano | `true` | — |
| | `order` | inteiro | — | Só tem efeito dentro de uma série (§5) |
| `projects` | `status` | `planned` \| `active` \| `paused` \| `ended` | — | Sem o campo, a situação não é exibida |
| | `website` | URL | — | — |
| `business` | `website` | URL | — | — |
| | `founded` | ano ou data | — | — |
| `pages` | `purpose` | `contact` | — | No máximo uma página publicada com `contact`. O slug continua editorial |
| | `channels` | lista | — | Só junto com `purpose: contact`. Cada item tem `label`, `url` e `group` |

Os rótulos exibidos para valores enumerados (ex.: `active` → "Ativo") vêm dos dicionários de interface, nunca do conteúdo.

`channels` lista os canais que o autor quer mostrar. `group` é `direct` (contato direto) ou `distribution` (plataforma de distribuição de conteúdo). `url` aceita apenas `http`, `https` ou `mailto`. O rótulo visível é o `label` escrito na fonte. Os títulos dos dois grupos vêm do dicionário `pt-BR`. Um grupo sem itens não é exibido. Não há formulário, endpoint nem integração com rede social.

```yaml
title: Contato
purpose: contact
channels:
  - label: E-mail
    url: mailto:pessoa@example.com
    group: direct
  - label: Perfil
    url: https://example.com/perfil
    group: distribution
```

Os endereços do exemplo são ilustrativos. A página publicada só mostra as URLs que o autor escreve na fonte. O aplicativo descobre a página pelo `purpose`, não por um slug fixo no código. O menu principal, o rodapé e a seção Contato de `/sobre` usam o título e o `href` dessa página. Sem a página, esses links não aparecem. Duas páginas publicadas com `purpose: contact` falham o build.

A página entra no sitemap, na busca e nas outras saídas do índice, com título, descrição, `canonical`, Open Graph e JSON-LD `ContactPage`. Ela não entra na seleção automática de destaques e recentes da home. Um destaque explícito em `home.yaml` continua valendo. Não há `sameAs` enquanto os perfis oficiais não forem decididos ([P07](../adr/README.md)).

Para incluir um conteúdo na área Open Source, use a marcação explícita. Os campos são opcionais; não há licença ou repositório obrigatório, e a existência de uma URL pública não classifica o conteúdo automaticamente:

```yaml
openSource: true
repository: https://github.com/autor/projeto
license: MIT
```

O campo `repository`, antes específico de `projects`, passa a ser comum às coleções. A página `/open-source` agrega os registros marcados em qualquer coleção e mantém cada conteúdo em sua localização editorial original.

Os campos `projects` (de publicações) e `venture` (de projetos) foram substituídos por `related` (§6). A coleção `resources` não faz parte do escopo (D33). Imagens, dados, arquivos e outros anexos continuam nos pacotes das coleções restantes.

---

## 5. Séries, partes e etapas

Só `publications` forma séries. Uma **série** é uma publicação cujo pacote contém outras publicações. A hierarquia vem das pastas, sem metadado:

```
publications/construcao-do-luanmonteiro-com/   série
├── index.md                                            apresentação da série
├── images/
├── planejamento-da-arquitetura/                        parte
│   ├── index.md
│   ├── contratos-entre-agentes.md                      etapa
│   └── registro-de-decisoes.md                         etapa
└── sistema-editorial.md                                parte sem etapas
```

- **Níveis:** série (raiz), partes (nível 1) e etapas (nível 2). Mais níveis falham o build. Só pacotes (pastas) têm filhos. Uma entrada simples não tem filhos.
- **Cada nível é uma publicação completa,** com URL, identificador, avaliação, item de RSS e presença na busca próprios.
- **URLs planas:** `/publicacoes/{slug}` em todos os níveis. A URL não inclui a série. Pôr uma publicação numa série, ou tirá-la de lá, não muda a URL nem o identificador.
- **Ordem entre irmãos:** primeiro as entradas com `order`, em ordem crescente. Depois as demais, por `date` crescente. O desempate é pelo slug.
- **Numeração exibida:** "Parte N" e "Etapa N" são calculadas pela posição entre os irmãos publicados. Os rótulos vêm do dicionário `pt-BR`. O número não entra na URL nem no identificador.
- **Ordem de leitura:** em profundidade (série → parte 1 → suas etapas → parte 2…).
- **Navegação:** cada página da série mostra o anterior e o próximo na ordem de leitura e um link para o índice da série. A página da série mostra o **índice completo**, com partes e etapas.
- **Herança:** partes e etapas herdam do nível acima `type` e `layout` quando não os declaram. `subjects` e `related` são somados aos do nível acima.
- **Listagem `/publicacoes/`:** mostra as publicações independentes e as raízes das séries. Partes e etapas aparecem no índice da série e em todas as outras saídas (RSS, sitemap, busca, assuntos, relações).
- **JSON-LD:** a série e seus filhos se relacionam por `hasPart` / `isPartOf`, com `position`.
- Uma **publicação independente** é simplesmente uma publicação sem pai nem filhos.

---

## 6. Relações

- O campo `related` recebe uma lista de identificadores de qualquer coleção: `related: [projects/luanmonteiro-com, business/exemplo]`.
- A relação é declarada **uma vez, em qualquer um dos lados**. O build calcula o inverso. Declarar nos dois lados não é erro: a relação é contada uma vez.
- O significado vem do par de coleções:

| De → para | Significado | JSON-LD |
|---|---|---|
| publicação → projeto | Trata do projeto ou pertence a ele | `about` |
| projeto → business | Projeto associado ao registro de Business | `producer` |
| qualquer outro par | Conteúdo relacionado | `mentions` |

- As páginas exibem as relações agrupadas pela coleção do outro lado. Partes e etapas que só herdam a relação aparecem pela raiz da série.
- A pertença a uma série vem das pastas (§5), nunca de `related`.
- Uma referência a um identificador inexistente falha o build. Uma referência a um rascunho é omitida das saídas.

---

## 7. Assuntos

- O campo `subjects` recebe uma lista de textos livres: `subjects: [Arquitetura de software, Astro]`.
- Não há lista fixa, cadastro nem categoria obrigatória.
- O slug do assunto é derivado do texto: minúsculas, sem acentos, kebab-case. Grafias que geram o mesmo slug são o mesmo assunto. O rótulo exibido é a grafia usada na entrada publicada mais antiga.
- `/assuntos/{slug}` só existe quando há pelo menos uma entrada publicada com o assunto. `/assuntos` lista todos.
- As páginas de assunto são listagens derivadas. Renomear um assunto muda a URL da listagem. A regra de URLs imutáveis cobre conteúdos e páginas do sistema, não listagens de assunto ([D30](../adr/README.md)).

---

## 8. Rascunhos

`draft: true` exclui a entrada de **todas** as saídas do build:
- página, listagens, home, navegação, série (índice e anterior/próximo), relações e assuntos;
- RSS, sitemap, JSON-LD, `llms.txt`, índice Pagefind e manifesto de avaliações;
- arquivos do pacote (`images/`, `files/`, `data/` não são copiados).

Regras:
- Vale para a publicação e para as prévias. Para ver um conteúdo antes de publicá-lo, abra um PR sem `draft`: a prévia do PR o mostra e o merge o publica.
- O servidor de desenvolvimento local pode mostrar rascunhos com marcação visível. `astro build` nunca os inclui.
- Na série, o rascunho vale para os descendentes: série em rascunho oculta toda a série, e parte em rascunho oculta suas etapas.
- Um rascunho **continua visível no repositório**, enquanto ele for público.

---

## 9. Imagens: capa, galeria e compartilhamento

São três usos independentes:

| Campo | Uso | Forma |
|---|---|---|
| `cover` | Capa no topo do conteúdo e nos cartões das listagens | `{ image, alt, caption?, credit? }` |
| `gallery` | Galeria do conteúdo, exibida pelo layout | Lista de `{ image, alt, caption?, credit? }` |
| `image` + `imageAlt` | Compartilhamento (`og:image`, `image` no JSON-LD) | Caminho + texto |

- Os caminhos são relativos ao pacote. O arquivo precisa existir, e `alt` é obrigatório.
- A proporção é lida do arquivo, sem metadado.
- **Padrão do compartilhamento:** `image`; senão, `cover.image` com `cover.alt`; senão, a imagem padrão do site. A capa e a galeria nunca vêm de `image`.
- Um conteúdo sem capa aparece sem espaço de imagem vazio.
- No corpo do texto, as imagens usam `![alt](./images/x.png "legenda")` ou os blocos `figure` e `gallery` do [catálogo](editorial-catalog.md). A galeria do bloco usa o mesmo formato de item.

---

## 10. Home e navegação

### 10.1 `home.yaml` (opcional)

```yaml
intro: |
  Texto curto em Markdown (opcional).
highlights:
  - ref: publications/construcao-do-luanmonteiro-com
  - ref: projects/operon-task-community-edition
    label: Projeto em destaque   # opcional
```

- Sem o arquivo, ou sem `highlights`, a home mostra automaticamente os conteúdos publicados mais recentes. A quantidade e a composição são do Codex.
- A ordem da lista é a ordem de exibição.
- Uma `ref` inexistente falha o build. Uma `ref` a um rascunho é omitida.

### 10.2 `navigation.yaml` (opcional)

```yaml
about:
  - ref: projects/luanmonteiro-com
    label: Sobre o projeto   # opcional; padrão: título do conteúdo
```

- As coleções com conteúdo publicado entram na navegação automaticamente.
- Os links fixos do sistema (catálogo editorial, busca) são da aplicação, e seus rótulos vêm dos dicionários.
- O arquivo serve só para ligar a navegação a conteúdos específicos. Nenhum identificador de conteúdo fica no código.

### 10.3 `areas.yaml` (opcional)

```yaml
publications: Texto da listagem de publicações.
projects: Texto da listagem de projetos.
business: Texto da listagem de Business.
openSource: Texto da área Open Source.
subjects: Texto da listagem de assuntos.
```

- Cada chave é a apresentação da área principal correspondente.
- O texto aparece no cabeçalho da área, também quando não há conteúdos publicados.
- Sem o arquivo, ou sem uma chave, a área usa o texto do dicionário `pt-BR`.
- O arquivo não cria rotas nem entradas. Uma chave desconhecida falha o build.

---

## 11. URLs públicas

Todas em português (`pt-BR` na raiz, sem prefixo de idioma).

| Caminho | Conteúdo |
|---|---|
| `/` | Home |
| `/{segmento}/` | Listagem da coleção (`/publicacoes/`, `/projetos/`, `/business/`) |
| `/{segmento}/{slug}` | Conteúdo, inclusive partes e etapas de séries |
| `/{segmento}/{slug}/arquivos/...`, `/dados/...` | Arquivos do pacote |
| `/{slug}` | Páginas (`pages` em Markdown, ou Astro) |
| `/assuntos`, `/assuntos/{slug}` | Listagens de assunto (§7) |
| `/busca`, `/newsletter` (e subpáginas `/newsletter/confirmar`, `/newsletter/descadastrar`, `/newsletter/verifique-seu-email`), `/privacidade`, `/sobre`, `/catalogo-editorial` | Páginas do sistema |
| `/rss.xml`, `/sitemap-index.xml`, `/llms.txt`, `/robots.txt`, `/build-info.json` | Descoberta e registro do build |
| `/api/...` | API (técnica, em inglês: [contrato da API](api.md)) |

- **Nomes reservados** (não podem ser slugs de páginas):
  - segmentos públicos das coleções;
  - `api`, `assuntos`, `busca`, `newsletter`, `privacidade`, `sobre`, `open-source`, `catalogo-editorial`;
  - nomes de arquivos de descoberta e `build-info.json`;
  - qualquer slug com formato de código de idioma (`^[a-z]{2}(-[a-z]{2,4})?$`), reservado para prefixos futuros.

  Uma colisão falha o build.
- **Slug alterado em caráter excepcional:** redirecionamento 301 em `_redirects`.
- Forma canônica da barra final: [P08](../adr/README.md).

---

## 12. Corpo do conteúdo

- **Markdown** (CommonMark + GFM) com os blocos do [catálogo editorial](editorial-catalog.md). É o formato padrão.
- **MDX** opcional, com as regras do catálogo (sem `import`, `export` ou expressões).
- **Sem HTML bruto em Markdown.** A validação rejeita.
- O primeiro nível de título no corpo é `##`. O `h1` vem do layout.
- **Links relativos:**
  - para arquivos do pacote (`./files/relatorio.pdf`), viram a URL pública do arquivo;
  - para o arquivo principal de outra entrada (`./registro-de-decisoes.md`, `../outra-publicacao/index.md`), viram a URL pública da entrada.

  Assim os links funcionam tanto no GitHub quanto no site. Um link para um destino inexistente ou para um rascunho falha o build.

---

## 13. Páginas livres em Astro

Liberdade preservada: a página livre é a válvula para o que não cabe em template.

- **Arquivo técnico em inglês**, em `site/src/templates/`. O endereço público não vem do nome do arquivo.
- **Endereço público** no mapa de rotas (`site/src/data/public-routes.json`), em português. A configuração do Astro registra a rota com `injectRoute`: o `pattern` é o caminho do mapa e o `entrypoint` é o template. Não há roteador próprio, redirecionamento nem segundo endereço.
- Conteúdos, assuntos e o catálogo continuam na rota dinâmica `site/src/pages/[...path].astro`, com `getStaticPaths` e os segmentos do mesmo mapa.
- Endpoints de descoberta cujo caminho público já é técnico (`rss.xml`, `sitemap.xml`, `sitemap-index.xml`, `llms.txt`, `build-info.json`, `rateable-content.json`) permanecem como rotas por arquivo: o nome do arquivo é a URL, e essa URL já está em inglês.
- **Pode:** usar ou ignorar o design system e o catálogo, ter layout próprio, scripts próprios e componentes locais, com nomes em inglês.
- **Deve:**
  1. Declarar título, descrição e `canonical` pelo componente de metadados compartilhado do site, para entrar corretamente em sitemap e buscadores. O `canonical` usa o caminho do mapa de rotas.
  2. Respeitar os nomes reservados.
  3. Manter acessibilidade básica: idioma, hierarquia de títulos, texto alternativo.
- **Não pode:** criar rotas por arquivo cujo nome seja o segmento público em português, criar rotas sob as coleções ou sob `/api`, nem depender da API além dos dois componentes previstos (estrelas e newsletter).
- **Portabilidade:** nenhuma garantia. Exceção deliberada, reescrita numa troca de gerador.

Uma página livre é código da aplicação, não conteúdo editorial. Ela não substitui `pages/` em Markdown.

---

## 14. Fonte única das saídas

O site monta **um único índice editorial** a partir das coleções, com somente entradas publicadas. O índice contém URLs, datas, descrições resolvidas, árvore e ordem das séries, relações com seus inversos, assuntos e mídia. Todas as saídas o consomem:

- páginas e listagens, home e navegação;
- RSS, sitemap, JSON-LD e `llms.txt`;
- índice Pagefind, gerado sobre o HTML dessas páginas;
- manifesto de avaliações (`rateable-content.json`, corpo de `PUT /api/internal/content`);
- `build-info.json`.

Nenhuma saída lê arquivos de conteúdo por conta própria nem mantém uma lista própria de entradas.

---

## 15. Revisão e reprodutibilidade

- Todo build registra `contentRevision` (commit da fonte editorial) e `appRevision` (commit da aplicação) em `build-info.json`. A `version` do manifesto de avaliações é a `contentRevision`.
- Um build com as mesmas duas revisões gera as mesmas páginas, URLs e metadados. Nenhuma saída depende do relógio do build: as datas vêm dos metadados ou do histórico Git.
- O processo de build que garante isso está na [arquitetura, §6.1](../architecture.md#61-fonte-editorial-e-repositório-de-conteúdo).

---

## 16. Validações no build

Falham o build:
- `title` ausente; metadado inválido; chave desconhecida (com sugestão).
- `description` impossível de derivar.
- `date` ausente sem histórico Git disponível.
- Referência a identificador inexistente (`related`, `home.yaml`, `navigation.yaml`, blocos do catálogo).
- Link relativo para destino inexistente ou para rascunho.
- Caminho relativo inexistente. Imagem, capa ou item de galeria sem texto alternativo.
- Slug repetido na coleção, inclusive entre entradas de séries diferentes.
- Série com mais de dois níveis, ou entradas aninhadas fora de `publications`.
- Componente desconhecido ou com propriedades inválidas.
- MDX com `import`, `export` ou expressões.
- HTML bruto em Markdown.
- Hierarquia de títulos inválida.
- Colisão com nome reservado.
- Mais de uma página publicada com `purpose: contact`.
- `channels` sem `purpose: contact`, ou URL de canal fora de `http`, `https` e `mailto`.
- Arquivo `index.{locale}.*`, ainda não suportado.
- Código na fonte editorial: arquivos `.ts`, `.tsx`, `.js`, `.mjs`, `.cjs`, `.astro`, `.css`, `.scss`, `.vue`, `.svelte` ou `package.json`.

Geram **aviso**: uma âncora de título que existia em conteúdo publicado e desapareceu.

As mensagens indicam o arquivo da fonte editorial, a linha (quando aplicável) e, se houver, a ficha do componente. São mensagens para autores e ficam em português.
