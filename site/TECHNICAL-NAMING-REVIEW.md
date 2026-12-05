# Revisão de nomenclatura técnica após a integração

**Escopo:** `site/` e `packages/editorial/`, conciliados com `packages/contract-api/`.

## Resultado

- Os pacotes usam `packages/editorial/` e `packages/contract-api/`, sem diretórios paralelos ou aliases em português.
- Componentes, propriedades, larguras e coleções usam as chaves aceitas em inglês: `image`, `caption`, `width`, `label`, `title`, `source`; `reading`, `wide`, `full`; `publications`, `projects`, `ventures`, `resources`, `pages`.
- IDs editoriais usam a chave técnica da coleção. O mapa de rotas mantém os segmentos e slugs públicos em português, sem alteração dos caminhos editoriais.
- `defaultLocale` vem do pacote de contrato da API. O site deriva `lang`, textos e tradução de códigos de erro do dicionário `pt-BR`.
- A implementação não aceita aliases para blocos ou propriedades antigos. As demonstrações e fichas do catálogo usam a nomenclatura consolidada.
- A mídia de compartilhamento (`image`, `imageAlt`) permanece separada de `cover` e `gallery`. A classificação por assuntos aceita valores abertos no índice editorial alimentado pela Content Layer.
- O build estático deriva `rateable-content.json`, RSS, sitemap, JSON-LD e `llms.txt` do índice editorial. O canonical usa o mapa de rotas públicas para listagens e conteúdos.
- O pacote editorial e o contrato da API usam Zod 4. Astro está fixado em `7.0.0`; `.nvmrc` e CI usam Node `22.23.2`, compatível com essa versão.

## Próxima etapa funcional

Newsletter, widget de avaliações e busca definitiva não estão conectados. O pipeline gera o manifesto de conteúdo avaliável e o índice Pagefind; isso não conclui os formulários, o widget ou a página de busca.
