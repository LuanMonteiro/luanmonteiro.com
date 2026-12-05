# Contrato de conteúdo

- **Status:** Aceito em 2026-12-03. Revisado em 2026-12-05: nomes técnicos em inglês e preparação para internacionalização ([CHANGELOG](CHANGELOG.md)).
- **Partes:** autores (humanos e agentes) ↔ pacote editorial e site.
- **Implementação dos schemas:** `packages/editorial/` (Codex).
- **Mudanças:** por proposta no registro de decisões, com aprovação do autor. Toda mudança entra no [CHANGELOG](CHANGELOG.md).

Nomes técnicos (diretórios, chaves, valores enumerados) estão em inglês. Conteúdo editorial e URLs públicas estão em português ([arquitetura §5](../architecture.md#5-idiomas-nomenclatura-e-preparação-para-internacionalização)).

---

## 1. Coleções e mapa de rotas

| Chave técnica | Diretório | Segmento público (`pt-BR`) | Definição | Layout padrão |
|---|---|---|---|---|
| `publications` | `content/publications/` | `/publicacoes/` | Artigos, investigações, documentação e outros textos | `technical` ou `editorial`, conforme `type` |
| `projects` | `content/projects/` | `/projetos/` | Iniciativas técnicas, pessoais ou experimentais, com ou sem finalidade comercial | `project` |
| `ventures` | `content/ventures/` | `/empreendimentos/` | Empresas e iniciativas empresariais | `project` |
| `resources` | `content/resources/` | `/recursos/` | Ferramentas, arquivos, materiais, referências e conteúdos disponibilizados | `editorial` |
| `pages` | `content/pages/` | raiz (`/{slug}`) | Páginas simples sem coleção | `freeform` |

- O **mapa de rotas** (chave técnica → segmento público, por idioma) fica em um único lugar do site e é a única ponte entre nomes técnicos e URLs.
- Os segmentos públicos dos arquivos de pacote também estão no mapa: `files` → `arquivos`, `data` → `dados`.

Páginas livres em Astro estão na seção 7.

---

## 2. Identificação e pacotes

- **Slug:** nome da pasta (pacote) ou do arquivo (entrada simples). É editorial e público: em português, formato `[a-z0-9]+(-[a-z0-9]+)*`, sem acentos. **Imutável depois de publicado.**
- **Identificador:** `{collection}/{slug}`, com a chave técnica da coleção (ex.: `publications/otcc-001`). Identifica o pacote, independentemente de idioma. Usado em referências, avaliações e destaques.
- **Pacote:** pasta com `index.md` ou `index.mdx` e as subpastas opcionais `images/`, `data/` e `files/`.
- **Entrada simples:** `{slug}.md` ou `{slug}.mdx`, sem arquivos auxiliares.
- Pastas e arquivos iniciados por `_` (ex.: `content/_templates/`) não são conteúdo e não são publicados.
- **Reservado para traduções futuras, não aceito na v1:** `index.{locale}.md` / `index.{locale}.mdx` no mesmo pacote.
- Referências a arquivos são sempre relativas ao próprio pacote. Entre conteúdos, a referência é por identificador.
- Nomes de arquivos anexados (imagens, PDFs, dados) são editoriais e podem estar em português.
- Arquivos em `files/` e `data/` são publicados sob a URL do conteúdo, com os segmentos do mapa de rotas (ex.: `content/publications/otcc-001/files/relatorio.pdf` → `/publicacoes/otcc-001/arquivos/relatorio.pdf`), com a mesma permanência.

---

## 3. Metadados

Chaves em inglês (camelCase). Valores textuais em português.

### 3.1 Comuns a todas as coleções

| Campo | Tipo | Obrigatório | Regra |
|---|---|---|---|
| `title` | texto | sim | — |
| `description` | texto | sim | Uma ou duas frases. Usada em listagens, `meta description`, RSS e `llms.txt` |
| `date` | data `YYYY-MM-DD` | sim | Data de publicação |
| `updated` | data | não | Exibida quando presente. Alimenta `lastmod` e `dateModified` |
| `draft` | booleano | não (padrão `false`) | Rascunhos não são publicados, mas **ficam visíveis no repositório público** |
| `layout` | `editorial` \| `technical` \| `project` \| `freeform` | não | Substitui o padrão da coleção |
| `image` | caminho relativo | não | Imagem de compartilhamento. Sem ela, usa-se a imagem padrão do site |
| `imageAlt` | texto | se `image` | — |

O idioma do conteúdo é o `defaultLocale` (`pt-BR`). Não há campo de idioma na v1.

### 3.2 Específicos

| Coleção | Campo | Tipo | Obrigatório | Regra |
|---|---|---|---|---|
| `publications` | `type` | `article` \| `investigation` \| `documentation` \| `note` | não (padrão `article`) | `investigation` e `documentation` usam o layout `technical` e o tipo `TechArticle` |
| | `projects` | lista de identificadores | não | Devem existir |
| | `rateable` | booleano | não (padrão `true`) | — |
| `projects` | `status` | `planned` \| `active` \| `paused` \| `ended` | sim | — |
| | `repository` | URL | não | Ativa `SoftwareSourceCode` |
| | `website` | URL | não | — |
| | `venture` | identificador | não | Deve existir |
| `ventures` | `website` | URL | não | — |
| | `founded` | ano ou data | não | — |
| `resources` | `type` | `file` \| `tool` \| `reference` \| `material` | sim | — |
| | `file` | caminho relativo | um de `file` ou `url` | — |
| | `url` | URL | um de `file` ou `url` | — |
| | `projects` | lista de identificadores | não | — |
| | `rateable` | booleano | não (padrão `true`) | — |

Os rótulos exibidos para valores enumerados (ex.: `active` → "Ativo") vêm dos dicionários de interface, nunca do conteúdo.

### 3.3 Relações calculadas

O build calcula e exibe as relações inversas:
- Projeto → suas publicações e recursos.
- Empreendimento → seus projetos.

Relações nunca são declaradas nos dois lados.

---

## 4. Home

Arquivo `content/home.yaml`:

```yaml
intro: |
  Texto curto em Markdown (opcional).
highlights:
  - ref: publications/otcc-001
  - ref: projects/operon-task-community-edition
    label: Projeto em destaque   # opcional
```

A ordem da lista é a ordem de exibição. Uma `ref` inexistente falha o build. A composição visual é do Codex.

---

## 5. URLs públicas

Todas em português (`pt-BR` na raiz, sem prefixo de idioma).

| Caminho | Conteúdo |
|---|---|
| `/` | Home |
| `/{segmento}/` | Listagem da coleção (`/publicacoes/`, `/projetos/`, `/empreendimentos/`, `/recursos/`) |
| `/{segmento}/{slug}` | Conteúdo |
| `/{segmento}/{slug}/arquivos/...`, `/dados/...` | Arquivos do pacote |
| `/{slug}` | Páginas (`pages` em Markdown, ou Astro) |
| `/busca`, `/newsletter` (e subpáginas `/newsletter/confirmar`, `/newsletter/descadastrar`, `/newsletter/verifique-seu-email`), `/privacidade`, `/catalogo-editorial` | Páginas do sistema |
| `/rss.xml`, `/sitemap-index.xml`, `/llms.txt`, `/robots.txt` | Descoberta |
| `/api/...` | API (técnica, em inglês: [contrato da API](api.md)) |

- **Nomes reservados** (não podem ser slugs de páginas):
  - segmentos públicos das coleções;
  - `api`, `busca`, `newsletter`, `privacidade`, `catalogo-editorial`;
  - nomes de arquivos de descoberta;
  - qualquer slug com formato de código de idioma (`^[a-z]{2}(-[a-z]{2,4})?$`), reservado para prefixos futuros.

  Colisão falha o build.
- **Slug alterado em caráter excepcional:** redirecionamento 301 em `_redirects`.
- Forma canônica da barra final: [P08](../adr/README.md).

---

## 6. Corpo do conteúdo

- **Markdown** (CommonMark + GFM) com os blocos do [catálogo editorial](editorial-catalog.md). É o formato padrão.
- **MDX** opcional, com as regras do catálogo (sem `import`, `export` ou expressões).
- **Sem HTML bruto em Markdown.** A validação rejeita.
- O primeiro nível de título no corpo é `##`. O `h1` vem do layout.

---

## 7. Páginas livres em Astro

Liberdade preservada: a página livre é a válvula para o que não cabe em template.

- **Local:** `site/src/pages/{slug}.astro` ou `site/src/pages/{slug}/index.astro`. O nome do arquivo é a URL pública, por isso fica em português. Componentes, estilos e scripts locais da página ficam ao lado, com nomes em inglês.
- **Pode:** usar ou ignorar o design system e o catálogo, ter layout próprio, scripts próprios e componentes locais.
- **Deve:**
  1. Declarar título, descrição e `canonical` pelo componente de metadados compartilhado do site, para entrar corretamente em sitemap e buscadores.
  2. Respeitar os nomes reservados.
  3. Manter acessibilidade básica: idioma, hierarquia de títulos, texto alternativo.
- **Não pode:** criar rotas sob as coleções ou sob `/api`, nem depender da API além dos dois componentes previstos (estrelas e newsletter).
- **Portabilidade:** nenhuma garantia. Exceção deliberada, reescrita numa troca de gerador.

---

## 8. Validações no build

Falham o build:
- Metadado ausente ou inválido.
- Referência a identificador inexistente.
- Caminho relativo inexistente.
- Imagem sem texto alternativo.
- Componente desconhecido ou com propriedades inválidas.
- MDX com `import`, `export` ou expressões.
- HTML bruto em Markdown.
- Hierarquia de títulos inválida.
- Colisão com nome reservado.
- Arquivo `index.{locale}.*`, ainda não suportado.

Gera **aviso**: âncora de título que existia em conteúdo publicado e desapareceu.

As mensagens indicam arquivo, linha e, quando aplicável, a ficha do componente. São mensagens para autores e ficam em português.
