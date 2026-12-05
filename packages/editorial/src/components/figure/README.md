# Figura

**Propósito:** apresentar uma imagem com legenda, crédito e descrição longa opcional. Use quando a imagem acrescentar informação; toda imagem exige texto alternativo.

**Propriedades:** `imagem`, `alt` e `legenda` obrigatórios; `credito` e `descricao_longa` opcionais; `largura` aceita `texto`, `larga` ou `total`, com padrão `texto`.

**Markdown:**

````markdown
```figura
imagem: ./imagens/estudo.svg
alt: Formas circulares em tons de verde e areia sobre fundo claro.
legenda: Composição vetorial demonstrativa.
largura: larga
```
````

**MDX:** os mesmos dados são serializados no bloco de catálogo; não são aceitas expressões.

**HTML semântico:** `<figure>` com `<img>` e `<figcaption>`. A descrição longa fica em `<details>` nativo.

**Degradação:** renderizadores Markdown comuns mostram as propriedades em YAML como bloco de código. Markdown nativo com `![alt](imagem "legenda")` continua sendo a opção mais portátil.

**Saídas:** página e feed mostram imagem, legenda e crédito; texto mantém alternativa, legenda e descrição.

**Acessibilidade:** `alt` é obrigatório; a descrição detalhada pode ser aberta por teclado e leitor de tela.

**JSON-LD:** nenhum efeito.

**Interatividade:** `<details>` funciona sem JavaScript.

**Responsividade:** a largura respeita o contexto; `larga` e `total` expandem em telas maiores e se ajustam em telas estreitas.
