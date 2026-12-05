# Proposta de classificação e mídia editorial

**Status:** revisão de implementação pelo Codex em 2026-12-05. Aguardando revisão de arquitetura e aprovação do autor. Esta proposta não altera os contratos aceitos.

## Conteúdo

1. **Assuntos abertos:** permitir uma lista de assuntos com identificador estável (`slug`) e rótulo editorial (`label`). A classificação não usa enumeração fechada nem categorias fixas. O build calcula relações e listagens; uma rota canônica de assunto só é gerada quando há conteúdo publicado associado.
2. **Imagens de compartilhamento:** `image` e `imageAlt` permanecem destinados a metadados sociais e SEO. Não são usados como capa ou item de galeria.
3. **Mídia editorial:** definir `cover` e `gallery` como metadados independentes. Cada imagem exige caminho relativo ao pacote e texto alternativo (`alt`); proporção, legenda (`caption`), crédito (`credit`) e indicação demonstrativa podem ser opcionais. O build valida existência do arquivo e exibe conteúdo sem mídia sem espaço vazio.

## Catálogo editorial

1. Especificar o bloco `gallery` com uma lista de imagens que siga o mesmo schema de mídia editorial usado por `cover`.
2. Documentar responsividade por proporção, texto alternativo, legendas, créditos e saída sem JavaScript.

## Limites e revisão necessária

- A proposta não fixa assuntos, coleções, tipos de imagem ou papéis editoriais por enumeração.
- A capa e a galeria não substituem nem alimentam automaticamente `image`/`imageAlt`.
- Configuração de menus e indicações de destaque visual não são necessárias para esta integração e ficam fora desta proposta.
- Após revisão e aprovação, atualizar `docs/contracts/content.md`, `docs/contracts/editorial-catalog.md`, `docs/contracts/CHANGELOG.md` e o registro de decisões. A implementação deve então acompanhar a redação aceita.
