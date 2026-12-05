# Análise e proposta de arquitetura — luanmonteiro.com

- **Data:** 2026-12-03
- **Status:** Substituída pela [revisão 2](2026-12-03-initial-architecture-revision-2.md). Mantida como registro histórico.
- **Escopo:** planejamento e arquitetura. Não contém código nem tarefas de desenvolvimento.

---

## 1. Leitura da proposta

O site deve funcionar como um **espaço editorial próprio**, e não como vitrine pessoal. As prioridades extraídas da proposta:

1. **Durabilidade.** Conteúdo e URLs precisam sobreviver a trocas de tecnologia.
2. **Pouca operação.** Sem painel, sem servidor para manter e com publicação por Git.
3. **Ser encontrado e citado**, tanto por buscadores tradicionais quanto por motores generativos (GEO).
4. **Transparência técnica.** O próprio site vira caso documentado.

Daí sai o princípio que orienta todo o resto: **o conteúdo é o ativo durável e a tecnologia é substituível.** O formato do conteúdo (Markdown com metadados simples) e a estrutura de URLs pesam mais que a escolha do framework.

---

## 2. Tensões e pontos de atenção

| Ponto | Observação |
|---|---|
| **Estrelas vs. "sem reações"** | É o único recurso dinâmico do escopo. Mesmo simples, exige armazenamento, proteção contra abuso e algum tratamento de dados (LGPD). Sozinho, ele decide se o site precisa ou não de backend. |
| **Estrelas e SEO** | Não é recomendado marcar as estrelas com `AggregateRating` em schema.org. Artigos não estão entre os tipos aceitos para *review snippets* do Google, e avaliações sobre si mesmo são restringidas. Melhor tratá-las só como sinal para o leitor. |
| **Projetos × Empreendimentos × Recursos** | Os limites entre as três seções não estão definidos. "Recursos" é o mais vago: podem ser downloads, ferramentas, links, modelos ou referências. |
| **OTCC 001** | Pode ser uma publicação (investigação) ou um projeto com várias publicações. Isso afeta o modelo de conteúdo. |
| **Bilíngue** | Dobra o custo editorial. É preciso definir se todo conteúdo será publicado nos dois idiomas ou se alguns poderão existir em um só. |
| **Newsletter** | Envolve um serviço externo ou infraestrutura própria, além de consentimento, confirmação de inscrição (*double opt-in*) e descadastro (LGPD). |
| **Código "parcialmente" público** | Repositório público expõe também rascunhos, histórico e conteúdo ainda não publicado. A divisão entre o que é público e o que é privado precisa ser definida antes do primeiro commit de conteúdo. |
| **GEO** | Ainda não é uma disciplina madura e não há métricas confiáveis. O que funciona hoje: HTML semântico, autoria e entidades consistentes, dados estruturados, datas explícitas, URLs estáveis e liberação de rastreadores de IA. |

---

## 3. Alternativas arquiteturais

### 3.1 Modelo geral

| Opção | Descrição | Avaliação |
|---|---|---|
| **A. Gerador estático + hospedagem estática** | Markdown no Git → build → HTML estático | Mínima operação, ótimo para SEO, mas sem suporte nativo a estrelas e newsletter |
| **B. Gerador estático + funções na borda (*edge*)** | Como A, com uma função isolada para as estrelas | **Recomendada.** O site continua 100% estático e o único componente dinâmico fica isolado e é descartável |
| C. CMS baseado em Git (Decap, Tina) | Gerador estático com painel de edição | Contradiz "sem painel administrativo" |
| D. CMS tradicional (WordPress, Ghost) | Servidor e banco de dados | O Ghost traz newsletter embutida, mas com custo operacional, painel e acoplamento. Não recomendado |

### 3.2 Gerador estático

| | **Astro** | **Hugo** | **Eleventy** |
|---|---|---|---|
| Validação de metadados | Nativa, com schema tipado; erro de metadado quebra o build | Fraca | Manual |
| Internacionalização | Nativa | Nativa e muito madura | Via plugin ou manual |
| Componente interativo (estrelas) | "Ilhas" de JavaScript, sem pesar o restante da página | JavaScript manual | JavaScript manual |
| RSS e sitemap | Integrações oficiais | Embutidos | Plugins |
| Dependências | Ecossistema npm (atualizações frequentes) | Um único binário, quase nenhuma dependência | npm, porém enxuto |
| Para Codex e Grok | Muito bem suportado | Bem suportado (templates Go são menos intuitivos) | Bem suportado |

**Recomendação:** Astro, pela validação de schema. Com vários agentes escrevendo, ela evita conteúdo malformado chegar à produção.
**Alternativa forte:** Hugo, se a prioridade for o mínimo absoluto de dependências e a longevidade sem manutenção.

Em qualquer caso: **Markdown puro com metadados portáveis**, evitando MDX e componentes embutidos no conteúdo. Assim a troca futura de gerador fica barata.

### 3.3 Hospedagem

| Opção | Estático | Função para estrelas | Prévia por PR | Observação |
|---|---|---|---|---|
| **Cloudflare (Workers/Pages + D1 ou KV)** | Sim | Sim, na mesma plataforma | Sim | **Recomendada.** Plano gratuito suficiente e DNS no mesmo lugar |
| GitHub Pages | Sim | Não | Não nativa | Mais simples, mas as estrelas precisariam de um terceiro |
| Netlify / Vercel | Sim | Sim | Sim | Equivalentes, com plano gratuito mais restritivo |

### 3.4 Estrelas

| Opção | Avaliação |
|---|---|
| **Função própria (Worker) + armazenamento simples (D1/KV)** | **Recomendada.** Cerca de 1 endpoint e 1 tabela. Voto anônimo de 1 a 5, um por navegador (armazenamento local) mais limite de frequência por hash efêmero de IP. Melhoria progressiva: a página funciona sem a função |
| Widget de terceiros | Rastreamento de terceiros, dependência externa e visual fora de controle |
| Adiar para a versão 1.1 | Reduz o risco da primeira entrega |

Decisões menores: mostrar a média só a partir de N votos, permitir ou não alterar o voto e se as estrelas aparecem em todos os tipos de conteúdo.

### 3.5 Newsletter

| Opção | Avaliação |
|---|---|
| **Serviço especializado com RSS-para-email (ex.: Buttondown)** | **Recomendada para a v1.** O formulário envia direto para o serviço, os emails são gerados a partir do RSS, há exportação da lista e quase nada a operar |
| Substack | Concorre com o próprio domínio e prende à plataforma. Vai contra o objetivo |
| Própria (Listmonk + SES) | Bom candidato a "substituição documentada" numa fase futura, não na v1 |

Decisão pendente: uma newsletter bilíngue ou duas listas, uma por idioma.

---

## 4. Decisões estruturais (independentes de tecnologia)

### 4.1 URLs

São as decisões mais difíceis de reverter. Duas opções:

- **Opção 1:** `/pt/...` e `/en/...`, com a raiz em um idioma padrão (`x-default`)
- **Opção 2:** raiz em PT e `/en/...` para inglês

Em ambas:

- Seções com nomes traduzidos (`/pt/publicacoes/`, `/en/writing/` ou `/en/publications/`).
- URLs sem data, para não envelhecerem.
- Slugs traduzidos, com uma chave comum (`translationKey`) que liga as versões PT/EN.
- Sem redirecionamento automático pelo idioma do navegador, pois atrapalha rastreadores. Apenas um link para o outro idioma.

### 4.2 Modelo de conteúdo (proposta mínima)

Coleções: `publicacoes`, `projetos`, `empreendimentos`, `recursos`, `paginas`.

Metadados comuns:

- `title`, `description`, `lang`, `translationKey`
- `date`, `updated` (exibidas na página, importante para GEO)
- `draft`

Relação central: uma publicação pode apontar para um projeto (`project: luanmonteiro-com`). Com isso, cada projeto lista automaticamente as publicações ligadas a ele. É assim que a documentação pública do próprio site e do Operon Task se organiza, sem criar uma seção nova.

**Tags e categorias ficam fora da v1.** Elas se acumulam rápido e são difíceis de desfazer.

Encaixe dos primeiros conteúdos:

| Conteúdo | Encaixe proposto |
|---|---|
| OTCC 001 | Publicação (possivelmente o início de uma série) |
| Operon Task CE | Projeto |
| luanmonteiro.com | Projeto, com publicações ligadas (decisões, evolução) |
| I³TDM | Empreendimento |

### 4.3 Destaques da Home

| Opção | Avaliação |
|---|---|
| **Arquivo de configuração (`home.pt.yaml` / `home.en.yaml`) com a lista ordenada de referências** | **Recomendada.** Ordem explícita, mistura tipos de conteúdo e o build falha se a referência não existir |
| Campo `featured: true` no conteúdo | Sem controle de ordem e espalhado entre arquivos |

### 4.4 SEO e GEO (requisitos de arquitetura)

- HTML estático e semântico, com todo o conteúdo legível sem JavaScript.
- Canonical, `hreflang` e sitemap com as versões alternativas de idioma.
- RSS por idioma.
- JSON-LD:
  - `WebSite`
  - `Person` (autor, com `sameAs` para os perfis oficiais)
  - `Organization` (I³TDM)
  - `Article`/`TechArticle` nas publicações
  - `SoftwareSourceCode` nos projetos com código público
- Autoria, data de publicação e data de atualização visíveis na página.
- **Política de rastreadores de IA no `robots.txt`.** Decisão do autor: dado o objetivo de GEO, a recomendação é permitir GPTBot, ClaudeBot, PerplexityBot e Google-Extended.
- `llms.txt`: convenção emergente, sem adoção confirmada pelos grandes motores. Custa pouco gerar, mas o benefício é incerto.
- Fora do site, sem custo: Google Search Console e Bing Webmaster Tools, para medir resultados.

### 4.5 Repositório e licença

| Opção | Avaliação |
|---|---|
| **Repositório único público, com rascunhos fora dele** | Mais simples. Exige disciplina com rascunhos |
| Repositório privado (código e conteúdo) + repositório público com partes selecionadas | Atende ao "parte do código", mas a sincronização vira trabalho contínuo |
| Código público + conteúdo em repositório privado | Separação limpa, com build combinando os dois |

Licença: por exemplo, MIT para o código e CC BY 4.0 ou "todos os direitos reservados" para o conteúdo.

---

## 5. Primeira versão proposta (baixa complexidade)

```
 Markdown + YAML (Git)
        │  push / PR
        ▼
 GitHub Actions ── valida schema, links e build
        │
        ▼
 Cloudflare ── site estático (HTML, RSS, sitemap, JSON-LD)
        │
        ├── Worker /api/rating ── D1   (único componente dinâmico, isolado)
        └── Formulário ─────────► serviço de newsletter (externo)
```

**Fluxo de publicação:**

1. Escrever ou editar o Markdown (localmente ou no editor web do GitHub).
2. Abrir um PR, que gera uma prévia automática.
3. Fazer o merge em `main`, que publica.

Não há servidor, banco de dados do site nem painel.

**Custo esperado:** só o domínio. Os planos gratuitos cobrem o volume inicial.

**Documentação do próprio site:**

- Registros de decisão de arquitetura (ADRs) em `docs/adr/` no repositório, para o histórico técnico.
- Publicações no site ligadas ao projeto luanmonteiro.com, para a narrativa pública.
- Um `AGENTS.md` com as convenções, para Codex, Grok e Gemini seguirem as mesmas regras.

**Possível evolução** (cada etapa vira uma publicação documentada, sem compromisso):

- **v1:** núcleo estático.
- **v1.1:** estrelas e newsletter, se forem retiradas da v1.
- **Depois:** experimentos de substituição, como newsletter própria, troca do gerador estático para testar a portabilidade do conteúdo, ou busca estática (Pagefind). Escolhidos de acordo com o que a operação real mostrar.

---

## 6. Decisões pendentes de validação

1. **Gerador estático:** Astro (recomendado) ou Hugo?
2. **Hospedagem:** Cloudflare (recomendado) ou outra? Onde está o DNS do domínio hoje?
3. **Estrelas:** entram na v1 ou na v1.1? A média aparece só a partir de quantos votos?
4. **Newsletter:** qual serviço? Uma lista bilíngue ou duas?
5. **URLs:** `/pt/` e `/en/` com prefixo, ou PT na raiz? Qual é o idioma principal?
6. **Tradução:** todo conteúdo nos dois idiomas, ou conteúdo em um idioma só é permitido?
7. **Definições:** o que distingue Projeto, Empreendimento e Recurso? O OTCC 001 é publicação ou projeto?
8. **Repositório:** qual das três estratégias da seção 4.5? Qual licença para o conteúdo?
9. **Rastreadores de IA:** liberar todos, alguns ou nenhum?
10. **`llms.txt`:** incluir ou não na v1?

Após a validação, a arquitetura será consolidada em ADRs e numa especificação de modelo de conteúdo, servindo de base comum para Codex, Grok e Gemini.
