# Referências

**Propósito:** listar fontes citadas no conteúdo. Use para permitir que leitores localizem a origem das afirmações; não inclua fontes não consultadas.

**Propriedades:** lista não vazia de itens com `titulo` obrigatório e `url` e `publicacao` opcionais. URLs devem ser absolutas e válidas. Campos adicionais são inválidos.

**Markdown:**

````markdown
```referencias
- titulo: Fonte demonstrativa
  publicacao: Exemplo visual do catálogo
```
````

**MDX:** mesmos dados serializados, sem expressões.

**HTML semântico:** `<ol>` com `<cite>` ou link e publicação opcional.

**Degradação:** renderizadores Markdown comuns mostram o YAML como bloco de código.

**Saídas:** página e feed exibem os registros e links; texto conserva título e publicação.

**Acessibilidade:** links descrevem a fonte; a lista numerada indica a relação das referências.

**JSON-LD:** o conteúdo pode alimentar propriedades `citation` no adaptador do site.

**Interatividade:** nenhuma; links e texto funcionam sem JavaScript.

**Responsividade:** a lista se ajusta à largura de leitura e permite quebra natural dos títulos.
