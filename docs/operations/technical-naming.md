# Nomenclatura técnica e idioma do leitor

Registro para correção coordenada. Não altera os contratos. A redação pública continua com o Gemini. Nada aqui autoriza publicação.

## Leitura correta

A decisão de começar em português vale para o conteúdo publicado e para a interface que o leitor vê. Não vale para a implementação.

| Elemento | Idioma |
|---|---|
| Código, arquivos, diretórios, pacotes, tipos, funções, propriedades, schemas, tabelas, colunas, endpoints, campos JSON, códigos e variáveis | Inglês |
| Documentação textual e mensagens de commit | Português |
| Conteúdo editorial, interface e e-mails ao leitor | pt-BR |
| URLs públicas editoriais | Português, sem alteração |

`error.message` é diagnóstico técnico em inglês. A interface traduz `error.code` e não mostra `message`. Não há biblioteca de internacionalização e não há segundo idioma. O único catálogo de textos do leitor, na API, é `api/src/locales/pt-BR.ts`, escolhido por `DEFAULT_LOCALE` (`pt-BR`) em `packages/contract-api`. A lógica de domínio só monta URLs e cabeçalhos.

## Onde os contratos desta branch ainda induzem nome técnico em português

Estes arquivos foram renomeados para inglês. O texto interno continua o contrato de 2026-12-03. Não foram reescritos aqui, para não criar uma terceira superfície incompatível com o frontend.

| Documento | O que ainda está em português | Efeito se implementado como está |
|---|---|---|
| `docs/contracts/api.md` | `/api/avaliacoes`, `/api/newsletter/inscricoes`, `/api/newsletter/confirmacao`, `/api/interno/conteudos`, campos `erro`/`codigo`/`mensagem`/`conteudo`/`media`/`nota`/`leitor`, tabelas `conteudos`/`avaliacoes`/`inscritos`, interface `EnviadorEmail`, adaptador `registro` | O widget e o pipeline falariam contra nomes que a API já não expõe |
| `docs/contracts/content.md` | Diretórios `content/publicacoes/` e coleções usadas como identificador (`publicacoes/otcc-001`), metadados `titulo`, `descricao`, `atualizado`, `rascunho`, `imagem_alt`, layouts `tecnico`/`projeto`/`livre`, subpastas `imagens/`/`dados/`/`arquivos/` | O identificador técnico fica igual ao segmento da URL. A `main` separa os dois |
| `docs/contracts/editorial-catalog.md` | Componentes `figura`, `galeria`, `grafico`, `colunas`, `linha-do-tempo`, propriedades `largura`/`legenda`/`rotulo`, pasta `packages/editorial/components/{name}/` | O catálogo do Codex em `dev/frontend` ainda usa esses nomes |
| `docs/architecture.md` | Diagrama com `PUT /api/interno/conteudos` e coleções `publicacoes/` no diretório `content/` | Mistura caminho de repositório com endpoint antigo |
| `docs/adr/README.md` | D03, "site exclusivamente em português", sem separar conteúdo e código | A `main` substitui D03 por D26 e D27. D25, registrada só nesta branch, precisa ser reapresentada no rebase |
| `docs/planning/2026-12-03-initial-architecture-revision-2.md` | "Somente português. Removidos i18n…"; exemplos `conteudo/`, `ArmazenamentoAvaliacoes` | Origem da leitura errada. Permanece como histórico |
| `docs/planning/2026-12-03-content-presentation-architecture.md` | "Nome: em português, estável" para componentes; exemplos `imagens/`, `dados/`, `arquivos/` | Histórico. As URLs públicas desses exemplos não devem ser traduzidas |

URLs que permanecem, em qualquer correção: `/publicacoes/…`, `/projetos/…`, `/empreendimentos/…`, `/recursos/…`, `/paginas/…`, `/busca`, `/newsletter`, `/newsletter/confirmar`, `/newsletter/descadastrar`, `/newsletter/verifique-seu-email`, `/privacidade`, `/catalogo-editorial`, `/arquivos/…`, `/dados/…`.

## O que a API já faz, sem esperar a reescrita dos contratos

- Endpoints, JSON, SQL, códigos de erro e `error.message` em inglês.
- Páginas públicas da newsletter de volta ao português. O endpoint `POST /api/newsletter/unsubscribe` continua em inglês.
- E-mails de confirmação e o rodapé de descadastro em pt-BR, fora da lógica de domínio.
- Chaves técnicas de coleção: `publications`, `projects`, `ventures`, `resources`, `pages`. Sem alias.

`dev/frontend` ainda grava o identificador `publicacoes/otcc-001`. O manifesto com essa chave passa a ser rejeitado. A URL pública `/publicacoes/otcc-001` não muda. O mapa de rotas do site, na integração, converte a chave técnica no segmento público.

## Incompatibilidades entre branches

Base comum das branches de trabalho: `9d07792`. A `main` em `luanmonteiro.com` está em `ddd9bfb` ("nomenclatura técnica para inglês e preparação para internacionalização").

| Branch | Estado | Conflito com `dev/backend` |
|---|---|---|
| `main` | Contratos reescritos, D26 e D27, arquivos de `docs/` em inglês. P11 continua aberta. Não tem D25 | `AGENTS.md`, `docs/adr/README.md` e os contratos divergem. D25 e a nota de P08 estão só aqui e em `docs/operations/infrastructure.md`. No rebase, não apagar esse texto: reapresentar como proposta para o Claude registrar |
| `dev/frontend` | Ainda em `9d07792`, com `pacotes/editorial/` e `site/` locais. Identificador `publicacoes/otcc-001`, URLs `/publicacoes/…`, `AGENTS.md` manda nome de domínio em português | A API espera a chave `publications/otcc-001` em `/api/ratings/publications/…` e no manifesto. A URL pública continua `/publicacoes/…`. O contrato que o frontend ainda lê pede `/api/avaliacoes` e `erro`/`conteudo`/`nota`. Não há chamada de API no site visual; o desencontro aparece na integração |
| `dev/docs` | `1f132ff`, README e guias em cima de `9d07792` | Os guias apontam para `docs/arquitetura.md`, `docs/contratos/` e `docs/operacao/`, caminhos que esta branch e a `main` renomearam |

Nenhum agente deve editar de novo `docs/contracts/` nesta branch para "traduzir" o contrato. A versão coordenada é a da `main`. Esta branch entra por rebase, e o frontend só troca as chaves técnicas depois desse contrato, com o mapa de rotas preservando as URLs atuais.
