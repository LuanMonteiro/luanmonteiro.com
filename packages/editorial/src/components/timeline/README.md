# Linha do tempo

**Propósito:** organizar eventos em ordem cronológica. Use para sequências com datas relevantes; não use como lista decorativa.

**Propriedades:** lista não vazia de itens com `date`, `title` e `text`, todos obrigatórios. Campos adicionais são inválidos.

**Markdown:**

````markdown
```timeline
- date: 2026-12-03
  title: Validação visual
  text: Exemplo de evento para demonstrar a apresentação cronológica.
```
````

**MDX:** mesmos dados serializados, sem expressões ou código executável.

**HTML semântico:** `<ol>` com itens `<li>`, data em `<time>` e título em `<strong>`.

**Degradação:** renderizadores Markdown comuns mostram o YAML como bloco de código.

**Saídas:** página e feed exibem a sequência completa; texto mantém datas, títulos e descrições.

**Acessibilidade:** a ordem numerada e os elementos de data permanecem compreensíveis sem estilo.

**JSON-LD:** nenhum efeito.

**Interatividade:** nenhuma; conteúdo completo sem JavaScript.

**Responsividade:** data e texto ficam em uma coluna em telas estreitas.
