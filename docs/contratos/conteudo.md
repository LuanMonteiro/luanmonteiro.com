# Contrato de conteúdo

- **Status:** Aceito em 2026-12-03.
- **Partes:** autores (humanos e agentes) ↔ pacote editorial e site.
- **Implementação dos schemas:** `pacotes/editorial/` (Codex).
- **Mudanças:** por proposta no registro de decisões, com aprovação do autor.

---

## 1. Coleções

| Coleção | Diretório | Definição | Layout padrão |
|---|---|---|---|
| Publicações | `conteudo/publicacoes/` | Artigos, investigações, documentação e outros textos | `tecnico` ou `editorial`, conforme `tipo` |
| Projetos | `conteudo/projetos/` | Iniciativas técnicas, pessoais ou experimentais, com ou sem finalidade comercial | `projeto` |
| Empreendimentos | `conteudo/empreendimentos/` | Empresas e iniciativas empresariais | `projeto` |
| Recursos | `conteudo/recursos/` | Ferramentas, arquivos, materiais, referências e conteúdos disponibilizados | `editorial` |
| Páginas (Markdown) | `conteudo/paginas/` | Páginas simples sem coleção | `livre` |

Páginas livres em Astro estão na seção 7.

---

## 2. Identificação e pacotes

- **Slug:** nome da pasta (pacote) ou do arquivo (entrada simples). Formato `[a-z0-9]+(-[a-z0-9]+)*`, sem acentos. **Imutável depois de publicado.**
- **Identificador:** `{coleção}/{slug}` (ex.: `publicacoes/otcc-001`). Usado em referências, avaliações e destaques.
- **Pacote:** pasta com `index.md` ou `index.mdx` e as subpastas opcionais `imagens/`, `dados/` e `arquivos/`.
- **Entrada simples:** `{slug}.md` ou `{slug}.mdx`, sem arquivos auxiliares.
- Pastas e arquivos iniciados por `_` (ex.: `conteudo/_modelos/`) não são conteúdo e não são publicados.
- Referências a arquivos são sempre relativas ao próprio pacote. Não há referências entre pacotes por caminho: entre conteúdos, a referência é por identificador.
- Arquivos em `arquivos/` e `dados/` são publicados sob a URL do conteúdo (ex.: `/publicacoes/otcc-001/arquivos/relatorio.pdf`), com a mesma permanência.

---

## 3. Metadados

### 3.1 Comuns a todas as coleções

| Campo | Tipo | Obrigatório | Regra |
|---|---|---|---|
| `titulo` | texto | sim | — |
| `descricao` | texto | sim | Uma ou duas frases. Usada em listagens, `meta description`, RSS e `llms.txt` |
| `data` | data `AAAA-MM-DD` | sim | Data de publicação |
| `atualizado` | data | não | Exibida quando presente. Alimenta `lastmod` e `dateModified` |
| `rascunho` | booleano | não (padrão `false`) | Rascunhos não são publicados, mas **ficam visíveis no repositório público** |
| `layout` | `editorial` \| `tecnico` \| `projeto` \| `livre` | não | Substitui o padrão da coleção |
| `imagem` | caminho relativo | não | Imagem de compartilhamento. Sem ela, usa-se a imagem padrão do site |
| `imagem_alt` | texto | se `imagem` | — |

### 3.2 Específicos

| Coleção | Campo | Tipo | Obrigatório | Regra |
|---|---|---|---|---|
| Publicações | `tipo` | `artigo` \| `investigacao` \| `documentacao` \| `nota` | não (padrão `artigo`) | `investigacao` e `documentacao` usam o layout `tecnico` e o tipo `TechArticle` |
| | `projetos` | lista de identificadores | não | Devem existir |
| | `avaliacao` | booleano | não (padrão `true`) | — |
| Projetos | `situacao` | `planejado` \| `ativo` \| `pausado` \| `encerrado` | sim | — |
| | `repositorio` | URL | não | Ativa `SoftwareSourceCode` |
| | `site` | URL | não | — |
| | `empreendimento` | identificador | não | Deve existir |
| Empreendimentos | `site` | URL | não | — |
| | `fundacao` | ano ou data | não | — |
| Recursos | `tipo` | `arquivo` \| `ferramenta` \| `referencia` \| `material` | sim | — |
| | `arquivo` | caminho relativo | um de `arquivo` ou `url` | — |
| | `url` | URL | um de `arquivo` ou `url` | — |
| | `projetos` | lista de identificadores | não | — |
| | `avaliacao` | booleano | não (padrão `true`) | — |

### 3.3 Relações calculadas

O build calcula e exibe as relações inversas:
- Projeto → suas publicações e recursos.
- Empreendimento → seus projetos.

Relações nunca são declaradas nos dois lados.

---

## 4. Home

Arquivo `conteudo/home.yaml`:

```yaml
introducao: |
  Texto curto em Markdown (opcional).
destaques:
  - ref: publicacoes/otcc-001
  - ref: projetos/operon-task-community-edition
    rotulo: Projeto em destaque   # opcional
```

A ordem da lista é a ordem de exibição. Uma `ref` inexistente falha o build. A composição visual é do Codex.

---

## 5. URLs

| Caminho | Conteúdo |
|---|---|
| `/` | Home |
| `/{coleção}/` | Listagem |
| `/{coleção}/{slug}` | Conteúdo |
| `/{coleção}/{slug}/arquivos/...`, `/dados/...` | Arquivos do pacote |
| `/{slug}` | Páginas (Markdown ou Astro) |
| `/busca`, `/newsletter` (e subpáginas: `/confirmar`, `/descadastrar`, `/verifique-seu-email`), `/privacidade`, `/catalogo-editorial` | Páginas do sistema |
| `/rss.xml`, `/sitemap-index.xml`, `/llms.txt`, `/robots.txt` | Descoberta |
| `/api/...` | API |

- **Nomes reservados** (não podem ser slugs de páginas): nomes das coleções, `api`, `busca`, `newsletter`, `privacidade`, `catalogo-editorial` e nomes de arquivos de descoberta. Colisão falha o build.
- **Slug alterado em caráter excepcional:** redirecionamento 301 em `_redirects`.
- Forma canônica da barra final: [P08](../adr/README.md).

---

## 6. Corpo do conteúdo

- **Markdown** (CommonMark + GFM) com os blocos do [catálogo editorial](catalogo-editorial.md). É o formato padrão.
- **MDX** opcional, com as regras do catálogo (sem `import`, `export` ou expressões).
- **Sem HTML bruto em Markdown.** A validação rejeita.
- O primeiro nível de título no corpo é `##`. O `h1` vem do layout.

---

## 7. Páginas livres em Astro

Liberdade preservada: a página livre é a válvula para o que não cabe em template.

- **Local:** `site/src/pages/{slug}.astro` ou `site/src/pages/{slug}/index.astro`, com componentes, estilos, scripts e imagens próprios na mesma pasta.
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

Gera **aviso**: âncora de título que existia em conteúdo publicado e desapareceu.

As mensagens indicam arquivo, linha e, quando aplicável, a ficha do componente.
