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

Segredos, fora do repositório: `INTERNAL_TOKEN`, `RATE_LIMIT_SECRET`, `EMAIL_SECRET`, `AUTHOR_EMAIL`. No GitHub: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `API_INTERNAL_TOKEN`. Exemplo local sem valores reais: `api/.dev.vars.example`. O arquivo `.dev.vars` é ignorado.

Origens locais de desenvolvimento entram em `ALLOWED_ORIGINS` no `.dev.vars`, não nas variáveis de produção.

## Publicação

Os scripts de publicação e de dry-run passam `--no-autoconfig`. O autoconfig do Wrangler, ligado por padrão no `deploy`, injetaria um adaptador da Cloudflare num Astro futuro e violaria D04. Nesta versão do Wrangler a flag existe só no `deploy`; `wrangler dev` a recusa.

Dry-run não envia o Worker. O diretório de saída fica em `/tmp`.

O site, enquanto não houver `astro.config`, avisa que o Marco 1 é do Codex e pula build, Pagefind, links, publicação e sincronização. Para o dry-run sem `dist/`, o script cria apenas `site/dist/404.html`, ignorado pelo Git.

Quando o build real existir, `site/dist/rateable-content.json` é obrigatório. O formato é o corpo de `PUT /api/internal/content`. O pipeline não inventa essa lista: ela sai do build do site. Sem o manifesto, a sincronização falha.

Pagefind (D15) não está instalado. O pipeline só tenta usá-lo depois de um build real e falha com mensagem clara se o binário não existir. Não foi baixado aqui por falta de espaço em disco.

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
| Astro e Pagefind | Marco 1 visual é do Codex. Busca ainda sem binário |
| Privacidade | A página `/privacidade` é do Marco 2 e é obrigatória antes de ativar a newsletter |

Não criar o banco remoto, não publicar e não trocar o adaptador de e-mail sem decisão do autor.
