---
title: luanmonteiro.com
description: Um site independente cuja construção, arquitetura, automação e evolução são documentadas publicamente.
repository: https://github.com/LuanMonteiro/luanmonteiro.com
related:
  - publications/construcao-do-luanmonteiro-com
---

## Apresentação

luanmonteiro.com é o projeto do próprio site. O repositório documenta sua arquitetura, decisões, automação e evolução.

## Arquitetura

A arquitetura aprovada define conteúdo como fonte durável e uma saída estática para o site. O site Astro não depende da API para apresentar publicações e páginas. As responsabilidades do site, do pacote editorial, do conteúdo e da API permanecem separadas.

O documento consolidado descreve a API em Hono, Workers e D1 como uma frente operacional independente. A presença desses componentes na arquitetura não significa que cada parte já esteja implementada nesta prévia.

## Automação

A arquitetura descreve pipelines independentes para o site, a API e o envio manual da newsletter. Para o site, especifica validação de conteúdo, build estático, geração do índice de busca, verificação de links e prévia/publicação. Esses fluxos são registrados como desenho arquitetural; esta página não afirma que estejam executando no checkout atual.

## Tecnologias

Esta prévia usa Astro para gerar páginas estáticas, TypeScript no código do site e Markdown para renderização editorial. O pacote editorial utiliza unified, remark, rehype, Shiki e Zod, conforme as dependências declaradas nos pacotes.

## Histórico de evolução

```timeline
- date: 2026-12-03
  title: Arquitetura v1 consolidada
  text: Arquitetura, contratos e responsabilidades foram consolidados no repositório e aprovados pelo autor.
```
