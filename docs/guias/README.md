# Guias do repositório

Documentação de autoria, publicação e referência técnica do projeto **luanmonteiro.com**, derivada diretamente da [arquitetura consolidada](../arquitetura.md) e dos [contratos](../contratos/).

> **Estado do projeto:** a arquitetura e os contratos da v1 foram consolidados em 2026-12-03. Os guias abaixo descrevem regras e especificações contratuais; nenhuma funcionalidade de código deve ser tratada como implementada antes da respectiva validação por marco.

## Documentos disponíveis

| Documento | Finalidade | Base contratual / referência |
|---|---|---|
| [Guia de publicação de conteúdo](publicacao.md) | Regras para criação de coleções, pacotes, metadados, corpo Markdown/MDX, blocos do catálogo e `home.yaml` | [Contrato de conteúdo](../contratos/conteudo.md), [Catálogo editorial](../contratos/catalogo-editorial.md) |
| [Referência técnica: tecnologias, SEO e GEO](referencia-tecnica.md) | Síntese objetiva de documentação oficial (Astro, Pagefind, Cloudflare Workers/Static Assets/D1, GitHub Actions, Schema.org, SEO e GEO), separando práticas comprovadas de experimentais | [Arquitetura §4, §6, §7, §8](../arquitetura.md) |
| [Rascunho da política de privacidade](rascunho-privacidade.md) | Texto-base para a página `/privacidade` (avaliações anônimas, newsletter e retenção de dados), sujeito à revisão do autor | [Contrato da API §2, §3, §6](../contratos/api.md), [Arquitetura §9](../arquitetura.md) |

---

## Divergências com os contratos atuais (convenção de 2026-12-05)

A convenção atualizada do projeto define que:
1. **Toda nomenclatura técnica** (arquivos, diretórios, código, componentes, schemas, metadados e identificadores) deve usar **inglês**.
2. **Documentação textual, interface e conteúdo editorial** permanecem em **português brasileiro**.
3. O projeto deve estar **preparado para internacionalização (i18n) futura**, sem implementar traduções adicionais agora.

Os documentos arquiteturais e contratuais vigentes (aprovados em 2026-12-03) ainda especificam nomenclatura técnica em português e site exclusivamente em português, gerando as seguintes divergências a serem tratadas por revisão formal de arquitetura/contratos (Claude + aprovação do autor, conforme [`AGENTS.md`](../../AGENTS.md)):

| Documento vigente | Regra / item atual em português ou sem i18n | Impacto da nova convenção |
|---|---|---|
| [`AGENTS.md`](../../AGENTS.md) | Seção *Idioma*: nomes de domínio no código em português (`avaliacoes`, `inscritos`, `edicao`) | Passam a exigir nomenclatura técnica em inglês |
| [`docs/adr/README.md`](../adr/README.md) | Decisão `D03` ("Site exclusivamente em português") | Exige revisão/substituição para prever preparo estrutural de i18n futura |
| [`docs/arquitetura.md`](../arquitetura.md) | Diretórios (`conteudo/`, `pacotes/editorial/`, `pacotes/contrato-api/`, `docs/guias/`, `docs/operacao/`, `_modelos/`), endpoints (`/api/interno/conteudos`, `/api/interno/newsletter/envios`) e idioma fixo `pt-BR` | Diretórios, pacotes, rotas internas e parametrização de idioma precisam ser alinhados ao inglês e i18n |
| [`docs/contratos/conteudo.md`](../contratos/conteudo.md) | Coleções (`publicacoes/`, `projetos/`, `empreendimentos/`, `recursos/`, `paginas/`), subpastas (`imagens/`, `dados/`, `arquivos/`), metadados (`titulo`, `descricao`, `data`, `atualizado`, `rascunho`, `layout`, `imagem`, `imagem_alt`, `tipo`, `projetos`, `avaliacao`, `situacao`, `repositorio`, `empreendimento`, `fundacao`, `arquivo`), valores de enum e ausência de campo/estrutura para `locale` | Schemas, metadados, diretórios e modelo de i18n futura precisam ser atualizados no contrato |
| [`docs/contratos/catalogo-editorial.md`](../contratos/catalogo-editorial.md) | Pasta `pacotes/editorial/componentes/`, nomes de blocos e componentes MDX (`linha-do-tempo`, `figura`, `metricas`, `comparativo`, `referencias`, `arquivos`, `diagrama`, `colunas`, `grade`, `secao`, `galeria`, `grafico`, `terminal`), propriedades (`largura`, `conteudo`, `titulo`, `texto`, `imagem`, `ref`) | Nomes de componentes, pastas e propriedades passam a exigir inglês |
| [`docs/contratos/api.md`](../contratos/api.md) | Rotas (`/api/avaliacoes/...`, `/api/newsletter/inscricoes`, `/confirmacao`, `/descadastro`, `/api/interno/...`), códigos de erro (`entrada_invalida`, etc.), campos JSON (`nota`, `leitor`, `consentimento`, `edicao`, `assunto`, `destino`, `em_andamento`, `concluido`, `avaliavel`), tabelas D1 e interfaces de adaptadores (`ArmazenamentoAvaliacoes`, `EnviadorEmail`, etc.) | Contrato completo da API e schema D1 precisam ser alinhados ao inglês |

> Enquanto os contratos não forem formalmente revisados, os guias mantêm os identificadores atualmente contratados, sinalizando-os como sujeitos à revisão.

