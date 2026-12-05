# Guia de publicação de conteúdo

Este guia traduz os contratos de [conteúdo](../contratos/conteudo.md) e do [catálogo editorial](../contratos/catalogo-editorial.md) para o dia a dia de autoria e publicação em `conteudo/`.

> **Nota de estado:** as validações automatizadas de build e a renderização visual dos componentes estão sendo implementadas por etapas nos **Marcos 1 e 2** ([`docs/arquitetura.md` §11](../arquitetura.md#11-execução-por-marcos)). Este guia reflete o comportamento especificado nos contratos vigentes.
>
> **Aviso de divergência contratual (convenção de 2026-12-05):** pela convenção atualizada do projeto, toda nomenclatura técnica (diretórios, metadados, schemas, componentes e identificadores) deve adotar **inglês**, com preparo estrutural para internacionalização (i18n) futura, mantendo documentação, interface e conteúdo editorial em português brasileiro. Como os contratos ([`conteudo.md`](../contratos/conteudo.md) e [`catalogo-editorial.md`](../contratos/catalogo-editorial.md)) ainda definem nomes em português e não preveem `locale` (ver [lista de divergências](README.md#divergências-com-os-contratos-atuais)), os identificadores abaixo seguem os contratos atuais até sua revisão formal.

---

## 1. Coleções e diretórios

Todo conteúdo fica em `conteudo/` (exceto páginas livres em Astro):

| Coleção | Diretório | O que recebe | Layout padrão |
|---|---|---|---|
| Publicações | `conteudo/publicacoes/` | Artigos, investigações, documentação e notas | `tecnico` (`investigacao`, `documentacao`) ou `editorial` |
| Projetos | `conteudo/projetos/` | Iniciativas técnicas, pessoais ou experimentais | `projeto` |
| Empreendimentos | `conteudo/empreendimentos/` | Empresas e iniciativas empresariais | `projeto` |
| Recursos | `conteudo/recursos/` | Ferramentas, arquivos, referências e materiais | `editorial` |
| Páginas simples | `conteudo/paginas/` | Páginas institucionais ou avulsas em Markdown | `livre` |

Pastas e arquivos iniciados por `_` (como `conteudo/_modelos/`) são ignorados e **não** são publicados.

---

## 2. Slugs, pacotes e identificadores

- **Slug:** nome da pasta (quando pacote) ou do arquivo (quando entrada simples). Formato obrigatório: `[a-z0-9]+(-[a-z0-9]+)*`, sem acentos ou espaços. **Imutável após publicado.**
- **Identificador:** `{coleção}/{slug}` (ex.: `publicacoes/otcc-001`). É a chave usada em referências cruzadas, destaques da Home e avaliações.
- **Nomes reservados:** não podem ser usados como slug de página em `conteudo/paginas/`: nomes das coleções (`publicacoes`, `projetos`, `empreendimentos`, `recursos`, `paginas`), `api`, `busca`, `newsletter`, `privacidade`, `catalogo-editorial`, `rss.xml`, `sitemap-index.xml`, `llms.txt`, `robots.txt`.

### Estrutura de pacote (recomendada quando há anexos)
```text
conteudo/publicacoes/otcc-001/
├── index.md          # ou index.mdx (apenas quando necessário)
├── imagens/          # imagens locais referenciadas por caminho relativo
├── dados/            # CSV, JSON ou YAML para gráficos/tabelas/componentes
└── arquivos/         # PDFs ou outros downloads publicados sob a URL do conteúdo
```

### Entrada simples (sem anexos)
```text
conteudo/publicacoes/nota-rapida.md
```

**Regras de caminhos:**
- Referências a imagens, dados ou arquivos são **sempre relativas ao próprio pacote** (ex.: `./imagens/diagrama.png`).
- Nunca referenciar arquivos de outro pacote por caminho de diretório. Entre conteúdos, use sempre o **identificador** (`{coleção}/{slug}`).
- Arquivos em `arquivos/` e `dados/` são publicados sob a URL do conteúdo (ex.: `/publicacoes/otcc-001/arquivos/relatorio.pdf`).

---

## 3. Metadados (frontmatter YAML)

### 3.1 Campos comuns a todas as coleções

| Campo | Tipo | Obrigatório | Observação |
|---|---|---|---|
| `titulo` | texto | sim | Título exibido na página e usado como `h1` pelo layout |
| `descricao` | texto | sim | 1 a 2 frases; alimenta listagens, `meta description`, RSS e `llms.txt` |
| `data` | `AAAA-MM-DD` | sim | Data de publicação |
| `atualizado` | `AAAA-MM-DD` | não | Exibida quando presente; alimenta `lastmod` e `dateModified` |
| `rascunho` | booleano | não (`false`) | Não publica no site, mas **continua visível no repositório público** |
| `layout` | `editorial` \| `tecnico` \| `projeto` \| `livre` | não | Sobrescreve o layout padrão da coleção |
| `imagem` | caminho relativo | não | Imagem de compartilhamento |
| `imagem_alt` | texto | se `imagem` | Texto alternativo obrigatório quando `imagem` for informada |

> **Atenção ao repositório público:** como o repositório é público, não armazene textos confidenciais ou material privado em rascunhos (`rascunho: true`).

### 3.2 Campos específicos por coleção

- **Publicações:**
  - `tipo`: `artigo` (padrão) | `investigacao` | `documentacao` | `nota`. (`investigacao` e `documentacao` ativam layout `tecnico` e schema `TechArticle`.)
  - `projetos`: lista de identificadores existentes (ex.: `["projetos/operon-task-community-edition"]`).
  - `avaliacao`: booleano (padrão `true`).
- **Projetos:**
  - `situacao` (obrigatório): `planejado` | `ativo` | `pausado` | `encerrado`.
  - `repositorio`: URL do código-fonte (ativa `SoftwareSourceCode` no JSON-LD).
  - `site`: URL externa do projeto.
  - `empreendimento`: identificador de um empreendimento existente.
- **Empreendimentos:**
  - `site`: URL.
  - `fundacao`: ano ou data.
- **Recursos:**
  - `tipo` (obrigatório): `arquivo` | `ferramenta` | `referencia` | `material`.
  - `arquivo` (caminho relativo) **ou** `url` (URL externa): exatamente um dos dois é obrigatório.
  - `projetos`: lista de identificadores existentes.
  - `avaliacao`: booleano (padrão `true`).

### 3.3 Relações calculadas
Nunca declare a relação nos dois lados. Declare no lado de origem (`publicacoes` → `projetos`; `projetos` → `empreendimento`; `recursos` → `projetos`) e o build calcula automaticamente as relações inversas.

---

## 4. Home (`conteudo/home.yaml`)

O conteúdo da página inicial é controlado por `conteudo/home.yaml`:

```yaml
introducao: |
  Texto curto em Markdown (opcional).
destaques:
  - ref: publicacoes/otcc-001
  - ref: projetos/operon-task-community-edition
    rotulo: Projeto em destaque
```

A ordem de `destaques` define a ordem de exibição. Qualquer `ref` inexistente falha o build.

---

## 5. Regras de escrita do corpo

1. **Formato padrão:** Markdown (CommonMark + GFM) com blocos do catálogo editorial.
2. **Hierarquia de títulos:** comece o corpo em `##` (`h2`). O `h1` é gerado pelo layout a partir de `titulo`. Não pule níveis (ex.: `##` para `####`).
3. **Sem HTML bruto em Markdown:** tags HTML literais no Markdown falham a validação.
4. **Acessibilidade:** toda imagem exige texto alternativo (`![descrição clara](./imagens/x.png)`).
5. **MDX (exceção):** use `.mdx` apenas para composições aninhadas ou interatividade ligada à posição no texto.
   - **Proibido:** `import`, `export` ou expressões JS (`{...}`).
   - **Obrigatório:** a primeira linha do arquivo deve conter um comentário justificando o uso de MDX.
   - Componentes do catálogo são injetados automaticamente pelo layout.
6. **Sem código ou estilo em `conteudo/`:** nunca crie componentes, scripts ou CSS dentro de `conteudo/`.

---

## 6. Elementos nativos e blocos do catálogo

### 6.1 Elementos nativos (Marco 1)
- **Figura simples:** `![texto alternativo](./imagens/grafico.png "Legenda opcional")` — o título vira `<figcaption>`.
- **Alertas GFM:** `> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]`, `> [!CAUTION]` (rótulos renderizados em português).
- **Código:** blocos cercados ```` ```linguagem ```` com realce no build.
- **Terminal:** blocos cercados ```` ```terminal ```` (linhas iniciadas por `$ ` são comandos; demais linhas são saída).
- **Notas de rodapé e tabelas:** sintaxe GFM padrão.

### 6.2 Blocos do catálogo em YAML
Componentes do catálogo são invocados no Markdown como blocos cercados com o nome do componente e corpo YAML:

````markdown
```linha-do-tempo
- data: 2026-12-03
  titulo: Arquitetura consolidada
  texto: Contratos de conteúdo, catálogo e API aprovados.
```
````

Campos do tipo `markdown` dentro de blocos YAML aceitam Markdown em bloco (`|`) apenas com elementos nativos (sem aninhamento de outros componentes).

**Disponibilidade por marco (conforme [`docs/contratos/catalogo-editorial.md` §7](../contratos/catalogo-editorial.md#7-conjunto-inicial)):**
- **Marco 1:** elementos nativos e `figura`; `metricas`, `linha-do-tempo`, `comparativo`, `referencias` e `diagrama` entram no Marco 1 apenas se usados na publicação de validação (caso contrário, Marco 2).
- **Marco 2:** `arquivos`, `colunas`, `grade`, `secao` e página pública de demonstração `/catalogo-editorial`.
- **Sob demanda:** `galeria` e `grafico`.

---

## 7. Páginas livres em Astro

Conteúdos que não cabem nos layouts padrão podem ser criados como páginas livres em `site/src/pages/{slug}.astro` ou `site/src/pages/{slug}/index.astro` (previsto para o Marco 2). Devem usar o componente de metadados compartilhado do site (título, descrição e `canonical`), respeitar nomes reservados e manter acessibilidade básica.

---

## 8. Validações e fluxo de publicação

### O que falha o build
- Metadado obrigatório ausente ou inválido.
- Identificador referenciado inexistente (`projetos`, `empreendimento`, `home.yaml`).
- Caminho relativo inexistente (`imagem`, `arquivo`, imagens no corpo).
- Imagem sem texto alternativo.
- Componente desconhecido ou propriedades inválidas.
- MDX com `import`, `export` ou expressões.
- HTML bruto em Markdown.
- Hierarquia de títulos inválida ou colisão com nome reservado.

### O que gera aviso
- Remoção de âncora de título que já existia em conteúdo publicado.

### Fluxo via Pull Request
1. Crie um branch com as alterações em `conteudo/`.
2. Abra um Pull Request para `main`.
3. Quando o pipeline do site estiver ativo, valide a prévia gerada no PR antes de aprovar o merge.
4. Após o merge em `main`, o pipeline publica o site estático e (no Marco 2) sincroniza a lista de conteúdos avaliáveis com a API.
