---
title: Arquitetura v1
type: documentation
order: 1
subjects: [Arquitetura de software]
---

## Arquitetura consolidada

A arquitetura v1 define uma aplicação estática em Astro, um pacote editorial compartilhado e uma fonte editorial separada do código. A API é uma frente independente e não é necessária para servir as páginas estáticas.

## Fronteiras

O contrato atribui ao pacote editorial os schemas de conteúdo e componentes, ao site o carregamento e as saídas estáticas, e à API as avaliações e a newsletter. A configuração de plataforma permanece em adaptadores e workflows.
