# Revisão de nomenclatura técnica

Escopo desta branch: `site/` e `packages/editorial/`.

## Alterações locais

- O pacote editorial está em `packages/editorial/`; não há cópia paralela em `pacotes/editorial/`.
- Imports Astro, folhas CSS, imagens de demonstração e exports internos apontam para `packages/editorial/`.
- Schemas e renderizadores usam nomes internos em inglês. Campos e identificadores de blocos de Markdown em português permanecem na fronteira de autoria definida pelos contratos aceitos.
- A rota pública `/catalogo-editorial/`, as URLs de coleção e os slugs publicados foram preservados.
- Não foram encontrados componentes, funções, schemas, aliases de compatibilidade ou implementações duplicadas em inglês e português.

## Dependências de integração

1. **`AGENTS.md` — Claude:** a seção Idioma determina nomes de domínio no código em português. Isso contradiz a diretriz aprovada pelo autor nesta revisão. Atualizar a instrução para distinguir nomes internos técnicos (inglês) dos nomes de autoria definidos por contrato (português). Codex não alterou `AGENTS.md`.
2. **Arquitetura e contratos — Claude:** `docs/arquitetura.md` e `docs/contratos/catalogo-editorial.md` ainda nomeiam o pacote `pacotes/editorial/`; a arquitetura também documenta workspaces em `pacotes/*`. Atualizar referências para `packages/editorial/` após revisão arquitetural. Nenhum documento consolidado foi alterado nesta branch.
3. **Workspace e API — Grok:** o manifesto de workspaces e a implementação do contrato da API pertencem à outra área. Esta branch não contém `package.json`/`bun.lock` da raiz, `api/`, contrato de API ou workflows. Na integração, alinhar o glob de workspace e o caminho do pacote API ao diretório inglês escolhido; verificar os gatilhos dos pipelines e a dependência do site ao pacote editorial.
4. **Identificadores de autoria:** blocos como `metricas`, `linha-do-tempo`, `figura` e campos como `rotulo`, `titulo` e `largura` são nomes externos documentados no contrato do catálogo/conteúdo. Foram preservados para não quebrar conteúdo e contratos de outros agentes. Qualquer migração futura precisa de proposta, revisão de Claude e aprovação do autor; não se deve adicionar aliases de compatibilidade permanentes.
5. **Scripts e dependências:** os manifests locais oferecem apenas `dev`, `build` e `preview` no site; o pacote editorial não tem scripts de teste. As dependências editoriais também aparecem no manifest do site para permitir o build isolado atual. A consolidação como dependência `workspace:` depende do manifesto raiz, ausente nesta branch, e da integração de Grok.

## Verificações

- `bun --bun run build`: executado após a renomeação.
- `bun test`: executado na raiz; o Bun não encontrou arquivos de teste.
- Nenhuma configuração de typecheck (`tsconfig.json`, `astro check`, `tsc` ou script equivalente) está declarada nesta branch. Não foi adicionada ferramenta para suprir essa ausência.
