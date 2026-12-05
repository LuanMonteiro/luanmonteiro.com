# Operação — luanmonteiro.com

Espaço destinado aos procedimentos operacionais do projeto (**Gemini**, com insumos técnicos do **Grok**, conforme [`AGENTS.md`](../../AGENTS.md)).

> **Status:** estrutura inicial preparada no Marco 1. Os procedimentos operacionais detalhados só serão redigidos após a implementação e validação da infraestrutura correspondente pelo Grok (workflows, Wrangler, D1 e API).
>
> **Nota sobre convenção técnica (2026-12-05):** pela convenção atualizada, nomes técnicos de diretórios, rotas de API e tabelas D1 devem migrar para **inglês** quando os contratos forem revisados ([ver divergências](../guias/README.md#divergências-com-os-contratos-atuais)). Os nomes em português listados abaixo refletem os contratos vigentes de 2026-12-03.

## Procedimentos previstos

| Procedimento | Dependência técnica | Marco / pré-requisito |
|---|---|---|
| Publicação e prévia do site | Workflows de CI/CD e configuração do Wrangler (`site`) | Marco 1 (prévia) / Marco 2 (publicação) |
| Migrações e backup do D1 | Scripts de migração em `api/migrations/` e configuração D1 | API implementada e validada (frente do Grok) |
| Sincronização de conteúdos avaliáveis | Endpoint `PUT /api/interno/conteudos` e pipeline do site | Marco 2 |
| Disparo manual da newsletter | Workflow manual e `POST /api/interno/newsletter/envios` | Marco 2 + P01, P02, P03, DNS (SPF/DKIM/DMARC) e `/privacidade` |
| Alinhamento de rastreadores de IA na Cloudflare | Definição de P04 e configuração de AI Crawl Control / `robots.txt` | Antes de apontar o domínio para a v1 |

## Regras operacionais permanentes

- Segredos residem apenas em Cloudflare Secrets e GitHub Secrets; `.dev.vars` nunca é versionado ([`docs/arquitetura.md` §9](../arquitetura.md#9-dados-pessoais-e-segurança)).
- Logs de API e de CI não podem conter e-mails, IPs ou tokens de leitor ([`AGENTS.md`](../../AGENTS.md)).
- Backups e exportações do D1 nunca são armazenados no repositório ou em artefatos de CI ([`docs/arquitetura.md` §9](../arquitetura.md#9-dados-pessoais-e-segurança)).
