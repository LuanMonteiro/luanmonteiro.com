# Métricas

**Propósito:** apresentar um conjunto pequeno de valores com contexto. Use quando cada valor tiver origem e significado compreensíveis; não use para preencher lacunas com estimativas.

**Propriedades:** lista de 1 a 4 itens. `rotulo` e `valor` são obrigatórios; `contexto` é opcional. Campos adicionais são inválidos.

**Markdown:**

````markdown
```metricas
- rotulo: Disponibilidade
  valor: A informar
  contexto: Exemplo demonstrativo, sem representar um resultado real.
```
````

**MDX:** o bloco usa a mesma sintaxe de dados serializados dentro da composição MDX; expressões não são aceitas.

**HTML semântico:** `<dl>` com agrupamentos `<div>`, `<dt>` e `<dd>`.

**Degradação:** renderizadores Markdown comuns mostram o YAML como bloco de código.

**Saídas:** página e feed exibem rótulos, valores e contexto; texto preserva os pares rótulo/valor.

**Acessibilidade:** ordem de leitura segue a ordem da lista; cada valor tem um rótulo associado.

**JSON-LD:** nenhum efeito.

**Interatividade:** nenhuma; todo o conteúdo existe sem JavaScript.

**Responsividade:** itens fluem em colunas conforme a largura disponível.
