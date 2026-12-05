# Contrato do catálogo editorial

- **Status:** Aceito em 2026-12-03.
- **Partes:** autores (humanos e agentes) ↔ pacote editorial (Codex) ↔ site (Codex).
- **Implementação:** `packages/editorial/`.
- **Decisões visuais:** do Codex, com aprovação do autor no Marco 1.

---

## 1. Propósito

O conteúdo declara **o que** apresentar (uma métrica, uma linha do tempo, uma figura larga). O catálogo decide **como**. O mesmo componente é usado a partir do Markdown, do MDX ou de uma página Astro, com o mesmo resultado.

---

## 2. Mecanismo de extensão (sem framework próprio)

Cada componente é uma pasta em `packages/editorial/components/{name}/` contendo:

| Item | Função |
|---|---|
| Schema | Propriedades válidas (Zod) |
| Renderizador | Função `propriedades + contexto → árvore HAST` (HTML semântico) |
| Estilos | CSS do componente sobre os tokens do design system |
| Comportamento | Opcional. Custom Element que aprimora o HTML no navegador |
| Demonstração | Exemplos em Markdown (e MDX, quando aplicável), usados na página pública e em testes |
| Ficha | `README.md` com os campos da seção 4 |

O **registro** do catálogo é um mapa simples `nome → definição`. Os plugins de Markdown e os adaptadores Astro consultam esse mapa.

**Limites intencionais:**
- Sem ciclo de vida, sem API de plugins para terceiros, sem carregamento dinâmico, sem linguagem de template própria.
- Usa o que já existe: unified (remark/rehype), hastscript e Zod.
- Abstrações compartilhadas entre componentes só quando três componentes precisarem delas.

**Adicionar um componente** = criar a pasta, registrar no mapa e incluir a demonstração. Os adaptadores Astro são genéricos e não exigem mudança por componente, exceto nos componentes de composição em MDX (seção 6).

---

## 3. Superfícies de autoria

| Superfície | Uso | Regras |
|---|---|---|
| **Markdown** | Padrão | CommonMark + GFM + blocos do catálogo |
| **MDX** | Composições com conteúdo aninhado, ou interatividade ligada à posição no texto | Sem `import`, `export` ou expressões. Componentes do catálogo são injetados pelo layout. Primeira linha: comentário justificando o uso de MDX |
| **Página Astro** | Páginas livres | Liberdade total ([contrato de conteúdo, seção 7](content.md#7-páginas-livres-em-astro)). Pode usar o catálogo pelos adaptadores Astro |

---

## 4. Ficha do componente

Todo componente documenta:
- **Nome** e **propósito:** quando usar e quando não usar.
- **Propriedades:** tipos, obrigatórios, valores permitidos.
- **Sintaxe Markdown** e **sintaxe MDX**, com exemplos copiáveis.
- **HTML semântico** gerado.
- **Degradação:** como aparece no GitHub ou em leitores de Markdown comuns.
- **Saídas:** página e feed (v1); texto (especificada, implementação futura).
- **Acessibilidade.**
- **Efeito em JSON-LD.**
- **Interatividade:** o que muda sem JavaScript.
- **Responsividade.**

---

## 5. Sintaxe no Markdown

### 5.1 Blocos do catálogo

Bloco cercado com o nome do componente e corpo em YAML:

````markdown
```linha-do-tempo
- data: 2026-12-03
  titulo: Arquitetura consolidada
  texto: Contratos de conteúdo, catálogo e API aprovados.
- data: 2026-12
  titulo: Validação visual
  texto: Home, publicação técnica e página de projeto.
```
````

**Campos do tipo `markdown`** aceitam Markdown em bloco (`|`) com elementos nativos. Não aceitam outros componentes do catálogo: não há aninhamento em Markdown. Aninhamento é caso de MDX.

### 5.2 Elementos nativos

| Elemento | Sintaxe | Observação |
|---|---|---|
| Figura simples | `![alt](./imagens/x.png "legenda")` | O título vira `figcaption` |
| Alertas | `> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]`, `> [!CAUTION]` | Rótulos exibidos em português |
| Código | ```` ```linguagem ```` | Realce no build (Shiki) |
| Terminal | ```` ```terminal ```` | Linhas iniciadas por `$ ` são comandos, as demais são saída |
| Notas de rodapé | `[^1]` | GFM |
| Tabelas | GFM | Largura `texto`, com rolagem horizontal quando necessário |

---

## 6. Larguras e composições

### 6.1 Larguras

`texto` (padrão, medida de leitura), `larga` e `total`. As medidas são definidas pelo layout (Codex). Os componentes de mídia, dados e composição aceitam a propriedade `largura`.

### 6.2 Componentes de composição

| Componente | Markdown | MDX | Uso |
|---|---|---|---|
| `colunas` | Bloco YAML com 2 ou 3 itens; campo `conteudo` do tipo `markdown` | `<Colunas><Coluna>…</Coluna></Colunas>` | Textos lado a lado. Coluna única em telas estreitas |
| `grade` | Bloco YAML com itens (`titulo`, `texto`, `imagem`, `ref` ou `url`) | `<Grade>` com `<Item>` | Grades de cartões: destaques, listas de recursos |
| `comparativo` | Bloco YAML com alternativas e critérios | `<Comparativo>` | Comparação estruturada (`table`) |
| `secao` | — | `<Secao largura="larga">…</Secao>` | Envolver qualquer conteúdo em outra largura |

Composições além destas (assimetrias, sobreposições, narrativas visuais) são feitas em **página livre**, não com novos parâmetros de composição.

---

## 7. Conjunto inicial

| Componente | Nível | Marco |
|---|---|---|
| Elementos nativos (seção 5.2) | Nativo | 1 |
| `figura` (largura, crédito, descrição longa) | Dados | 1 |
| `metricas` (`dl`) | Dados | 1, se usado na publicação de validação; senão 2 |
| `linha-do-tempo` (`ol` + `time`) | Dados | 1, se usado; senão 2 |
| `comparativo` (`table`) | Dados / composição | 1, se usado; senão 2 |
| `referencias` (`ol` + `cite`, alimenta `citation`) | Dados | 1, se usado; senão 2 |
| `arquivos` (downloads do pacote) | Dados | 2 |
| `diagrama` (SVG no build + descrição obrigatória) | Dados | 2, ou 1 se usado |
| `colunas`, `grade`, `secao` | Composição | 2 (`grade` pode ser antecipado para a Home) |
| `galeria`, `grafico` | Dados | Especificados; implementação quando um conteúdo pedir |

**Ferramentas de diagrama e gráfico:** decisão do Codex ([P09](../adr/README.md)). Critérios: saída SVG estática no build, especificação a partir de texto ou dados, sem JavaScript obrigatório no cliente, sem dependências pesadas. Se não houver solução sem navegador sem interface, o SVG pode ser gerado pelo autor e versionado junto à fonte do diagrama.

---

## 8. Contextos de saída

| Contexto | Restrições | v1 |
|---|---|---|
| Página | CSS completo, JavaScript opcional | Sim |
| Feed e e-mail | HTML sem script, CSS limitado (imagens estáticas, tabelas de dados) | Sim. A newsletter reutiliza esta saída |
| Texto | Sem HTML (`llms.txt`, versões `.md` futuras) | Especificada na ficha, implementação futura |

**Regra:** todo componente gera HTML completo no build. JavaScript apenas aprimora.

---

## 9. Portas de apresentação

O núcleo não conhece o Astro. Ele recebe, pelo contexto de renderização:

| Porta | Entrada → saída | Implementação na v1 |
|---|---|---|
| Resolver imagem | caminho relativo → `src`, `srcset`, largura, altura | Otimização de imagens do Astro |
| Ler dados | caminho relativo → linhas (CSV) ou objeto (JSON/YAML) | Leitura no build |
| Resolver referência | identificador → URL e título | Coleções do Astro |

---

## 10. Página pública de demonstração

- URL `/catalogo-editorial`, pública e indexável, ligada ao projeto luanmonteiro.com.
- Gerada a partir das demonstrações dos componentes. Para cada exemplo, mostra **a fonte** (Markdown/MDX) e **o resultado**.
- Serve como documentação para autores e agentes, referência visual do Codex e base para testes de regressão visual do Grok.
- Excluída do índice de busca interna, para não poluir os resultados.
