# Proposta para consolidação dos contratos de navegação e mídia

Status: proposta para revisão do Claude. Este arquivo não altera os contratos aceitos nem autoriza mudanças incompatíveis.

## Contrato de conteúdo

1. **Assuntos abertos:** permitir assuntos sem enumeração fixa, com identificador estável e rótulo editorial. Definir como o build calcula listagens por assunto, filtros e relações entre conteúdos. Prever rotas canônicas por assunto apenas quando houver conteúdo publicado associado.
2. **Mídia editorial:** manter `imagem` e `imagem_alt` exclusivamente para compartilhamento e definir metadados independentes para capa e galeria. Cada imagem deve exigir texto alternativo e pode informar caminho relativo, proporção, legenda, crédito e papel (por exemplo: captura de tela ou demonstração). Definir validação de arquivo e a apresentação de conteúdo sem imagens.
3. **Navegação configurável:** definir um arquivo de configuração editorial opcional para grupos, itens, rótulos e ordem dos menus. Itens devem referenciar identificadores de conteúdo ou páginas de sistema previstas. Referências inexistentes devem falhar o build; coleções e grupos sem conteúdo não devem aparecer no menu.
4. **Destaques da Home:** o formato atual já admite referências a qualquer coleção e ordenação. Confirmar se isso é suficiente para composições visuais diferentes ou se a configuração deve aceitar uma indicação opcional de destaque sem acoplar apresentação ao conteúdo.

## Contrato do catálogo editorial

1. Definir o esquema e a autoria do componente `galeria` já previsto na seção 7, alinhando-o aos metadados de capa e imagem acima.
2. Documentar a renderização responsiva de proporções diferentes, legendas, créditos, textos alternativos e degradação quando não há imagens.

## Dependências entre áreas

- Claude revisa a proposta e os efeitos em URLs, validação e relações.
- Após aprovação do autor e registro de decisão, Codex implementa schemas, renderização e menus.
- Conteúdos de navegação, assuntos e imagens continuam sob responsabilidade do autor; nenhuma API ou infraestrutura é necessária para esta proposta.
