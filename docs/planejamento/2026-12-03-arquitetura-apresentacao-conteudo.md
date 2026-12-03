# Arquitetura de apresentação e renderização de conteúdo — luanmonteiro.com

- **Data:** 2026-12-03
- **Status:** Direção aprovada e consolidada em [`docs/contratos/catalogo-editorial.md`](../contratos/catalogo-editorial.md) e [`docs/contratos/conteudo.md`](../contratos/conteudo.md) em 2026-12-03. Mantido como registro do raciocínio. Em caso de divergência, prevalecem os contratos (ex.: páginas livres têm liberdade total; linha do tempo entrou no conjunto inicial).
- **Complementa:** [Arquitetura inicial, revisão 2](2026-12-03-arquitetura-inicial-revisao-2.md). Este documento substitui a seção 5.2 daquele e detalha a camada de apresentação.
- **Escopo:** contrato entre conteúdo, componentes e apresentação. As decisões visuais detalhadas (tipografia, paleta, espaçamentos, composição) ficam para a etapa de desenvolvimento com o Codex.

---

## 1. O problema

Três exigências puxam em direções diferentes:

| Exigência | Puxa para |
|---|---|
| **Markdown portável** e substituição incremental de tecnologias | Conteúdo simples, sem código, sem dependência do Astro |
| **Qualidade visual editorial** (galerias, gráficos, diagramas, métricas, comparativos) | Componentes ricos, composição livre, MDX e Astro |
| **Autoria simples**, inclusive por agentes de IA | Poucas regras, sintaxe previsível, erros detectados automaticamente |

Renderizar Markdown com uma folha de estilo atende só à primeira. Escrever tudo em MDX com componentes Astro atende só à segunda e prende o conteúdo ao framework.

**A tese desta proposta:** a liberdade visual mora num **catálogo de componentes editoriais com contrato próprio**, e não na sintaxe do arquivo. O conteúdo declara *o quê* (uma métrica, uma linha do tempo, um gráfico a partir de um CSV). O catálogo decide *como* isso aparece. Assim:
- O mesmo componente pode ser usado a partir do Markdown, do MDX ou de uma página Astro.
- A apresentação pode ser refeita sem tocar no conteúdo.
- O conteúdo pode migrar de gerador levando apenas o contrato.

---

## 2. Princípios de apresentação

1. **O conteúdo descreve significado, não aparência.** Nenhuma classe CSS, cor ou medida no conteúdo, apenas nomes do catálogo e propriedades semânticas (ex.: `largura: larga`).
2. **Um catálogo, várias superfícies.** Markdown, MDX e páginas Astro usam os mesmos componentes, com o mesmo resultado visual.
3. **HTML completo no build.** Todo componente gera HTML semântico e estático. JavaScript apenas aprimora: nunca é necessário para ler, indexar ou citar.
4. **Degradação legível.** Fora do site (GitHub, leitor de RSS, outro gerador), o conteúdo continua compreensível.
5. **O caminho simples é o padrão.** Markdown é o formato padrão, MDX é exceção justificada e página Astro é exceção deliberada.
6. **O build é o revisor.** Componente desconhecido, propriedade inválida, imagem sem texto alternativo ou arquivo inexistente falham o build com mensagem clara. É isso que torna a autoria por agentes segura.

---

## 3. Camadas

```
┌─────────────────────────────────────────────────────────────────────────┐
│ CONTEÚDO            conteudo/                                           │
│ Markdown · MDX · YAML/CSV/JSON · imagens · arquivos                     │
│ Conhece apenas: schemas de metadados e nomes/propriedades do catálogo   │
└──────────────────────────────────┬──────────────────────────────────────┘
                                   │ contrato
┌──────────────────────────────────▼──────────────────────────────────────┐
│ CONTRATO EDITORIAL  pacotes/editorial/          (sem Astro)             │
│ · schemas de metadados e de cada componente                             │
│ · núcleo de renderização: dados → HTML semântico (árvore HAST)          │
│ · plugins de Markdown (unified: remark/rehype)                          │
│ · comportamento interativo como Custom Elements                         │
│ · design tokens em variáveis CSS                                        │
└──────────────────────────────────┬──────────────────────────────────────┘
                                   │ adaptadores
┌──────────────────────────────────▼──────────────────────────────────────┐
│ APRESENTAÇÃO        site/                       (Astro)                 │
│ · layouts (editorial, técnico, projeto, livre)                          │
│ · componentes Astro finos que delegam ao núcleo (usados por MDX/.astro) │
│ · otimização de imagens, coleções, rotas, Tailwind                      │
└──────────────────────────────────┬──────────────────────────────────────┘
                                   │ build
┌──────────────────────────────────▼──────────────────────────────────────┐
│ INFRAESTRUTURA      saída estática → Workers Static Assets              │
└─────────────────────────────────────────────────────────────────────────┘
```

É o mesmo padrão de **portas e adaptadores** proposto para a API, aplicado à apresentação. O núcleo não sabe que o Astro existe. O Astro é um adaptador.

**Portas que o núcleo expõe** (implementadas pelo Astro hoje e por outro gerador amanhã):
- **Resolução de imagens:** recebe um caminho relativo e devolve `src`, `srcset`, largura e altura. Hoje implementada com a otimização de imagens do Astro.
- **Leitura de dados:** recebe um caminho relativo ao pacote da publicação e devolve as linhas do CSV ou o objeto JSON/YAML.
- **Resolução de links:** recebe uma referência a outro conteúdo e devolve a URL permanente.

---

## 4. Três superfícies de autoria

| Superfície | Quando usar | Portabilidade | Regras |
|---|---|---|---|
| **Markdown** (`.md`) | Padrão para todo conteúdo, inclusive o rico | Alta. CommonMark + GFM + extensões do catálogo com degradação legível | Somente a sintaxe definida na seção 6 |
| **MDX** (`.mdx`) | Composição que o Markdown não expressa: componentes aninhados, ou interatividade que dependa da posição exata no texto | Média. Portável para qualquer ambiente com MDX desde que o catálogo seja reimplementado | **Sem `import`, sem `export`, sem expressões JavaScript.** Apenas componentes do catálogo, disponibilizados automaticamente pelo layout. Uso justificado em comentário no topo do arquivo |
| **Página Astro** (`.astro`) | Páginas livres que não seguem template: apresentações especiais, landing pages | Baixa, aceita por definição | Usa o mesmo design system e o mesmo catálogo. Não guarda conteúdo textual extenso, que deve ficar em Markdown ou dados importados pela página |

**Consequência:** um MDX que segue as regras é, na prática, Markdown com tags conhecidas. Convertê-lo para outro formato (Markdown com blocos do catálogo, Markdoc, shortcodes do Hugo) é uma transformação mecânica, sem reescrita de lógica.

---

## 5. Alternativas para o contrato de componentes

| Opção | Descrição | Acoplamento ao Astro | Liberdade visual | Custo inicial |
|---|---|---|---|---|
| A. Componentes Astro como fonte única | Markdown simples com estilo. Todo conteúdo rico em MDX com componentes `.astro` | **Alto:** todo conteúdo rico fica preso a MDX + Astro | Alta | Baixo |
| B. Markdoc como formato rico | Tags declarativas validadas por schema, sem código no conteúdo | Médio (a sintaxe Markdoc é independente) | Alta | Médio. Introduz um terceiro formato além de Markdown e MDX, não previsto na composição definida |
| **C. Catálogo com núcleo independente** | Contrato e renderização fora do Astro. Markdown estendido por blocos do catálogo. MDX e Astro como superfícies opcionais | **Baixo:** restrito a layouts e adaptadores | Alta | Médio. Exige disciplina de estrutura desde o início |

**Recomendação: C.** O custo adicional é estrutural, não de volume. Ele é controlado implementando no início apenas os componentes que os primeiros conteúdos usam (seção 6.3).

---

## 6. Catálogo de componentes editoriais

### 6.1 Especificação de cada componente

Todo componente do catálogo é documentado com a mesma ficha:

| Campo | Conteúdo |
|---|---|
| Nome | Em português, estável (ex.: `metricas`, `linha-do-tempo`) |
| Propósito | Uma frase: quando usar e quando não usar |
| Propriedades | Schema validado (tipos, obrigatórios, valores permitidos) |
| Sintaxe Markdown | Exemplo completo, copiável |
| Sintaxe MDX | Exemplo equivalente |
| HTML semântico | Elementos gerados (ex.: `figure`, `dl`, `ol`, `table`) |
| Degradação | Como aparece no GitHub ou em um leitor de Markdown comum |
| Saídas | Representação em página, em feed/e-mail e em texto (seção 6.4) |
| Acessibilidade | Texto alternativo, descrição longa, ordem de leitura |
| Efeito em dados estruturados | Se contribui para o JSON-LD (ex.: `citation`, `image`) |
| Interatividade | Opcional. Qual aprimoramento e o que acontece sem JavaScript |

A ficha é ao mesmo tempo especificação para o Codex, guia para autores e agentes, e documentação pública.

### 6.2 Níveis

| Nível | O que é | Como se escreve |
|---|---|---|
| **1. Elementos nativos** | Tudo o que o Markdown já expressa, com tratamento visual completo | Markdown puro |
| **2. Componentes de dados** | Componentes descritos por dados estruturados | Bloco cercado (*fenced block*) com nome do catálogo e corpo em YAML |
| **3. Interatividade** | Aprimoramento de um componente de nível 2 | Mesma sintaxe. O comportamento é adicionado por Custom Element no navegador |

### 6.3 Catálogo proposto

**Nível 1: elementos nativos com tratamento editorial**

| Elemento | Sintaxe | HTML | Tratamento esperado |
|---|---|---|---|
| Títulos | `##`, `###` | `h2`–`h4` com âncoras estáveis | O `h1` vem do layout. O sumário é gerado a partir deles |
| Texto, listas, ênfases | Padrão | `p`, `ul`, `ol`, `em`, `strong` | Tipografia editorial, medida de linha controlada |
| Citação | `>` | `blockquote` | Variante de destaque (*pull quote*) |
| Alertas e notas | `> [!NOTE]`, `> [!WARNING]` (sintaxe GFM) | `aside` com papel semântico | Rótulos exibidos em português |
| Figura | `![alt](./imagens/x.png "legenda")` | `figure` + `img` + `figcaption` | Otimização, dimensões explícitas, legenda a partir do título |
| Tabela | GFM | `table` com rolagem horizontal em telas estreitas | Numéricos alinhados, cabeçalho fixo em tabelas longas |
| Código | ```` ```ts ```` | `pre` + `code` | Realce de sintaxe no build (o Astro já usa Shiki), botão de copiar como aprimoramento |
| Terminal | ```` ```terminal ```` | `pre` com marcação de prompt e saída | Distinção visual entre comando e saída |
| Notas de rodapé | `[^1]` (GFM) | `section` de notas com links de retorno | Estilo editorial |

**Nível 2: componentes de dados**

| Componente | Propósito | HTML semântico | Degradação no GitHub |
|---|---|---|---|
| `figura` | Imagem com largura (texto, larga, total), crédito e descrição longa | `figure` | Bloco YAML legível |
| `galeria` | Conjunto de imagens com legendas | `figure` contendo `ul` de `figure` | Bloco YAML legível |
| `diagrama` | Diagrama a partir de texto (ex.: Mermaid) | SVG estático no build + descrição textual | O GitHub renderiza Mermaid nativamente |
| `grafico` | Gráfico a partir de CSV/JSON do pacote | SVG estático + tabela de dados acessível | Bloco YAML legível |
| `metricas` | Indicadores com valor, unidade e contexto | `dl` | Bloco YAML legível |
| `comparativo` | Comparação entre alternativas por critérios | `table` com cabeçalhos de linha e coluna | Bloco YAML legível |
| `linha-do-tempo` | Eventos datados | `ol` + `time datetime` | Bloco YAML legível |
| `referencias` | Fontes citadas | `ol` + `cite` + links | Bloco YAML legível |
| `arquivos` | Arquivos para download do pacote | `ul` com nome, formato e tamanho | Bloco YAML legível |

**Prioridade de implementação:** o catálogo completo fica especificado, mas só é implementado o que os primeiros conteúdos usam. Pelo perfil dos conteúdos iniciais (investigação técnica, projetos, empreendimento), o conjunto provável é: todos os elementos nativos, `figura`, `diagrama`, `metricas`, `comparativo`, `referencias` e `arquivos`. `galeria`, `grafico` e `linha-do-tempo` entram quando um conteúdo pedir.

### 6.4 Contextos de saída

O mesmo componente precisa aparecer bem em lugares com capacidades diferentes:

| Contexto | Capacidade | Exemplo (`grafico`) |
|---|---|---|
| **Página** | CSS completo, JavaScript opcional | SVG estilizado com interação |
| **Feed e e-mail** | HTML sem script, CSS limitado | Imagem estática + tabela de dados |
| **Texto** (`llms.txt`, versões `.md` futuras) | Sem HTML | Título, descrição e dados em tabela Markdown |

Na v1, cada componente implementa **página** e **feed**. A newsletter reaproveita a saída de feed. A saída **texto** fica especificada na ficha e é implementada quando as versões `.md` das páginas forem adotadas.

---

## 7. Sintaxe de extensão do Markdown

### 7.1 Escolha: blocos cercados com YAML

````markdown
```metricas
- rotulo: Tempo de resposta (p95)
  valor: 182
  unidade: ms
  contexto: Produção, novembro de 2026
- rotulo: Taxa de erro
  valor: 0,4
  unidade: "%"
```
````

````markdown
```grafico
tipo: linha
titulo: Latência p95 por dia
dados: ./dados/latencia.csv
x: data
y: p95_ms
descricao: A latência caiu após a mudança de cache em 12/11.
```
````

**Por que blocos cercados, e não diretivas (`:::nome`) ou componentes:**

| Critério | Blocos cercados | Diretivas `:::` |
|---|---|---|
| Sintaxe | CommonMark puro | Proposta não padronizada |
| Degradação no GitHub e leitores comuns | Bloco de código legível | Texto solto com `:::` |
| Suporte em outros geradores | O Hugo mapeia blocos por linguagem para templates próprios (*render hooks*). Ecossistemas baseados em unified e em markdown-it também | Depende de plugin específico |
| Facilidade para agentes | YAML é previsível e validável por schema | Atributos em sintaxe própria |
| Limitação | O corpo é dado, não Markdown rico | Aceita Markdown dentro |

**Limitação aceita:** blocos cercados não envolvem prosa com formatação rica. Os componentes que precisarem disso (ex.: um comparativo com parágrafos longos em cada coluna) têm duas saídas: campos de texto curtos com Markdown em linha dentro do YAML, ou uso de MDX. As diretivas ficam como evolução, se essa limitação se mostrar frequente.

### 7.2 Convenções adicionais

- **Figura simples:** sintaxe padrão de imagem, com o título como legenda. A forma `figura` só é usada quando houver largura, crédito ou descrição longa.
- **Alertas:** sintaxe GFM (`> [!NOTE]`). A palavra-chave é em inglês por ser padrão do GFM, mas o rótulo exibido é em português.
- **Âncoras:** geradas a partir do texto do título. Renomear um título muda a âncora. Por isso a ferramenta de validação avisa quando âncoras de conteúdo já publicado desaparecem, pois links e citações externas podem apontar para elas.

---

## 8. Pacote de publicação

Cada conteúdo é uma **pasta autocontida**:

```
conteudo/publicacoes/otcc-001/
├── index.md            (ou index.mdx)
├── imagens/
│   └── arquitetura.svg
├── dados/
│   └── medicoes.csv
└── arquivos/
    └── relatorio-completo.pdf
```

- O slug é o nome da pasta. Mover a pasta inteira move tudo junto.
- Referências sempre relativas (`./imagens/...`, `./dados/...`). Caminho inexistente falha o build.
- Imagens são otimizadas no build. Arquivos de `arquivos/` são publicados sob a URL do conteúdo (`/publicacoes/otcc-001/arquivos/relatorio-completo.pdf`), também permanente.
- Dados (CSV/JSON/YAML) são lidos no build. Opcionalmente também são publicados, para que leitores e agentes acessem a fonte dos gráficos. Isso favorece citação e verificabilidade.
- O mesmo formato vale para projetos, empreendimentos e recursos. Conteúdos sem arquivos auxiliares podem ser um único arquivo, sem pasta.

O conceito é o mesmo dos *page bundles* do Hugo e de convenções equivalentes em outros geradores. Ou seja, portável.

---

## 9. Layouts

| Layout | Uso padrão | Características (a detalhar com o Codex) |
|---|---|---|
| **Editorial** | Publicações narrativas, ensaios | Foco em leitura contínua, tipografia de texto longo, figuras que se expandem além da coluna |
| **Técnico** | Investigações, documentação | Sumário navegável, mais espaço para código, tabelas e diagramas, metadados técnicos (versões, ambiente) |
| **Projeto** | Projetos e empreendimentos | Resumo, situação, links (repositório, site), publicações e recursos relacionados calculados no build |
| **Livre** | Páginas livres | Moldura mínima (cabeçalho, rodapé, tokens). O conteúdo controla o restante |

- Cada coleção tem um layout padrão. O metadado `layout` permite trocá-lo, com valores fechados e validados.
- O layout é **indicação de apresentação**, não estrutura. Num gerador futuro, cada valor é mapeado para um template equivalente.
- Os quatro layouts compartilham cabeçalho, rodapé, tokens e catálogo. A diferença está na composição da página, não em sistemas visuais distintos.

---

## 10. Design system

| Elemento | Proposta arquitetural |
|---|---|
| **Tokens** (tipografia, escala, espaçamento, cores, raios, sombras) | Fonte da verdade em **variáveis CSS** no pacote editorial. O Tailwind consome os tokens pela configuração de tema. Remover o Tailwind não perde os tokens |
| **Larguras editoriais** | Três larguras semânticas: `texto` (medida de leitura), `larga` e `total`. Componentes declaram a largura e o layout define as medidas. É a base de uma composição editorial de qualidade |
| **Estilos dos componentes** | Classes e estilos no pacote editorial, não em estilos com escopo do Astro, para que sobrevivam à troca de gerador |
| **Responsividade** | Definida por componente na ficha do catálogo (ex.: tabela rola, galeria vira coluna única, comparativo vira lista) |
| **Referência viva** | Uma página de catálogo que renderiza todos os componentes e variantes. É documentação, referência visual para o Codex e base para testes de regressão visual pelo Grok |

**Direção estética** (já expressa pelo autor): sóbria, conservadora, elegante, atemporal, responsiva. A materialização (famílias tipográficas, paleta, modo escuro, ritmo vertical, estilo de impressão) é decisão da etapa com o Codex.

---

## 11. SEO e GEO na camada de apresentação

| Requisito | Como o contrato garante |
|---|---|
| Conteúdo indexável sem JavaScript | Todo componente gera HTML completo no build (princípio 3) |
| Números e fatos legíveis por máquinas | Gráficos acompanhados de tabela de dados. Métricas em `dl`. Comparativos em `table` |
| Diagramas compreensíveis | SVG estático com texto + descrição textual obrigatória |
| Imagens | Texto alternativo obrigatório (falha o build), dimensões explícitas, legendas em `figcaption` |
| Citações | O componente `referencias` alimenta `citation` no JSON-LD da publicação |
| Estrutura | Um `h1` por página (vindo do layout), hierarquia validada, âncoras estáveis para citação de trechos |
| Feed e e-mail | Saída de feed por componente (seção 6.4), com texto completo no RSS |
| Desempenho | Sem JavaScript por padrão. Imagens otimizadas. Scripts carregados apenas nas páginas que têm componentes interativos |

---

## 12. Fluxo de autoria (humanos e agentes)

1. Copiar o modelo de pacote (`conteudo/_modelos/publicacao/`) para uma nova pasta.
2. Preencher os metadados e escrever em Markdown, consultando a ficha dos componentes no catálogo.
3. Colocar imagens, dados e arquivos nas subpastas.
4. Abrir um PR. O build valida tudo, e a prévia mostra o resultado visual.
5. Fazer o merge para publicar.

**Regras para agentes** (a constar no `AGENTS.md` e no guia de publicação):
- Preferir Markdown. Usar MDX apenas quando a ficha do componente indicar que a composição desejada exige MDX, e justificar no topo do arquivo.
- Nunca criar componentes, estilos ou scripts dentro do conteúdo. Necessidade nova vira proposta de componente para o catálogo.
- Nunca usar HTML bruto no Markdown. A validação rejeita, salvo exceções registradas.
- Toda imagem com texto alternativo descritivo, e todo gráfico ou diagrama com descrição textual.

**Validações no build:**
- Componente inexistente ou propriedades inválidas.
- Caminho relativo quebrado, imagem sem texto alternativo.
- MDX com `import`, `export` ou expressões.
- HTML bruto em Markdown.
- Hierarquia de títulos inválida.
- Âncoras publicadas que desapareceram (aviso).

As mensagens de erro citam o arquivo, a linha e a ficha do componente. É isso que permite a um agente corrigir sozinho.

---

## 13. Mapa de acoplamento ao Astro

| Item | Acoplado ao Astro? | Em caso de troca de gerador |
|---|---|---|
| Markdown com blocos do catálogo | Não | Reimplementar o catálogo na nova ferramenta. O conteúdo não muda |
| Dados, imagens, arquivos dos pacotes | Não | Nada muda |
| Schemas de metadados e de componentes | Não (TypeScript + biblioteca de schema, no pacote editorial) | Reaproveitáveis em ambiente JavaScript. Fonte da especificação em qualquer outro |
| Núcleo de renderização e plugins unified | Não | Reaproveitáveis em geradores baseados em unified. Referência de comportamento nos demais |
| Custom Elements e tokens CSS | Não | Reaproveitáveis sem mudança |
| MDX com regras da seção 4 | Parcialmente (MDX, não Astro) | Portável para ambientes com MDX, ou conversão mecânica |
| Layouts, wrappers de componentes, configuração de coleções e rotas | **Sim** | Reescrever. É a camada de apresentação, prevista para isso |
| Páginas livres `.astro` | **Sim** | Reescrever. Exceção deliberada |
| Otimização de imagens | **Sim**, mas atrás de uma porta | Novo adaptador de resolução de imagens |

---

## 14. Decisões deixadas para a etapa com o Codex

- Direção tipográfica, paleta, modo escuro, ritmo vertical e estilo de impressão.
- Composição visual de cada layout e de cada componente, respeitando as fichas.
- Ferramenta de geração de gráficos em SVG no build. Critérios: saída estática, especificação a partir de dados, sem JavaScript obrigatório no cliente e sem dependências pesadas.
- Ferramenta de renderização de diagramas no build. Critério adicional: não exigir navegador sem interface no pipeline, se possível. Se não for possível, registrar o custo em ADR. Alternativa aceitável: SVG gerado pelo autor e versionado junto ao texto-fonte do diagrama.
- Estilo de realce de código (dentro do Shiki, já incluído no Astro).

---

## 15. Riscos e pontos a validar em prova de conceito

| Ponto | Por que validar antes |
|---|---|
| Otimização de imagens do Astro aplicada a imagens referenciadas dentro de blocos do catálogo (ex.: `galeria`) | O Astro otimiza nativamente imagens do Markdown padrão. Imagens geradas por plugin precisam passar pela porta de resolução |
| Publicação dos arquivos de `arquivos/` e `dados/` com URL permanente | Por padrão, o Astro não publica arquivos que não sejam imagens colocados junto ao conteúdo |
| Componentes MDX disponibilizados automaticamente, sem `import` | Necessário para cumprir a regra de MDX sem código |
| Renderização de diagramas no build sem navegador | Define se o pipeline fica leve |
| Saída de feed dos componentes | Leitores de RSS e clientes de e-mail têm suporte limitado a CSS e SVG |

Esses pontos são riscos de arquitetura, não tarefas. Se algum se mostrar inviável, a alternativa é registrada em ADR antes de seguir.

---

## 16. Questões pendentes

1. **Contrato de componentes:** confirmar a opção C (catálogo com núcleo independente do Astro) frente à opção A (componentes Astro como fonte, com custo menor agora e mais acoplamento).
2. **Sintaxe de extensão:** confirmar blocos cercados com YAML como única extensão do Markdown na v1, deixando diretivas como evolução.
3. **Página de catálogo:** pública (documentação do projeto luanmonteiro.com, boa para o caráter de documentação aberta) ou apenas interna (prévias e testes)?
