# luanmonteiro.com

Repositório do site pessoal, publicações técnicas, projetos e recursos de **luanmonteiro.com**.

> **Estado atual do projeto:** a [arquitetura da v1](docs/arquitetura.md) e os [contratos](docs/contratos/) foram consolidados em 2026-12-03. O projeto encontra-se no **Marco 1 (validação visual)**. As pastas de código (`pacotes/`, `site/`, `api/`), `conteudo/` e `.github/workflows/` ainda serão criadas e validadas conforme o plano de marcos.
>
> **Atualização de convenção (2026-12-05 — pendente de revisão contratual):** toda nomenclatura técnica do projeto (arquivos, diretórios, código, componentes, schemas, metadados e identificadores) deve adotar **inglês**, mantendo documentação textual, interface e conteúdo editorial em **português brasileiro**, com preparo estrutural para internacionalização (i18n) futura (sem traduções adicionais no momento). Os nomes em português exibidos abaixo refletem os contratos vigentes até sua revisão formal (ver [`docs/guias/README.md`](docs/guias/README.md#divergências-com-os-contratos-atuais)).

## Princípios

1. **O conteúdo é o ativo durável.** Textos, dados e URLs sobrevivem a qualquer troca de tecnologia.
2. **Saída estática por padrão.** O site funciona integralmente como HTML estático, sem depender da API.
3. **Plataforma como detalhe.** Acoplamentos à Cloudflare ficam restritos a configuração e adaptadores.
4. **Contratos antes de implementação.** As fronteiras entre conteúdo, pacote editorial, site, API e pipelines são definidas em [`docs/contratos/`](docs/contratos/).

## Estrutura planejada do repositório

Conforme [`docs/arquitetura.md` §5](docs/arquitetura.md#5-repositório-e-workspaces):

```text
/
├── conteudo/              # Textos, pacotes de publicação, imagens, dados, home.yaml (a criar)
├── pacotes/
│   ├── editorial/         # Schemas, catálogo de componentes e tokens (a criar)
│   └── contrato-api/      # Tipos e schemas HTTP compartilhados (a criar)
├── site/                  # Aplicação Astro com saída estática (a criar)
├── api/                   # Worker Hono, adaptadores e migrações D1 (a criar)
├── docs/
│   ├── arquitetura.md     # Fonte da verdade da arquitetura v1
│   ├── contratos/         # Contratos de conteúdo, catálogo editorial e API
│   ├── adr/               # Registro de decisões aceitas, pendentes e delegadas
│   ├── planejamento/      # Histórico de planejamento
│   ├── guias/             # Guias de publicação, referência técnica e rascunhos
│   └── operacao/          # Procedimentos operacionais (aguardando implementação)
├── .github/workflows/     # Pipelines de site, API e newsletter (a criar)
└── AGENTS.md              # Regras e responsabilidades dos agentes no repositório
```

## Documentação

| Documento | Conteúdo |
|---|---|
| [`AGENTS.md`](AGENTS.md) | Responsabilidades por área, regras invioláveis e fluxo de trabalho |
| [`docs/arquitetura.md`](docs/arquitetura.md) | Arquitetura consolidada da v1 e execução por marcos |
| [`docs/adr/README.md`](docs/adr/README.md) | Registro de decisões aceitas (`D01`–`D24`), pendentes e delegadas |
| [`docs/contratos/conteudo.md`](docs/contratos/conteudo.md) | Coleções, pacotes, metadados, URLs e validações de build |
| [`docs/contratos/catalogo-editorial.md`](docs/contratos/catalogo-editorial.md) | Catálogo de componentes, Markdown/MDX e contextos de saída |
| [`docs/contratos/api.md`](docs/contratos/api.md) | Endpoints de avaliações, newsletter, webhooks, retenção e adaptadores |
| [`docs/guias/publicacao.md`](docs/guias/publicacao.md) | Guia prático de autoria e publicação de conteúdo |
| [`docs/guias/referencia-tecnica.md`](docs/guias/referencia-tecnica.md) | Pesquisa técnica oficial (Astro, Pagefind, Cloudflare, Actions, SEO, GEO, Schema.org) |
| [`docs/guias/rascunho-privacidade.md`](docs/guias/rascunho-privacidade.md) | Rascunho da página `/privacidade` para revisão do autor |
| [`docs/operacao/README.md`](docs/operacao/README.md) | Índice de procedimentos operacionais previstos |

## Execução por marcos

- **Marco 1 (atual — validação visual):** tokens e base tipográfica, layouts `tecnico`, `projeto` e Home, pipeline editorial básico e três páginas reais de validação, além das frentes independentes de documentação, monorepo/pipelines e base da API.
- **Marco 2 (conclusão da v1):** layouts `editorial` e `livre`, catálogo completo e página `/catalogo-editorial`, busca estática (Pagefind), widget de avaliações, newsletter, artefatos de descoberta (`sitemap-index.xml`, `rss.xml`, JSON-LD, `llms.txt`, `robots.txt`) e página `/privacidade`.

## Licença

Repositório público. A definição de licença está pendente em [`P10`](docs/adr/README.md#pendentes) (padrão provisório: todos os direitos reservados).
