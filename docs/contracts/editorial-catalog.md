# Contrato do catálogo editorial

- **Status:** Aceito em 2026-12-03. Revisado em 2026-12-05: nomes de componentes e propriedades em inglês, textos de interface em dicionários por idioma. Revisado de novo em 2026-12-05 para o sistema editorial ([D28, D30](../adr/README.md)): cadeia única de renderização, formato do item de galeria e referências pelo índice editorial ([CHANGELOG](CHANGELOG.md)).
- **Partes:** autores (humanos e agentes) ↔ pacote editorial (Codex) ↔ site (Codex).
- **Implementação:** `packages/editorial/`.
- **Decisões visuais:** do Codex, com aprovação do autor no Marco 1.

---

## 1. Propósito

O conteúdo declara **o que** apresentar (uma métrica, uma linha do tempo, uma figura larga). O catálogo decide **como**. O mesmo componente é usado a partir do Markdown, do MDX ou de uma página Astro, com o mesmo resultado.

---

## 2. Mecanismo de extensão (sem framework próprio)

Cada componente é uma pasta em `packages/editorial/src/components/{name}/` contendo:

| Item | Função |
|---|---|
| `schema.ts` | Propriedades válidas (Zod) |
| `render.ts` | Função `props + context → árvore HAST` (HTML semântico) |
| `styles.css` | CSS do componente sobre os tokens do design system |
| `element.ts` | Opcional. Custom Element que aprimora o HTML no navegador |
| `demo.md` (e `demo.mdx`, quando aplicável) | Exemplos usados na página pública e em testes |
| `README.md` | Ficha do componente, em português (seção 4) |

O **registro** do catálogo é um mapa simples `name → definition`. Os plugins de Markdown e os adaptadores Astro consultam esse mapa.

**Textos de interface** gerados pelos componentes (ex.: "Legenda", "Fonte", rótulos de alertas, "Copiar") vêm de dicionários por idioma no pacote editorial (`pt-BR` na v1), nunca fixados no renderizador. O idioma chega pelo `context`.

**Limites intencionais:**
- Sem ciclo de vida, sem API de plugins para terceiros, sem carregamento dinâmico, sem linguagem de template própria.
- Usa o que já existe: unified (remark/rehype), hastscript e Zod.
- Abstrações compartilhadas entre componentes só quando três componentes precisarem delas.

**Cadeia única de renderização:** os mesmos plugins de Markdown do pacote editorial ficam registrados na configuração de Markdown do Astro e na integração MDX. Assim, `render()` da Content Layer produz o mesmo resultado para `.md` e `.mdx` ([arquitetura §6.1](../architecture.md#61-fonte-editorial-e-repositório-de-conteúdo)).

**Adicionar um componente** = criar a pasta, registrar no mapa e incluir a demonstração. Os adaptadores Astro são genéricos e não exigem mudança por componente, exceto nos componentes de composição em MDX (seção 6).

---

## 3. Superfícies de autoria

| Superfície | Uso | Regras |
|---|---|---|
| **Markdown** | Padrão | CommonMark + GFM + blocos do catálogo |
| **MDX** | Composições com conteúdo aninhado, ou interatividade ligada à posição no texto | Sem `import`, `export` ou expressões. Componentes do catálogo são injetados pelo layout. Primeira linha: comentário justificando o uso de MDX. Processado pela integração oficial `@astrojs/mdx` ([D28](../adr/README.md)) |
| **Página Astro** | Páginas livres | Liberdade total ([contrato de conteúdo, seção 13](content.md#13-páginas-livres-em-astro)). Pode usar o catálogo pelos adaptadores Astro |

---

## 4. Ficha do componente

O `README.md` de cada componente, escrito em português, documenta:
- **Nome** e **propósito:** quando usar e quando não usar.
- **Propriedades:** tipos, obrigatórios, valores permitidos.
- **Sintaxe Markdown** e **sintaxe MDX**, com exemplos copiáveis.
- **HTML semântico** gerado.
- **Degradação:** como aparece no GitHub ou em leitores de Markdown comuns.
- **Saídas:** `page` e `feed` (v1); `text` (especificada, implementação futura).
- **Acessibilidade.**
- **Efeito em JSON-LD.**
- **Interatividade:** o que muda sem JavaScript.
- **Responsividade.**
- **Textos de interface** usados (chaves do dicionário).

---

## 5. Sintaxe no Markdown

### 5.1 Blocos do catálogo

Bloco cercado com o nome do componente (inglês, kebab-case) e corpo em YAML. As chaves ficam em inglês e os valores, em português:

````markdown
```timeline
- date: 2026-12-03
  title: Arquitetura consolidada
  text: Contratos de conteúdo, catálogo e API aprovados.
- date: 2026-12
  title: Validação visual
  text: Home, publicação técnica e página de projeto.
```
````

**Campos do tipo `markdown`** aceitam Markdown em bloco (`|`) com elementos nativos. Não aceitam outros componentes do catálogo: não há aninhamento em Markdown. Aninhamento é caso de MDX.

### 5.2 Elementos nativos

| Elemento | Sintaxe | Observação |
|---|---|---|
| Figura simples | `![alt](./images/x.png "legenda")` | O título vira `figcaption` |
| Alertas | `> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]`, `> [!CAUTION]` | Rótulos exibidos vêm do dicionário (`pt-BR`) |
| Código | ```` ```language ```` | Realce no build (Shiki) |
| Terminal | ```` ```terminal ```` | Linhas iniciadas por `$ ` são comandos, as demais são saída |
| Notas de rodapé | `[^1]` | GFM |
| Tabelas | GFM | Largura `reading`, com rolagem horizontal quando necessário |

---

## 6. Larguras e composições

### 6.1 Larguras

Propriedade `width`, com os valores `reading` (padrão, medida de leitura), `wide` e `full`. As medidas são definidas pelo layout (Codex). Os componentes de mídia, dados e composição aceitam `width`.

### 6.2 Componentes de composição

| Componente | Markdown | MDX | Uso |
|---|---|---|---|
| `columns` | Bloco YAML com 2 ou 3 itens; campo `content` do tipo `markdown` | `<Columns><Column>…</Column></Columns>` | Textos lado a lado. Coluna única em telas estreitas |
| `grid` | Bloco YAML com itens (`title`, `text`, `image`, `ref` ou `url`) | `<Grid>` com `<GridItem>` | Grades de cartões: destaques, listas de recursos |
| `comparison` | Bloco YAML com alternativas e critérios | `<Comparison>` | Comparação estruturada (`table`) |
| `section` | — | `<Section width="wide">…</Section>` | Envolver qualquer conteúdo em outra largura |

Composições além destas (assimetrias, sobreposições, narrativas visuais) são feitas em **página livre**, não com novos parâmetros de composição.

---

## 7. Conjunto inicial

| Componente | Propriedades principais | Nível | Marco |
|---|---|---|---|
| Elementos nativos (seção 5.2) | — | Nativo | 1 |
| `figure` | `image`, `alt`, `caption`, `credit?`, `longDescription?`, `width` | Dados | 1 |
| `metrics` | itens: `label`, `value`, `unit?`, `context?` | Dados | 1, se usado na publicação de validação; senão 2 |
| `timeline` | itens: `date`, `title`, `text` | Dados | 1, se usado; senão 2 |
| `comparison` | alternativas e critérios (detalhe na ficha) | Dados / composição | 1, se usado; senão 2 |
| `references` | itens: `title`, `url?`, `source?` (alimenta `citation`) | Dados | 1, se usado; senão 2 |
| `downloads` | arquivos do pacote em `files/` | Dados | 2 |
| `diagram` | fonte do diagrama, `description` obrigatória, `width` | Dados | 2, ou 1 se usado |
| `columns`, `grid`, `section` | seção 6.2 | Composição | 2 (`grid` pode ser antecipado para a Home) |
| `gallery` | itens: `image`, `alt`, `caption?`, `credit?`, mais `width`. O mesmo formato de item dos metadados `cover` e `gallery` ([contrato de conteúdo §9](content.md#9-imagens-capa-galeria-e-compartilhamento)) | Dados | Quando um conteúdo pedir |
| `chart` | — | Dados | Especificado; implementação quando um conteúdo pedir |

Propriedades com `?` são opcionais. Os detalhes de cada uma ficam na ficha do componente.

**Ferramentas de diagrama e gráfico:** decisão do Codex ([P09](../adr/README.md)). Critérios: saída SVG estática no build, especificação a partir de texto ou dados, sem JavaScript obrigatório no cliente, sem dependências pesadas. Se não houver solução sem navegador sem interface, o SVG pode ser gerado pelo autor e versionado junto à fonte do diagrama.

---

## 8. Contextos de saída

| Contexto | Restrições | v1 |
|---|---|---|
| `page` | CSS completo, JavaScript opcional | Sim |
| `feed` (feed e e-mail) | HTML sem script, CSS limitado (imagens estáticas, tabelas de dados) | Sim. A newsletter reutiliza esta saída |
| `text` | Sem HTML (`llms.txt`, versões `.md` futuras) | Especificada na ficha, implementação futura |

**Regra:** todo componente gera HTML completo no build. JavaScript apenas aprimora.

---

## 9. Portas de apresentação

O núcleo não conhece o Astro. Ele recebe pelo `context`:

| Porta | Entrada → saída | Implementação na v1 |
|---|---|---|
| `resolveImage` | caminho relativo → `src`, `srcset`, `width`, `height` | Otimização de imagens do Astro |
| `readData` | caminho relativo → linhas (CSV) ou objeto (JSON/YAML) | Leitura no build |
| `resolveReference` | identificador → URL pública e título | Índice editorial (só entradas publicadas) + mapa de rotas. Identificador inexistente ou rascunho falha o build |
| `locale` e `t` (dicionário) | chave → texto de interface | Dicionário `pt-BR` |

---

## 10. Página pública de demonstração

- URL `/catalogo-editorial`, pública e indexável, ligada ao projeto luanmonteiro.com.
- Gerada a partir das demonstrações dos componentes. Para cada exemplo, mostra **a fonte** (Markdown/MDX) e **o resultado**.
- Serve como documentação para autores e agentes, referência visual do Codex e base para testes de regressão visual do Grok.
- Excluída do índice de busca interna, para não poluir os resultados.
