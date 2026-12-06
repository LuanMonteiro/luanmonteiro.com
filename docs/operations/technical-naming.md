# Nomenclatura técnica depois da integração do backend

Registro do que a integração de `origin/dev/backend` em `integration/v1` conciliou. Não cria uma segunda superfície. A redação pública continua com o Gemini. Nada aqui autoriza publicação.

## O que prevalece

Os contratos consolidados e D26 e D27 são a fonte da verdade. A API implementa essa superfície. Não há alias com os nomes técnicos antigos.

| Elemento | Idioma |
|---|---|
| Código, arquivos, diretórios, pacotes, tipos, funções, propriedades, schemas, tabelas, colunas, endpoints, campos JSON, códigos e variáveis | Inglês |
| Documentação textual e mensagens de commit | Português |
| Conteúdo editorial, interface e e-mails ao leitor | pt-BR |
| URLs públicas editoriais | Português, sem alteração |

`error.message` é diagnóstico técnico em inglês. A interface traduz `error.code` e não mostra `message`. Não há biblioteca de internacionalização e não há segundo idioma. O único catálogo de textos do leitor, na API, é `api/src/locales/pt-BR.ts`, escolhido por `DEFAULT_LOCALE` (`pt-BR`) em `packages/contract-api`. A lógica de domínio só monta URLs e cabeçalhos.

URLs que permanecem: `/publicacoes/…`, `/projetos/…`, `/business/…`, `/busca`, `/newsletter`, `/newsletter/confirmar`, `/newsletter/descadastrar`, `/newsletter/verifique-seu-email`, `/privacidade`, `/sobre`, `/catalogo-editorial`, `/arquivos/…`, `/dados/…`. `/business/` é o segmento público da coleção `business` (D35), no mesmo critério de `/open-source`.

Os documentos em `docs/planning/` continuam com os nomes de arquivo em português. São histórico. Só o diretório foi renomeado.

## O que a API já expõe

- Endpoints, JSON, SQL, códigos de erro e `error.message` em inglês.
- Chaves técnicas: `publications`, `projects`, `business`, `pages`. Identificador `publications/otcc-001`. A coleção `resources` saiu do escopo (D33). A coleção `ventures` passou a ser `business` (D35).
- Páginas públicas da newsletter em português. O endpoint `POST /api/newsletter/unsubscribe` continua em inglês.
- E-mails de confirmação e o rodapé de descadastro em pt-BR, fora da lógica de domínio.
- Manifesto de sincronização: corpo de `PUT /api/internal/content`, gravado pelo build em `site/dist/rateable-content.json`.

## Estado em integration/v1

A lista numerada abaixo é o retrato de `dev/frontend` antes de entrar nesta branch. Não descreve o código atual e não autoriza nome técnico em português.

No código atual, templates e arquivos de rota estão em inglês. As páginas fixas do sistema saem de `injectRoute`, com o caminho público vindo de `site/src/data/public-routes.json`. Propriedades, coleções e identificadores de conteúdo usam as chaves em inglês. Os documentos em `docs/planning/` continuam com os nomes históricos.

## Retrato de dev/frontend antes da integração

Enquanto não havia `astro.config`, o pipeline do site não fazia build, Pagefind, verificação de links nem sincronização.

O retrato abaixo registrava o que `dev/frontend` ainda precisava conciliar. A integração superou essa lista:

1. As pastas dos componentes já estão em inglês (`figure`, `metrics`, `timeline`, `references`), mas as propriedades ainda estão em português: `imagem`, `legenda`, `credito`, `descricao_longa`, `largura` (`texto`, `larga`, `total`), `rotulo`, `valor`, `data`, `titulo`, `texto`, `publicacao`. O catálogo consolidado usa `image`, `caption`, `credit`, `longDescription`, `width` (`reading`, `wide`, `full`), `label`, `value`, `unit`, `date`, `title`, `text`, `source`. Os blocos de exemplo ainda se chamam `linha-do-tempo` e `referencias`.
2. Os identificadores de conteúdo ainda usam o segmento público: `publicacoes/otcc-001` e `projetos/operon-task-community-edition`. A API e o manifesto exigem a chave técnica (`publications/otcc-001`, `projects/operon-task-community-edition`). As URLs públicas `/publicacoes/…` e `/projetos/…` permanecem.
3. Não há mapa de rotas, `defaultLocale` nem dicionário de interface. `lang` precisa derivar de `defaultLocale` (`pt-BR`). A interface traduz `error.code` e não exibe `error.message`.
4. Falta rejeitar slugs com formato de código de idioma e arquivos `index.{locale}.*`.
5. Não há páginas `/newsletter/verifique-seu-email`, `/newsletter/confirmar` e `/newsletter/descadastrar`, nem widget de avaliações. Quando existirem, chamam os endpoints em inglês do [contrato da API](../contracts/api.md). Busca, widget e formulários continuam fora do Marco 1 visual; o mapa de rotas e os identificadores não.
6. O build real precisa emitir `site/dist/rateable-content.json` no formato de `PUT /api/internal/content`. Sem esse arquivo, a sincronização falha.
7. `site/package.json` nesta integração só tem os scripts do Wrangler. Em `dev/frontend` os scripts são os do Astro (`dev`, `build`, `preview`) e o pacote depende de Zod 3, enquanto `packages/contract-api` depende de Zod 4. A integração precisa manter os dois conjuntos de scripts, `site/wrangler.jsonc` e o Worker do site sem script (D25). O Zod de cada pacote fica no próprio pacote.
8. Os `href` atuais levam barra final (`/publicacoes/otcc-001/`). O servidor está em `auto-trailing-slash` e `404-page`. P08 continua aberta até `canonical`, sitemap e build usarem a mesma forma. Listagem `/{segmento}/` em `index.html`; conteúdo `/{segmento}/{slug}` em `{slug}.html`.

O ensaio de mesma origem no desenvolvimento é `bun run dev` em `http://127.0.0.1:8080`. O comando sobe o site em `127.0.0.1:8786`, a API em `127.0.0.1:8787` e o proxy. `bun run dev:proxy` continua disponível para iniciar somente o proxy.
