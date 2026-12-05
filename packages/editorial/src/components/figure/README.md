# Figura

**Propósito:** apresentar uma imagem com legenda, crédito e descrição longa opcional. Use quando a imagem acrescentar informação; toda imagem exige texto alternativo.

**Propriedades:** `image`, `alt` e `caption` obrigatórios; `credit` e `longDescription` opcionais; `width` aceita `reading`, `wide` ou `full`, com padrão `reading`.

**Markdown:**

````markdown
```figure
image: ./images/study.svg
alt: Formas circulares em tons de verde e areia sobre fundo claro.
caption: Composição vetorial demonstrativa.
width: wide
```
````

**MDX:** os mesmos dados são serializados no bloco de catálogo; não são aceitas expressões.

**HTML semântico:** `<figure>` com `<img>` e `<figcaption>`. A descrição longa fica em `<details>` nativo.

**Degradação:** renderizadores Markdown comuns mostram as propriedades em YAML como bloco de código. Markdown nativo com `![alt](path "caption")` continua sendo a opção mais portátil.

**Saídas:** página e feed mostram imagem, legenda e crédito; texto mantém alternativa, legenda e descrição.

**Acessibilidade:** `alt` é obrigatório; a descrição detalhada pode ser aberta por teclado e leitor de tela.

**JSON-LD:** nenhum efeito.

**Interatividade:** `<details>` funciona sem JavaScript.

**Responsividade:** a largura `reading` acompanha a medida de leitura; `wide` e `full` expandem em telas maiores e se ajustam em telas estreitas.
