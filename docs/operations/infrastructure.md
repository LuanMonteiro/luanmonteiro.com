# Infraestrutura operacional

O código operacional segue os contratos consolidados (D26 e D27): pastas, identificadores, SQL, endpoints, JSON e variáveis em inglês. A superfície está em `packages/contract-api` e em [`docs/contracts/api.md`](../contracts/api.md). As URLs públicas editoriais permanecem em português. A preparação para outros idiomas fica em `DEFAULT_LOCALE` (`pt-BR`) e em `api/src/locales/`, sem segundo idioma na v1.

Insumo técnico do Grok para a documentação de operação. A redação pública continua com o Gemini. Este texto registra o que está implementado, o que está bloqueado e o que não foi verificado ao vivo.

Nada aqui autoriza publicação em produção.

## Roteamento na mesma origem (D25)

Dois Workers são viáveis, sem mudar endpoints, campos nem o modelo de dados da API.

- O Worker `luanmonteiro-site` é a origem do hostname. Em produção usa Custom Domain `luanmonteiro.com`, somente Static Assets, sem script (`main` ausente).
- O Worker `luanmonteiro-api` usa a Route de zona `luanmonteiro.com/api/*`.
- A documentação de Routes da Cloudflare diz que, quando mais de um padrão pode casar, o mais específico vence: `example.com/hello/*` tem precedência sobre `example.com/*`. Diz também que Routes podem chamar Custom Domains com `fetch()` e têm precedência se estiverem no mesmo hostname. Fonte: [Routes](https://developers.cloudflare.com/workers/configuration/routing/routes/), seção “Matching behavior” e o parágrafo inicial de “Background”, consultados em 2026-12-03.
- A API responde ela mesma em `/api/*`. Não reencaminha a requisição ao Worker do site.
- O padrão `luanmonteiro.com/api/*` cobre os caminhos do contrato (`/api/ratings/...`, `/api/newsletter/...`, `/api/internal/...`). Não há endpoint em `/api` sem sufixo.
- A mesma origem só existe na zona, com o apex proxied. `workers.dev`, a prévia e as portas locais (site 8786, API 8787) não compartilham origem. O proxy de desenvolvimento em `http://127.0.0.1:8080` existe só para esse ensaio: `/api` e `/api/*` vão para a API; o restante, para o site.
- A Route está apenas em `env.production`, para o `wrangler dev` e o dry-run não tentarem anexar o domínio.
- A prévia usa outro banco, `luanmonteiro-preview`, com identificador marcador próprio. Um deploy de prévia não escreve no D1 de produção. Prévia e `workers.dev` permanecem desligados no fluxo de publicação (`workers_dev` só é verdadeiro em `env.preview`, que nenhum workflow publica).

Confirmação ao vivo não foi feita. Depende da zona `luanmonteiro.com` na conta e de autorização explícita para publicar. Até lá, a precedência é conclusão de documentação, não de tráfego real.

Worker único com `run_worker_first` ou subdomínio ficaram de fora: o primeiro mistura as fronteiras; o segundo mudaria o contrato.

## Barra final no servidor (P08, ainda delegada)

`assets.html_handling` é `auto-trailing-slash` e `not_found_handling` é `404-page`.

Isso acompanha o contrato de conteúdo do lado do servidor: listagem `/{segmento}/` em `index.html`; conteúdo `/{segmento}/{slug}` em `{slug}.html`. Os segmentos são os públicos do mapa de rotas (`/publicacoes/`, `/projetos/`, `/empreendimentos/`, `/recursos/`), não as chaves técnicas. P08 continua delegada. Canonical, sitemap e a forma emitida pelo build são do Codex. Os dois lados precisam coincidir antes de a decisão ser aceita.

## O que o repositório já faz

- Workspaces Bun: `packages/*`, `site`, `api`, um `bun.lock` na raiz. Bun 1.3.14. Não há pacote em `packages/editorial/`: essa área é do Codex.
- API Hono em camadas. Domínio e adaptadores não importam Hono nem Cloudflare. D1 fica em `api/src/platform/`.
- Migração `api/migrations/0001_initial.sql`.
- Adaptador de e-mail ativo: `log`. Não envia. O log tem quantidade e se havia chave de idempotência. Não tem endereço, token nem corpo.
- Limpeza diária `15 4 * * *` UTC chama `cleanup` no domínio.
- Workflows em `.github/workflows/` só chamam scripts do projeto. Publicar em `main` define `PUBLISH_AUTHORIZED=1`, mas o script termina com sucesso e uma linha `BLOCKED` enquanto faltar token, conta ou o `database_id` real. Não chama `wrangler deploy` nesse caso.
- Verificação local: `bun run check` (tipos, fronteiras, testes, migração D1 local, dry-run da API e do site).
- Execução local: `bun run dev`. O detalhe está em [Execução local](#execução-local).

Segredos, fora do repositório: `INTERNAL_TOKEN`, `RATE_LIMIT_SECRET`, `EMAIL_SECRET`, `AUTHOR_EMAIL`. No GitHub: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `API_INTERNAL_TOKEN`. Exemplo local sem valores reais: `api/.dev.vars.example`. O arquivo `.dev.vars` é ignorado.

Origens locais de desenvolvimento entram em `ALLOWED_ORIGINS` no `.dev.vars`, não nas variáveis de produção.

## Execução local

`bun run dev` sobe o ambiente de quem mexe no código. O comando conserva os scripts `site:dev`, `api:dev`, `api:migrate:local` e `dev:proxy`.

1. Confere a instalação, `site/astro.config.mjs`, `api/wrangler.jsonc`, a fonte editorial (`CONTENT_DIR`, padrão `content/`) e `api/.dev.vars`.
2. Aplica as migrações do D1 pelo script `api:migrate:local`, somente com `--local`. Migração já registrada permanece aplicada. Se o script deixar de ser local, a preparação é recusada.
3. Inicia o Astro em `127.0.0.1:8786`, o Wrangler local em `127.0.0.1:8787` e o proxy em `127.0.0.1:8080`.

O ensaio de mesma origem fica em `http://127.0.0.1:8080`. Os logs levam o prefixo do serviço (`site`, `api`, `proxy`, `d1`). Quando os três respondem, o comando informa que o ambiente está disponível. Ctrl+C encerra os três processos e os filhos. Dependência ausente, configuração ausente, falha de subida ou porta ocupada interrompe o comando com a causa.

A prévia editorial continua no `astro dev`. Markdown, imagens e rascunhos da fonte atualizam nessa prévia. Quem mexe no código clona a fonte em `content/` e copia `api/.dev.vars.example` para `api/.dev.vars`.

## Publicação

Os scripts de publicação e de dry-run passam `--no-autoconfig`. O autoconfig do Wrangler, ligado por padrão no `deploy`, injetaria um adaptador da Cloudflare num Astro futuro e violaria D04. Nesta versão do Wrangler a flag existe só no `deploy`; `wrangler dev` a recusa.

Dry-run não envia o Worker. O diretório de saída fica em `/tmp`.

O build do site existe. `site:check` valida o conteúdo, gera o Astro, exige `site/dist/rateable-content.json` e roda o Pagefind sobre `site/dist`. O formato do manifesto é o corpo de `PUT /api/internal/content`. O pipeline não inventa essa lista. Sem o manifesto, ou sem o binário do Pagefind, a verificação falha com mensagem clara. A sincronização só roda depois da publicação autorizada.

## Fonte editorial separada (P12, P13)

A fonte versionada é o repositório privado `luanmonteiro-content`. A aplicação não contém o conteúdo nem uma revisão fixada. Não há submodule.

- O fluxo `Site` faz checkout da aplicação e, com a deploy key somente leitura `CONTENT_CHECKOUT_KEY`, checkout do conteúdo em `content/` com histórico completo. O fetch pede só a revisão solicitada e descarta a saída do Git, para o log público não listar branches nem o assunto do commit. `CONTENT_DIR=content`. No Actions, o build do Astro fica no nível `warn`: avisos e erros continuam, e a lista de rotas geradas não entra no log.
- `APP_REVISION` e `CONTENT_REVISION` vêm desses checkouts. O build grava as duas em `build-info.json`. A `version` do manifesto é a revisão editorial. Em CI, revisão ausente ou divergente falha a verificação.
- Push e pull request da aplicação usam o `main` editorial daquele momento.
- O workflow `Editorial` do repositório de conteúdo dispara `workflow_dispatch` do fluxo `Site`. Push em `main` usa `mode=publish`. Pull request usa `mode=preview`. Outros branches não disparam.
- Publicar exige o ref `main` da aplicação e as duas revisões ainda iguais às pontas de `main`. O grupo `site-production` não cancela o build em andamento. Se a ponta mudou, a publicação é ignorada e o build mais novo publica.
- `workflow_dispatch` com `appRef` e `contentRef` reproduz um build. `preview` e `reproduce` não publicam.
- Enquanto o pipeline da aplicação está em `integration/v1` e não existe `main` remoto, a variável `APP_WORKFLOW_REF=integration/v1` no repositório editorial aponta o disparo para essa integração. Apagá-la faz o disparo voltar para `main`. Isso não pede ação do autor a cada texto.
- Desenvolvimento local, para quem mexe no código: clonar `luanmonteiro-content` com histórico completo em `content/`. O diretório está no `.gitignore`. O autor não faz isso.

Permissões, no menor escopo que o GitHub aceita:

| Credencial | Onde fica | Alcance | Não fica |
|---|---|---|---|
| `CONTENT_CHECKOUT_KEY` | Segredo do repositório da aplicação | Deploy key somente leitura de `luanmonteiro-content` | No Git |
| `SITE_DISPATCH_TOKEN` | Segredo do repositório editorial | Fine-grained PAT: só `luanmonteiro.com`, Actions: read and write | No Git |
| `GITHUB_TOKEN` do fluxo | Efêmero | `contents: read` no próprio repositório | Não dispara o outro repositório |

O branch padrão da aplicação é `dev/frontend`, que não tem workflows. A documentação do GitHub descreve `workflow_dispatch` como disponível quando o arquivo está nesse branch. Nesta integração, o fluxo `Site` rodou pelo push em `integration/v1` e, em seguida, o disparo com `--ref integration/v1` foi aceito, nos modos `preview` e `publish`. Não é preciso mudar o branch padrão nem copiar o workflow para `dev/frontend`. Se um disparo futuro responder que o workflow não existe, a configuração única é tornar `integration/v1` o branch padrão ou colocar só o arquivo do workflow nesse branch, sem merge em `main`.

Um rascunho com `draft: true` não entra nas saídas. O log público do Actions não recebe a lista de rotas, os nomes dos branches editoriais nem o assunto do commit de conteúdo. Uma validação que falha ainda mostra o identificador e o campo inválido, porque o build precisa da mensagem. Não há artefato com o HTML da prévia.

A permissão padrão de `GITHUB_TOKEN` no repositório da aplicação continua `read`. O token local desta sessão tem o escopo `workflow`, necessário para enviar alterações em `.github/workflows/`.

Edições da newsletter, fora do contrato de conteúdo e bloqueadas por P01 para geração: `editions/{edition}/subject.txt`, `html.html` e `text.txt`. O fluxo manual recusa `audience=subscribers` sem a confirmação exata `send`, porque o adaptador `log` concluiria a edição sem entregar e-mail.

## Observabilidade

Logs da plataforma ligados, com `invocation_logs` desligados, traces desligados, issues desligados e `redact_query_string` ligado. Tokens de confirmação e descadastro viajam na query string. O log de invocação não deve guardá-los. O tail ao vivo da Cloudflare ainda pode mostrar a URL completa; esse risco residual permanece até a plataforma garantir o redaction também nesse canal. Logs da aplicação não podem incluir IP, e-mail, token, leitor ou HMAC. O IP usado no limite de taxa vem só de `CF-Connecting-IP`.

## Bloqueios

| Item | Efeito |
|---|---|
| P01 | Não há gerador de edições. A API recebe a edição já renderizada |
| P02 | Provedor de e-mail não escolhido. Só o adaptador `log` |
| P03 | Sem remetente nem DNS de e-mail. Nenhum envio real |
| P04 e P07 | Resolver antes de apontar o domínio |
| D1 remoto | Não criado. Os `database_id` de produção e prévia são marcadores |
| Zona e publicação | Sem autorização e sem a zona na conta, nenhum deploy |
| Astro e Pagefind | O build e o Pagefind rodam em `site:check`. A publicação continua bloqueada sem token, conta e autorização |
| Privacidade | A página `/privacidade` é do Marco 2 e é obrigatória antes de ativar a newsletter |

Não criar o banco remoto, não publicar e não trocar o adaptador de e-mail sem decisão do autor.
